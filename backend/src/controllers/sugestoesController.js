const pool = require("../database/banco");
const { pesquisarEmpresas } = require("../services/googlePlacesService");
const { analisarEmpresa } = require("../services/openaiService");
const { obterConfiguracao } = require("../services/controleIAService");

// LISTAR SUGESTÕES
// LISTAR SUGESTÕES
async function listar(req, res) {
  try {
    const { nichoId } = req.query;

    let resultado;

    if (nichoId && nichoId !== "null" && nichoId !== "undefined") {
      const nichoIdNumerico = Number(nichoId);

      if (!Number.isInteger(nichoIdNumerico) || nichoIdNumerico <= 0) {
        return res.status(400).json({
          erro: "ID do nicho inválido.",
        });
      }

      resultado = await pool.query(
        `
        SELECT *
        FROM sugestoes_ia
        WHERE nicho_id = $1
        ORDER BY criado_em DESC
      `,
        [nichoIdNumerico],
      );
    } else {
      resultado = await pool.query(`
        SELECT *
        FROM sugestoes_ia
        ORDER BY criado_em DESC
      `);
    }

    res.json(resultado.rows);
  } catch (erro) {
    console.error("Erro ao listar sugestões:", erro);

    res.status(500).json({
      erro: "Erro ao buscar sugestões",
    });
  }
}

// CADASTRAR SUGESTÃO MANUAL
async function criar(req, res) {
  const {
    nome,
    empresa,
    telefone,
    email,
    cidade,
    site,
    instagram,
    segmento,
    potencial,
    motivo_recomendacao,
    observacoes,
    origem,
    google_id,
  } = req.body;

  if (!nome || !empresa) {
    return res.status(400).json({
      erro: "Nome e empresa são obrigatórios",
    });
  }

  try {
    const resultado = await pool.query(
      `
      INSERT INTO sugestoes_ia (
        nome, empresa, telefone, email, cidade, site,
        instagram, segmento, potencial, motivo_recomendacao,
        observacoes, origem, google_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `,
      [
        nome,
        empresa,
        telefone || null,
        email || null,
        cidade || null,
        site || null,
        instagram || null,
        segmento || null,
        potencial || "Não avaliado",
        motivo_recomendacao || null,
        observacoes || null,
        origem || "Manual",
        google_id || null,
      ],
    );

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error("Erro ao criar sugestão:", erro);
    res.status(500).json({ erro: "Erro ao cadastrar sugestão" });
  }
}
// PESQUISAR E IMPORTAR EMPRESAS DO GOOGLE

async function importarPesquisa(req, res) {
  const { nichoId, cidadeIds } = req.body;

  if (
    !Number.isInteger(Number(nichoId)) ||
    !Array.isArray(cidadeIds) ||
    cidadeIds.length === 0 ||
    !cidadeIds.every((id) => Number.isInteger(Number(id)) && Number(id) > 0)
  ) {
    return res.status(400).json({
      erro: "Selecione um nicho e pelo menos uma cidade válida.",
    });
  }

  const nichoIdNumerico = Number(nichoId);
  const idsCidades = [...new Set(cidadeIds.map(Number))];

  try {
    const resultadoNicho = await pool.query(
      `
      SELECT id, nome
      FROM nichos
      WHERE id = $1 AND ativo = TRUE
      `,
      [nichoIdNumerico],
    );

    if (resultadoNicho.rows.length === 0) {
      return res.status(404).json({
        erro: "Nicho não encontrado ou inativo.",
      });
    }

    const nicho = resultadoNicho.rows[0];
    const configuracaoIA = await obterConfiguracao();

    const resultadoCidades = await pool.query(
      `
      SELECT id, nome, estado
      FROM cidades
      WHERE id = ANY($1::int[])
        AND ativo = TRUE
        AND estado = 'SC'
      ORDER BY nome ASC
      `,
      [idsCidades],
    );

    const cidadesEncontradas = resultadoCidades.rows;

    if (cidadesEncontradas.length !== idsCidades.length) {
      return res.status(400).json({
        erro: "Uma ou mais cidades não existem, estão inativas ou não pertencem a Santa Catarina.",
      });
    }

    const novasSugestoes = [];
    let duplicadas = 0;
    let totalEncontradas = 0;

    for (const cidade of cidadesEncontradas) {
      const empresas = await pesquisarEmpresas(nicho.nome, cidade.nome);

      totalEncontradas += empresas.length;

      for (const empresa of empresas) {
        if (!empresa.google_id) continue;

        const existente = await pool.query(
          `
          SELECT google_id
          FROM clientes
          WHERE google_id = $1

          UNION

          SELECT google_id
          FROM sugestoes_ia
          WHERE google_id = $1

          LIMIT 1
          `,
          [empresa.google_id],
        );

        if (existente.rows.length > 0) {
          duplicadas++;
          continue;
        }

        // Criar a sugestão antes de chamar a IA.
        // Se a IA estiver ativa, ela já fica reservada.
        const statusInicialIA = configuracaoIA.ativa
          ? "Em análise"
          : "Aguardando";

        const resultadoInsercao = await pool.query(
          `
          INSERT INTO sugestoes_ia (
            nome,
            empresa,
            telefone,
            cidade,
            site,
            segmento,
            potencial,
            motivo_recomendacao,
            observacoes,
            origem,
            status,
            google_id,
            nicho_id,
            status_analise_ia
          )
          VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9,
            'Automática', 'Pendente', $10, $11, $12
          )
          ON CONFLICT (google_id)
          WHERE google_id IS NOT NULL
          DO NOTHING
          RETURNING *
          `,
          [
            "Não informado",
            empresa.empresa,
            empresa.telefone,
            cidade.nome,
            empresa.site,
            empresa.segmento,
            "Não avaliado",
            `Empresa encontrada através da pesquisa do nicho ${nicho.nome} no Google Places.`,
            empresa.endereco,
            empresa.google_id,
            nichoIdNumerico,
            statusInicialIA,
          ],
        );

        if (resultadoInsercao.rows.length === 0) {
          duplicadas++;
          continue;
        }

        const sugestaoCriada = resultadoInsercao.rows[0];

        // Análise automática somente depois da criação da sugestão.
        if (configuracaoIA.ativa) {
          try {
            const analise = await analisarEmpresa(
              {
                empresa: empresa.empresa,
                telefone: empresa.telefone,
                cidade: cidade.nome,
                site: empresa.site,
                segmento: empresa.segmento,
                endereco: empresa.endereco,
              },
              {
                sugestaoId: sugestaoCriada.id,
                tipoAnalise: "automatica",
              },
            );

            const resultadoAtualizacao = await pool.query(
              `
              UPDATE sugestoes_ia
              SET
                pontuacao_ia = $1,
                potencial = $2,
                resumo_ia = $3,
                oportunidades_ia = $4,
                riscos_ia = $5,
                recomendacao_ia = $6,
                status_analise_ia = 'Analisada'
              WHERE id = $7
              RETURNING *
              `,
              [
                analise.pontuacao,
                analise.potencial,
                analise.resumo,
                JSON.stringify(analise.oportunidades || []),
                JSON.stringify(analise.riscos || []),
                analise.recomendacao,
                sugestaoCriada.id,
              ],
            );

            novasSugestoes.push(resultadoAtualizacao.rows[0]);
          } catch (erroIA) {
            console.error(
              `Erro ao analisar ${empresa.empresa}:`,
              erroIA.message,
            );

            await pool.query(
              `
              UPDATE sugestoes_ia
              SET status_analise_ia = 'Falha'
              WHERE id = $1
                AND status_analise_ia = 'Em análise'
              `,
              [sugestaoCriada.id],
            );

            novasSugestoes.push({
              ...sugestaoCriada,
              status_analise_ia: "Falha",
            });
          }
        } else {
          novasSugestoes.push(sugestaoCriada);
        }
      }
    }

    return res.json({
      mensagem: "Pesquisa concluída!",
      nicho: nicho.nome,
      cidadesPesquisadas: cidadesEncontradas.map((cidade) => cidade.nome),
      chamadasGoogle: cidadesEncontradas.length,
      totalEncontradas,
      novas: novasSugestoes.length,
      duplicadas,
      sugestoes: novasSugestoes,
    });
  } catch (erro) {
    console.error("Erro ao importar pesquisa:", erro);

    return res.status(500).json({
      erro: erro.message || "Erro ao importar empresas.",
    });
  }
}

// ACEITAR SUGESTÃO E CRIAR CLIENTE
async function aceitar(req, res) {
  const { id } = req.params;
  const conexao = await pool.connect();

  try {
    await conexao.query("BEGIN");

    const resultado = await conexao.query(
      `
      SELECT *
      FROM sugestoes_ia
      WHERE id = $1
      FOR UPDATE
    `,
      [id],
    );

    if (resultado.rows.length === 0) {
      await conexao.query("ROLLBACK");
      return res.status(404).json({
        erro: "Sugestão não encontrada",
      });
    }

    const sugestao = resultado.rows[0];

    if (sugestao.status !== "Pendente") {
      await conexao.query("ROLLBACK");
      return res.status(400).json({
        erro: "Essa sugestão já foi analisada",
      });
    }

    const cliente = await conexao.query(
      `
      INSERT INTO clientes (
        nome,
        empresa,
        telefone,
        email,
        cidade,
        site,
        status,
        observacoes,
        google_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'Novo', $7, $8)
      RETURNING *
    `,
      [
        sugestao.nome,
        sugestao.empresa,
        sugestao.telefone,
        sugestao.email,
        sugestao.cidade,
        sugestao.site,
        sugestao.observacoes,
        sugestao.google_id,
      ],
    );

    await conexao.query(
      `
      UPDATE sugestoes_ia
      SET status = 'Aceita',
          cliente_id = $1,
          decidido_em = CURRENT_TIMESTAMP
      WHERE id = $2
    `,
      [cliente.rows[0].id, id],
    );

    await conexao.query("COMMIT");

    res.json({
      mensagem: "Sugestão aceita e cliente cadastrado!",
      cliente: cliente.rows[0],
    });
  } catch (erro) {
    await conexao.query("ROLLBACK");

    console.error("Erro ao aceitar sugestão:", erro);

    res.status(500).json({
      erro: "Erro ao aceitar sugestão",
    });
  } finally {
    conexao.release();
  }
}

// RECUSAR SUGESTÃO
async function recusar(req, res) {
  const { id } = req.params;

  try {
    const resultado = await pool.query(
      `
      UPDATE sugestoes_ia
      SET status = 'Recusada',
          decidido_em = CURRENT_TIMESTAMP
      WHERE id = $1
        AND status = 'Pendente'
      RETURNING *
    `,
      [id],
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: "Sugestão não encontrada ou já analisada",
      });
    }

    res.json({
      mensagem: "Sugestão recusada",
      sugestao: resultado.rows[0],
    });
  } catch (erro) {
    console.error("Erro ao recusar sugestão:", erro);

    res.status(500).json({
      erro: "Erro ao recusar sugestão",
    });
  }
}

// ANALISAR UMA EMPRESA INDIVIDUALMENTE COM IA
// ANALISAR UMA EMPRESA INDIVIDUALMENTE COM IA
async function analisarIndividual(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      erro: "ID da sugestão inválido.",
    });
  }

  let sugestaoReservada = false;

  try {
    const configuracaoIA = await obterConfiguracao();

    if (!configuracaoIA.ativa) {
      return res.status(403).json({
        erro: "A inteligência artificial está desativada.",
      });
    }

    // Reservar a sugestão atomicamente para esta análise
    const resultado = await pool.query(
      `
      UPDATE sugestoes_ia
      SET status_analise_ia = 'Em análise'
      WHERE id = $1
        AND status = 'Pendente'
        AND pontuacao_ia IS NULL
        AND status_analise_ia = 'Aguardando'
      RETURNING *
      `,
      [id],
    );

    if (resultado.rows.length === 0) {
      const consulta = await pool.query(
        `
        SELECT id, status, status_analise_ia, pontuacao_ia
        FROM sugestoes_ia
        WHERE id = $1
        `,
        [id],
      );

      if (consulta.rows.length === 0) {
        return res.status(404).json({
          erro: "Sugestão não encontrada.",
        });
      }

      return res.status(409).json({
        erro: "Esta sugestão não está disponível para análise.",
        situacao: consulta.rows[0],
      });
    }

    sugestaoReservada = true;

    const empresa = resultado.rows[0];

    const analise = await analisarEmpresa(
      {
        empresa: empresa.empresa,
        telefone: empresa.telefone,
        cidade: empresa.cidade,
        site: empresa.site,
        segmento: empresa.segmento,
        endereco: empresa.observacoes,
      },
      {
        sugestaoId: empresa.id,
        tipoAnalise: "individual",
      },
    );

    const atualizada = await pool.query(
      `
      UPDATE sugestoes_ia
      SET
        pontuacao_ia = $1,
        potencial = $2,
        resumo_ia = $3,
        oportunidades_ia = $4,
        riscos_ia = $5,
        recomendacao_ia = $6,
        status_analise_ia = 'Analisada'
      WHERE id = $7
      RETURNING *
      `,
      [
        analise.pontuacao,
        analise.potencial,
        analise.resumo,
        JSON.stringify(analise.oportunidades || []),
        JSON.stringify(analise.riscos || []),
        analise.recomendacao,
        id,
      ],
    );

    return res.json({
      mensagem: "Análise concluída!",
      sugestao: atualizada.rows[0],
    });
  } catch (erro) {
    console.error("Erro na análise individual:", erro);

    if (sugestaoReservada) {
      try {
        await pool.query(
          `
          UPDATE sugestoes_ia
          SET status_analise_ia = 'Falha'
          WHERE id = $1
            AND status_analise_ia = 'Em análise'
          `,
          [id],
        );
      } catch (erroAtualizacao) {
        console.error("Erro ao atualizar estado da análise:", erroAtualizacao);
      }
    }

    return res.status(500).json({
      erro: "Não foi possível analisar esta empresa. Verifique o histórico financeiro antes de tentar novamente.",
    });
  }
}

// ANALISAR EMPRESAS EM LOTE COM IA
// ANALISAR EMPRESAS EM LOTE COM IA
async function analisarLote(req, res) {
  try {
    const configuracaoIA = await obterConfiguracao();

    if (!configuracaoIA.ativa) {
      return res.status(403).json({
        erro: "A inteligência artificial está desativada.",
      });
    }

    // Reservar até 5 sugestões atomicamente.
    // Requisições simultâneas não conseguem reservar as mesmas empresas.
    const resultado = await pool.query(`
      WITH selecionadas AS (
        SELECT id
        FROM sugestoes_ia
        WHERE status = 'Pendente'
          AND pontuacao_ia IS NULL
          AND status_analise_ia = 'Aguardando'
        ORDER BY criado_em ASC
        LIMIT 5
        FOR UPDATE SKIP LOCKED
      )
      UPDATE sugestoes_ia AS s
      SET status_analise_ia = 'Em análise'
      FROM selecionadas
      WHERE s.id = selecionadas.id
      RETURNING s.*
    `);

    const empresas = resultado.rows;

    if (empresas.length === 0) {
      return res.json({
        mensagem: "Não existem empresas disponíveis para análise.",
        analisadas: 0,
        falhas: 0,
      });
    }

    let analisadas = 0;
    let falhas = 0;

    // Analisar uma empresa por vez
    for (const empresa of empresas) {
      try {
        const analise = await analisarEmpresa(
          {
            empresa: empresa.empresa,
            telefone: empresa.telefone,
            cidade: empresa.cidade,
            site: empresa.site,
            segmento: empresa.segmento,
            endereco: empresa.observacoes,
          },
          {
            sugestaoId: empresa.id,
            tipoAnalise: "lote",
          },
        );

        await pool.query(
          `
          UPDATE sugestoes_ia
          SET
            pontuacao_ia = $1,
            potencial = $2,
            resumo_ia = $3,
            oportunidades_ia = $4,
            riscos_ia = $5,
            recomendacao_ia = $6,
            status_analise_ia = 'Analisada'
          WHERE id = $7
          `,
          [
            analise.pontuacao,
            analise.potencial,
            analise.resumo,
            JSON.stringify(analise.oportunidades || []),
            JSON.stringify(analise.riscos || []),
            analise.recomendacao,
            empresa.id,
          ],
        );

        analisadas++;
      } catch (erroIA) {
        falhas++;

        console.error(`Erro ao analisar ${empresa.empresa}:`, erroIA.message);

        try {
          await pool.query(
            `
            UPDATE sugestoes_ia
            SET status_analise_ia = 'Falha'
            WHERE id = $1
              AND status_analise_ia = 'Em análise'
            `,
            [empresa.id],
          );
        } catch (erroAtualizacao) {
          console.error(
            `Erro ao atualizar estado da sugestão ${empresa.id}:`,
            erroAtualizacao,
          );
        }
      }
    }

    return res.json({
      mensagem: "Análise em lote concluída!",
      analisadas,
      falhas,
    });
  } catch (erro) {
    console.error("Erro na análise em lote:", erro);

    return res.status(500).json({
      erro: "Não foi possível executar a análise em lote.",
    });
  }
}

module.exports = {
  listar,
  criar,
  importarPesquisa,
  aceitar,
  recusar,
  analisarIndividual,
  analisarLote,
};

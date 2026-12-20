const pool = require("../database/banco");

const CUSTO_RESERVA = (0.75 * 50000) / 1000000 + (4.5 * 1000) / 1000000;

// Consultar configuração da IA
async function obterConfiguracao() {
  const resultado = await pool.query(`
    SELECT *
    FROM configuracoes_ia
    WHERE id = 1
  `);

  if (resultado.rows.length === 0) {
    throw new Error("Configuração da IA não encontrada.");
  }

  return resultado.rows[0];
}

// Ativar ou desativar IA
// Ativar ou desativar IA com proteção de orçamento
// Ativar ou desativar IA

async function alterarEstadoIA(ativa) {
  if (typeof ativa !== "boolean") {
    throw new Error("Estado da IA inválido.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Bloquear configuração durante a alteração
    const config = await client.query(`
      SELECT *
      FROM configuracoes_ia
      WHERE id = 1
      FOR UPDATE
    `);

    if (config.rows.length === 0) {
      throw new Error("Configuração da IA não encontrada.");
    }

    const configuracao = config.rows[0];

    if (ativa) {
      const consumo = await client.query(`
        SELECT COALESCE(SUM(custo_usd), 0) AS custo_total
        FROM consumo_ia
        WHERE status IN ('Concluida', 'Reservada')
      `);

      const custoTotal = Number(consumo.rows[0].custo_total);
      const orcamento = Number(configuracao.orcamento_inicial);
      const limiteAlerta = Number(configuracao.limite_alerta);

      if (
        !Number.isFinite(custoTotal) ||
        custoTotal < 0 ||
        !Number.isFinite(orcamento) ||
        orcamento < 0 ||
        !Number.isFinite(limiteAlerta) ||
        limiteAlerta < 0
      ) {
        throw new Error("Configuração financeira inválida.");
      }

      const saldoDisponivel = orcamento - custoTotal;

      if (saldoDisponivel <= limiteAlerta) {
        throw new Error(
          "Ativação bloqueada: o saldo atingiu o limite mínimo de segurança.",
        );
      }

      if (saldoDisponivel - CUSTO_RESERVA <= limiteAlerta) {
        throw new Error(
          "Ativação bloqueada: saldo insuficiente para realizar uma reserva.",
        );
      }
    }

    const resultado = await client.query(
      `
      UPDATE configuracoes_ia
      SET ativa = $1,
          atualizado_em = CURRENT_TIMESTAMP
      WHERE id = 1
      RETURNING *
      `,
      [ativa],
    );

    await client.query("COMMIT");

    return resultado.rows[0];
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

// Calcular custo do modelo gpt-5.4-mini
function calcularCusto(tokensEntrada, tokensSaida) {
  if (
    !Number.isInteger(tokensEntrada) ||
    tokensEntrada < 0 ||
    tokensEntrada > 2147483647 ||
    !Number.isInteger(tokensSaida) ||
    tokensSaida < 0 ||
    tokensSaida > 2147483647
  ) {
    throw new Error("Quantidade de tokens inválida.");
  }

  const custoEntrada = 0.75 / 1000000;
  const custoSaida = 4.5 / 1000000;

  const custo = tokensEntrada * custoEntrada + tokensSaida * custoSaida;

  return Number(custo.toFixed(8));
}

// Reservar orçamento antes de chamar a OpenAI
async function reservarOrcamento({ sugestaoId = null, modelo, tipoAnalise }) {
  if (
    sugestaoId !== null &&
    (!Number.isInteger(sugestaoId) ||
      sugestaoId <= 0 ||
      sugestaoId > 2147483647)
  ) {
    throw new Error("ID da sugestão inválido.");
  }

  if (
    typeof modelo !== "string" ||
    !modelo.trim() ||
    modelo.trim().length > 100
  ) {
    throw new Error("Modelo inválido.");
  }

  if (
    typeof tipoAnalise !== "string" ||
    !tipoAnalise.trim() ||
    tipoAnalise.trim().length > 30
  ) {
    throw new Error("Tipo de análise inválido.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Bloqueia a configuração durante a reserva
    const config = await client.query(`
      SELECT *
      FROM configuracoes_ia
      WHERE id = 1
      FOR UPDATE
    `);

    if (config.rows.length === 0) {
      throw new Error("Configuração da IA não encontrada.");
    }

    const configuracao = config.rows[0];

    if (!configuracao.ativa) {
      throw new Error("A IA está desativada.");
    }

    // Reserva máxima estimada: 50.000 tokens de entrada
    // e 1.000 tokens de saída
    const custoReserva = CUSTO_RESERVA;

    const consumo = await client.query(`
      SELECT COALESCE(SUM(custo_usd), 0) AS custo_total
      FROM consumo_ia
      WHERE status IN ('Concluida', 'Reservada')
    `);

    const custoTotal = Number(consumo.rows[0].custo_total);
    const orcamento = Number(configuracao.orcamento_inicial);
    const limiteAlerta = Number(configuracao.limite_alerta);

    if (
      !Number.isFinite(custoTotal) ||
      !Number.isFinite(orcamento) ||
      !Number.isFinite(limiteAlerta) ||
      orcamento < 0 ||
      limiteAlerta < 0
    ) {
      throw new Error("Configuração financeira inválida.");
    }

    const saldoDisponivel = orcamento - custoTotal;
    const saldoAposReserva = saldoDisponivel - custoReserva;

    if (saldoDisponivel <= limiteAlerta) {
      throw new Error(
        "Reserva bloqueada: o saldo atingiu o limite mínimo de segurança.",
      );
    }

    if (saldoAposReserva <= limiteAlerta) {
      throw new Error(
        "Reserva bloqueada: essa análise ultrapassaria o limite mínimo de segurança.",
      );
    }

    const reserva = await client.query(
      `
  INSERT INTO consumo_ia (
    sugestao_id,
    modelo,
    tokens_entrada,
    tokens_saida,
    custo_usd,
    tipo_analise,
    status,
    status_analise
  )
  VALUES ($1, $2, 0, 0, $3, $4, 'Reservada', 'Em andamento')
  RETURNING id
  `,
      [sugestaoId, modelo.trim(), custoReserva, tipoAnalise.trim()],
    );

    await client.query("COMMIT");

    return reserva.rows[0].id;
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

// Confirmar o consumo real da análise

async function finalizarReserva({
  reservaId,
  tokensEntrada,
  tokensSaida,
  modelo,
}) {
  // Validar ID da reserva
  if (
    !Number.isInteger(reservaId) ||
    reservaId <= 0 ||
    reservaId > 2147483647
  ) {
    throw new Error("ID da reserva inválido.");
  }

  // Validar tokens
  if (
    !Number.isInteger(tokensEntrada) ||
    tokensEntrada < 0 ||
    tokensEntrada > 2147483647 ||
    !Number.isInteger(tokensSaida) ||
    tokensSaida < 0 ||
    tokensSaida > 2147483647
  ) {
    throw new Error("Quantidade de tokens inválida.");
  }

  // Validar modelo
  if (
    typeof modelo !== "string" ||
    !modelo.trim() ||
    modelo.trim().length > 100
  ) {
    throw new Error("Modelo inválido.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Bloquear configuração para evitar concorrência
    const config = await client.query(`
      SELECT *
      FROM configuracoes_ia
      WHERE id = 1
      FOR UPDATE
    `);

    if (!config.rows.length) {
      throw new Error("Configuração da IA não encontrada.");
    }

    // Bloquear reserva
    const reserva = await client.query(
      `
        SELECT *
        FROM consumo_ia
        WHERE id = $1
          AND status = 'Reservada'
        FOR UPDATE
      `,
      [reservaId],
    );

    if (!reserva.rows.length) {
      throw new Error("Reserva não encontrada ou já finalizada.");
    }

    // Calcular custo real
    const custoReal = calcularCusto(tokensEntrada, tokensSaida);

    // Consultar custos comprometidos, excluindo a reserva atual
    const consumo = await client.query(
      `
        SELECT COALESCE(SUM(custo_usd), 0) AS total
        FROM consumo_ia
        WHERE status IN ('Concluida', 'Reservada')
          AND id <> $1
      `,
      [reservaId],
    );

    const custoComprometido = Number(consumo.rows[0].total);
    const orcamento = Number(config.rows[0].orcamento_inicial);
    const limiteAlerta = Number(config.rows[0].limite_alerta);

    if (
      !Number.isFinite(custoComprometido) ||
      custoComprometido < 0 ||
      !Number.isFinite(orcamento) ||
      orcamento < 0 ||
      !Number.isFinite(limiteAlerta) ||
      limiteAlerta < 0
    ) {
      throw new Error("Configuração financeira inválida.");
    }

    // Finalizar reserva com custo real
    const resultado = await client.query(
      `
    UPDATE consumo_ia
    SET
      tokens_entrada = $1,
      tokens_saida = $2,
      custo_usd = $3,
      modelo = $4,
      status = 'Concluida'
    WHERE id = $5
      AND status = 'Reservada'
    RETURNING
      id,
      status,
      tokens_entrada,
      tokens_saida,
      custo_usd
  `,
      [tokensEntrada, tokensSaida, custoReal, modelo.trim(), reservaId],
    );

    if (!resultado.rows.length) {
      throw new Error("Não foi possível finalizar a reserva.");
    }

    // Calcular saldo após contabilizar o custo real
    const saldoRestante = orcamento - custoComprometido - custoReal;

    // Desativar IA caso atinja o limite de segurança
    if (saldoRestante <= limiteAlerta) {
      await client.query(`
        UPDATE configuracoes_ia
        SET
          ativa = FALSE,
          atualizado_em = CURRENT_TIMESTAMP
        WHERE id = 1
      `);
    }

    await client.query("COMMIT");

    return resultado.rows[0];
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

// Consultar reservas pendentes para reconciliação
async function obterReservasPendentes() {
  const resultado = await pool.query(`
  SELECT
    id,
    sugestao_id,
    modelo,
    custo_usd,
    tipo_analise,
    criado_em,
    EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - criado_em))::INTEGER
      AS segundos_pendente
  FROM consumo_ia
  WHERE status = 'Reservada'
  ORDER BY criado_em ASC
`);

  return resultado.rows;
}

// Consultar histórico financeiro da IA
async function obterHistoricoConsumo() {
  const resultado = await pool.query(`
    SELECT
      id,
      sugestao_id,
      modelo,
      tokens_entrada,
      tokens_saida,
      custo_usd,
      tipo_analise,
      status,
      motivo_cancelamento,
      criado_em
    FROM consumo_ia
    ORDER BY criado_em DESC
    LIMIT 100
  `);

  return resultado.rows;
}

// Cancelar uma reserva após confirmar que não houve cobrança
async function cancelarReserva({ reservaId, confirmadoSemCobranca, motivo }) {
  if (
    !Number.isInteger(reservaId) ||
    reservaId <= 0 ||
    reservaId > 2147483647
  ) {
    throw new Error("ID da reserva inválido.");
  }

  if (confirmadoSemCobranca !== true) {
    throw new Error("É necessário confirmar que não houve cobrança na OpenAI.");
  }

  if (
    typeof motivo !== "string" ||
    !motivo.trim() ||
    motivo.trim().length > 500
  ) {
    throw new Error("Informe um motivo válido para o cancelamento.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Bloquear configuração
    const config = await client.query(`
      SELECT id
      FROM configuracoes_ia
      WHERE id = 1
      FOR UPDATE
    `);

    if (config.rows.length === 0) {
      throw new Error("Configuração da IA não encontrada.");
    }

    // Bloquear reserva
    const reserva = await client.query(
      `
      SELECT *
      FROM consumo_ia
      WHERE id = $1
        AND status = 'Reservada'
      FOR UPDATE
      `,
      [reservaId],
    );

    if (reserva.rows.length === 0) {
      throw new Error("Reserva não encontrada ou já finalizada.");
    }

    // Cancelar reserva
    const resultado = await client.query(
      `
      UPDATE consumo_ia
      SET
        custo_usd = 0,
        status = 'Cancelada',
        motivo_cancelamento = $1
      WHERE id = $2
        AND status = 'Reservada'
      RETURNING *
      `,
      [motivo.trim(), reservaId],
    );

    if (resultado.rows.length === 0) {
      throw new Error("Não foi possível cancelar a reserva.");
    }

    await client.query("COMMIT");

    return resultado.rows[0];
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

// Atualizar o resultado operacional da análise
async function atualizarStatusAnalise({ reservaId, statusAnalise }) {
  if (
    !Number.isInteger(reservaId) ||
    reservaId <= 0 ||
    reservaId > 2147483647
  ) {
    throw new Error("ID da reserva inválido.");
  }

  const statusPermitidos = ["Concluida", "Falha"];

  if (!statusPermitidos.includes(statusAnalise)) {
    throw new Error("Status da análise inválido.");
  }

  const resultado = await pool.query(
    `
    UPDATE consumo_ia
    SET status_analise = $1
    WHERE id = $2
      AND status = 'Concluida'
    RETURNING id, status, status_analise
    `,
    [statusAnalise, reservaId],
  );

  if (!resultado.rows.length) {
    throw new Error(
      "Não foi possível atualizar o status operacional da análise.",
    );
  }

  return resultado.rows[0];
}

// Consultar painel financeiro
async function obterConsumo() {
  const resultado = await pool.query(`
    SELECT
      config.ativa,
      config.orcamento_inicial,
      config.limite_alerta,

      COUNT(*) FILTER (
        WHERE consumo.status = 'Concluida'
      )::INTEGER AS analises,

      COALESCE(SUM(consumo.tokens_entrada) FILTER (
        WHERE consumo.status = 'Concluida'
      ), 0)::BIGINT AS tokens_entrada,

      COALESCE(SUM(consumo.tokens_saida) FILTER (
        WHERE consumo.status = 'Concluida'
      ), 0)::BIGINT AS tokens_saida,

      COALESCE(SUM(consumo.custo_usd) FILTER (
        WHERE consumo.status = 'Concluida'
      ), 0) AS custo_total,

      COALESCE(SUM(consumo.custo_usd) FILTER (
        WHERE consumo.status = 'Reservada'
      ), 0) AS custo_reservado

    FROM configuracoes_ia config

    LEFT JOIN consumo_ia consumo
      ON consumo.status IN ('Concluida', 'Reservada')

    WHERE config.id = 1

    GROUP BY
      config.id,
      config.ativa,
      config.orcamento_inicial,
      config.limite_alerta
  `);

  if (resultado.rows.length === 0) {
    throw new Error("Configuração da IA não encontrada.");
  }

  const dados = resultado.rows[0];

  const custoTotal = Number(dados.custo_total);
  const custoReservado = Number(dados.custo_reservado);
  const orcamento = Number(dados.orcamento_inicial);
  const limiteAlerta = Number(dados.limite_alerta);

  const saldoBruto = orcamento - custoTotal - custoReservado;

  return {
    ativa: dados.ativa,
    orcamentoInicial: orcamento,
    limiteAlerta,

    analises: dados.analises,
    tokensEntrada: Number(dados.tokens_entrada),
    tokensSaida: Number(dados.tokens_saida),

    custoTotal,
    custoReservado,

    saldoEstimado: Math.max(0, saldoBruto),

    alertaSaldoBaixo: saldoBruto <= limiteAlerta,
  };
}

module.exports = {
  obterConfiguracao,
  alterarEstadoIA,
  calcularCusto,
  obterConsumo,
  reservarOrcamento,
  finalizarReserva,
  obterReservasPendentes,
  cancelarReserva,
  atualizarStatusAnalise,
  obterHistoricoConsumo,
};

const { test } = require("node:test");
const assert = require("node:assert/strict");

const poolTeste = require("../src/database/bancoTeste");
const {
  carregarControleIAPostgres,
} = require("./helpers/carregarControleIAPostgres");

const controleIA = carregarControleIAPostgres(poolTeste);

test("PostgreSQL: deve bloquear reserva quando a IA estiver desativada", async () => {
  try {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET ativa = FALSE
      WHERE id = 1
    `);

    // Contar registros antes da tentativa
    const antes = await poolTeste.query(`
      SELECT COUNT(*)::INTEGER AS total
      FROM consumo_ia
    `);

    await assert.rejects(
      controleIA.reservarOrcamento({
        sugestaoId: null,
        modelo: "teste-integracao",
        tipoAnalise: "teste",
      }),
      {
        message: "A IA está desativada.",
      },
    );

    // Contar registros depois da tentativa
    const depois = await poolTeste.query(`
      SELECT COUNT(*)::INTEGER AS total
      FROM consumo_ia
    `);

    // A tentativa bloqueada não pode criar registros
    assert.equal(depois.rows[0].total, antes.rows[0].total);

    console.log("Teste concluído: reserva bloqueada corretamente.");
  } finally {
    // Não encerrar o pool aqui
  }
});



test("PostgreSQL: deve finalizar reserva e atualizar custo real", async () => {
  try {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = TRUE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);

    const reservaId = await controleIA.reservarOrcamento({
      sugestaoId: null,
      modelo: "teste-integracao",
      tipoAnalise: "teste",
    });

    const resultado = await controleIA.finalizarReserva({
      reservaId,
      tokensEntrada: 1000,
      tokensSaida: 500,
      modelo: "teste-integracao",
    });

    assert.equal(resultado.status, "Concluida");
    assert.equal(resultado.tokens_entrada, 1000);
    assert.equal(resultado.tokens_saida, 500);
    assert.equal(Number(resultado.custo_usd), 0.003);

    console.log("Reserva finalizada. ID:", reservaId);
    console.log("Custo real:", resultado.custo_usd);
  } finally {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET ativa = FALSE
      WHERE id = 1
    `);
  }
});


test("PostgreSQL: deve criar reserva quando houver orçamento disponível", async () => {
  let reservaId;

  try {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = TRUE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);

    reservaId = await controleIA.reservarOrcamento({
      sugestaoId: null,
      modelo: "teste-integracao",
      tipoAnalise: "teste",
    });

    assert.ok(Number.isInteger(reservaId));
    assert.ok(reservaId > 0);

    const resultado = await poolTeste.query(
      `
      SELECT *
      FROM consumo_ia
      WHERE id = $1
      `,
      [reservaId],
    );

    assert.equal(resultado.rows.length, 1);
    assert.equal(resultado.rows[0].status, "Reservada");

    assert.equal(
      Number(resultado.rows[0].custo_usd),
      Number((0.75 * 50000 + 4.5 * 1000) / 1000000),
    );

    console.log("Reserva criada no PostgreSQL. ID:", reservaId);
  } finally {
    try {
      if (reservaId) {
        await controleIA.cancelarReserva({
          reservaId,
          confirmadoSemCobranca: true,
          motivo: "Limpeza automática do teste de integração",
        });

        console.log("Reserva de teste cancelada automaticamente.");
      }
    } finally {
      await poolTeste.query(`
        UPDATE configuracoes_ia
        SET ativa = FALSE
        WHERE id = 1
      `);
    }
  }
});


test("PostgreSQL: deve cancelar reserva sem cobrança", async () => {
  try {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = TRUE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);

    const reservaId = await controleIA.reservarOrcamento({
      sugestaoId: null,
      modelo: "teste-integracao",
      tipoAnalise: "teste",
    });

    const resultado = await controleIA.cancelarReserva({
      reservaId,
      confirmadoSemCobranca: true,
      motivo: "Teste de integração sem chamada à OpenAI",
    });

    assert.equal(resultado.status, "Cancelada");
    assert.equal(Number(resultado.custo_usd), 0);
    assert.equal(
      resultado.motivo_cancelamento,
      "Teste de integração sem chamada à OpenAI",
    );

    console.log("Reserva cancelada. ID:", reservaId);
  } finally {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET ativa = FALSE
      WHERE id = 1
    `);
  }
});


test("PostgreSQL: deve bloquear ativação quando o saldo atingir o limite de segurança", async () => {
  try {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = FALSE,
        orcamento_inicial = 1.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);

    await assert.rejects(
      controleIA.alterarEstadoIA(true),
      {
        message:
          "Ativação bloqueada: o saldo atingiu o limite mínimo de segurança.",
      },
    );

    const resultado = await poolTeste.query(`
      SELECT ativa
      FROM configuracoes_ia
      WHERE id = 1
    `);

    assert.equal(resultado.rows[0].ativa, false);

    console.log("Ativação bloqueada corretamente pelo limite de segurança.");
  } finally {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = FALSE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);
  }
});



test("PostgreSQL: deve bloquear ativação quando não houver saldo para uma reserva", async () => {
  try {
    const consumo = await poolTeste.query(`
      SELECT COALESCE(SUM(custo_usd), 0) AS custo_total
      FROM consumo_ia
      WHERE status IN ('Concluida', 'Reservada')
    `);

    const custoTotal = Number(consumo.rows[0].custo_total);

    // Saldo disponível: US$ 1,02.
    // Após reservar US$ 0,042: US$ 0,978.
    // O limite é US$ 1,00.
    await poolTeste.query(
      `
      UPDATE configuracoes_ia
      SET
        ativa = FALSE,
        orcamento_inicial = $1,
        limite_alerta = 1.00
      WHERE id = 1
      `,
      [custoTotal + 1.02],
    );

    await assert.rejects(
      controleIA.alterarEstadoIA(true),
      {
        message:
          "Ativação bloqueada: saldo insuficiente para realizar uma reserva.",
      },
    );

    const resultado = await poolTeste.query(`
      SELECT ativa
      FROM configuracoes_ia
      WHERE id = 1
    `);

    assert.equal(resultado.rows[0].ativa, false);

    console.log("Ativação bloqueada corretamente por falta de saldo para reserva.");
  } finally {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = FALSE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);
  }
});



test("PostgreSQL: deve bloquear reserva quando o orçamento for insuficiente", async () => {
  try {
    // Descobrir o custo já comprometido no banco
    const consumo = await poolTeste.query(`
      SELECT COALESCE(SUM(custo_usd), 0) AS custo_total
      FROM consumo_ia
      WHERE status IN ('Concluida', 'Reservada')
    `);

    const custoTotal = Number(consumo.rows[0].custo_total);

    // Saldo disponível será US$ 0,05.
    // Após reservar US$ 0,042, restariam US$ 0,008.
    await poolTeste.query(
      `
      UPDATE configuracoes_ia
      SET
        ativa = TRUE,
        orcamento_inicial = $1,
        limite_alerta = 0.01
      WHERE id = 1
      `,
      [custoTotal + 0.05],
    );

    const antes = await poolTeste.query(`
      SELECT COUNT(*)::INTEGER AS total
      FROM consumo_ia
    `);

    await assert.rejects(
      controleIA.reservarOrcamento({
        sugestaoId: null,
        modelo: "teste-integracao",
        tipoAnalise: "teste",
      }),
      {
        message:
          "Reserva bloqueada: essa análise ultrapassaria o limite mínimo de segurança.",
      },
    );

    const depois = await poolTeste.query(`
      SELECT COUNT(*)::INTEGER AS total
      FROM consumo_ia
    `);

    assert.equal(depois.rows[0].total, antes.rows[0].total);

    console.log("Reserva bloqueada corretamente por orçamento insuficiente.");
  } finally {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = FALSE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);
  }
});


test("PostgreSQL: deve desativar IA quando a finalização atingir o limite de segurança", async () => {
  let reservaId;

  try {
    const consumo = await poolTeste.query(`
      SELECT COALESCE(SUM(custo_usd), 0) AS custo_total
      FROM consumo_ia
      WHERE status IN ('Concluida', 'Reservada')
    `);

    const custoTotal = Number(consumo.rows[0].custo_total);

    await poolTeste.query(
      `
      UPDATE configuracoes_ia
      SET
        ativa = TRUE,
        orcamento_inicial = $1,
        limite_alerta = 0.01
      WHERE id = 1
      `,
      [custoTotal + 0.062],
    );

    reservaId = await controleIA.reservarOrcamento({
      sugestaoId: null,
      modelo: "teste-integracao",
      tipoAnalise: "teste",
    });

    const resultado = await controleIA.finalizarReserva({
      reservaId,
      tokensEntrada: 100000,
      tokensSaida: 2000,
      modelo: "teste-integracao",
    });

    assert.equal(resultado.status, "Concluida");
    assert.equal(Number(resultado.custo_usd), 0.084);

    const configuracao = await poolTeste.query(`
      SELECT ativa
      FROM configuracoes_ia
      WHERE id = 1
    `);

    assert.equal(configuracao.rows[0].ativa, false);

    console.log("IA desativada automaticamente após atingir o limite de segurança.");
  } finally {
    if (reservaId) {
      const reserva = await poolTeste.query(
        `SELECT status FROM consumo_ia WHERE id = $1`,
        [reservaId],
      );

      if (reserva.rows[0]?.status === "Reservada") {
        await controleIA.cancelarReserva({
          reservaId,
          confirmadoSemCobranca: true,
          motivo: "Limpeza de reserva após teste de integração",
        });
      }
    }

    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = FALSE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);
  }
});



test("PostgreSQL: deve consultar reservas pendentes e histórico financeiro", async () => {
  let reservaId;

  try {
    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = TRUE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);

    reservaId = await controleIA.reservarOrcamento({
      sugestaoId: null,
      modelo: "teste-integracao",
      tipoAnalise: "teste",
    });

    const pendentes = await controleIA.obterReservasPendentes();

    assert.ok(
      pendentes.some((reserva) => reserva.id === reservaId),
    );

    assert.ok(
      pendentes.every((reserva) => reserva.status === undefined),
      "A consulta de pendentes não seleciona o campo status; validar pelo ID e pela consulta SQL.",
    );
  } finally {
    if (reservaId) {
      await controleIA.cancelarReserva({
        reservaId,
        confirmadoSemCobranca: true,
        motivo: "Limpeza automática do teste de histórico",
      });
    }

    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET ativa = FALSE
      WHERE id = 1
    `);
  }

  const historico = await controleIA.obterHistoricoConsumo();

  assert.ok(Array.isArray(historico));
  assert.ok(historico.length > 0);
  assert.ok(
    historico.some((registro) => registro.status === "Concluida"),
  );
  assert.ok(
    historico.some((registro) => registro.status === "Cancelada"),
  );

  console.log("Consulta de reservas pendentes e histórico financeiro validada.");
});


test("PostgreSQL: deve calcular corretamente o painel financeiro", async () => {
  const resultadoBanco = await poolTeste.query(`
    SELECT
      config.ativa,
      config.orcamento_inicial,
      config.limite_alerta,

      COUNT(consumo.id) FILTER (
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

    GROUP BY config.id
  `);

  const esperado = resultadoBanco.rows[0];
  const resultado = await controleIA.obterConsumo();

  assert.equal(resultado.ativa, esperado.ativa);
  assert.equal(
    resultado.orcamentoInicial,
    Number(esperado.orcamento_inicial),
  );
  assert.equal(
    resultado.limiteAlerta,
    Number(esperado.limite_alerta),
  );

  assert.equal(resultado.analises, esperado.analises);
  assert.equal(
    resultado.tokensEntrada,
    Number(esperado.tokens_entrada),
  );
  assert.equal(
    resultado.tokensSaida,
    Number(esperado.tokens_saida),
  );

  assert.ok(
    Math.abs(resultado.custoTotal - Number(esperado.custo_total)) < 0.00000001,
  );

  assert.ok(
    Math.abs(resultado.custoReservado - Number(esperado.custo_reservado)) < 0.00000001,
  );

  const saldoEsperado =
    Number(esperado.orcamento_inicial) -
    Number(esperado.custo_total) -
    Number(esperado.custo_reservado);

  assert.ok(
    Math.abs(
      resultado.saldoEstimado - Math.max(0, saldoEsperado),
    ) < 0.00000001,
  );

  assert.equal(
    resultado.alertaSaldoBaixo,
    saldoEsperado <= Number(esperado.limite_alerta),
  );

  console.log("Painel financeiro conferido com o PostgreSQL.");
  console.log(resultado);
});


test("PostgreSQL: deve impedir duas reservas simultâneas de ultrapassarem o limite", async () => {
  try {
    // Preparar orçamento para permitir somente uma reserva.
    const consumo = await poolTeste.query(`
      SELECT COALESCE(SUM(custo_usd), 0) AS custo_total
      FROM consumo_ia
      WHERE status IN ('Concluida', 'Reservada')
    `);

    const custoTotal = Number(consumo.rows[0].custo_total);

    await poolTeste.query(
      `
      UPDATE configuracoes_ia
      SET
        ativa = TRUE,
        orcamento_inicial = $1,
        limite_alerta = 1.00
      WHERE id = 1
      `,
      [custoTotal + 1.05],
    );

    // Disparar duas reservas simultaneamente.
    const resultados = await Promise.allSettled([
      controleIA.reservarOrcamento({
        sugestaoId: null,
        modelo: "teste-concorrencia",
        tipoAnalise: "teste",
      }),
      controleIA.reservarOrcamento({
        sugestaoId: null,
        modelo: "teste-concorrencia",
        tipoAnalise: "teste",
      }),
    ]);

    const aprovadas = resultados.filter(
      (resultado) => resultado.status === "fulfilled",
    );

    const bloqueadas = resultados.filter(
      (resultado) => resultado.status === "rejected",
    );

    assert.equal(aprovadas.length, 1);
    assert.equal(bloqueadas.length, 1);

    const reservas = await poolTeste.query(`
      SELECT COUNT(*)::INTEGER AS total
      FROM consumo_ia
      WHERE status = 'Reservada'
        AND modelo = 'teste-concorrencia'
    `);

    assert.equal(reservas.rows[0].total, 1);

    console.log("Concorrência validada: uma reserva aprovada e outra bloqueada.");
  } finally {
    // Cancelar qualquer reserva criada pelo teste.
    const reservas = await poolTeste.query(`
      SELECT id
      FROM consumo_ia
      WHERE status = 'Reservada'
        AND modelo = 'teste-concorrencia'
    `);

    for (const reserva of reservas.rows) {
      await controleIA.cancelarReserva({
        reservaId: reserva.id,
        confirmadoSemCobranca: true,
        motivo: "Limpeza automática do teste de concorrência",
      });
    }

    await poolTeste.query(`
      UPDATE configuracoes_ia
      SET
        ativa = FALSE,
        orcamento_inicial = 7.00,
        limite_alerta = 1.00
      WHERE id = 1
    `);
  }
});



test("encerrar conexão PostgreSQL", async () => {
  await poolTeste.end();
});

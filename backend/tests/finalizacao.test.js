const { test } = require("node:test");
const assert = require("node:assert/strict");

const { criarMockBanco } = require("./helpers/mockBanco");
const { carregarControleIA } = require("./helpers/carregarControleIA");

function prepararServico({
  configuracao = {
    id: 1,
    ativa: true,
    orcamento_inicial: 10,
    limite_alerta: 1,
  },
  reservaExiste = true,
  custoComprometido = 0,
  resultadoUpdate = true,
} = {}) {
  const mock = criarMockBanco({
    responder: async ({ sql }) => {
      if (sql.includes("FROM configuracoes_ia")) {
        return { rows: [configuracao] };
      }

      if (
        sql.includes("FROM consumo_ia") &&
        sql.includes("status = 'Reservada'")
      ) {
        return {
          rows: reservaExiste ? [{ id: 10 }] : [],
        };
      }

      if (sql.includes("SUM(custo_usd)")) {
        return {
          rows: [{ total: custoComprometido }],
        };
      }

      if (sql.includes("UPDATE consumo_ia")) {
        return {
          rows: resultadoUpdate ? [{ id: 10, status: "Concluida" }] : [],
        };
      }

      return { rows: [] };
    },
  });

  const servico = carregarControleIA(mock.pool);

  return { servico, mock };
}

test("deve finalizar uma reserva com tokens válidos", async () => {
  const { servico, mock } = prepararServico();

  const resultado = await servico.finalizarReserva({
    reservaId: 10,
    tokensEntrada: 1000,
    tokensSaida: 500,
    modelo: "gpt-5.4-mini",
  });

  assert.equal(resultado.id, 10);
  assert.equal(resultado.status, "Concluida");

  const update = mock.chamadas.find((c) => c.sql.includes("UPDATE consumo_ia"));

  assert.ok(update);
  assert.equal(update.parametros[0], 1000);
  assert.equal(update.parametros[1], 500);

  assert.ok(Math.abs(update.parametros[2] - 0.003) < 0.000000001);

  assert.ok(mock.chamadas.some((c) => c.sql === "COMMIT"));
});

test("deve rejeitar finalização de reserva inexistente", async () => {
  const { servico, mock } = prepararServico({
    reservaExiste: false,
  });

  await assert.rejects(
    servico.finalizarReserva({
      reservaId: 10,
      tokensEntrada: 1000,
      tokensSaida: 500,
      modelo: "gpt-5.4-mini",
    }),
    /Reserva não encontrada ou já finalizada/i,
  );

  assert.ok(mock.chamadas.some((c) => c.sql === "ROLLBACK"));
});

test("deve desativar a IA quando o saldo atingir o limite", async () => {
  const { servico, mock } = prepararServico({
    configuracao: {
      id: 1,
      ativa: true,
      orcamento_inicial: 1,
      limite_alerta: 0.5,
    },
  });

  await servico.finalizarReserva({
    reservaId: 10,
    tokensEntrada: 800000,
    tokensSaida: 0,
    modelo: "gpt-5.4-mini",
  });

  assert.ok(
    mock.chamadas.some(
      (c) =>
        c.sql.includes("UPDATE configuracoes_ia") &&
        c.sql.includes("ativa = FALSE"),
    ),
  );

  assert.ok(mock.chamadas.some((c) => c.sql === "COMMIT"));
});

test("deve rejeitar custo comprometido negativo", async () => {
  const { servico } = prepararServico({
    custoComprometido: -1,
  });

  await assert.rejects(
    servico.finalizarReserva({
      reservaId: 10,
      tokensEntrada: 1000,
      tokensSaida: 500,
      modelo: "gpt-5.4-mini",
    }),
    /Configuração financeira inválida/i,
  );
});

test("não deve cancelar reserva sem confirmação de ausência de cobrança", async () => {
  const { servico, mock } = prepararServico();

  await assert.rejects(
    servico.cancelarReserva({
      reservaId: 10,
      confirmadoSemCobranca: false,
      motivo: "Teste",
    }),
    /confirmar que não houve cobrança/i,
  );

  assert.equal(mock.chamadas.length, 0);
});

test("deve cancelar reserva com confirmação e motivo válido", async () => {
  const mock = criarMockBanco({
    responder: async ({ sql }) => {
      if (sql.includes("FROM configuracoes_ia")) {
        return { rows: [{ id: 1 }] };
      }

      if (
        sql.includes("FROM consumo_ia") &&
        sql.includes("status = 'Reservada'")
      ) {
        return { rows: [{ id: 10 }] };
      }

      if (sql.includes("UPDATE consumo_ia")) {
        return {
          rows: [{ id: 10, status: "Cancelada", custo_usd: 0 }],
        };
      }

      return { rows: [] };
    },
  });

  const servico = carregarControleIA(mock.pool);

  const resultado = await servico.cancelarReserva({
    reservaId: 10,
    confirmadoSemCobranca: true,
    motivo: "Teste simulado sem cobrança",
  });

  assert.equal(resultado.status, "Cancelada");
  assert.equal(resultado.custo_usd, 0);

  const update = mock.chamadas.find((c) => c.sql.includes("UPDATE consumo_ia"));

  assert.deepEqual(update.parametros, ["Teste simulado sem cobrança", 10]);

  assert.ok(mock.chamadas.some((c) => c.sql === "COMMIT"));
});


test("deve executar ROLLBACK se a finalização não conseguir atualizar a reserva", async () => {
  const { servico, mock } = prepararServico({
    resultadoUpdate: false,
  });

  await assert.rejects(
    servico.finalizarReserva({
      reservaId: 10,
      tokensEntrada: 1000,
      tokensSaida: 500,
      modelo: "gpt-5.4-mini",
    }),
    /Não foi possível finalizar a reserva/i
  );

  assert.ok(mock.chamadas.some((c) => c.sql === "ROLLBACK"));
  assert.ok(mock.chamadas.some((c) => c.sql === "RELEASE"));
});

test("deve executar ROLLBACK se o cancelamento não conseguir atualizar a reserva", async () => {
  const mock = criarMockBanco({
    responder: async ({ sql }) => {
      if (sql.includes("FROM configuracoes_ia")) {
        return { rows: [{ id: 1 }] };
      }

      if (
        sql.includes("FROM consumo_ia") &&
        sql.includes("status = 'Reservada'")
      ) {
        return { rows: [{ id: 10 }] };
      }

      if (sql.includes("UPDATE consumo_ia")) {
        return { rows: [] };
      }

      return { rows: [] };
    },
  });

  const servico = carregarControleIA(mock.pool);

  await assert.rejects(
    servico.cancelarReserva({
      reservaId: 10,
      confirmadoSemCobranca: true,
      motivo: "Teste de falha",
    }),
    /Não foi possível cancelar a reserva/i
  );

  assert.ok(mock.chamadas.some((c) => c.sql === "ROLLBACK"));
  assert.ok(mock.chamadas.some((c) => c.sql === "RELEASE"));
});

test("deve rejeitar cancelamento de reserva inexistente", async () => {
  const mock = criarMockBanco({
    responder: async ({ sql }) => {
      if (sql.includes("FROM configuracoes_ia")) {
        return { rows: [{ id: 1 }] };
      }

      if (
        sql.includes("FROM consumo_ia") &&
        sql.includes("status = 'Reservada'")
      ) {
        return { rows: [] };
      }

      return { rows: [] };
    },
  });

  const servico = carregarControleIA(mock.pool);

  await assert.rejects(
    servico.cancelarReserva({
      reservaId: 10,
      confirmadoSemCobranca: true,
      motivo: "Teste",
    }),
    /Reserva não encontrada ou já finalizada/i
  );

  assert.ok(mock.chamadas.some((c) => c.sql === "ROLLBACK"));
  assert.ok(mock.chamadas.some((c) => c.sql === "RELEASE"));
});

test("deve rejeitar cancelamento se a configuração não existir", async () => {
  const mock = criarMockBanco({
    responder: async () => ({ rows: [] }),
  });

  const servico = carregarControleIA(mock.pool);

  await assert.rejects(
    servico.cancelarReserva({
      reservaId: 10,
      confirmadoSemCobranca: true,
      motivo: "Teste",
    }),
    /Configuração da IA não encontrada/i
  );

  assert.ok(mock.chamadas.some((c) => c.sql === "ROLLBACK"));
  assert.ok(mock.chamadas.some((c) => c.sql === "RELEASE"));
});

test("deve rejeitar motivo de cancelamento vazio ou acima de 500 caracteres", async () => {
  const { servico, mock } = prepararServico();

  await assert.rejects(
    servico.cancelarReserva({
      reservaId: 10,
      confirmadoSemCobranca: true,
      motivo: "   ",
    }),
    /Informe um motivo válido/i
  );

  await assert.rejects(
    servico.cancelarReserva({
      reservaId: 10,
      confirmadoSemCobranca: true,
      motivo: "A".repeat(501),
    }),
    /Informe um motivo válido/i
  );

  assert.equal(mock.chamadas.length, 0);
});

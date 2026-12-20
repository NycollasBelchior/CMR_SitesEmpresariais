const { test } = require("node:test");
const assert = require("node:assert/strict");

const { criarMockBanco } = require("./helpers/mockBanco");
const { carregarControleIA } = require("./helpers/carregarControleIA");

function prepararServico(configuracao, custoTotal = 0) {
  const mock = criarMockBanco({
    responder: async ({ sql, parametros }) => {
      if (sql.includes("SELECT *") && sql.includes("configuracoes_ia")) {
        return { rows: [configuracao] };
      }

      if (sql.includes("SUM(custo_usd)")) {
        return { rows: [{ custo_total: custoTotal }] };
      }

      if (sql.includes("INSERT INTO consumo_ia")) {
        return { rows: [{ id: 999 }] };
      }

      return { rows: [] };
    },
  });

  const servico = carregarControleIA(mock.pool);

  return { servico, mock };
}

test("deve bloquear reserva quando a IA estiver desativada", async () => {
  const { servico, mock } = prepararServico({
    ativa: false,
    orcamento_inicial: 7,
    limite_alerta: 1,
  });

  await assert.rejects(
    servico.reservarOrcamento({
      sugestaoId: null,
      modelo: "gpt-5.4-mini",
      tipoAnalise: "individual",
    }),
    /IA está desativada/i,
  );

  assert.equal(
    mock.chamadas.some((c) => c.sql === "ROLLBACK"),
    true,
  );

  assert.equal(
    mock.chamadas.some((c) => c.sql === "COMMIT"),
    false,
  );
});

test("deve bloquear reserva quando o saldo atingir o limite", async () => {
  const { servico, mock } = prepararServico(
    {
      ativa: true,
      orcamento_inicial: 7,
      limite_alerta: 1,
    },
    6,
  );

  await assert.rejects(
    servico.reservarOrcamento({
      sugestaoId: null,
      modelo: "gpt-5.4-mini",
      tipoAnalise: "individual",
    }),
    /saldo atingiu o limite/i,
  );

  assert.equal(
    mock.chamadas.some((c) => c.sql === "ROLLBACK"),
    true,
  );

  assert.equal(
    mock.chamadas.some((c) => c.sql.includes("INSERT INTO consumo_ia")),
    false,
  );
});

test("deve bloquear reserva que ultrapassaria o limite de segurança", async () => {
  const { servico, mock } = prepararServico(
    {
      ativa: true,
      orcamento_inicial: 7,
      limite_alerta: 1,
    },
    5.97,
  );

  await assert.rejects(
    servico.reservarOrcamento({
      sugestaoId: null,
      modelo: "gpt-5.4-mini",
      tipoAnalise: "individual",
    }),
    /ultrapassaria o limite/i,
  );

  assert.equal(
    mock.chamadas.some((c) => c.sql.includes("INSERT INTO consumo_ia")),
    false,
  );
});

test("deve criar reserva quando houver saldo suficiente", async () => {
  const { servico, mock } = prepararServico({
    ativa: true,
    orcamento_inicial: 7,
    limite_alerta: 1,
  });

  const reservaId = await servico.reservarOrcamento({
    sugestaoId: 25,
    modelo: "gpt-5.4-mini",
    tipoAnalise: "individual",
  });

  assert.equal(reservaId, 999);

  const insercao = mock.chamadas.find((c) =>
    c.sql.includes("INSERT INTO consumo_ia"),
  );

  assert.ok(insercao);
  assert.equal(insercao.parametros[0], 25);
  assert.equal(insercao.parametros[1], "gpt-5.4-mini");
  assert.ok(Math.abs(insercao.parametros[2] - 0.042) < 0.000000001);
  assert.equal(insercao.parametros[3], "individual");

  assert.equal(
    mock.chamadas.some((c) => c.sql === "COMMIT"),
    true,
  );

  assert.equal(
    mock.chamadas.some((c) => c.sql === "ROLLBACK"),
    false,
  );
});

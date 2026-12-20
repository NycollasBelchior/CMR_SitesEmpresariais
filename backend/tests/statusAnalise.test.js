
const { test } = require("node:test");
const assert = require("node:assert/strict");

const { criarMockBanco } = require("./helpers/mockBanco");
const { carregarControleIA } = require("./helpers/carregarControleIA");

function prepararServico({ resultadoUpdate = true } = {}) {
  const mock = criarMockBanco({
    responder: async ({ sql, parametros }) => {
      if (sql.includes("UPDATE consumo_ia")) {
        return {
          rows: resultadoUpdate
            ? [{
                id: parametros[1],
                status: "Concluida",
                status_analise: parametros[0],
              }]
            : [],
        };
      }

      return { rows: [] };
    },
  });

  const servico = carregarControleIA(mock.pool);

  return { servico, mock };
}

// 1. Atualizar análise concluída
test("deve registrar análise operacional concluída", async () => {
  const { servico, mock } = prepararServico();

  const resultado = await servico.atualizarStatusAnalise({
    reservaId: 10,
    statusAnalise: "Concluida",
  });

  assert.equal(resultado.id, 10);
  assert.equal(resultado.status_analise, "Concluida");
  assert.deepEqual(
    mock.chamadas[0].parametros,
    ["Concluida", 10]
  );
});

// 2. Registrar falha operacional
test("deve registrar falha na análise", async () => {
  const { servico, mock } = prepararServico();

  const resultado = await servico.atualizarStatusAnalise({
    reservaId: 20,
    statusAnalise: "Falha",
  });

  assert.equal(resultado.status_analise, "Falha");
  assert.deepEqual(
    mock.chamadas[0].parametros,
    ["Falha", 20]
  );
});

// 3. Rejeitar ID negativo
test("deve rejeitar ID de reserva negativo", async () => {
  const { servico, mock } = prepararServico();

  await assert.rejects(
    servico.atualizarStatusAnalise({
      reservaId: -1,
      statusAnalise: "Concluida",
    }),
    /ID da reserva inválido/i
  );

  assert.equal(mock.chamadas.length, 0);
});

// 4. Rejeitar ID não inteiro
test("deve rejeitar ID de reserva não inteiro", async () => {
  const { servico, mock } = prepararServico();

  await assert.rejects(
    servico.atualizarStatusAnalise({
      reservaId: 1.5,
      statusAnalise: "Concluida",
    }),
    /ID da reserva inválido/i
  );

  assert.equal(mock.chamadas.length, 0);
});

// 5. Rejeitar ID acima do limite do PostgreSQL INTEGER
test("deve rejeitar ID acima do limite permitido", async () => {
  const { servico, mock } = prepararServico();

  await assert.rejects(
    servico.atualizarStatusAnalise({
      reservaId: 2147483648,
      statusAnalise: "Concluida",
    }),
    /ID da reserva inválido/i
  );

  assert.equal(mock.chamadas.length, 0);
});

// 6. Rejeitar status operacional inválido
test("deve rejeitar status operacional inválido", async () => {
  const { servico, mock } = prepararServico();

  await assert.rejects(
    servico.atualizarStatusAnalise({
      reservaId: 10,
      statusAnalise: "Pendente",
    }),
    /Status da análise inválido/i
  );

  assert.equal(mock.chamadas.length, 0);
});

// 7. Rejeitar status vazio
test("deve rejeitar status operacional vazio", async () => {
  const { servico, mock } = prepararServico();

  await assert.rejects(
    servico.atualizarStatusAnalise({
      reservaId: 10,
      statusAnalise: "",
    }),
    /Status da análise inválido/i
  );

  assert.equal(mock.chamadas.length, 0);
});

// 8. Rejeitar atualização de reserva inexistente ou incompatível
test("deve rejeitar atualização quando nenhuma reserva for encontrada", async () => {
  const { servico, mock } = prepararServico({
    resultadoUpdate: false,
  });

  await assert.rejects(
    servico.atualizarStatusAnalise({
      reservaId: 999,
      statusAnalise: "Concluida",
    }),
    /Não foi possível atualizar o status operacional/i
  );

  assert.ok(mock.chamadas.length > 0);
});

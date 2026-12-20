
const { test } = require("node:test");
const assert = require("node:assert/strict");

require("dotenv").config();

const { calcularCusto } = require("../src/services/controleIAService");

test("calcularCusto deve calcular corretamente o custo dos tokens", () => {
  const custo = calcularCusto(1000000, 1000000);

  assert.equal(custo, 5.25);
});

test("calcularCusto deve aceitar zero tokens", () => {
  const custo = calcularCusto(0, 0);

  assert.equal(custo, 0);
});

test("calcularCusto deve rejeitar tokens negativos", () => {
  assert.throws(() => calcularCusto(-1, 100), /inválida/i);
});

test("calcularCusto deve rejeitar valores não inteiros", () => {
  assert.throws(() => calcularCusto(10.5, 100), /inválida/i);
});


const { reservarOrcamento } = require("../src/services/controleIAService");

test("reserva deve rejeitar ID de sugestão negativo", async () => {
  await assert.rejects(
    reservarOrcamento({
      sugestaoId: -1,
      modelo: "gpt-5.4-mini",
      tipoAnalise: "individual",
    }),
    /ID da sugestão inválido/i
  );
});

test("reserva deve rejeitar ID de sugestão não inteiro", async () => {
  await assert.rejects(
    reservarOrcamento({
      sugestaoId: 1.5,
      modelo: "gpt-5.4-mini",
      tipoAnalise: "individual",
    }),
    /ID da sugestão inválido/i
  );
});

test("reserva deve rejeitar modelo vazio", async () => {
  await assert.rejects(
    reservarOrcamento({
      sugestaoId: null,
      modelo: "   ",
      tipoAnalise: "individual",
    }),
    /Modelo inválido/i
  );
});

test("reserva deve rejeitar modelo acima de 100 caracteres", async () => {
  await assert.rejects(
    reservarOrcamento({
      sugestaoId: null,
      modelo: "A".repeat(101),
      tipoAnalise: "individual",
    }),
    /Modelo inválido/i
  );
});

test("reserva deve rejeitar tipo de análise vazio", async () => {
  await assert.rejects(
    reservarOrcamento({
      sugestaoId: null,
      modelo: "gpt-5.4-mini",
      tipoAnalise: "   ",
    }),
    /Tipo de análise inválido/i
  );
});

test("reserva deve rejeitar tipo de análise acima de 30 caracteres", async () => {
  await assert.rejects(
    reservarOrcamento({
      sugestaoId: null,
      modelo: "gpt-5.4-mini",
      tipoAnalise: "A".repeat(31),
    }),
    /Tipo de análise inválido/i
  );
});

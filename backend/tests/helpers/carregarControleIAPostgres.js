
const Module = require("node:module");
const caminhoBanco = require.resolve("../../src/database/banco");
const caminhoServico = require.resolve("../../src/services/controleIAService");

function carregarControleIAPostgres(poolTeste) {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Ambiente de teste obrigatório.");
  }

  const carregarOriginal = Module._load;

  Module._load = function (request, parent, isMain) {
    if (
      request === "../database/banco" &&
      parent?.filename === caminhoServico
    ) {
      return poolTeste;
    }

    return carregarOriginal.call(this, request, parent, isMain);
  };

  try {
    delete require.cache[caminhoServico];
    return require(caminhoServico);
  } finally {
    Module._load = carregarOriginal;
  }
}

module.exports = { carregarControleIAPostgres };

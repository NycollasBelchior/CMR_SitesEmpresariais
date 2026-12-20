
const Module = require("node:module");
const caminhoBanco = require.resolve("../../src/database/banco");

function carregarControleIA(mockPool) {
  const originalLoad = Module._load;

  delete require.cache[
    require.resolve("../../src/services/controleIAService")
  ];

  Module._load = function (request, parent, isMain) {
    if (
      parent &&
      parent.filename ===
        require.resolve("../../src/services/controleIAService") &&
      request === "../database/banco"
    ) {
      return mockPool;
    }

    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    return require("../../src/services/controleIAService");
  } finally {
    Module._load = originalLoad;
  }
}

module.exports = { carregarControleIA };

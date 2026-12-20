
function criarMockBanco({ responder } = {}) {
  const chamadas = [];

  async function executar(origem, sql, parametros = []) {
    const chamada = {
      origem,
      sql: sql.trim(),
      parametros,
    };

    chamadas.push(chamada);

    if (responder) {
      return await responder(chamada, chamadas.length);
    }

    return { rows: [] };
  }

  const client = {
    query: (sql, parametros = []) =>
      executar("client", sql, parametros),

    release: () => {
      chamadas.push({ origem: "client", sql: "RELEASE" });
    },
  };

  const pool = {
    connect: async () => client,

    query: (sql, parametros = []) =>
      executar("pool", sql, parametros),
  };

  return {
    pool,
    client,
    chamadas,
  };
}

module.exports = { criarMockBanco };

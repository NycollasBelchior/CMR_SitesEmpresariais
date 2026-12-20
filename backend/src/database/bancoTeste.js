
const { Pool } = require("pg");

if (process.env.NODE_ENV !== "test") {
  throw new Error(
    "Conexão de teste bloqueada: NODE_ENV precisa ser test."
  );
}

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: "crm_nyck_test",
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

if (pool.options.database !== "crm_nyck_test") {
  throw new Error("Banco de dados de teste inválido.");
}

module.exports = pool;

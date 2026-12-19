-- Execute conectado ao banco crm_nyck.
CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  empresa VARCHAR(150) NOT NULL,
  telefone VARCHAR(30),
  email VARCHAR(150),
  cidade VARCHAR(100),
  site VARCHAR(255),
  status VARCHAR(30) DEFAULT 'Novo',
  observacoes TEXT,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

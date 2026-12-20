-- Execute conectado ao banco crm_nyck.
CREATE TABLE
  IF NOT EXISTS clientes (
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

-- CONFIGURAÇÕES DA INTELIGÊNCIA ARTIFICIAL
CREATE TABLE
  IF NOT EXISTS configuracoes_ia (
    id SERIAL PRIMARY KEY,
    ativa BOOLEAN NOT NULL DEFAULT FALSE,
    orcamento_inicial NUMERIC(10, 4) NOT NULL DEFAULT 7.00,
    limite_alerta NUMERIC(10, 4) NOT NULL DEFAULT 1.00,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

-- HISTÓRICO DE CONSUMO DA OPENAI
CREATE TABLE
  IF NOT EXISTS consumo_ia (
    id SERIAL PRIMARY KEY,
    sugestao_id INTEGER,
    modelo VARCHAR(100) NOT NULL,
    tokens_entrada INTEGER NOT NULL DEFAULT 0,
    tokens_saida INTEGER NOT NULL DEFAULT 0,
    custo_usd NUMERIC(12, 8) NOT NULL DEFAULT 0,
    tipo_analise VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Concluida',
    status_analise VARCHAR(20),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    motivo_cancelamento TEXT
  );

  -- GARANTIR COMPATIBILIDADE COM BANCOS EXISTENTES
ALTER TABLE consumo_ia
ADD COLUMN IF NOT EXISTS motivo_cancelamento TEXT;

-- CONFIGURAÇÃO INICIAL
INSERT INTO
  configuracoes_ia (id, ativa, orcamento_inicial, limite_alerta)
VALUES
  (1, FALSE, 7.00, 1.00) ON CONFLICT (id) DO NOTHING;

-- GARANTIR ID FIXO DA CONFIGURAÇÃO
SELECT
  setval (
    pg_get_serial_sequence ('configuracoes_ia', 'id'),
    GREATEST (
      (
        SELECT
          COALESCE(MAX(id), 1)
        FROM
          configuracoes_ia
      ),
      1
    )
  );
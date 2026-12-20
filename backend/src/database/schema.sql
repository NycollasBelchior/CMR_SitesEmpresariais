
BEGIN;

-- =========================================
-- 1. CLIENTES
-- =========================================

CREATE TABLE IF NOT EXISTS clientes (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    empresa VARCHAR(150) NOT NULL,
    telefone VARCHAR(30),
    email VARCHAR(150),
    cidade VARCHAR(100),
    site TEXT,,
    status VARCHAR(30) DEFAULT 'Novo',
    observacoes TEXT,
    google_id VARCHAR(255),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE clientes
ADD COLUMN IF NOT EXISTS google_id VARCHAR(255);

CREATE UNIQUE INDEX IF NOT EXISTS idx_clientes_google_id
ON clientes (google_id)
WHERE google_id IS NOT NULL;


-- =========================================
-- 2. CIDADES
-- =========================================

CREATE TABLE IF NOT EXISTS cidades (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    estado VARCHAR(2) NOT NULL DEFAULT 'SC',
    ativo BOOLEAN DEFAULT TRUE,
    CONSTRAINT uq_cidades_nome_estado UNIQUE (nome, estado)
);


-- =========================================
-- 3. NICHOS
-- =========================================

CREATE TABLE IF NOT EXISTS nichos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL UNIQUE,
    descricao TEXT,
    ativo BOOLEAN DEFAULT TRUE
);


-- =========================================
-- 4. SUGESTÕES DE EMPRESAS
-- =========================================

CREATE TABLE IF NOT EXISTS sugestoes_ia (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150),
    empresa VARCHAR(150),
    telefone VARCHAR(30),
    email VARCHAR(150),
    cidade VARCHAR(100),
    site VARCHAR(255),
    instagram VARCHAR(255),
    segmento VARCHAR(100),
    potencial VARCHAR(30) DEFAULT 'Não avaliado',
    motivo_recomendacao TEXT,
    observacoes TEXT,
    origem VARCHAR(30) DEFAULT 'Manual',
    google_id VARCHAR(255),
    nicho_id INTEGER REFERENCES nichos(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'Pendente',
    cliente_id INTEGER REFERENCES clientes(id) ON DELETE SET NULL,
    decidido_em TIMESTAMP,
    status_analise_ia VARCHAR(30),
    pontuacao_ia INTEGER,
    resumo_ia TEXT,
    oportunidades_ia JSONB,
    riscos_ia JSONB,
    recomendacao_ia TEXT,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_sugestoes_google_id
ON sugestoes_ia (google_id)
WHERE google_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_sugestoes_nicho
ON sugestoes_ia (nicho_id);

CREATE INDEX IF NOT EXISTS idx_sugestoes_status
ON sugestoes_ia (status);


-- =========================================
-- 5. HISTÓRICO DE CONTATOS
-- =========================================

CREATE TABLE IF NOT EXISTS historico_contatos (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    canal VARCHAR(50),
    descricao TEXT,
    data_contato TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_historico_cliente
ON historico_contatos (cliente_id);


-- =========================================
-- 6. TAREFAS
-- =========================================

CREATE TABLE IF NOT EXISTS tarefas (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    titulo VARCHAR(150) NOT NULL,
    descricao TEXT,
    data_vencimento DATE,
    status VARCHAR(30) DEFAULT 'Pendente'
);

CREATE INDEX IF NOT EXISTS idx_tarefas_cliente
ON tarefas (cliente_id);


-- =========================================
-- 7. CONFIGURAÇÕES DA IA
-- =========================================

CREATE TABLE IF NOT EXISTS configuracoes_ia (
    id SERIAL PRIMARY KEY,
    ativa BOOLEAN NOT NULL DEFAULT FALSE,
    orcamento_inicial NUMERIC(10, 4) NOT NULL DEFAULT 7.00,
    limite_alerta NUMERIC(10, 4) NOT NULL DEFAULT 1.00,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO configuracoes_ia (
    id,
    ativa,
    orcamento_inicial,
    limite_alerta
)
VALUES (1, FALSE, 7.00, 1.00)
ON CONFLICT (id) DO NOTHING;

SELECT setval(
    pg_get_serial_sequence('configuracoes_ia', 'id'),
    GREATEST((SELECT COALESCE(MAX(id), 1) FROM configuracoes_ia), 1)
);


-- =========================================
-- 8. CONSUMO E RESERVAS DA IA
-- =========================================

CREATE TABLE IF NOT EXISTS consumo_ia (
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

ALTER TABLE consumo_ia
ADD COLUMN IF NOT EXISTS motivo_cancelamento TEXT;

CREATE INDEX IF NOT EXISTS idx_consumo_status
ON consumo_ia (status);

CREATE INDEX IF NOT EXISTS idx_consumo_criado_em
ON consumo_ia (criado_em);


COMMIT;

-- ==========================================================================
-- ObraFácil — esquema do banco SQLite
-- Executado automaticamente ao iniciar o servidor (CREATE ... IF NOT EXISTS).
--
-- Relacionamentos:
--   categorias ─┐
--   municipios ─┼─< obras >─┬─ orcamentos          (1 para 1)  valor previsto/executado
--   responsaveis┤           ├─ cronogramas         (1 para 1)  início/previsão/conclusão
--   empresas ───┘           └─< historico_progresso (1 para N) status e progresso ao longo do tempo
--   usuarios                (quem acessa o sistema; login)
-- ==========================================================================

CREATE TABLE IF NOT EXISTS usuarios (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nome        TEXT    NOT NULL,
  email       TEXT    NOT NULL UNIQUE,
  cpf         TEXT    UNIQUE,                       -- somente dígitos
  senha_hash  TEXT    NOT NULL,                     -- bcrypt, NUNCA a senha em texto
  perfil      TEXT    NOT NULL DEFAULT 'gestor' CHECK (perfil IN ('administrador', 'gestor')),
  ativo       INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)),
  criado_em   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categorias (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  nome  TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS municipios (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  nome  TEXT NOT NULL,
  uf    TEXT NOT NULL DEFAULT 'PE',
  UNIQUE (nome, uf)
);

-- Responsáveis técnicos pelas obras (engenheiros, arquitetos...)
CREATE TABLE IF NOT EXISTS responsaveis (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  nome      TEXT NOT NULL UNIQUE,
  cargo     TEXT,
  email     TEXT,
  telefone  TEXT
);

-- Empresas contratadas
CREATE TABLE IF NOT EXISTS empresas (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  nome      TEXT NOT NULL UNIQUE,
  cnpj      TEXT UNIQUE,                            -- somente dígitos
  email     TEXT,
  telefone  TEXT
);

CREATE TABLE IF NOT EXISTS obras (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo           TEXT    NOT NULL UNIQUE,         -- ex.: OBR001 (é o id usado no front)
  nome             TEXT    NOT NULL,
  descricao        TEXT,
  categoria_id     INTEGER NOT NULL REFERENCES categorias(id),
  municipio_id     INTEGER NOT NULL REFERENCES municipios(id),
  bairro           TEXT,
  endereco         TEXT,
  orgao            TEXT,                            -- órgão/secretaria responsável
  responsavel_id   INTEGER REFERENCES responsaveis(id) ON DELETE SET NULL,
  empresa_id       INTEGER REFERENCES empresas(id)     ON DELETE SET NULL,
  status           TEXT    NOT NULL DEFAULT 'planejada'
                   CHECK (status IN ('planejada', 'andamento', 'atrasada', 'concluida')),
  progresso_fisico REAL    NOT NULL DEFAULT 0 CHECK (progresso_fisico BETWEEN 0 AND 100),
  destaque         INTEGER NOT NULL DEFAULT 0 CHECK (destaque IN (0, 1)),
  criado_em        TEXT    NOT NULL DEFAULT (datetime('now')),
  atualizado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orcamentos (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id          INTEGER NOT NULL UNIQUE REFERENCES obras(id) ON DELETE CASCADE,
  valor_previsto   REAL    NOT NULL CHECK (valor_previsto >= 0),   -- em reais
  valor_executado  REAL    NOT NULL DEFAULT 0 CHECK (valor_executado >= 0),
  atualizado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cronogramas (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id             INTEGER NOT NULL UNIQUE REFERENCES obras(id) ON DELETE CASCADE,
  data_inicio         TEXT    NOT NULL,             -- AAAA-MM-DD
  previsao_conclusao  TEXT    NOT NULL,             -- AAAA-MM-DD
  data_conclusao_real TEXT,                         -- preenchida quando a obra é concluída
  CHECK (previsao_conclusao >= data_inicio)
);

-- Cada atualização de status/progresso/valor executado gera uma linha aqui
CREATE TABLE IF NOT EXISTS historico_progresso (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id          INTEGER NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  status           TEXT    NOT NULL,
  progresso_fisico REAL    NOT NULL,
  valor_executado  REAL    NOT NULL,
  observacao       TEXT,
  usuario_id       INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  registrado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_obras_status     ON obras(status);
CREATE INDEX IF NOT EXISTS idx_obras_categoria  ON obras(categoria_id);
CREATE INDEX IF NOT EXISTS idx_obras_municipio  ON obras(municipio_id);
CREATE INDEX IF NOT EXISTS idx_historico_obra   ON historico_progresso(obra_id);

-- Visão que junta tudo e já calcula o status "atrasada":
-- obra não concluída com a previsão de conclusão vencida é considerada atrasada.
CREATE VIEW IF NOT EXISTS vw_obras AS
SELECT
  o.id, o.codigo, o.nome, o.descricao,
  c.nome  AS categoria,
  m.nome  AS municipio,
  o.bairro, o.endereco, o.orgao,
  r.nome  AS responsavel,
  e.nome  AS empresa,
  CASE WHEN o.status <> 'concluida' AND cr.previsao_conclusao < date('now', 'localtime')
       THEN 'atrasada' ELSE o.status END AS status,
  o.progresso_fisico, o.destaque,
  cr.data_inicio, cr.previsao_conclusao, cr.data_conclusao_real,
  orc.valor_previsto, orc.valor_executado
FROM obras o
JOIN categorias  c   ON c.id = o.categoria_id
JOIN municipios  m   ON m.id = o.municipio_id
JOIN cronogramas cr  ON cr.obra_id = o.id
JOIN orcamentos  orc ON orc.obra_id = o.id
LEFT JOIN responsaveis r ON r.id = o.responsavel_id
LEFT JOIN empresas     e ON e.id = o.empresa_id;

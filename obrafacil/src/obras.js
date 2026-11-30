// Rotas das obras (área do gestor — exigem login).
//   GET    /api/obras                    lista
//   GET    /api/obras/:codigo            uma obra
//   POST   /api/obras                    cadastra
//   PUT    /api/obras/:codigo            edita os dados cadastrais
//   PATCH  /api/obras/:codigo/progresso  atualiza status / progresso / valor executado
//   DELETE /api/obras/:codigo            remove (só administrador)
const express = require("express");
const db = require("./db");
const { exigeLogin, exigePerfil } = require("./auth");

const router = express.Router();
router.use(exigeLogin);

const STATUS = ["planejada", "andamento", "atrasada", "concluida"];

/* ---------- Utilitários ---------- */
const hojeISO = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD no horário local

function dataValida(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; // rejeita 2026-02-31
}

// Converte uma linha da view vw_obras para o formato JSON usado pelo front
function paraApi(r) {
  return {
    id: r.codigo,
    nome: r.nome,
    descricao: r.descricao,
    categoria: r.categoria,
    status: r.status,
    bairro: r.bairro,
    endereco: r.endereco,
    municipio: r.municipio,
    responsavel: r.responsavel,
    orgao: r.orgao,
    empresa: r.empresa,
    dataInicio: r.data_inicio,
    previsaoConclusao: r.previsao_conclusao,
    orcamento: r.valor_previsto,
    executado: r.valor_executado,
    progressoFisico: r.progresso_fisico,
    destaque: Boolean(r.destaque),
  };
}

const buscaPorCodigo = (codigo) => db.prepare("SELECT * FROM vw_obras WHERE codigo = ?").get(codigo);

function achaOuCria(tabela, nome) {
  if (!nome) return null;
  db.prepare(`INSERT OR IGNORE INTO ${tabela} (nome) VALUES (?)`).run(nome);
  return db.prepare(`SELECT id FROM ${tabela} WHERE nome = ?`).get(nome).id;
}

// Valida o corpo do cadastro/edição. Devolve { erros, dados } (erros = { campo: "mensagem" })
function validar(b = {}) {
  const txt = (v) => (typeof v === "string" ? v.trim() : "");
  const d = {
    nome: txt(b.nome), descricao: txt(b.descricao), categoria: txt(b.categoria), municipio: txt(b.municipio),
    bairro: txt(b.bairro), endereco: txt(b.endereco), orgao: txt(b.orgaoResponsavel),
    responsavel: txt(b.gestorResponsavel), empresa: txt(b.empresaContratada),
    dataInicio: b.dataInicio, previsaoConclusao: b.previsaoConclusao, orcamento: Number(b.orcamento),
  };
  const erros = {};

  if (!d.nome) erros.nome = "Informe o nome da obra.";
  else if (d.nome.length > 150) erros.nome = "O nome pode ter no máximo 150 caracteres.";

  const cat = db.prepare("SELECT id FROM categorias WHERE nome = ?").get(d.categoria);
  if (!cat) erros.categoria = "Selecione uma categoria válida.";
  const mun = db.prepare("SELECT id FROM municipios WHERE nome = ?").get(d.municipio);
  if (!mun) erros.municipio = "Selecione um município válido.";

  if (!dataValida(d.dataInicio)) erros.dataInicio = "Informe uma data de início válida.";
  if (!dataValida(d.previsaoConclusao)) erros.previsaoConclusao = "Informe uma previsão de conclusão válida.";
  else if (!erros.dataInicio && d.previsaoConclusao < d.dataInicio) erros.previsaoConclusao = "A conclusão deve ser depois da data de início.";

  if (!Number.isFinite(d.orcamento) || d.orcamento <= 0) erros.orcamento = "O orçamento deve ser maior que zero.";

  d.categoriaId = cat && cat.id;
  d.municipioId = mun && mun.id;
  return { erros, dados: d };
}

const falhaValidacao = (res, erros) => res.status(422).json({ message: "Dados inválidos.", errors: erros });

/* ---------- Rotas ---------- */
router.get("/", (req, res) => {
  res.json(db.prepare("SELECT * FROM vw_obras ORDER BY id").all().map(paraApi));
});

router.get("/:codigo", (req, res) => {
  const obra = buscaPorCodigo(req.params.codigo);
  if (!obra) return res.status(404).json({ message: "Obra não encontrada." });
  res.json(paraApi(obra));
});

router.post("/", (req, res) => {
  const { erros, dados: d } = validar(req.body);
  if (Object.keys(erros).length) return falhaValidacao(res, erros);

  const criar = db.transaction(() => {
    const proximo = db.prepare("SELECT COALESCE(MAX(id), 0) + 1 AS n FROM obras").get().n;
    const codigo = "OBR" + String(proximo).padStart(3, "0");
    const status = d.dataInicio > hojeISO() ? "planejada" : "andamento";

    const { lastInsertRowid: id } = db.prepare(`
      INSERT INTO obras (codigo, nome, descricao, categoria_id, municipio_id, bairro, endereco, orgao, responsavel_id, empresa_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(codigo, d.nome, d.descricao, d.categoriaId, d.municipioId, d.bairro, d.endereco, d.orgao,
           achaOuCria("responsaveis", d.responsavel), achaOuCria("empresas", d.empresa), status);

    db.prepare("INSERT INTO orcamentos (obra_id, valor_previsto, valor_executado) VALUES (?, ?, 0)").run(id, d.orcamento);
    db.prepare("INSERT INTO cronogramas (obra_id, data_inicio, previsao_conclusao) VALUES (?, ?, ?)").run(id, d.dataInicio, d.previsaoConclusao);
    db.prepare("INSERT INTO historico_progresso (obra_id, status, progresso_fisico, valor_executado, observacao, usuario_id) VALUES (?, ?, 0, 0, ?, ?)")
      .run(id, status, "Obra cadastrada", req.usuario.id);
    return codigo;
  });

  res.status(201).json(paraApi(buscaPorCodigo(criar())));
});

router.put("/:codigo", (req, res) => {
  const atual = db.prepare("SELECT id FROM obras WHERE codigo = ?").get(req.params.codigo);
  if (!atual) return res.status(404).json({ message: "Obra não encontrada." });

  const { erros, dados: d } = validar(req.body);
  if (Object.keys(erros).length) return falhaValidacao(res, erros);

  db.transaction(() => {
    db.prepare(`
      UPDATE obras SET nome = ?, descricao = ?, categoria_id = ?, municipio_id = ?, bairro = ?, endereco = ?, orgao = ?,
             responsavel_id = ?, empresa_id = ?, atualizado_em = datetime('now') WHERE id = ?`)
      .run(d.nome, d.descricao, d.categoriaId, d.municipioId, d.bairro, d.endereco, d.orgao,
           achaOuCria("responsaveis", d.responsavel), achaOuCria("empresas", d.empresa), atual.id);
    db.prepare("UPDATE orcamentos SET valor_previsto = ?, atualizado_em = datetime('now') WHERE obra_id = ?").run(d.orcamento, atual.id);
    db.prepare("UPDATE cronogramas SET data_inicio = ?, previsao_conclusao = ? WHERE obra_id = ?").run(d.dataInicio, d.previsaoConclusao, atual.id);
  })();

  res.json(paraApi(buscaPorCodigo(req.params.codigo)));
});

// body (todos opcionais): { status, progressoFisico, valorExecutado, observacao }
router.patch("/:codigo/progresso", (req, res) => {
  const obra = db.prepare(`
    SELECT o.id, o.status, o.progresso_fisico, orc.valor_executado
    FROM obras o JOIN orcamentos orc ON orc.obra_id = o.id WHERE o.codigo = ?`).get(req.params.codigo);
  if (!obra) return res.status(404).json({ message: "Obra não encontrada." });

  const b = req.body || {};
  const erros = {};
  let status = obra.status, progresso = obra.progresso_fisico, executado = obra.valor_executado;

  if (b.status !== undefined) {
    if (!STATUS.includes(b.status)) erros.status = "Status inválido.";
    else status = b.status;
  }
  if (b.progressoFisico !== undefined) {
    const p = Number(b.progressoFisico);
    if (!Number.isFinite(p) || p < 0 || p > 100) erros.progressoFisico = "O progresso deve estar entre 0 e 100.";
    else progresso = p;
  }
  if (b.valorExecutado !== undefined) {
    const v = Number(b.valorExecutado);
    if (!Number.isFinite(v) || v < 0) erros.valorExecutado = "Valor executado inválido.";
    else executado = v;
  }
  if (Object.keys(erros).length) return falhaValidacao(res, erros);

  // Concluir a obra fecha o progresso em 100% e registra a data real de conclusão
  const concluindo = status === "concluida";
  if (concluindo && b.progressoFisico === undefined) progresso = 100;

  db.transaction(() => {
    db.prepare("UPDATE obras SET status = ?, progresso_fisico = ?, atualizado_em = datetime('now') WHERE id = ?").run(status, progresso, obra.id);
    db.prepare("UPDATE orcamentos SET valor_executado = ?, atualizado_em = datetime('now') WHERE obra_id = ?").run(executado, obra.id);
    db.prepare("UPDATE cronogramas SET data_conclusao_real = ? WHERE obra_id = ?").run(concluindo ? hojeISO() : null, obra.id);
    db.prepare("INSERT INTO historico_progresso (obra_id, status, progresso_fisico, valor_executado, observacao, usuario_id) VALUES (?, ?, ?, ?, ?, ?)")
      .run(obra.id, status, progresso, executado, typeof b.observacao === "string" ? b.observacao.trim() : null, req.usuario.id);
  })();

  res.json(paraApi(buscaPorCodigo(req.params.codigo)));
});

router.delete("/:codigo", exigePerfil("administrador"), (req, res) => {
  const r = db.prepare("DELETE FROM obras WHERE codigo = ?").run(req.params.codigo); // orçamento, cronograma e histórico saem junto (CASCADE)
  if (!r.changes) return res.status(404).json({ message: "Obra não encontrada." });
  res.status(204).end();
});

module.exports = router;

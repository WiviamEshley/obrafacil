// Rotas PÚBLICAS (cidadão, sem login). Só devolvem campos públicos:
// NÃO incluem responsável (pessoa), endereço completo nem dados internos.
const express = require("express");
const db = require("./db");

const router = express.Router();

const paraPublico = (r) => ({
  id: r.codigo, nome: r.nome, descricao: r.descricao, categoria: r.categoria, status: r.status,
  bairro: r.bairro, municipio: r.municipio, orgao: r.orgao, empresa: r.empresa,
  dataInicio: r.data_inicio, previsaoConclusao: r.previsao_conclusao,
  orcamento: r.valor_previsto, executado: r.valor_executado,
  progressoFisico: r.progresso_fisico, destaque: Boolean(r.destaque),
});

// GET /api/public/obras
router.get("/obras", (req, res) => {
  res.json(db.prepare("SELECT * FROM vw_obras ORDER BY id").all().map(paraPublico));
});

// GET /api/public/obras/:codigo
router.get("/obras/:codigo", (req, res) => {
  const obra = db.prepare("SELECT * FROM vw_obras WHERE codigo = ?").get(req.params.codigo);
  if (!obra) return res.status(404).json({ message: "Obra não encontrada." });
  res.json(paraPublico(obra));
});

module.exports = router;

// GET /api/dashboard — números do painel, calculados direto no SQLite.
const express = require("express");
const db = require("./db");
const { exigeLogin, ROTULO } = require("./auth");

const router = express.Router();

router.get("/", exigeLogin, (req, res) => {
  const porStatus = Object.fromEntries(
    db.prepare("SELECT status, COUNT(*) AS n FROM vw_obras GROUP BY status").all().map((r) => [r.status, r.n])
  );
  const conta = (st) => porStatus[st] || 0;

  const totais = db.prepare("SELECT COALESCE(SUM(valor_previsto), 0) AS previsto, COALESCE(SUM(valor_executado), 0) AS executado FROM vw_obras").get();

  const categorias = db.prepare(`
    SELECT categoria AS nome, SUM(valor_previsto) AS previsto, SUM(valor_executado) AS executado
    FROM vw_obras GROUP BY categoria ORDER BY categoria`).all()
    .map((c) => ({ nome: c.nome, percentual: c.previsto > 0 ? Math.round((c.executado / c.previsto) * 100) : 0 }));

  // Obras que precisam de atenção: atrasadas, orçamento estourado ou prazo curto com pouco avanço
  const abertas = db.prepare(`
    SELECT codigo, nome, status, progresso_fisico, valor_previsto, valor_executado,
           CAST(julianday(previsao_conclusao) - julianday(date('now', 'localtime')) AS INTEGER) AS dias
    FROM vw_obras WHERE status <> 'concluida'`).all();

  const atencao = [];
  abertas.forEach((o) => {
    if (o.status === "atrasada" || o.dias < 0) {
      atencao.push({ id: o.codigo, nome: o.nome, tipo: "atrasada", ordem: o.dias, detalhe: `${Math.abs(o.dias)} dias de atraso` });
    } else if (o.valor_executado > o.valor_previsto) {
      atencao.push({ id: o.codigo, nome: o.nome, tipo: "risco", ordem: 1000, detalhe: "Orçamento acima de 100%" });
    } else if (o.status === "andamento" && o.dias <= 15 && o.progresso_fisico < 80) {
      atencao.push({ id: o.codigo, nome: o.nome, tipo: "risco", ordem: 1000 + o.dias, detalhe: `Prazo em ${o.dias} dias · ${Math.round(o.progresso_fisico)}% concluída` });
    }
  });
  atencao.sort((a, b) => a.ordem - b.ordem).forEach((a) => delete a.ordem);

  res.json({
    user: { name: req.usuario.nome, role: ROTULO[req.usuario.perfil] },
    kpis: { andamento: conta("andamento"), concluidas: conta("concluida"), atrasadas: conta("atrasada"), orcamentoTotal: totais.previsto },
    status: [
      { label: "Em andamento", count: conta("andamento"), color: "#2a4fd6" },
      { label: "Concluídas",   count: conta("concluida"), color: "#1fa843" },
      { label: "Atrasadas",    count: conta("atrasada"),  color: "#e03a3a" },
      { label: "Planejadas",   count: conta("planejada"), color: "#f5a83a" },
    ],
    financeiro: { orcamentoPrevisto: totais.previsto, valorExecutado: totais.executado, categorias },
    atencao: atencao.slice(0, 5),
  });
});

module.exports = router;

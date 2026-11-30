const usuarioLogado = getUser(); // gravado no login (js/api.js)

async function getObrasParaRelatorio() {
  return api("/api/obras");
}


/* ---------- Utilitários ---------- */
const $ = (id) => document.getElementById(id);

const STATUS_LABEL = { andamento: "Em andamento", atrasada: "Atrasada", concluida: "Concluída", planejada: "Planejada" };
const FMT_BRL = '"R$" #,##0.00';
const FMT_PCT = "0%";
const FMT_DATA = "dd/mm/yyyy";

const soma = (lista, campo) => lista.reduce((t, o) => t + o[campo], 0);
const frac = (parte, todo) => (todo > 0 ? parte / todo : 0); // fração (0.39 = 39%) p/ formato de %

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}
function parseData(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function diasEntre(a, b) {
  return Math.round((b - a) / 86400000);
}
function hoje() {
  const h = new Date(); h.setHours(0, 0, 0, 0);
  return h;
}

function showToast(message, isError = false) {
  const t = $("toast");
  t.textContent = message;
  t.classList.toggle("error", isError);
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3500);
}

/* ----------------------------------------------------------
   MONTAGEM DOS RELATÓRIOS
   Cada função recebe a lista de obras e devolve as ABAS do Excel:
     { nome, headers, rows, widths, formats, total? }
   - widths : largura de cada coluna
   - formats: formato de cada coluna (R$, %, data) ou null
   - total  : linha de total opcional (fica separada, fora do filtro)
   ------------------------------------------------------------------- */

function montarStatus(obras) {
  const grupos = Object.keys(STATUS_LABEL).map((st) => {
    const g = obras.filter((o) => o.status === st);
    return [STATUS_LABEL[st], g.length, soma(g, "orcamento"), soma(g, "executado"), frac(soma(g, "executado"), soma(g, "orcamento"))];
  });
  const totalOrc = soma(obras, "orcamento");
  const totalExe = soma(obras, "executado");

  return [
    {
      nome: "Resumo por status",
      headers: ["Status", "Nº de obras", "Orçamento previsto", "Valor executado", "% executado"],
      rows: grupos,
      widths: [18, 13, 20, 20, 13],
      formats: [null, "0", FMT_BRL, FMT_BRL, FMT_PCT],
      total: ["TOTAL", obras.length, totalOrc, totalExe, frac(totalExe, totalOrc)],
    },
    {
      nome: "Obras",
      headers: ["Código", "Obra", "Categoria", "Status", "Município", "Responsável", "Progresso físico", "Orçamento previsto"],
      rows: obras.map((o) => [o.id, o.nome, o.categoria, STATUS_LABEL[o.status], o.municipio, o.responsavel, o.progressoFisico / 100, o.orcamento]),
      widths: [10, 48, 16, 15, 14, 24, 16, 20],
      formats: [null, null, null, null, null, null, FMT_PCT, FMT_BRL],
    },
  ];
}

function montarFinanceiro(obras) {
  const totalOrc = soma(obras, "orcamento");
  const totalExe = soma(obras, "executado");
  return [{
    nome: "Execução financeira",
    headers: ["Código", "Obra", "Categoria", "Status", "Orçamento previsto", "Valor executado", "Saldo", "% executado", "Situação"],
    rows: obras.map((o) => [
      o.id, o.nome, o.categoria, STATUS_LABEL[o.status],
      o.orcamento, o.executado, o.orcamento - o.executado, frac(o.executado, o.orcamento),
      o.executado > o.orcamento ? "Acima do orçamento" : "Dentro do orçamento",
    ]),
    widths: [10, 48, 16, 15, 20, 20, 18, 13, 22],
    formats: [null, null, null, null, FMT_BRL, FMT_BRL, FMT_BRL, FMT_PCT, null],
    total: ["TOTAL", "", "", "", totalOrc, totalExe, totalOrc - totalExe, frac(totalExe, totalOrc), ""],
  }];
}

function montarPrazos(obras) {
  const h = hoje();
  const rows = obras.map((o) => {
    const inicio = parseData(o.dataInicio);
    const previsao = parseData(o.previsaoConclusao);
    const dias = diasEntre(h, previsao); // positivo = restantes, negativo = atraso

    let situacao, projecao = "", desvio = "";
    if (o.status === "concluida") {
      situacao = "Concluída";
    } else if (o.status === "planejada") {
      situacao = "Ainda não iniciada";
    } else {
      situacao = dias < 0 || o.status === "atrasada" ? "Atrasada" : dias <= 15 && o.progressoFisico < 80 ? "Em risco" : "No prazo";
      // Projeção simples: ritmo atual (progresso físico ÷ dias decorridos) mantido até o fim
      const decorridos = diasEntre(inicio, h);
      if (o.progressoFisico > 0 && o.progressoFisico < 100 && decorridos > 0) {
        const duracaoTotal = decorridos / (o.progressoFisico / 100);
        projecao = new Date(inicio.getTime() + duracaoTotal * 86400000);
        projecao.setHours(0, 0, 0, 0);
        desvio = diasEntre(previsao, projecao); // positivo = termina depois do previsto
      }
    }
    return [o.id, o.nome, o.responsavel, inicio, previsao, STATUS_LABEL[o.status],
            o.status === "concluida" ? "" : dias, situacao, o.progressoFisico / 100, projecao, desvio];
  });

  return [{
    nome: "Análise de prazos",
    headers: ["Código", "Obra", "Responsável", "Início", "Previsão de conclusão", "Status",
              "Dias restantes (negativo = atraso)", "Situação do prazo", "Progresso físico", "Projeção de término", "Desvio projetado (dias)"],
    rows,
    widths: [10, 48, 24, 12, 20, 15, 22, 20, 16, 20, 20],
    formats: [null, null, null, FMT_DATA, FMT_DATA, null, "0", null, FMT_PCT, FMT_DATA, "0"],
  }];
}

function montarCategoria(obras) {
  const totalOrc = soma(obras, "orcamento");
  const totalExe = soma(obras, "executado");
  const grupos = [...new Set(obras.map((o) => o.categoria))].map((cat) => {
    const g = obras.filter((o) => o.categoria === cat);
    return { cat, qtd: g.length, orc: soma(g, "orcamento"), exe: soma(g, "executado") };
  }).sort((a, b) => b.orc - a.orc);

  return [{
    nome: "Por categoria",
    headers: ["Categoria", "Nº de obras", "Orçamento previsto", "Valor executado", "% executado", "% do investimento total"],
    rows: grupos.map((g) => [g.cat, g.qtd, g.orc, g.exe, frac(g.exe, g.orc), frac(g.orc, totalOrc)]),
    widths: [20, 13, 20, 20, 13, 24],
    formats: [null, "0", FMT_BRL, FMT_BRL, FMT_PCT, FMT_PCT],
    total: ["TOTAL", obras.length, totalOrc, totalExe, frac(totalExe, totalOrc), 1],
  }];
}

const RELATORIOS = [
  { id: "status",     icon: "📊", titulo: "Relatório de Status",   desc: "Resumo por status de todas as obras cadastradas.",   montar: montarStatus },
  { id: "financeiro", icon: "💰", titulo: "Execução Financeira",   desc: "Comparativo entre orçamento previsto e executado.",  montar: montarFinanceiro },
  { id: "prazos",     icon: "📅", titulo: "Análise de Prazos",     desc: "Obras com desvio de prazo e projeções.",             montar: montarPrazos },
  { id: "categoria",  icon: "🏗️", titulo: "Por Categoria",         desc: "Distribuição de obras e investimentos por categoria.", montar: montarCategoria },
];

/* ---------- Criação do arquivo Excel ---------- */
function criarAba({ headers, rows, widths, formats, total }) {
  const linhas = [headers, ...rows];
  if (total) linhas.push([], total); // linha em branco + total (fora do filtro)

  const ws = XLSX.utils.aoa_to_sheet(linhas, { cellDates: true });
  ws["!cols"] = widths.map((wch) => ({ wch }));

  // Aplica formato (R$, %, data) a cada coluna, inclusive na linha de total
  const ultimaLinha = linhas.length - 1;
  for (let r = 1; r <= ultimaLinha; r++) {
    formats.forEach((z, c) => {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      if (z && cell && cell.t !== "s") cell.z = z;
    });
  }

  // Filtro nos cabeçalhos (só nas linhas de dados)
  if (rows.length) {
    ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: headers.length - 1 } }) };
  }
  return ws;
}

function gerarNoFront(relatorio, obras) {
  const wb = XLSX.utils.book_new();
  relatorio.montar(obras).forEach((aba) => XLSX.utils.book_append_sheet(wb, criarAba(aba), aba.nome));
  XLSX.writeFile(wb, `relatorio-${relatorio.id}-${hojeISO()}.xlsx`); // dispara o download
}

/* ---------- Botão "Gerar relatório" ---------- */
async function gerarRelatorio(relatorio, btn) {
  if (typeof XLSX === "undefined") {
    showToast("Não foi possível carregar a biblioteca do Excel. Verifique sua conexão.", true);
    return;
  }

  btn.disabled = true;
  const textoOriginal = btn.textContent;
  btn.textContent = "Gerando...";

  try {
    // Busca as obras no servidor e monta o Excel no navegador
    const obras = await getObrasParaRelatorio();
    gerarNoFront(relatorio, obras);


    showToast(`"${relatorio.titulo}" gerado! Verifique seus downloads.`);
  } catch (err) {
    console.error(err);
    showToast("Não foi possível gerar o relatório. Tente novamente.", true);
  } finally {
    btn.disabled = false;
    btn.textContent = textoOriginal;
  }
}

/* ---------- Inicialização ---------- */
function renderCards() {
  $("reports").innerHTML = RELATORIOS.map((r) => `
    <article class="card report">
      <span class="report__icon" aria-hidden="true">${r.icon}</span>
      <h2>${r.titulo}</h2>
      <p>${r.desc}</p>
      <button type="button" class="btn btn--outline" data-id="${r.id}">Gerar relatório</button>
    </article>`).join("");

  $("reports").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-id]");
    if (!btn) return;
    gerarRelatorio(RELATORIOS.find((r) => r.id === btn.dataset.id), btn);
  });
}

$("userName").textContent = usuarioLogado.name;
$("userRole").textContent = usuarioLogado.role;
renderCards();

// SAIR: apaga o token e volta ao login
$("logout").addEventListener("click", sairDoSistema);

// Sem token (não logado) -> volta ao login
requireLogin();

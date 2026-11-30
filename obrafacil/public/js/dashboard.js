async function getDashboardData() {
  return api("/api/dashboard");
}

/* ---------- Utilitários ---------- */
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const mi = (v) => "R$" + (v / 1e6).toFixed(1).replace(".", ",") + " mi";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Renderização ---------- */
function renderKpis(k) {
  const items = [
    { icon: "🔧", dot: "#1a76d8", value: k.andamento,        label: "Obras em andamento" },
    { icon: "✅", dot: "#1fa843", value: k.concluidas,       label: "Obras concluídas" },
    { icon: "⚠️", dot: "#e03a3a", value: k.atrasadas,        label: "Obras atrasadas" },
    { icon: "💰", dot: "#143a64", value: mi(k.orcamentoTotal), label: "Orçamento total" },
  ];
  $("kpis").innerHTML = items.map((i) => `
    <article class="card kpi">
      <div class="kpi__icon">${i.icon}</div>
      <span class="kpi__dot" style="background:${i.dot}"></span>
      <div class="kpi__value">${i.value}</div>
      <div class="kpi__label">${i.label}</div>
    </article>`).join("");
}

function renderStatus(status) {
  const total = status.reduce((s, i) => s + i.count, 0);
  let acc = 0;
  const stops = status.map((i) => {
    const start = (acc / total) * 100;
    acc += i.count;
    return `${i.color} ${start}% ${(acc / total) * 100}%`;
  });
  $("donut").style.background = `conic-gradient(${stops.join(", ")})`;
  $("donutTotal").textContent = total;
  $("legend").innerHTML = status.map((i) =>
    `<li><i style="background:${i.color}"></i><span>${i.label}</span><b>${i.count}</b></li>`).join("");
}

function renderFinanceiro(f) {
  const pct = Math.round((f.valorExecutado / f.orcamentoPrevisto) * 100);
  $("finBudget").textContent = brl(f.orcamentoPrevisto).replace("R$", "R$ ");
  $("finExecuted").textContent = brl(f.valorExecutado).replace("R$", "R$ ");
  $("finPercent").textContent = pct + "%";
  $("finBar").style.width = Math.min(pct, 100) + "%";
  $("bars").innerHTML = f.categorias.map((c) => `
    <div class="bar">
      <span>${c.nome}</span>
      <div class="bar__track"><div class="bar__fill ${c.percentual > 100 ? "over" : ""}" style="width:${Math.min(c.percentual, 100)}%"></div></div>
      <b>${c.percentual}%</b>
    </div>`).join("");
}

function renderAtencao(lista) {
  $("attention").innerHTML = lista.map((o) => `
    <li>
      <a href="obra-detalhes.html?id=${encodeURIComponent(o.id)}">
        <span class="tag ${o.tipo}">${o.tipo === "atrasada" ? "Atrasada" : "Atenção"}</span>
        ${esc(o.nome)}
        <small>${esc(o.detalhe)}</small>
      </a>
    </li>`).join("");
  if (!lista.length) {
    $("attention").innerHTML = `<li class="empty">Nenhuma obra precisa de atenção no momento.</li>`;
  }
}

// Busca os dados e desenha a tela. Se a API falhar, o catch no final avisa o usuário.
async function initDashboard() {
  const data = await getDashboardData();
  $("userName").textContent = data.user.name;
  $("userRole").textContent = data.user.role;
  renderKpis(data.kpis);
  renderStatus(data.status);
  renderFinanceiro(data.financeiro);
  renderAtencao(data.atencao);
}

// SAIR: apaga o token e volta ao login
$("logout").addEventListener("click", sairDoSistema);

// Sem token (não logado) -> volta ao login
requireLogin();

initDashboard().catch((err) => {
  console.error(err);
  // TODO (backend): exibir uma mensagem de erro amigável na tela
});

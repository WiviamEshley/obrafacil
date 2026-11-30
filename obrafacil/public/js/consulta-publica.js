async function getObrasPublicas() {
  return api("/api/public/obras", { auth: false });
}

/* ---------- Utilitários ---------- */
const $ = (id) => document.getElementById(id);
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const esc = (s) => String(s ?? "—").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const formatDate = (iso) => (iso ? iso.split("-").reverse().join("/") : "—");

const STATUS_LABEL = { andamento: "Em andamento", atrasada: "Atrasada", concluida: "Concluída", planejada: "Planejada" };
const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>';

let obras = [];

/* ---------- Cards ---------- */
function cardHTML(o) {
  return `
  <article class="card">
    <div class="card__top">
      <span class="tag">${esc(o.categoria)}</span>
      <span class="badge badge--${o.status}">${STATUS_LABEL[o.status]}</span>
    </div>
    <h3>${esc(o.nome)}</h3>
    <div class="card__loc">${PIN}<span>${esc(o.bairro)}, ${esc(o.municipio)}</span></div>

    <div class="progress__row"><span>Progresso</span><b>${Math.round(o.progressoFisico)}%</b></div>
    <div class="bar"><div class="fill--${o.status}" style="width:${Math.min(o.progressoFisico, 100)}%"></div></div>

    <div class="card__meta">
      <div><small>Previsão de conclusão</small><strong>${formatDate(o.previsaoConclusao)}</strong></div>
      <div><small>Orçamento</small><strong>${brl(o.orcamento)}</strong></div>
    </div>

    <button type="button" class="btn-detail" data-id="${esc(o.id)}">Ver detalhes</button>
  </article>`;
}

function destaques(lista) {
  const marcadas = lista.filter((o) => o.destaque === true);
  if (marcadas.length) return marcadas.slice(0, 3);
  return lista.filter((o) => o.status === "andamento").sort((a, b) => b.orcamento - a.orcamento).slice(0, 3);
}

/* ---------- Filtros e renderização ---------- */
function filtrar() {
  const q = norm($("q").value.trim());
  const mu = $("fMunicipio").value, st = $("fStatus").value, ca = $("fCategoria").value;

  return obras.filter((o) =>
    (!q || [o.nome, o.bairro, o.municipio, o.categoria].some((c) => norm(c).includes(q))) &&
    (!mu || o.municipio === mu) &&
    (!st || o.status === st) &&
    (!ca || o.categoria === ca)
  );
}

function render() {
  const filtrando = Boolean($("q").value.trim() || $("fMunicipio").value || $("fStatus").value || $("fCategoria").value);
  const lista = filtrar();

  // Destaques só aparecem quando não há busca/filtro ativo
  const dest = destaques(obras);
  $("destaquesBlock").hidden = filtrando || !dest.length;
  $("destaques").innerHTML = dest.map(cardHTML).join("");

  $("clearBtn").hidden = !filtrando;
  $("todasTitulo").innerHTML = filtrando
    ? `Resultados <small>(${lista.length} ${lista.length === 1 ? "obra encontrada" : "obras encontradas"})</small>`
    : "Todas as obras";

  $("todas").innerHTML = lista.length
    ? lista.map(cardHTML).join("")
    : `<p class="empty">Nenhuma obra encontrada. Tente outro termo ou limpe os filtros.</p>`;
}

function fillSelect(id, values) {
  [...new Set(values)].sort().forEach((v) => $(id).insertAdjacentHTML("beforeend", `<option value="${esc(v)}">${esc(v)}</option>`));
}

/* ---------- Detalhes (modal) ---------- */
function abrirDetalhes(id) {
  const o = obras.find((x) => x.id === id);
  if (!o) return;
  const execPct = o.orcamento > 0 ? Math.round((o.executado / o.orcamento) * 100) : 0;

  $("modal").innerHTML = `
  <div class="modal">
    <div class="modal__head">
      <div>
        <span class="tag">${esc(o.categoria)}</span>
        <h2 id="modalTitle">${esc(o.nome)}</h2>
      </div>
      <button type="button" class="modal__close" aria-label="Fechar" data-close>&times;</button>
    </div>
    <span class="badge badge--${o.status}">${STATUS_LABEL[o.status]}</span>
    <p class="modal__desc">${esc(o.descricao)}</p>

    <div class="progress__row"><span>Progresso físico</span><b>${Math.round(o.progressoFisico)}%</b></div>
    <div class="bar"><div class="fill--${o.status}" style="width:${Math.min(o.progressoFisico, 100)}%"></div></div>

    <dl>
      <div><dt>Localização</dt><dd>${esc(o.bairro)}, ${esc(o.municipio)}</dd></div>
      <div><dt>Órgão responsável</dt><dd>${esc(o.orgao)}</dd></div>
      <div><dt>Empresa contratada</dt><dd>${esc(o.empresa)}</dd></div>
      <div><dt>Início</dt><dd>${formatDate(o.dataInicio)}</dd></div>
      <div><dt>Previsão de conclusão</dt><dd>${formatDate(o.previsaoConclusao)}</dd></div>
      <div><dt>Orçamento previsto</dt><dd>${brl(o.orcamento)}</dd></div>
      <div><dt>Valor já executado</dt><dd>${brl(o.executado)} (${execPct}%)</dd></div>
    </dl>
  </div>`;
  $("modal").showModal();
}

$("modal").addEventListener("click", (e) => {
  // fecha no X ou ao clicar fora da janela
  if (e.target.closest("[data-close]") || e.target === $("modal")) $("modal").close();
});

/* ---------- Eventos ---------- */
$("searchForm").addEventListener("submit", (e) => { e.preventDefault(); render(); });
$("q").addEventListener("input", render);
["fMunicipio", "fStatus", "fCategoria"].forEach((id) => $(id).addEventListener("change", render));
$("clearBtn").addEventListener("click", () => {
  $("q").value = ""; ["fMunicipio", "fStatus", "fCategoria"].forEach((id) => ($(id).value = ""));
  render();
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-detail");
  if (btn) abrirDetalhes(btn.dataset.id);
});

// "Área do gestor": vai para o login; se já houver sessão (token), vai direto ao dashboard.
// (Hoje não há token salvo, então sempre abre o login.)
$("gestorBtn").addEventListener("click", (e) => {
  if (localStorage.getItem("token")) {
    e.preventDefault();
    window.location.href = "dashboard.html";
  }
});

/* ---------- Inicialização ---------- */
async function init() {
  obras = await getObrasPublicas();
  fillSelect("fMunicipio", obras.map((o) => o.municipio));
  fillSelect("fCategoria", obras.map((o) => o.categoria));
  render();
}

init().catch((err) => {
  console.error(err);
  $("todas").innerHTML = `<p class="empty">Não foi possível carregar as obras agora. Tente novamente em instantes.</p>`;
});

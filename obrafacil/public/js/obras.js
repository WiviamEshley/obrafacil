const usuarioLogado = getUser(); // gravado no login (js/api.js)

async function getObras() {
  return api("/api/obras");
}

/* ---------- Utilitários ---------- */
const $ = (id) => document.getElementById(id);
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const STATUS_LABEL = { andamento: "Em andamento", atrasada: "Atrasada", concluida: "Concluída", planejada: "Planejada" };

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function prazoInfo(obra) {
  if (obra.status === "concluida") return { text: "Finalizada", late: false };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [y, m, d] = obra.previsaoConclusao.split("-").map(Number);
  const diff = Math.round((new Date(y, m - 1, d) - today) / 86400000);
  return diff >= 0
    ? { text: `${diff}d restantes`, late: false }
    : { text: `${Math.abs(diff)}d atraso`, late: true };
}

/* ---------- Estado e renderização ---------- */
let obras = []; // lista completa carregada de getObras()

function fillSelect(id, values) {
  const sel = $(id);
  [...new Set(values)].sort().forEach((v) => sel.insertAdjacentHTML("beforeend", `<option value="${esc(v)}">${esc(v)}</option>`));
}

// Aplica os filtros e redesenha a tabela.
// (Com filtros no servidor, esta função chamaria getObras(filtros) em vez de
//  filtrar o array local.)
function render() {
  const q = norm($("fSearch").value.trim());
  const st = $("fStatus").value;
  const mu = $("fMunicipio").value;
  const ca = $("fCategoria").value;

  const lista = obras.filter((o) =>
    (!q || norm(o.nome).includes(q) || norm(o.id).includes(q) || norm(o.responsavel).includes(q)) &&
    (!st || o.status === st) &&
    (!mu || o.municipio === mu) &&
    (!ca || o.categoria === ca)
  );

  $("count").textContent = `${lista.length} ${lista.length === 1 ? "obra encontrada" : "obras encontradas"}`;

  if (!lista.length) {
    $("tbody").innerHTML = `<tr><td colspan="7" class="empty">Nenhuma obra encontrada. Ajuste os filtros e tente novamente.</td></tr>`;
    return;
  }

  // Cada linha da tabela. O botão "Ver detalhes" leva para obra-detalhes.html?id=<id>;
  // essa outra página deve ler o ?id= da URL e chamar GET /api/obras/:id.
  $("tbody").innerHTML = lista.map((o) => {
    const p = prazoInfo(o);
    return `
    <tr>
      <td>
        <span class="obra__name" title="${esc(o.nome)}">${esc(o.nome)}</span>
        <span class="obra__meta">${esc(o.categoria)} • ${esc(o.id)}</span>
      </td>
      <td><span class="muted">${esc(o.bairro)}</span><span class="cell-sub">${esc(o.municipio)}</span></td>
      <td class="muted">${esc(o.responsavel)}</td>
      <td><span class="money">${brl(o.orcamento)}</span><span class="cell-sub">Exec: ${brl(o.executado)}</span></td>
      <td><span class="badge badge--${o.status}">${STATUS_LABEL[o.status]}</span></td>
      <td>
        <span class="prazo__date">${formatDate(o.previsaoConclusao)}</span>
        <span class="prazo__rest ${p.late ? "late" : ""}">${p.text}</span>
      </td>
      <td><a class="btn btn--outline" href="obra-detalhes.html?id=${encodeURIComponent(o.id)}">Ver<br>detalhes</a></td>
    </tr>`;
  }).join("");
}

async function init() {
  obras = await getObras();
  $("userName").textContent = usuarioLogado.name;
  $("userRole").textContent = usuarioLogado.role;
  fillSelect("fMunicipio", obras.map((o) => o.municipio));
  fillSelect("fCategoria", obras.map((o) => o.categoria));
  ["fSearch", "fStatus", "fMunicipio", "fCategoria"].forEach((id) => $(id).addEventListener("input", render));
  render();
}

// SAIR: apaga o token e volta ao login
$("logout").addEventListener("click", sairDoSistema);

// Sem token (não logado) -> volta ao login
requireLogin();

init().catch((err) => {
  console.error(err);
  // TODO (backend): exibir uma mensagem de erro amigável na tela
});

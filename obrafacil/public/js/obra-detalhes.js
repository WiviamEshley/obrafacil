const usuarioLogado = getUser(); // gravado no login (js/api.js)

async function getObra(id) {
  try {
    return await api(`/api/obras/${encodeURIComponent(id)}`);
  } catch (err) {
    if (err.status === 404) return null; // mostra "Obra não encontrada"
    throw err;
  }
}

/* ---------- Utilitários ---------- */
const $ = (id) => document.getElementById(id);
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const esc = (s) => String(s ?? "—").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (n) => `${Math.round(n)}%`;

const STATUS_LABEL = { andamento: "Em andamento", atrasada: "Atrasada", concluida: "Concluída", planejada: "Planejada" };

function formatDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

// Dias entre hoje e a previsão de conclusão (positivo = ainda falta, negativo = atraso)
function diasParaPrazo(iso) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}

/* ---------- Renderização ---------- */
function renderNotFound() {
  $("content").innerHTML = `
    <section class="card notfound">
      <h1>Obra não encontrada</h1>
      <p>Não encontramos uma obra com esse código. Ela pode ter sido removida ou o link está incorreto.</p>
      <a href="obras.html" class="btn btn--outline">Voltar para obras</a>
    </section>`;
}

function renderObra(o) {
  document.title = `ObraFácil | ${o.nome}`;

  const progFin = o.orcamento > 0 ? (o.executado / o.orcamento) * 100 : 0;
  const saldo = o.orcamento - o.executado;

  // Card "dias": depende da situação da obra
  let diasValor, diasLabel, diasClasse;
  if (o.status === "concluida") {
    diasValor = "Finalizada"; diasLabel = "Prazo"; diasClasse = "c-green";
  } else {
    const dias = diasParaPrazo(o.previsaoConclusao);
    if (dias >= 0) { diasValor = `${dias}`;            diasLabel = "Dias restantes"; diasClasse = "c-blue"; }
    else           { diasValor = `${Math.abs(dias)} em atraso`; diasLabel = "Dias restantes"; diasClasse = "c-red"; }
  }

  $("content").innerHTML = `
  <div class="detail">
    <header class="head">
      <div>
        <h1>${esc(o.nome)}</h1>
        <p class="head__desc">${esc(o.descricao)}</p>
        <span class="badge badge--${o.status}">${STATUS_LABEL[o.status]}</span>
      </div>
      <a href="cadastrar-obra.html" class="btn btn--primary">+ Nova obra</a>
    </header>

    <section class="card section">
      <div class="section__top">
        <h2>Progresso físico da obra</h2>
        <span class="section__pct">${pct(o.progressoFisico)}</span>
      </div>
      <div class="progress"><div class="fill--${o.status}" style="width:${Math.min(o.progressoFisico, 100)}%"></div></div>

      <dl class="info">
        <div><dt>Localização</dt><dd>${esc(o.bairro)}${o.municipio ? " – " + esc(o.municipio) : ""}</dd></div>
        <div><dt>Responsável</dt><dd>${esc(o.responsavel)}</dd></div>
        <div><dt>Órgão</dt><dd>${esc(o.orgao)}</dd></div>
        <div><dt>Empresa contratada</dt><dd>${esc(o.empresa)}</dd></div>
        <div><dt>Data de início</dt><dd>${formatDate(o.dataInicio)}</dd></div>
        <div><dt>Previsão de conclusão</dt><dd>${formatDate(o.previsaoConclusao)}</dd></div>
      </dl>
    </section>

    <section class="card section">
      <h2>Resumo financeiro</h2>
      <div class="tiles">
        <div class="tile tile--budget"><small>Orçamento previsto</small><strong>${brl(o.orcamento)}</strong></div>
        <div class="tile tile--executed"><small>Valor executado</small><strong>${brl(o.executado)}</strong></div>
        <div class="tile tile--balance"><small>Saldo</small><strong>${brl(saldo)}</strong></div>
      </div>
      <div class="finance__label"><span>Execução financeira</span><span>${pct(progFin)}</span></div>
      <div class="progress"><div class="${progFin > 100 ? "fill--atrasada" : "fill--concluida"}" style="width:${Math.min(progFin, 100)}%"></div></div>
    </section>

    <section class="stats">
      <article class="card stat"><strong class="c-blue">${pct(o.progressoFisico)}</strong><span>Progresso físico</span></article>
      <article class="card stat"><strong class="c-green">${pct(progFin)}</strong><span>Progresso financeiro</span></article>
      <article class="card stat"><strong class="${diasClasse}">${diasValor}</strong><span>${diasLabel}</span></article>
    </section>

    <a href="obras.html" class="btn btn--outline back">Voltar para obras</a>
  </div>`;
}

/* ---------- Inicialização ---------- */
async function init() {
  $("userName").textContent = usuarioLogado.name;
  $("userRole").textContent = usuarioLogado.role;

  const id = new URLSearchParams(window.location.search).get("id"); // ?id=OBR004
  const obra = id ? await getObra(id) : null;

  obra ? renderObra(obra) : renderNotFound();
}

// SAIR: apaga o token e volta ao login
$("logout").addEventListener("click", sairDoSistema);

// Sem token (não logado) -> volta ao login
requireLogin();

init().catch((err) => {
  console.error(err);
  // TODO (backend): exibir uma mensagem de erro amigável na tela
});

/* ---------- Listas dos selects (vêm do banco) ---------- */
const usuarioLogado = getUser(); // gravado no login (js/api.js)
async function getCategorias() { return (await api("/api/categorias")).map((c) => c.nome); }
async function getMunicipios() { return (await api("/api/municipios")).map((m) => m.nome); }

/* ---------- Utilitários ---------- */
const $ = (id) => document.getElementById(id);
const form = $("obraForm");

function fillSelect(id, values) {
  const sel = $(id);
  values.forEach((v) => sel.insertAdjacentHTML("beforeend", `<option value="${v}">${v}</option>`));
}

// Converte "850000", "850.000" ou "850.000,50" em número (850000 / 850000.5)
function parseMoney(text) {
  const clean = text.trim().replace(/[R$\s]/g, "");
  if (!clean) return NaN;
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean.replace(/\./g, "");
  return Number(normalized);
}

// Mostra/limpa o erro embaixo de um campo (pelo atributo name)
function setError(name, message) {
  const field = form.querySelector(`[data-field="${name}"]`);
  if (!field) return;
  field.classList.toggle("has-error", Boolean(message));
  field.querySelector(".field__error").textContent = message || "";
}

function showToast(message, isError = false) {
  const t = $("toast");
  t.textContent = message;
  t.classList.toggle("error", isError);
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3500);
}

/* ---------- Leitura e validação do formulário ---------- */
// Monta o JSON que será enviado ao backend (nomes = atributo name dos campos)
function getFormData() {
  const data = Object.fromEntries(new FormData(form).entries());
  Object.keys(data).forEach((k) => { if (typeof data[k] === "string") data[k] = data[k].trim(); });
  data.orcamento = parseMoney(data.orcamento || "");
  return data;
}

function validate(data) {
  const errors = {};
  if (!data.nome) errors.nome = "Informe o nome da obra.";
  if (!data.categoria) errors.categoria = "Selecione a categoria.";
  if (!data.municipio) errors.municipio = "Selecione o município.";
  if (!data.dataInicio) errors.dataInicio = "Informe a data de início.";
  if (!data.previsaoConclusao) errors.previsaoConclusao = "Informe a previsão de conclusão.";
  if (data.dataInicio && data.previsaoConclusao && data.previsaoConclusao < data.dataInicio) {
    errors.previsaoConclusao = "A conclusão deve ser depois da data de início.";
  }
  if (Number.isNaN(data.orcamento)) errors.orcamento = "Informe o orçamento previsto.";
  else if (data.orcamento <= 0) errors.orcamento = "O orçamento deve ser maior que zero.";
  return errors;
}

// Limpa o erro do campo assim que o usuário volta a digitar
form.addEventListener("input", (e) => {
  const field = e.target.closest("[data-field]");
  if (field) setError(field.dataset.field, "");
});

/* ---------- Salvar ---------- */
async function saveObra(payload) {
  try {
    const obra = await api("/api/obras", { method: "POST", body: payload });
    return { ok: true, obra };
  } catch (err) {
    // 400/422: erros de validação do servidor, campo a campo
    if (err.status === 400 || err.status === 422) {
      return { ok: false, message: err.message, errors: (err.data && err.data.errors) || {} };
    }
    throw err; // erro de conexão ou do servidor: tratado no submit
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = getFormData();
  const errors = validate(payload);

  // limpa erros antigos e mostra os novos
  form.querySelectorAll("[data-field]").forEach((f) => setError(f.dataset.field, ""));
  Object.entries(errors).forEach(([name, msg]) => setError(name, msg));

  if (Object.keys(errors).length) {
    form.querySelector(".has-error input, .has-error select, .has-error textarea")?.focus();
    return;
  }

  const btn = $("saveBtn");
  btn.disabled = true;
  btn.textContent = "Salvando...";

  try {
    const result = await saveObra(payload);

    if (!result.ok) {
      // erros de validação vindos do backend, campo a campo
      Object.entries(result.errors || {}).forEach(([name, msg]) => setError(name, msg));
      showToast(result.message || "Não foi possível salvar a obra.", true);
      return;
    }

    showToast("Obra cadastrada com sucesso!");
    setTimeout(() => { window.location.href = "obras.html"; }, 1200);
  } catch (err) {
    console.error(err);
    showToast(err.message || "Não foi possível salvar. Tente novamente.", true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Salvar Obra";
  }
});

/* ---------- Inicialização ---------- */
async function init() {
  $("userName").textContent = usuarioLogado.name;
  $("userRole").textContent = usuarioLogado.role;
  fillSelect("categoria", await getCategorias());
  fillSelect("municipio", await getMunicipios());
}

// SAIR: apaga o token e volta ao login
$("logout").addEventListener("click", sairDoSistema);

// Sem token (não logado) -> volta ao login
requireLogin();

init();

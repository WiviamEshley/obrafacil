/* --------------------------------------------------------------------
   COMUNICAÇÃO COM A API (usado por todas as telas)
   - api(caminho, opções): faz a requisição, envia o token e trata os erros.
   - Telas do gestor chamam requireLogin() e usam o token salvo no login.
   - Telas públicas (consulta pública, login) usam { auth: false }.
  ------------------------------------------------------------------------*/

// Abrindo pelo servidor (http://localhost:3000) a API fica na mesma origem.
// Abrindo por outra porta (ex.: Live Server na 5500), aponta para o servidor na 3000.
const API_BASE = window.location.port === "3000" ? "" : "http://localhost:3000";

function getToken() { return localStorage.getItem("token"); }

// Usuário logado, guardado no login: { name, role }
function getUser() {
  try { return JSON.parse(localStorage.getItem("user")) || { name: "Gestor", role: "" }; }
  catch { return { name: "Gestor", role: "" }; }
}

function sairDoSistema() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "index.html";
}

// Sem token -> volta ao login
function requireLogin() {
  if (!getToken()) { window.location.href = "index.html"; return false; }
  return true;
}

/**
 * api("/api/obras")
 * api("/api/obras", { method: "POST", body: {...} })
 * api("/api/public/obras", { auth: false })
 * Erros: lança Error com .status (código HTTP) e .data (JSON da resposta, ex.: { errors })
 */
async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    if (!getToken()) { sairDoSistema(); throw new Error("Faça login para continuar."); }
    headers.Authorization = `Bearer ${getToken()}`;
  }

  let res;
  try {
    res = await fetch(API_BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("Sem conexão com o servidor. Verifique se ele está rodando (npm start).");
  }

  if (auth && res.status === 401) { sairDoSistema(); throw new Error("Sessão expirada. Faça login novamente."); }

  let data = null;
  try { data = await res.json(); } catch { /* resposta sem corpo (ex.: 204) */ }

  if (!res.ok) {
    const err = new Error((data && data.message) || "Erro na requisição.");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

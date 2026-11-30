const form = document.getElementById("loginForm");
const userInput = document.getElementById("user");
const passInput = document.getElementById("password");
const toggleBtn = document.getElementById("togglePassword");
const citizenBtn = document.getElementById("citizenBtn");
const forgot = document.getElementById("forgot");

// Mostrar / ocultar senha
toggleBtn.addEventListener("click", () => {
  const show = passInput.type === "password";
  passInput.type = show ? "text" : "password";
  toggleBtn.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
});

// Validação
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function isCPF(value) {
  const cpf = value.replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  for (let t = 9; t < 11; t++) {
    let sum = 0;
    for (let i = 0; i < t; i++) sum += Number(cpf[i]) * (t + 1 - i);
    const digit = ((sum * 10) % 11) % 10;
    if (digit !== Number(cpf[t])) return false;
  }
  return true;
}

function setError(input, message) {
  const field = input.closest(".field");
  field.classList.toggle("has-error", Boolean(message));
  field.querySelector(".field__error").textContent = message || "";
}

function validate() {
  let ok = true;
  const user = userInput.value.trim();

  if (!user) {
    setError(userInput, "Informe seu e-mail ou CPF.");
    ok = false;
  } else if (!isEmail(user) && !isCPF(user)) {
    setError(userInput, "E-mail ou CPF inválido.");
    ok = false;
  } else {
    setError(userInput, "");
  }

  if (!passInput.value) {
    setError(passInput, "Informe sua senha.");
    ok = false;
  } else if (passInput.value.length < 6) {
    setError(passInput, "A senha deve ter pelo menos 6 caracteres.");
    ok = false;
  } else {
    setError(passInput, "");
  }

  return ok;
}

[userInput, passInput].forEach((el) =>
  el.addEventListener("input", () => setError(el, ""))
);

// Envio
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validate()) return;

  const btn = form.querySelector(".btn--primary");
  btn.disabled = true;
  btn.textContent = "Entrando...";

  try {
    const data = await api("/api/auth/login", {
      method: "POST",
      auth: false,
      body: {
        user: userInput.value.trim(),
        password: passInput.value,
        remember: document.getElementById("remember").checked,
      },
    });

    // Guarda o token e o usuário para as outras telas usarem (js/api.js)
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    window.location.href = "dashboard.html";
  } catch (err) {
    // 401 (dados incorretos), 429 (muitas tentativas) ou falha de conexão
    setError(passInput, err.message || "Não foi possível entrar. Tente novamente.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Entrar";
  }
});

// Navegação (ajuste conforme as próximas telas)

// Acesso público: abre a consulta de obras SEM login
citizenBtn.addEventListener("click", () => {
  window.location.href = "consulta-publica.html";
  console.log("Acesso cidadão");
});

// Recuperar senha: (futuro) tela própria
forgot.addEventListener("click", (e) => {
  e.preventDefault();
  // window.location.href = "recuperar-senha.html";
  console.log("Recuperar senha");
});

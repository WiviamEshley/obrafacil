// Listas de apoio (selects dos formulários) e dados do usuário logado.
const express = require("express");
const db = require("./db");
const { exigeLogin, ROTULO } = require("./auth");

const router = express.Router();

router.get("/categorias",   exigeLogin, (req, res) => res.json(db.prepare("SELECT id, nome FROM categorias ORDER BY nome").all()));
router.get("/municipios",   exigeLogin, (req, res) => res.json(db.prepare("SELECT id, nome, uf FROM municipios ORDER BY nome").all()));
router.get("/responsaveis", exigeLogin, (req, res) => res.json(db.prepare("SELECT id, nome, cargo, email, telefone FROM responsaveis ORDER BY nome").all()));
router.get("/empresas",     exigeLogin, (req, res) => res.json(db.prepare("SELECT id, nome, cnpj, email, telefone FROM empresas ORDER BY nome").all()));

router.get("/me", exigeLogin, (req, res) => res.json({ name: req.usuario.nome, role: ROTULO[req.usuario.perfil] }));

module.exports = router;

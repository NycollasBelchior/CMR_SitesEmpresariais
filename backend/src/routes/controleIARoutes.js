
const express = require("express");
const router = express.Router();
const controller = require("../controllers/controleIAController");

router.get("/configuracao", controller.configuracao);
router.put("/estado", controller.alterarEstado);
router.get("/consumo", controller.consumo);
router.get("/reservas-pendentes", controller.reservasPendentes);
router.get("/historico", controller.historicoConsumo);

module.exports = router;
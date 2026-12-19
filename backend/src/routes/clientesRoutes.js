
const express = require('express');
const router = express.Router();

const controller = require('../controllers/clientesController');
const historicoController = require('../controllers/historicoController');

// Rotas de clientes
router.get('/', controller.listar);
router.get('/:id', controller.buscarPorId);
router.post('/', controller.criar);
router.put('/:id', controller.atualizar);
router.delete('/:id', controller.excluir);

// Rotas de histórico
router.get('/:id/historico', historicoController.listar);
router.post('/:id/historico', historicoController.criar);
router.delete('/:id/historico/:historicoId', historicoController.excluir);

module.exports = router;

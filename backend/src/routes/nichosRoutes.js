
const express = require('express');
const router = express.Router();

const nichosController = require('../controllers/nichosController');

router.get('/', nichosController.listar);
router.post('/', nichosController.criar);
router.put('/:id', nichosController.editar);
router.delete('/:id', nichosController.excluir);

module.exports = router;

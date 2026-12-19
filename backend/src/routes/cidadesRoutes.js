
const express = require('express');
const router = express.Router();

const cidadesController = require('../controllers/cidadesController');

router.get('/', cidadesController.listar);
router.post('/', cidadesController.criar);
router.put('/:id', cidadesController.editar);
router.delete('/:id', cidadesController.excluir);

module.exports = router;

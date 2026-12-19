
const express = require('express');
const router = express.Router();

const controller = require('../controllers/tarefasController');

// Listar tarefas
router.get('/', controller.listar);

// Cadastrar tarefa
router.post('/', controller.criar);

// Editar tarefa
router.put('/:id', controller.atualizar);

// Excluir tarefa
router.delete('/:id', controller.excluir);

module.exports = router;

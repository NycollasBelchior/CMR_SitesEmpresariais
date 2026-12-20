
const express = require('express');
const router = express.Router();

const controller = require('../controllers/sugestoesController');

// Listar sugestões
router.get('/', controller.listar);

// Criar sugestão
router.post('/', controller.criar);

// Aceitar sugestão
router.put('/:id/aceitar', controller.aceitar);

// Recusar sugestão
router.put('/:id/recusar', controller.recusar);

// Analisar empresas em lote com IA
router.post('/analisar-lote', controller.analisarLote);

// Analisar empresa individualmente com IA
router.post('/:id/analisar', controller.analisarIndividual);

module.exports = router;

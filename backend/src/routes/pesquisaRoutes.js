
const express = require('express');
const router = express.Router();

const sugestoesController = require('../controllers/sugestoesController');

router.post('/', sugestoesController.importarPesquisa);

module.exports = router;

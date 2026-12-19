
const { pesquisarEmpresas } = require('../services/googlePlacesService');

async function pesquisar(req, res) {
  try {
    const { consulta, cidade } = req.body;

    if (!consulta || !cidade) {
      return res.status(400).json({
        erro: 'Informe o tipo de empresa e a cidade.'
      });
    }

    const empresas = await pesquisarEmpresas(consulta, cidade);

    return res.json({
      total: empresas.length,
      empresas
    });

  } catch (erro) {
    console.error('Erro na pesquisa:', erro.message);

    return res.status(500).json({
      erro: erro.message || 'Erro ao pesquisar empresas.'
    });
  }
}

module.exports = { pesquisar };

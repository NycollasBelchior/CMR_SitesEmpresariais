
const pool = require('../database/banco');

async function listar(req, res) {
  const { id } = req.params;

  try {
    const resultado = await pool.query(
      `SELECT * FROM historico_contatos
       WHERE cliente_id = $1
       ORDER BY data_contato DESC`,
      [id]
    );

    res.json(resultado.rows);
  } catch (erro) {
    res.status(500).json({
      erro: 'Erro ao listar histórico',
      detalhe: erro.message
    });
  }
}

async function criar(req, res) {
  const { id } = req.params;
  const { canal, descricao } = req.body;

  if (!canal || !descricao) {
    return res.status(400).json({
      erro: 'Canal e descrição são obrigatórios'
    });
  }

  try {
    const cliente = await pool.query(
      'SELECT id FROM clientes WHERE id = $1',
      [id]
    );

    if (!cliente.rows.length) {
      return res.status(404).json({
        erro: 'Cliente não encontrado'
      });
    }

    const resultado = await pool.query(
      `INSERT INTO historico_contatos
       (cliente_id, canal, descricao)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [id, canal, descricao]
    );

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({
      erro: 'Erro ao registrar contato',
      detalhe: erro.message
    });
  }
}

async function excluir(req, res) {
  const { id, historicoId } = req.params;

  try {
    const resultado = await pool.query(
      `DELETE FROM historico_contatos
       WHERE id = $1 AND cliente_id = $2
       RETURNING *`,
      [historicoId, id]
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        erro: 'Registro não encontrado'
      });
    }

    res.json({ mensagem: 'Registro excluído' });
  } catch (erro) {
    res.status(500).json({
      erro: 'Erro ao excluir registro',
      detalhe: erro.message
    });
  }
}

module.exports = { listar, criar, excluir };

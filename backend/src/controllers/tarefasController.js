
const pool = require('../database/banco');

// LISTAR TODAS AS TAREFAS
async function listar(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT
        tarefas.*,
        clientes.empresa AS empresa
      FROM tarefas
      INNER JOIN clientes
        ON tarefas.cliente_id = clientes.id
      ORDER BY tarefas.data_vencimento ASC
    `);

    res.json(resultado.rows);
  } catch (erro) {
    res.status(500).json({
      erro: 'Erro ao listar tarefas',
      detalhe: erro.message
    });
  }
}

// CADASTRAR TAREFA
async function criar(req, res) {
  const {
    cliente_id,
    titulo,
    descricao,
    data_vencimento
  } = req.body;

  if (!cliente_id || !titulo || !data_vencimento) {
    return res.status(400).json({
      erro: 'Cliente, título e vencimento são obrigatórios'
    });
  }

  try {
    const resultado = await pool.query(
      `INSERT INTO tarefas
       (cliente_id, titulo, descricao, data_vencimento)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        cliente_id,
        titulo,
        descricao || '',
        data_vencimento
      ]
    );

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({
      erro: 'Erro ao criar tarefa',
      detalhe: erro.message
    });
  }
}

// EDITAR TAREFA
async function atualizar(req, res) {
  const { id } = req.params;
  const {
    titulo,
    descricao,
    data_vencimento,
    status
  } = req.body;

  try {
    const resultado = await pool.query(
      `UPDATE tarefas
       SET titulo = $1,
           descricao = $2,
           data_vencimento = $3,
           status = $4
       WHERE id = $5
       RETURNING *`,
      [titulo, descricao || '', data_vencimento, status, id]
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        erro: 'Tarefa não encontrada'
      });
    }

    res.json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({
      erro: 'Erro ao atualizar tarefa',
      detalhe: erro.message
    });
  }
}

// EXCLUIR TAREFA
async function excluir(req, res) {
  const { id } = req.params;

  try {
    const resultado = await pool.query(
      'DELETE FROM tarefas WHERE id = $1 RETURNING *',
      [id]
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        erro: 'Tarefa não encontrada'
      });
    }

    res.json({
      mensagem: 'Tarefa excluída com sucesso'
    });
  } catch (erro) {
    res.status(500).json({
      erro: 'Erro ao excluir tarefa',
      detalhe: erro.message
    });
  }
}

module.exports = {
  listar,
  criar,
  atualizar,
  excluir
};

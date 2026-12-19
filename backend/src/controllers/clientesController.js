const pool = require('../database/banco');

async function listar(req, res) {
  try {
    const resultado = await pool.query('SELECT * FROM clientes ORDER BY id DESC');
    res.json(resultado.rows);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao listar clientes', detalhe: erro.message });
  }
}

async function buscarPorId(req, res) {
  try {
    const resultado = await pool.query('SELECT * FROM clientes WHERE id = $1', [req.params.id]);
    if (!resultado.rows.length) return res.status(404).json({ erro: 'Cliente não encontrado' });
    res.json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar cliente', detalhe: erro.message });
  }
}

async function criar(req, res) {
  const { nome, empresa, telefone, email, cidade, site, status, observacoes } = req.body;
  if (!nome || !empresa) return res.status(400).json({ erro: 'Nome e empresa são obrigatórios' });
  try {
    const resultado = await pool.query(
      `INSERT INTO clientes (nome, empresa, telefone, email, cidade, site, status, observacoes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [nome, empresa, telefone, email, cidade, site, status || 'Novo', observacoes]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao criar cliente', detalhe: erro.message });
  }
}

async function atualizar(req, res) {
  const { nome, empresa, telefone, email, cidade, site, status, observacoes } = req.body;
  try {
    const resultado = await pool.query(
      `UPDATE clientes SET nome=$1, empresa=$2, telefone=$3, email=$4, cidade=$5, site=$6, status=$7, observacoes=$8
       WHERE id=$9 RETURNING *`,
      [nome, empresa, telefone, email, cidade, site, status, observacoes, req.params.id]
    );
    if (!resultado.rows.length) return res.status(404).json({ erro: 'Cliente não encontrado' });
    res.json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao atualizar cliente', detalhe: erro.message });
  }
}

async function excluir(req, res) {
  try {
    const resultado = await pool.query('DELETE FROM clientes WHERE id=$1 RETURNING *', [req.params.id]);
    if (!resultado.rows.length) return res.status(404).json({ erro: 'Cliente não encontrado' });
    res.json({ mensagem: 'Cliente excluído' });
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao excluir cliente', detalhe: erro.message });
  }
}

module.exports = { listar, buscarPorId, criar, atualizar, excluir };

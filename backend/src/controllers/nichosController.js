
const pool = require('../database/banco');

// LISTAR NICHOS
async function listar(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT *
      FROM nichos
      ORDER BY nome ASC
    `);

    res.json(resultado.rows);
  } catch (erro) {
    console.error('Erro ao listar nichos:', erro);
    res.status(500).json({ erro: 'Erro ao buscar nichos' });
  }
}

// CADASTRAR NICHO
async function criar(req, res) {
  const { nome, descricao } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({
      erro: 'O nome do nicho é obrigatório'
    });
  }

  try {
    const resultado = await pool.query(`
      INSERT INTO nichos (nome, descricao)
      VALUES ($1, $2)
      RETURNING *
    `, [nome.trim(), descricao || null]);

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao criar nicho:', erro);

    if (erro.code === '23505') {
      return res.status(409).json({
        erro: 'Esse nicho já está cadastrado'
      });
    }

    res.status(500).json({ erro: 'Erro ao cadastrar nicho' });
  }
}

// EDITAR NICHO
async function editar(req, res) {
  const { id } = req.params;
  const { nome, descricao, ativo } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({
      erro: 'O nome do nicho é obrigatório'
    });
  }

  try {
    const resultado = await pool.query(`
      UPDATE nichos
      SET nome = $1,
          descricao = $2,
          ativo = COALESCE($3, ativo)
      WHERE id = $4
      RETURNING *
    `, [nome.trim(), descricao || null, ativo ?? null, id]);

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: 'Nicho não encontrado'
      });
    }

    res.json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao editar nicho:', erro);

    if (erro.code === '23505') {
      return res.status(409).json({
        erro: 'Já existe um nicho com esse nome'
      });
    }

    res.status(500).json({ erro: 'Erro ao editar nicho' });
  }
}

// EXCLUIR NICHO
async function excluir(req, res) {
  const { id } = req.params;

  try {
    const resultado = await pool.query(`
      DELETE FROM nichos
      WHERE id = $1
      RETURNING *
    `, [id]);

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: 'Nicho não encontrado'
      });
    }

    res.json({
      mensagem: 'Nicho excluído com sucesso',
      nicho: resultado.rows[0]
    });
  } catch (erro) {
    console.error('Erro ao excluir nicho:', erro);
    res.status(500).json({ erro: 'Erro ao excluir nicho' });
  }
}

module.exports = {
  listar,
  criar,
  editar,
  excluir
};

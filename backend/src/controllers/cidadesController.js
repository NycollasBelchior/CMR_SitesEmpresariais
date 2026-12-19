
const pool = require('../database/banco');

// LISTAR CIDADES
async function listar(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT *
      FROM cidades
      ORDER BY nome ASC
    `);

    res.json(resultado.rows);
  } catch (erro) {
    console.error('Erro ao listar cidades:', erro);
    res.status(500).json({ erro: 'Erro ao buscar cidades' });
  }
}

// CADASTRAR CIDADE
async function criar(req, res) {
  const { nome, estado } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({
      erro: 'O nome da cidade é obrigatório'
    });
  }

  try {
    const resultado = await pool.query(`
      INSERT INTO cidades (nome, estado)
      VALUES ($1, $2)
      RETURNING *
    `, [nome.trim(), (estado || 'SC').toUpperCase()]);

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao criar cidade:', erro);

    if (erro.code === '23505') {
      return res.status(409).json({
        erro: 'Essa cidade já está cadastrada nesse estado'
      });
    }

    res.status(500).json({ erro: 'Erro ao cadastrar cidade' });
  }
}

// EDITAR CIDADE
async function editar(req, res) {
  const { id } = req.params;
  const { nome, estado, ativo } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({
      erro: 'O nome da cidade é obrigatório'
    });
  }

  try {
    const resultado = await pool.query(`
      UPDATE cidades
      SET nome = $1,
          estado = $2,
          ativo = COALESCE($3, ativo)
      WHERE id = $4
      RETURNING *
    `, [
      nome.trim(),
      (estado || 'SC').toUpperCase(),
      ativo ?? null,
      id
    ]);

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: 'Cidade não encontrada'
      });
    }

    res.json(resultado.rows[0]);
  } catch (erro) {
    console.error('Erro ao editar cidade:', erro);

    if (erro.code === '23505') {
      return res.status(409).json({
        erro: 'Essa cidade já está cadastrada nesse estado'
      });
    }

    res.status(500).json({ erro: 'Erro ao editar cidade' });
  }
}

// EXCLUIR CIDADE
async function excluir(req, res) {
  const { id } = req.params;

  try {
    const resultado = await pool.query(`
      DELETE FROM cidades
      WHERE id = $1
      RETURNING *
    `, [id]);

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: 'Cidade não encontrada'
      });
    }

    res.json({
      mensagem: 'Cidade excluída com sucesso',
      cidade: resultado.rows[0]
    });
  } catch (erro) {
    console.error('Erro ao excluir cidade:', erro);
    res.status(500).json({ erro: 'Erro ao excluir cidade' });
  }
}

module.exports = {
  listar,
  criar,
  editar,
  excluir
};

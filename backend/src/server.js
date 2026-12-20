
require('dotenv').config();

const express = require('express');
const cors = require('cors');

const clientesRoutes = require('./routes/clientesRoutes');
const tarefasRoutes = require('./routes/tarefasRoutes');
const sugestoesRoutes = require('./routes/sugestoesRoutes');
const controleIARoutes = require('./routes/controleIARoutes');
const pesquisaRoutes = require('./routes/pesquisaRoutes');
const nichosRoutes = require('./routes/nichosRoutes');
const cidadesRoutes = require('./routes/cidadesRoutes');


const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
    res.json({
    status: 'ok',
    message: 'CRM Nyck backend online'
});
});

app.use('/api/clientes', clientesRoutes);
app.use('/api/tarefas', tarefasRoutes);
app.use('/api/sugestoes', sugestoesRoutes);
app.use('/api/pesquisa', pesquisaRoutes);
app.use('/api/nichos', nichosRoutes);
app.use('/api/cidades', cidadesRoutes);
app.use('/api/ia', controleIARoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`CRM Nyck backend rodando em http://localhost:${PORT}`);
});

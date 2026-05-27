const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const turmasRoutes = require('./routes/turmasRoutes');
const alunosRoutes = require('./routes/alunosRoutes');
const notasRoutes = require('./routes/notasRoutes');
const disciplinasRoutes = require('./routes/disciplinasRoutes');
const { ensureSchema } = require('./utils/ensureSchema');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'API Gestão Escolar funcionando' });
});

app.use('/api/auth', authRoutes);
app.use('/api/turmas', turmasRoutes);
app.use('/api/alunos', alunosRoutes);
app.use('/api/notas', notasRoutes);
app.use('/api/disciplinas', disciplinasRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Erro interno do servidor.' });
});

ensureSchema()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Erro ao preparar o banco:', error.message);
    process.exit(1);
  });

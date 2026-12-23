const path = require('node:path');
const express = require('express');
const { pool } = require('./db');
const routes = require('./routes');

const PORT = 3000;
const app = express();

app.use(express.json());
app.use('/api', routes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status >= 400 && err.status < 500) {
    const error = err.type === 'entity.parse.failed' ? 'El JSON no es válido' : 'Petición inválida';
    return res.status(err.status).json({ error });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

async function start() {
  await pool.connect();
  app.listen(PORT, (err) => {
    if (err) throw err;
    console.log(`Kōhi escuchando en http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('No se pudo iniciar el servidor:', err.message);
  process.exit(1);
});

const express = require('express');
const bcrypt = require('bcrypt');
const { sql, pool } = require('./db');
const { signToken, requireAuth } = require('./auth');

const router = express.Router();

const BCRYPT_ROUNDS = 12;
const MAX_LENGTH = 255; // NVARCHAR(255) en la tabla
const MAX_PASSWORD_BYTES = 72; // bcrypt ignora lo que pase de aquí
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Se compara contra este hash si el email no existe, para que el tiempo de
// respuesta no revele qué emails están registrados.
const DUMMY_HASH = bcrypt.hashSync('kohi-dummy', BCRYPT_ROUNDS);

const isDuplicateKey = (err) => [2601, 2627].includes(err.number ?? err.code);

function missingFields(body, fields) {
  return fields.filter((f) => typeof body?.[f] !== 'string' || !body[f].trim());
}

router.post('/register', async (req, res) => {
  const missing = missingFields(req.body, ['name', 'email', 'password']);
  if (missing.length) {
    return res.status(400).json({ error: `Campos faltantes: ${missing.join(', ')}` });
  }

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const { password } = req.body;

  if (name.length > MAX_LENGTH || email.length > MAX_LENGTH) {
    return res.status(400).json({ error: `name y email admiten hasta ${MAX_LENGTH} caracteres` });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'El email no es válido' });
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    return res.status(400).json({ error: `El password admite hasta ${MAX_PASSWORD_BYTES} bytes` });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    // Una sola sentencia con la tabla bloqueada: dos registros simultáneos
    // no pueden recibir la misma posición.
    const result = await pool
      .request()
      .input('name', sql.NVarChar(MAX_LENGTH), name)
      .input('email', sql.NVarChar(MAX_LENGTH), email)
      .input('passwordHash', sql.NVarChar(MAX_LENGTH), passwordHash)
      .query(`
        INSERT INTO dbo.waitlist (name, email, password_hash, position)
        OUTPUT INSERTED.position
        SELECT @name, @email, @passwordHash, COALESCE(MAX(position), 0) + 1
        FROM dbo.waitlist WITH (TABLOCKX, HOLDLOCK)
      `);
    res.status(201).json({ success: true, position: result.recordset[0].position });
  } catch (err) {
    if (isDuplicateKey(err)) {
      return res.status(409).json({ error: 'El email ya está registrado' });
    }
    throw err;
  }
});

router.post('/login', async (req, res) => {
  const missing = missingFields(req.body, ['email', 'password']);
  if (missing.length) {
    return res.status(400).json({ error: `Campos faltantes: ${missing.join(', ')}` });
  }

  const result = await pool
    .request()
    .input('email', sql.NVarChar, req.body.email.trim().toLowerCase())
    .query('SELECT id, password_hash FROM dbo.waitlist WHERE email = @email');
  const user = result.recordset[0];

  const valid = await bcrypt.compare(req.body.password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }
  res.json({ token: signToken(user.id) });
});

router.get('/me', requireAuth, async (req, res) => {
  const result = await pool
    .request()
    .input('id', sql.Int, req.userId)
    .query(`
      SELECT name, email, position, (SELECT COUNT(*) FROM dbo.waitlist) AS total
      FROM dbo.waitlist WHERE id = @id
    `);
  const user = result.recordset[0];
  if (!user) {
    return res.status(401).json({ error: 'El usuario del token ya no existe' });
  }
  res.json(user);
});

module.exports = router;

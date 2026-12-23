const jwt = require('jsonwebtoken');

const { JWT_SECRET } = process.env;
if (!JWT_SECRET) {
  throw new Error('Falta JWT_SECRET. Copia .env.example a .env y define un valor.');
}

function signToken(userId) {
  return jwt.sign({}, JWT_SECRET, { subject: String(userId), expiresIn: '1h' });
}

function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('Authorization') || '').split(' ');
  if (!/^bearer$/i.test(scheme) || !token) {
    return res.status(401).json({ error: 'Token requerido' });
  }
  try {
    req.userId = Number(jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }).sub);
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
  next();
}

module.exports = { signToken, requireAuth };

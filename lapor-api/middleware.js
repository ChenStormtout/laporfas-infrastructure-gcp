const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'rahasia123';

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Token diperlukan' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Token tidak valid' });
  }
}

function dinasOnly(req, res, next) {
  if (req.user.role !== 'dinas') return res.status(403).json({ message: 'Hanya dinas' });
  next();
}

module.exports = { authMiddleware, dinasOnly };
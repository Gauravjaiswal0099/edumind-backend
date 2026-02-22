const jwt = require('jsonwebtoken');
const { db } = require('../config/db');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ error: 'Not authorized. Please log in.' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await db.execute({
      sql: 'SELECT id, name, email, role, language FROM users WHERE id = ?',
      args: [decoded.id]
    });
    if (result.rows.length === 0)
      return res.status(401).json({ error: 'User not found.' });
    req.user = result.rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token invalid or expired.' });
  }
};

module.exports = { protect };

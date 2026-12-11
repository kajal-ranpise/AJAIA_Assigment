import jwt from 'jsonwebtoken';

export const JWT_SECRET = () => process.env.JWT_SECRET || 'dev-only-secret';

export function signToken(user) {
  return jwt.sign(
    { id: String(user._id), name: user.name, email: user.email },
    JWT_SECRET(),
    { expiresIn: '7d' }
  );
}

// Verifies the bearer token only (no DB hit). req.user = { id, name, email }
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET());
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired session' });
  }
}

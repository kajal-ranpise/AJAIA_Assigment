import jwt from 'jsonwebtoken';

export const tokenFor = (id = '64b000000000000000000001', name = 'T', email = 't@example.com') =>
  jwt.sign({ id, name, email }, process.env.JWT_SECRET || 'dev-only-secret');

import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET ?? 'linkby-assessment-dev-secret-key';

export interface JwtPayload {
  userId: string;
  email: string;
}

/** Sign a token valid for 24 hours */
export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: '24h' });
}

/** Verify and decode a token; returns null on failure */
export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, SECRET) as JwtPayload;
  } catch {
    return null;
  }
}
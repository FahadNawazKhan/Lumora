import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/db';

// Custom request interface with authenticated user details
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

/**
 * Middleware to check authentication from HTTP-only cookies.
 * Extracts JWT token, verifies signature and expiration, and attaches the user details.
 */
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies?.token;

  if (!token) {
    next();
    return;
  }

  try {
    const jwtSecret = process.env.JWT_SECRET || 'lumora_development_secret_key_change_me_in_production';
    const decoded = jwt.verify(token, jwtSecret) as { id: string; email: string; name: string };
    
    // Validate that the user exists in database
    const user = await db.users.findById(decoded.id);
    if (user) {
      req.user = {
        id: user.id,
        email: user.email,
        name: user.name
      };
    }
  } catch (error) {
    // Session token expired or invalid, clear request.user state
    console.debug('Invalid JWT authentication token:', error);
  }

  next();
}

/**
 * Guard middleware requiring authentication.
 * Rejects requests with 401 Unauthorized if request.user is not set.
 */
export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized. Authentication is required to access this resource.' });
    return;
  }
  next();
}

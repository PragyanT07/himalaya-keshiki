import type { OperatorRole } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';

export const BCRYPT_COST = 12;

export interface JwtOperatorClaims {
  sub: string;
  username: string;
  email: string;
  role: OperatorRole;
}

export interface AuthenticatedRequest extends Request {
  canViewDrafts?: boolean;
  devId?: string;
  operator?: {
    id: string;
    username: string;
    email: string;
    displayName: string;
    role: OperatorRole;
  };
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET environment variable must be set (min 16 chars).');
  }
  return secret;
}

export function signOperatorToken(claims: JwtOperatorClaims): string {
  return jwt.sign(claims, getJwtSecret(), { expiresIn: '8h' });
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const token = header.slice(7).trim();
    const decoded = jwt.verify(token, getJwtSecret()) as JwtOperatorClaims & {
      scope?: string;
    };

    if (decoded.scope === 'DEV') {
      req.canViewDrafts = true;
      req.devId = decoded.sub ?? 'dev-studio';
      req.operator = {
        id: decoded.sub ?? 'dev-studio',
        username: decoded.sub ?? 'Tool',
        email: 'dev@himalayakeshiki.com',
        displayName: 'Dev Studio (Admin)',
        role: 'ADMIN',
      };
      next();
      return;
    }

    const user = await prisma.operatorUser.findUnique({
      where: { id: decoded.sub },
    });

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Operator account inactive or not found' });
      return;
    }

    req.operator = {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.operator || req.operator.role !== 'ADMIN') {
    res.status(403).json({ error: 'Administrator privileges required' });
    return;
  }
  next();
}

export function signDevToken(devId: string): string {
  return jwt.sign({ sub: devId, scope: 'DEV' }, getJwtSecret(), { expiresIn: '8h' });
}

export function requireDevAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Dev Studio authentication required' });
      return;
    }
    const token = header.slice(7).trim();
    const decoded = jwt.verify(token, getJwtSecret()) as { sub?: string; scope?: string };
    if (decoded.scope !== 'DEV') {
      res.status(403).json({ error: 'Invalid Dev Studio token scope' });
      return;
    }
    req.devId = decoded.sub ?? 'dev-studio';
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Dev Studio token' });
  }
}

export async function requireAnyOperator(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Operator or Dev Studio authentication required' });
      return;
    }

    const token = header.slice(7).trim();
    const decoded = jwt.verify(token, getJwtSecret()) as {
      sub?: string;
      scope?: string;
    };

    if (decoded.scope === 'DEV') {
      req.canViewDrafts = true;
      req.operator = {
        id: decoded.sub ?? 'dev-studio',
        username: decoded.sub ?? 'dev-studio',
        email: 'dev@himalayakeshiki.com',
        displayName: 'Dev Studio',
        role: 'ADMIN',
      };
      next();
      return;
    }

    if (!decoded.sub) {
      res.status(401).json({ error: 'Invalid session token' });
      return;
    }

    const user = await prisma.operatorUser.findUnique({
      where: { id: decoded.sub },
    });
    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Operator account inactive or not found' });
      return;
    }

    req.canViewDrafts = true;
    req.operator = {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export async function optionalOperatorOrDev(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  req.canViewDrafts = false;
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next();
      return;
    }
    const token = header.slice(7).trim();
    const decoded = jwt.verify(token, getJwtSecret()) as {
      sub?: string;
      scope?: string;
    };
    if (decoded.scope === 'DEV') {
      req.canViewDrafts = true;
      next();
      return;
    }
    if (decoded.sub) {
      const user = await prisma.operatorUser.findUnique({
        where: { id: decoded.sub },
        select: { id: true, isActive: true },
      });
      if (user?.isActive) {
        req.canViewDrafts = true;
      }
    }
  } catch {
    req.canViewDrafts = false;
  }
  next();
}

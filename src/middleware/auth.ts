import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';

export interface AppUserRecord {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  city: string;
  role: string;
  segment: string;
  avatarUrl: string;
  tierLabel: string;
  tierLevel: number;
  rescuerPoints: number;
  foodSavedKg: number;
  co2SavedKg: number;
  moneySavedEur: number;
  dietaryPrefs: string[];
  status: string;
  merchantId: number | null;
  joinedLabel: string;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: AppUserRecord;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const synced = await getOrCreateUser({
      uid: decoded.uid,
      email: decoded.email ?? `${decoded.uid}@cheapbytes.cy`,
      fullName: decoded.name,
      avatarUrl: decoded.picture,
    });
    if (synced.status === 'suspended') {
      res.status(403).json({ error: 'This account is currently suspended.' });
      return;
    }
    req.dbUser = synced as AppUserRecord;
    next();
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const requireRole = (...allowedRoles: Array<'customer' | 'merchant' | 'admin'>) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const role = req.dbUser?.role as 'customer' | 'merchant' | 'admin' | undefined;
    if (!role) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (role === 'admin' || allowedRoles.includes(role)) {
      next();
      return;
    }
    res.status(403).json({ error: 'Insufficient permissions for this action.' });
  };
};

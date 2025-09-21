import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    phone: string;
    role: 'client' | 'tailor';
    userData: any;
  };
}

// Middleware to authenticate JWT tokens
export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({ 
        error: 'Token d\'accès requis',
        code: 'NO_TOKEN'
      });
      return;
    }

    const verification = await authService.verifyToken(token);
    
    if (!verification.valid || !verification.user || !verification.payload) {
      res.status(403).json({ 
        error: 'Token invalide ou expiré',
        code: 'INVALID_TOKEN'
      });
      return;
    }

    // Add user data to request
    req.user = {
      id: verification.user.id,
      phone: verification.payload.phone,
      role: verification.payload.role,
      userData: verification.user
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(403).json({ 
      error: 'Erreur d\'authentification',
      code: 'AUTH_ERROR'
    });
  }
};

// Middleware to check user role
export const requireRole = (allowedRoles: ('client' | 'tailor')[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ 
        error: 'Authentification requise',
        code: 'NOT_AUTHENTICATED'
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ 
        error: 'Accès refusé pour ce rôle',
        code: 'INSUFFICIENT_ROLE'
      });
      return;
    }

    next();
  };
};

// Middleware for tailor-only routes
export const requireTailor = requireRole(['tailor']);

// Middleware for client-only routes
export const requireClient = requireRole(['client']);

// Optional authentication (doesn't fail if no token)
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const verification = await authService.verifyToken(token);
      
      if (verification.valid && verification.user && verification.payload) {
        req.user = {
          id: verification.user.id,
          phone: verification.payload.phone,
          role: verification.payload.role,
          userData: verification.user
        };
      }
    }

    next();
  } catch (error) {
    console.error('Optional auth error:', error);
    // Continue without authentication for optional auth
    next();
  }
};
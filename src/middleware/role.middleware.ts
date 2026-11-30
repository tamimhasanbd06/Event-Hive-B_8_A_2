import type { RequestHandler } from 'express';
import type { UserRole } from '../modules/auth/auth.types.js';
import AppError from '../utils/AppError.js';
export const authorizeRole = (role: UserRole): RequestHandler => (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    if (req.user.role !== role) return next(new AppError(403, 'Forbidden'));
    next();
};

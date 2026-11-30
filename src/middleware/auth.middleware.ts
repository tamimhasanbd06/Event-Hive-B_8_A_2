import type { RequestHandler } from 'express';
import { verifyToken } from '../utils/jwtHelpers.js';
import AppError from '../utils/AppError.js';
export const authenticate: RequestHandler = (req, _res, next) => {
    try {
        const header = req.get('Authorization')?.trim();
        if (!header) throw new Error('Missing token');
        const token = header.replace(/^Bearer\s+/i, '');
        req.user = verifyToken(token);
    } catch { return next(new AppError(401, 'Invalid or missing authentication token')); }
    next();
};

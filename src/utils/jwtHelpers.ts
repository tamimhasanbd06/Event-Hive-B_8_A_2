import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import config from '../config/index.js';
import type { UserRole } from '../modules/auth/auth.types.js';
export type Identity = { id: number; role: UserRole };
export function signToken(user: Identity): string {
    return jwt.sign({id: user.id, role: user.role}, config.jwtSecret, {
        algorithm: 'HS256', expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'] & string
    });
}
export function verifyToken(token: string): Identity {
    const data = jwt.verify(token, config.jwtSecret, {algorithms: ['HS256']});
    if (typeof data === 'string' || !Number.isInteger(data.id) || data.id <= 0 || data.id > 2147483647 || !['attendee','organizer'].includes(data.role) || typeof data.exp !== 'number') throw new Error('Invalid token');
    return {id: data.id, role: data.role};
}

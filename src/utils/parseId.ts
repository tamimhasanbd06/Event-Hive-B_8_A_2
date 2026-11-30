import AppError from './AppError.js';
export function parseId(value: unknown): number {
    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) throw new AppError(400, 'Invalid id');
    return Number(value);
}

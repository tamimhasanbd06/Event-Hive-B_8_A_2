import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import AppError from "../utils/AppError.js";

export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
    const result = schema.safeParse(body);
    if (!result.success) {
        throw new AppError(400, "Validation Error", result.error.issues.map(issue => ({
            field: issue.path.join(".") || "body",
            message: issue.message,
        })));
    }
    return result.data;
}

const validateRequest = (schema: ZodType): RequestHandler => (req, _res, next) => {
    req.body = parseBody(schema, req.body);
    next();
};
export default validateRequest;

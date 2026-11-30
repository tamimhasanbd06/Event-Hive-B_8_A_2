
import type { RequestHandler } from "express";
import AppError from "../utils/AppError.js";

const notFoundMiddleware: RequestHandler = (
    _req,
    _res,
    next
) => {
    next(new AppError(404, "Route not found"));
};

export default notFoundMiddleware;


import type { ErrorRequestHandler } from "express";
import AppError from "../utils/AppError.js";

const errorMiddleware: ErrorRequestHandler = (
    error,
    _req,
    res,
    next
) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    if (error instanceof AppError) {
        res.status(error.statusCode).json({
            success: false,
            message: error.message,
            ...(error.errors !== undefined
                ? { errors: error.errors }
                : {}),
        });

        return;
    }

    if (
        error instanceof SyntaxError &&
        "status" in error &&
        error.status === 400
    ) {
        res.status(400).json({
            success: false,
            message: "Invalid JSON request body",
        });

        return;
    }

    console.error(
        "Unexpected application error:",
        error instanceof Error ? error.message : "Unknown error"
    );

    res.status(500).json({
        success: false,
        message: "Internal Server Error",
    });
};

export default errorMiddleware;

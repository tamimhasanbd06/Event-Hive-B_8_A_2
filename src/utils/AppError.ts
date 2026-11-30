
class AppError extends Error {
    public readonly statusCode: number;

    public readonly errors:
        | { field: string; message: string }[]
        | undefined;

    constructor(
        statusCode: number,
        message: string,
        errors?: { field: string; message: string }[]
    ) {
        super(message);

        this.name = "AppError";
        this.statusCode = statusCode;
        this.errors = errors;

        Error.captureStackTrace(this, this.constructor);
    }
}

export default AppError;


import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

dotenv.config({
    path: path.join(process.cwd(), ".env"),
});

const envSchema = z.object({
    PORT: z.coerce.number()
        .int()
        .min(1)
        .max(65535)
        .default(5000),

    NODE_ENV: z.enum([
        "development",
        "production",
        "test",
    ]).default("development"),

    DATABASE_URL: z.string()
        .url("DATABASE_URL must be a valid URL")
        .refine(
            (value) =>
                value.startsWith("postgresql://") ||
                value.startsWith("postgres://"),
            "DATABASE_URL must be a PostgreSQL URL"
        ),

    JWT_SECRET: z.string()
        .min(32, "JWT_SECRET must be at least 32 characters"),

    JWT_EXPIRES_IN: z.string()
        .regex(/^[1-9]\d*(s|m|h|d)$/, "Invalid JWT expiry")
        .default("7d"),

    CORS_ORIGIN: z.string()
        .url()
        .default("http://localhost:3000"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
    console.error("Invalid environment configuration:");

    result.error.issues.forEach((issue) => {
        console.error(
            `${issue.path.join(".")}: ${issue.message}`
        );
    });

    throw new Error("Invalid environment configuration; check required environment variables.");
}

const config = {
    port: result.data.PORT,
    nodeEnv: result.data.NODE_ENV,
    connectionString: result.data.DATABASE_URL,
    jwtSecret: result.data.JWT_SECRET,
    jwtExpiresIn: result.data.JWT_EXPIRES_IN,
    corsOrigin: result.data.CORS_ORIGIN,
};

export default config;

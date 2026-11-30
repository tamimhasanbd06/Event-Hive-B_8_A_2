
import { z } from "zod";

export const signupSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Name is required")
        .max(100, "Name cannot exceed 100 characters"),

    email: z.string()
        .trim()
        .email("Invalid email address")
        .max(150, "Email is too long")
        .toLowerCase(),

    password: z.string()
        .min(8, "Password must be at least 8 characters")
        .refine(
            (value) => Buffer.byteLength(value, "utf8") <= 72,
            "Password cannot exceed 72 bytes"
        ),

    role: z.enum([
        "attendee",
        "organizer",
    ]).default("attendee"),
}).strict();

export const loginSchema = z.object({
    email: z.string().trim().email().max(150).toLowerCase(),
    password: z.string().min(1).refine(value => Buffer.byteLength(value, 'utf8') <= 72)
}).strict();

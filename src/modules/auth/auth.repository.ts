
import pool from "../../config/db.js";

import type {
    SignupInput,
    User,
    UserWithPassword,
} from "./auth.types.js";

const findByEmail = async (
    email: string
): Promise<UserWithPassword | undefined> => {
    const query = `
        SELECT
            id,
            name,
            email,
            password,
            role,
            created_at,
            updated_at
        FROM users
        WHERE email = $1
    `;

    const result = await pool.query<UserWithPassword>(
        query,
        [email]
    );

    return result.rows[0];
};

const createUser = async (
    userData: SignupInput
): Promise<User> => {
    const query = `
        INSERT INTO users (
            name,
            email,
            password,
            role
        )
        VALUES ($1, $2, $3, $4)
        RETURNING
            id,
            name,
            email,
            role,
            created_at,
            updated_at
    `;

    const values = [
        userData.name,
        userData.email,
        userData.password,
        userData.role,
    ];

    const result = await pool.query<User>(
        query,
        values
    );

    const user = result.rows[0];

    if (!user) {
        throw new Error("User creation failed");
    }

    return user;
};

export const authRepository = {
    findByEmail,
    createUser,
};

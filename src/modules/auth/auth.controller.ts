import { RequestHandler } from "express";
import { passwordHelpers } from "../../utils/passwordHelpers";
import pool from "../../config/db";

const register: RequestHandler = async (req, res, next) => {
    try {
        const { name, email, password, role } = req.body;

        const hashedPassword = await passwordHelpers.hashPassword(password);

        const query = `
            INSERT INTO users (name, email, password, role)
            VALUES ($1, $2, $3, $4)
            RETURNING id, name, email, role
        `;

        const values = [name, email, hashedPassword, role];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result.rows[0],
        });

    } catch (error) {
        next(error);
    }
};

export default register;
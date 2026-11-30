
import type { RequestHandler } from "express";

import { authService } from "./auth.service.js";

import type { SignupInput } from "./auth.types.js";

const register: RequestHandler = async (
    req,
    res
) => {
    const userData = req.body as SignupInput;

    const user = await authService.register(userData);

    res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: user,
    });
};

export default register;

export const login: RequestHandler = async (req, res) => {
    const data = await authService.login(req.body);
    res.status(200).json({success: true, message: 'Login successful', data});
};

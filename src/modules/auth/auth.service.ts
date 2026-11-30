import { signToken } from '../../utils/jwtHelpers.js';
import type { LoginInput } from './auth.types.js';


import { authRepository } from "./auth.repository.js";

import { passwordHelpers } from "../../utils/passwordHelpers.js";

import AppError from "../../utils/AppError.js";

import type {
    SignupInput,
    User,
} from "./auth.types.js";

const register = async (
    userData: SignupInput
): Promise<User> => {
    const existingUser =
        await authRepository.findByEmail(userData.email);

    if (existingUser) {
        throw new AppError(
            409,
            "Email already registered"
        );
    }

    const hashedPassword =
        await passwordHelpers.hashPassword(userData.password);

    try {
        const user = await authRepository.createUser({
            ...userData,
            password: hashedPassword,
        });

        return user;

    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "23505"
        ) {
            throw new AppError(
                409,
                "Email already registered"
            );
        }

        throw error;
    }
};

const login = async (input: LoginInput) => {
    const user = await authRepository.findByEmail(input.email);
    if (!user || !(await passwordHelpers.compareHash(input.password, user.password))) {
        throw new AppError(401, 'Invalid email or password');
    }
    const {id, name, email, role} = user;
    return {token: signToken({id, role}), user: {id, name, email, role}};
};
export const authService = { register, login };

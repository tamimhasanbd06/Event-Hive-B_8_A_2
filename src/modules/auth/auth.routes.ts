
import { Router } from "express";

import register, { login } from "./auth.controller.js";

import validateRequest from "../../middleware/validate.middleware.js";

import { signupSchema, loginSchema } from "./auth.validation.js";

const authRouter = Router();

authRouter.post(
    "/signup",
    validateRequest(signupSchema),
    register
);

authRouter.post("/login", validateRequest(loginSchema), login);
export default authRouter;

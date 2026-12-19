import express from "express";

import {
    register,
    login,
    getMe
} from "../controllers/auth.controller.js";

import validate from "../middlewares/validate.middleware.js";

import {
    registerSchema,
    loginSchema
} from "../validators/auth.validator.js";

import {
    authenticate
} from "../middlewares/auth.middleware.js";

import {
    loginLimiter,
    registerLimiter
} from "../middlewares/rateLimit.middleware.js";


const router = express.Router();


router.post(

    "/register",

    registerLimiter,

    validate(registerSchema),

    register

);


router.post(

    "/login",

    loginLimiter,

    validate(loginSchema),

    login

);


router.get(

    "/me",

    authenticate,

    getMe

);


export default router;
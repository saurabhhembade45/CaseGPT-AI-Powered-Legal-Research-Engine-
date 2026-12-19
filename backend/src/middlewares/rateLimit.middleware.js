import { rateLimit } from "express-rate-limit";

const createLimiter = (windowMs, limit, message) => {

    return rateLimit({

        windowMs,

        limit,

        standardHeaders: "draft-8",

        legacyHeaders: false,

        message: {
            success: false,
            message
        }

    });

};


// General API protection
export const generalLimiter = createLimiter(

    60 * 1000,

    100,

    "Too many requests. Please try again after a minute."

);


// Login protection
export const loginLimiter = createLimiter(

    15 * 60 * 1000,

    10,

    "Too many login attempts. Please try again later."

);


// Registration protection
export const registerLimiter = createLimiter(

    60 * 60 * 1000,

    5,

    "Too many registration attempts. Please try again later."

);
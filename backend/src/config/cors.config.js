import "dotenv/config";

import AppError from "../utils/AppError.js";

const allowedOrigins = (
    process.env.ALLOWED_ORIGINS || "http://localhost:5173"
)
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);


const corsOptions = {

    origin: (origin, callback) => {

        if (!origin || allowedOrigins.includes(origin)) {

            return callback(null, true);

        }

        return callback(
            new AppError("Origin not allowed by CORS", 403)
        );

    },

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    exposedHeaders: [
        "Content-Disposition",
        "RateLimit",
        "RateLimit-Policy",
        "Retry-After"
    ],

    maxAge: 600

};

export default corsOptions;
import prisma from "../config/db.js";
import AppError from "../utils/AppError.js";
import { verifyToken } from "../utils/jwt.js";

export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            throw new AppError("Access token is required", 401);
        }

        const token = authHeader.split(" ")[1];

        let decoded;

        try {
            decoded = verifyToken(token);
        } catch (error) {
            if (error.name === "TokenExpiredError") {
                throw new AppError("Access token has expired", 401);
            }

            throw new AppError("Invalid access token", 401);
        }

        if (typeof decoded.sub !== "string" || !decoded.sub) {
            throw new AppError("Invalid access token", 401);
        }

        const user = await prisma.user.findUnique({
            where: {
                id: decoded.sub
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                plan: true
            }
        });

        if (!user) {
            throw new AppError("User no longer exists", 401);
        }

        req.user = user;

        next();

    } catch (error) {
        next(error);
    }
};
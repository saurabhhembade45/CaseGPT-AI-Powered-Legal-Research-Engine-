import bcrypt from "bcrypt";
import prisma from "../config/db.js";
import AppError from "../utils/AppError.js";
import { generateToken } from "../utils/jwt.js";

export const registerUser = async ({ name, email, password }) => {

    const existingUser = await prisma.user.findUnique({
        where: { email }
    });

    if (existingUser) {
        throw new AppError("Email already exists", 409);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    try {
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                plan: true,
                createdAt: true
            }
        });

        return user;

    } catch (error) {
        if (error.code === "P2002") {
            throw new AppError("Email already exists", 409);
        }

        throw error;
    }
};

export const loginUser = async ({ email, password }) => {

    const user = await prisma.user.findUnique({
        where: { email }
    });

    if (!user) {
        throw new AppError("Invalid email or password", 401);
    }

    const isPasswordValid = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401);
    }

    const accessToken = generateToken(user.id);

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            plan: user.plan
        },
        accessToken
    };
};


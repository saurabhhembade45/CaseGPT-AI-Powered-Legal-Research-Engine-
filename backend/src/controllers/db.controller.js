import prisma from "../config/db.js";

export const checkDatabaseHealth = async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        return res.status(200).json({
            success: true,
            message: "PostgreSQL is connected",
        });

    } catch (error) {
        console.error(error.message);

        return res.status(503).json({
            success: false,
            message: "Database is unavailable",
        });
    }
};
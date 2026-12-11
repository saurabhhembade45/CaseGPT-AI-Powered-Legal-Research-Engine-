import { checkAIHealth } from "../services/ai.service.js";

export const getAIHealth = async (req, res) => {
    try {
        const data = await checkAIHealth();

        res.status(200).json(data);

    } catch (error) {
        console.error(error.message);

        res.status(503).json({
            success: false,
            message: "AI service is unavailable"
        });
    }
};
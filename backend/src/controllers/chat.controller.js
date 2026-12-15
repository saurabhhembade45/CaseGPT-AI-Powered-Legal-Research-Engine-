import {
    askLegalQuestion
} from "../services/chat.service.js";


export const ask = async (req, res, next) => {

    try {

        const conversationId = req.params.id;

        const userId = req.user.id;

        const { question } = req.body;


        const result = await askLegalQuestion(
            conversationId,
            userId,
            question
        );


        return res.status(201).json({

            success: true,

            message:
                "Legal answer generated successfully",

            data: result

        });

    } catch (error) {

        next(error);

    }
};
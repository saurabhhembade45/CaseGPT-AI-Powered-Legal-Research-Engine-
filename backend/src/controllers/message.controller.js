import {
    createMessage,
    getMessages
} from "../services/message.service.js";

// Create Message
export const create = async (req, res, next) => {
    try {

        const { id } = req.params;
        const userId = req.user.id;
        const { content } = req.body;

        const message = await createMessage(
            id,
            userId,
            content
        );

        return res.status(201).json({
            success: true,
            message: "Message created successfully",
            data: message
        });

    } catch (error) {
        next(error);
    }
};

// Retrieve Messages
export const getAll = async (req, res, next) => {
    try {

        const { id } = req.params;
        const userId = req.user.id;

        const messages = await getMessages(id, userId);

        return res.status(200).json({
            success: true,
            message: "Messages retrieved successfully",
            data: messages
        });

    } catch (error) {
        next(error);
    }
};
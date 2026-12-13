import {
    createConversation,
    getAllConversations,
    getConversationById,
    renameConversation,
    deleteConversation
} from "../services/conversation.service.js";

export const create = async (req, res, next) => {
    try {

        const userId = req.user.id;
        const { title } = req.body;

        const conversation = await createConversation(
            userId,
            title
        );

        return res.status(201).json({
            success: true,
            message: "Conversation created successfully",
            data: conversation
        });

    } catch (error) {
        next(error);
    }
};

export const getAll = async (req, res, next) => {
    try {

        const userId = req.user.id;

        const conversations = await getAllConversations(userId);

        return res.status(200).json({
            success: true,
            message: "Conversations retrieved successfully",
            data: conversations
        });

    } catch (error) {
        next(error);
    }
};

export const getById = async (req, res, next) => {
    try {

        const { id } = req.params;
        const userId = req.user.id;

        const conversation = await getConversationById(
            id,
            userId
        );

        return res.status(200).json({
            success: true,
            message: "Conversation retrieved successfully",
            data: conversation
        });

    } catch (error) {
        next(error);
    }
};

export const rename = async (req, res, next) => {
    try {

        const { id } = req.params;
        const userId = req.user.id;
        const { title } = req.body;

        const conversation = await renameConversation(
            id,
            userId,
            title
        );

        return res.status(200).json({
            success: true,
            message: "Conversation renamed successfully",
            data: conversation
        });

    } catch (error) {
        next(error);
    }
};

export const remove = async (req, res, next) => {
    try {

        const { id } = req.params;
        const userId = req.user.id;

        await deleteConversation(id, userId);

        return res.status(200).json({
            success: true,
            message: "Conversation deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};
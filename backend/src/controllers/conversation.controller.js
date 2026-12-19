import {
    createConversation,
    getAllConversations,
    getConversationById,
    renameConversation,
    deleteConversation
} from "../services/conversation.service.js";

import {
    getPagination,
    getPaginationMeta
} from "../utils/pagination.js";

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

        const { page, limit, skip, take } =
            getPagination(req.query, 50);

        const { data, total } =
            await getAllConversations(
                req.user.id,
                skip,
                take
            );

        return res.status(200).json({
            success: true,
            data,
            pagination: getPaginationMeta(
                page,
                limit,
                total
            )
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
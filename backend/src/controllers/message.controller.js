import {
    createMessage,
    getMessages
} from "../services/message.service.js";

import {
    getPagination,
    getPaginationMeta
} from "../utils/pagination.js";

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

        // Backward compatibility
        if (
            req.query.page === undefined &&
            req.query.limit === undefined
        ) {

            const messages = await getMessages(id, userId);

            return res.status(200).json({
                success: true,
                message: "Messages retrieved successfully",
                data: messages
            });

        }

        const { page, limit, skip, take } =
            getPagination(req.query, 30);

        const { data, total } = await getMessages(
            id,
            userId,
            skip,
            take
        );

        return res.status(200).json({

            success: true,

            message: "Messages retrieved successfully",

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
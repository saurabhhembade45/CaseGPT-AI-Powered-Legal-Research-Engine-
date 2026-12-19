import AppError from "./AppError.js";

export const getPagination = (query, defaultLimit = 20) => {

    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? defaultLimit);

    if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        page > 100000 ||
        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        throw new AppError("Invalid pagination parameters", 400);
    }

    return {
        page,
        limit,
        skip: (page - 1) * limit,
        take: limit
    };
};

export const getPaginationMeta = (page, limit, total) => {

    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1
    };
};
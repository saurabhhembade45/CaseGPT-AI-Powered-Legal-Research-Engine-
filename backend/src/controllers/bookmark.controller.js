import * as bookmarkService from "../services/bookmark.service.js";


import { metered } from "./usage.controller.js";
import {
    getPagination,
    getPaginationMeta
} from "../utils/pagination.js";
export const create = metered("bookmarks",
    req => bookmarkService.createBookmark(req.user.id, req.body),
    { status: 201, message: "Bookmark created" }
);

export const getAll = async (req, res, next) => {

    try {

        const { page, limit, skip, take } =
            getPagination(req.query, 100);

        const { data, total } =
            await bookmarkService.getBookmarks(
                req.user.id,
                skip,
                take
            );

        res.status(200).json({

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


export const update = async (req, res, next) => {

    try {

        const data = await bookmarkService.updateBookmark(
            req.params.id,
            req.user.id,
            req.body.notes
        );

        res.status(200).json({
            success: true,
            message: "Bookmark updated",
            data
        });

    } catch (error) {

        next(error);

    }

};


export const remove = async (req, res, next) => {

    try {

        await bookmarkService.deleteBookmark(
            req.params.id,
            req.user.id
        );

        res.status(200).json({
            success: true,
            message: "Bookmark deleted"
        });

    } catch (error) {

        next(error);

    }

};
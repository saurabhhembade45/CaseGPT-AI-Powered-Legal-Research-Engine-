import * as bookmarkService from "../services/bookmark.service.js";


export const create = async (req, res, next) => {

    try {

        const data = await bookmarkService.createBookmark(
            req.user.id,
            req.body
        );

        res.status(201).json({
            success: true,
            message: "Bookmark created",
            data
        });

    } catch (error) {

        next(error);

    }

};


export const getAll = async (req, res, next) => {

    try {

        const data = await bookmarkService.getBookmarks(
            req.user.id
        );

        res.status(200).json({
            success: true,
            data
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
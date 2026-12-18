import express from "express";

import { z } from "zod";

import AppError from "../utils/AppError.js";

import { authenticate } from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.middleware.js";

import {
    createBookmarkSchema,
    updateBookmarkSchema
} from "../validators/bookmark.validator.js";

import {
    create,
    getAll,
    update,
    remove
} from "../controllers/bookmark.controller.js";


const router = express.Router();


router.use(authenticate);


router.param("id", (req, res, next, id) => {

    if (!z.uuid().safeParse(id).success) {

        return next(
            new AppError("Invalid bookmark ID", 400)
        );

    }

    next();

});


router.post(
    "/",
    validate(createBookmarkSchema),
    create
);


router.get("/", getAll);


router.patch(
    "/:id",
    validate(updateBookmarkSchema),
    update
);


router.delete("/:id", remove);


export default router;
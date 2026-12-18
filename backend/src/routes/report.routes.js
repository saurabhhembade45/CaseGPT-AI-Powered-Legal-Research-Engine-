import express from "express";

import { z } from "zod";

import AppError from "../utils/AppError.js";

import { authenticate } from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.middleware.js";

import {
    createReportSchema
} from "../validators/report.validator.js";

import {
    create,
    getAll,
    getById,
    download,
    remove
} from "../controllers/report.controller.js";


const router = express.Router();


router.use(authenticate);


router.param("id", (req, res, next, id) => {

    if (!z.uuid().safeParse(id).success) {

        return next(
            new AppError("Invalid report ID", 400)
        );

    }

    next();

});


router.post(

    "/generate",

    validate(createReportSchema),

    create

);


router.get("/", getAll);


router.get("/:id/download", download);


router.get("/:id", getById);


router.delete("/:id", remove);


export default router;
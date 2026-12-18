import express from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.middleware.js";

import {
    uploadPDF
} from "../middlewares/upload.middleware.js";

import {
    askDocumentSchema
} from "../validators/document.validator.js";

import {
    upload,
    getAll,
    getById,
    ask,
    remove
} from "../controllers/document.controller.js";


const router = express.Router();


router.use(authenticate);


router.post(
    "/upload",
    uploadPDF,
    upload
);


router.get(
    "/",
    getAll
);


router.get(
    "/:id",
    getById
);


router.post(
    "/:id/ask",
    validate(askDocumentSchema),
    ask
);


router.delete(
    "/:id",
    remove
);


export default router;
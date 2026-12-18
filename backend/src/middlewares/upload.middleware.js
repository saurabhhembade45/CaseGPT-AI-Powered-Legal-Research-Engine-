import multer from "multer";
import { randomUUID } from "node:crypto";

import AppError from "../utils/AppError.js";

import {
    PRIVATE_UPLOAD_DIR
} from "../config/storage.js";


const storage = multer.diskStorage({

    destination: (req, file, callback) => {

        callback(null, PRIVATE_UPLOAD_DIR);

    },

    filename: (req, file, callback) => {

        callback(
            null,
            `${randomUUID()}.pdf`
        );

    }

});


const fileFilter = (req, file, callback) => {

    if (file.mimetype !== "application/pdf") {

        return callback(
            new AppError(
                "Only PDF files are allowed",
                400
            )
        );

    }

    callback(null, true);

};


const upload = multer({

    storage,

    fileFilter,

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
        fields: 0,
        parts: 1
    }

});


export const uploadPDF = (req, res, next) => {

    upload.single("file")(req, res, error => {

        if (error instanceof multer.MulterError) {

            return next(
                new AppError(
                    error.code === "LIMIT_FILE_SIZE"
                        ? "PDF must not exceed 10 MB"
                        : "Invalid file upload",
                    400
                )
            );

        }

        if (error) {
            return next(error);
        }

        next();

    });

};
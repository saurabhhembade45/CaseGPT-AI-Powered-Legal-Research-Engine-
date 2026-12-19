import multer from "multer";
import { randomUUID } from "node:crypto";
import AppError from "../utils/AppError.js";
import { PRIVATE_UPLOAD_DIR } from "../config/storage.js";

const storage = multer.diskStorage({
    destination: PRIVATE_UPLOAD_DIR,
    filename: (req, file, callback) => callback(null, randomUUID() + ".pdf"),
});

function fileFilter(req, file, callback) {
    if (file.mimetype !== "application/pdf") {
        return callback(new AppError("Only PDF files are allowed", 400));
    }
    callback(null, true);
}

export function uploadPDF(req, res, maxMB) {
    const upload = multer({
        storage,
        fileFilter,
        limits: { fileSize: maxMB * 1024 * 1024, files: 1, fields: 0, parts: 1 },
    });
    return new Promise((resolve, reject) => {
        upload.single("file")(req, res, (error) => {
            if (error instanceof multer.MulterError) {
                return reject(
                    new AppError(
                        error.code === "LIMIT_FILE_SIZE"
                            ? "PDF must not exceed " + maxMB + " MB"
                            : "Invalid file upload",
                        400,
                    ),
                );
            }
            if (error) return reject(error);
            resolve();
        });
    });
}

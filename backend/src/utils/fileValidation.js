import fs from "node:fs/promises";

import AppError from "./AppError.js";


export const validatePDFSignature = async (
    filePath
) => {

    const handle = await fs.open(
        filePath,
        "r"
    );

    try {

        const buffer = Buffer.alloc(5);

        const { bytesRead } = await handle.read(
            buffer,
            0,
            5,
            0
        );

        if (
            bytesRead !== 5 ||
            buffer.toString() !== "%PDF-"
        ) {

            throw new AppError(
                "Invalid PDF file",
                400
            );

        }

    } finally {

        await handle.close();

    }

};
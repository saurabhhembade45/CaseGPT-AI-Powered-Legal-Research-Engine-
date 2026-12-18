import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(
    fileURLToPath(import.meta.url)
);

export const PRIVATE_UPLOAD_DIR = path.resolve(
    currentDirectory,
    "../../../data/private_uploads"
);

fs.mkdirSync(PRIVATE_UPLOAD_DIR, {
    recursive: true
});
import express from "express";
import { checkDatabaseHealth } from "../controllers/db.controller.js";

const router = express.Router();

router.get("/health", checkDatabaseHealth);

export default router;
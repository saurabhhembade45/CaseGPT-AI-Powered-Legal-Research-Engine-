import express from "express";
import cors from "cors";
import aiRoutes from "./routes/ai.routes.js";
import dbRoutes from "./routes/db.routes.js";

const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "CaseGPT Backend is running"
    });
});

app.use("/api/ai", aiRoutes);

app.use("/api/db", dbRoutes);

export default app;
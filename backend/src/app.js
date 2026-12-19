import express from "express";
import cors from "cors";
import helmet from "helmet";

import {
    generalLimiter
} from "./middlewares/rateLimit.middleware.js";

import { authenticate } from "./middlewares/auth.middleware.js";
import { usage } from "./controllers/usage.controller.js";

import searchRoutes from "./routes/search.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import dbRoutes from "./routes/db.routes.js";

import notFound from "./middlewares/notFound.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";

import authRoutes from "./routes/auth.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import legalRoutes from "./routes/legal.routes.js";
import documentRoutes from "./routes/document.routes.js";
import agentRoutes from "./routes/agent.routes.js";
import bookmarkRoutes from "./routes/bookmark.routes.js";
import reportRoutes from "./routes/report.routes.js";
import corsOptions from "./config/cors.config.js";

const app = express();


// HTTP security headers
app.use(helmet());


// CORS configuration
app.use(cors(corsOptions));


// General API rate limiting
app.use("/api", generalLimiter);


// Parse JSON requests
app.use(express.json());


app.get("/api/health", (req, res) => {

    res.status(200).json({

        success: true,

        message: "CaseGPT Backend is running"

    });

});


app.get("/api/usage", authenticate, usage);

app.use("/api/search", authenticate, searchRoutes);

app.use("/api/ai", aiRoutes);

app.use("/api/db", dbRoutes);

app.use("/api/auth", authRoutes);

app.use("/api/conversations", conversationRoutes);

app.use("/api/legal", legalRoutes);

app.use("/api/documents", documentRoutes);

app.use("/api/agents", agentRoutes);

app.use("/api/bookmarks", bookmarkRoutes);

app.use("/api/reports", reportRoutes);


// Handle invalid routes
app.use(notFound);


// Global error handling
app.use(errorHandler);


export default app;
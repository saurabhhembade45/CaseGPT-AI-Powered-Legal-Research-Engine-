import { askLegalQuestion } from "../services/chat.service.js";
import { metered } from "./usage.controller.js";

export const ask = metered(
    "research",
    (req) => askLegalQuestion(req.params.id, req.user.id, req.body.question),
    { status: 201, message: "Legal answer generated successfully" },
);

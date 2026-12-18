import express from "express";

import {
    create,
    getAll,
    getById,
    rename,
    remove
} from "../controllers/conversation.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.middleware.js";

import {
    createConversationSchema,
    renameConversationSchema
} from "../validators/conversation.validator.js";
import {
    create as createMessage,
    getAll as getAllMessages
} from "../controllers/message.controller.js";

import {
    createMessageSchema
} from "../validators/message.validator.js";

import { ask } from "../controllers/chat.controller.js";

import {
    chatSchema
} from "../validators/chat.validator.js";

import {
    agentChat
} from "../controllers/agent.controller.js";

import {
    agentSchema
} from "../validators/agent.validator.js";

const router = express.Router();

router.post(
    "/",
    authenticate,
    validate(createConversationSchema),
    create
);
router.get("/", authenticate, getAll);
router.get("/:id", authenticate, getById);
router.patch(
    "/:id",
    authenticate,
    validate(renameConversationSchema),
    rename
);
router.delete("/:id", authenticate, remove); 
router.post(
    "/:id/messages",
    authenticate,
    validate(createMessageSchema),
    createMessage
);

router.get(
    "/:id/messages",
    authenticate,
    getAllMessages
);
router.post(
    "/:id/chat",
    authenticate,
    validate(chatSchema),
    ask
);
router.post(

    "/:id/agent-chat",

    authenticate,

    validate(agentSchema),

    agentChat

);

export default router;


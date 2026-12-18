import express from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.middleware.js";

import {
    agentSchema
} from "../validators/agent.validator.js";

import {
    research
} from "../controllers/agent.controller.js";


const router = express.Router();


router.post(

    "/research",

    authenticate,

    validate(agentSchema),

    research

);


export default router;
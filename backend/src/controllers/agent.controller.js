import {
    executeAgent
} from "../services/agent.service.js";

import {
    askAgentQuestion
} from "../services/agentChat.service.js"; 

export const research = async (
    req,
    res,
    next
) => {

    try {

        const result = await executeAgent(
            req.body
        );

        res.status(200).json({

            success: true,

            message: "Agent workflow completed",

            data: result

        });

    } catch (error) {

        next(error);

    }

};

export const agentChat = async (
    req,
    res,
    next
) => {

    try {

        const data = await askAgentQuestion(

            req.params.id,

            req.user.id,

            req.body

        );

        res.status(201).json({

            success: true,

            message: "Agent response generated",

            data

        });

    } catch (error) {

        next(error);

    }

};
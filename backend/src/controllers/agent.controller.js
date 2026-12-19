import { executeAgent } from "../services/agent.service.js";
import { askAgentQuestion } from "../services/agentChat.service.js";
import { metered, withComparison } from "./usage.controller.js";

function charge(data) {
    const route = data.assistantMessage?.agentRoute ?? data.route;
    const trace = data.assistantMessage?.agentMetadata?.executionTrace ?? data.execution_trace;
    if (trace?.includes("fallback") || route === "clarification") return [];
    return [route === "comparison" ? "comparisons" : "research"];
}

export const research = metered(withComparison("research"), (req) => executeAgent(req.body), {
    charge,
    message: "Agent workflow completed",
});

export const agentChat = metered(
    withComparison("research"),
    (req) => askAgentQuestion(req.params.id, req.user.id, req.body),
    { charge, status: 201, message: "Agent response generated" },
);

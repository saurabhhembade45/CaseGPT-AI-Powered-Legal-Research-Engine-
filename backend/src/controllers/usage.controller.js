import { getUsage, runMetered } from "../services/usage.service.js";

export async function usage(req, res) {
    res.set("Cache-Control", "no-store").json({ success: true, data: await getUsage(req.user.id) });
}

// Express 5 forwards rejected promises to the existing error handler.
export function metered(feature, action, { status = 200, message, charge } = {}) {
    return async (req, res) => {
        const features = typeof feature === "function" ? feature(req.body) : [feature];
        const result = await runMetered(
            req.user.id,
            features,
            (maxMB) => action(req, maxMB),
            charge,
        );
        res.status(typeof status === "function" ? status(result.data) : status)
            .set("Cache-Control", "no-store")
            .json({ success: true, message, ...result });
    };
}

// The agent can only run the comparison workflow with two distinct case IDs.
export function withComparison(feature) {
    return ({ case_one_id: first, case_two_id: second }) =>
        first && second && first !== second ? [feature, "comparisons"] : [feature];
}

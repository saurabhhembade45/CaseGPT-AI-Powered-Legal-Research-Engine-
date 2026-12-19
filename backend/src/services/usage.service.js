import { randomUUID } from "node:crypto";
import prisma from "../config/db.js";
import { labels, planFor } from "../config/plans.js";
import AppError from "../utils/AppError.js";

const timeZone = "Asia/Kolkata";
// Longer than the longest upstream timeout (10 minutes for PDF ingestion).
const leaseMs = 15 * 60 * 1000;

export async function usageWindow(db, instant = null) {
    const [window] = await db.$queryRaw`
        WITH local_day AS (
            SELECT at, (at AT TIME ZONE 'Asia/Kolkata')::date AS day
            FROM (SELECT COALESCE(${instant?.toISOString() ?? null}::timestamptz, statement_timestamp()) AS at) t
        )
        SELECT at AT TIME ZONE 'UTC' AS now, day,
               ((day + 1)::timestamp AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'UTC' AS "resetAt"
        FROM local_day`;
    return window;
}

// All quota writers take the same user lock. Read committed gives each query
// a fresh snapshot after waiting. No transaction stays open during AI work.
function withUser(userId, fn) {
    return prisma.$transaction(
        async (tx) => {
            // The pg adapter sends Date parameters as UTC without an offset.
            await tx.$executeRaw`SET LOCAL TIME ZONE 'UTC'`;
            const [user] = await tx.$queryRaw`
            SELECT plan FROM users WHERE id = ${userId} FOR NO KEY UPDATE`;
            if (!user) throw new AppError("User no longer exists", 401);
            const window = await usageWindow(tx);
            await tx.usageReservation.deleteMany({
                where: { userId, expiresAt: { lte: window.now } },
            });
            return fn(tx, user, window);
        },
        { isolationLevel: "ReadCommitted" },
    );
}

async function snapshot(tx, userId, { plan }, { day, resetAt, now }) {
    const { name, limits, pdfMaxMB } = planFor(plan);
    const totals = await tx.dailyUsage.findMany({ where: { userId, day } });
    const pending = await tx.usageReservation.groupBy({
        by: ["feature"],
        where: { userId, day, expiresAt: { gt: now } },
        _count: true,
    });
    const features = {};
    for (const [feature, label] of Object.entries(labels)) {
        const limit = limits[feature];
        const consumed = totals.find((row) => row.feature === feature)?.consumed ?? 0;
        const reserved = pending.find((row) => row.feature === feature)?._count ?? 0;
        features[feature] = {
            label,
            limit,
            consumed,
            reserved,
            remaining: limit === null ? null : Math.max(0, limit - consumed - reserved),
            warning: limit !== null && consumed >= limit * 0.8,
        };
    }
    return { plan, name, pdfMaxMB, timeZone, resetAt, serverTime: now, features };
}

export function getUsage(userId) {
    return withUser(userId, (tx, user, window) => snapshot(tx, userId, user, window));
}

function reserve(userId, features) {
    return withUser(userId, async (tx, user, window) => {
        const usage = await snapshot(tx, userId, user, window);
        for (const feature of features) {
            const meter = usage.features[feature];
            if (meter.remaining === 0) {
                const busy = meter.reserved > 0 && meter.consumed < meter.limit;
                const error = new AppError(
                    busy
                        ? meter.label +
                              ": remaining requests are in progress. Please try again shortly."
                        : meter.label +
                              ": daily limit reached. Your allowance resets at midnight IST.",
                    429,
                );
                error.usage = { feature, ...meter, resetAt: window.resetAt, timeZone };
                error.retryAfter = busy ? 5 : Math.ceil((window.resetAt - window.now) / 1000);
                throw error;
            }
        }
        const requestId = randomUUID();
        const expiresAt = new Date(window.now.getTime() + leaseMs);
        await tx.usageReservation.createMany({
            data: features.map((feature) => ({
                requestId,
                userId,
                feature,
                day: window.day,
                expiresAt,
            })),
        });
        return { requestId, day: window.day, pdfMaxMB: usage.pdfMaxMB };
    });
}

export async function runMetered(userId, features, operation, charge = () => features) {
    const { requestId, day, pdfMaxMB } = await reserve(userId, features);
    try {
        const data = await operation(pdfMaxMB);
        const completed = new Set(charge(data));
        const usage = await withUser(userId, async (tx, user, window) => {
            const held = await tx.usageReservation.deleteMany({ where: { userId, requestId } });
            if (held.count !== features.length) {
                throw new AppError("Request timed out. Please try again.", 503);
            }
            for (const feature of completed) {
                if (!features.includes(feature)) throw new Error("Missing usage reservation");
                const key = { userId, day, feature };
                await tx.dailyUsage.upsert({
                    where: { userId_day_feature: key },
                    create: { ...key, consumed: 1 },
                    update: { consumed: { increment: 1 } },
                });
            }
            return snapshot(tx, userId, user, window);
        });
        return { data, usage };
    } catch (error) {
        // Release only this request. If PostgreSQL is down, the lease expires.
        await prisma.usageReservation
            .deleteMany({ where: { userId, requestId } })
            .catch(() => console.error("Could not release usage reservation", requestId));
        throw error;
    }
}

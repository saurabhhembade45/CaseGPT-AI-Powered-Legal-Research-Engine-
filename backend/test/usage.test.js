import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { unlink } from "node:fs/promises";
import { join } from "node:path";
import express from "express";
import db from "../src/config/db.js";
import { PRIVATE_UPLOAD_DIR } from "../src/config/storage.js";

// Use the configured PostgreSQL database with isolated, disposable user IDs.
// Only upstream AI responses are simulated. Never contact a model provider.
for (const key of Object.keys(process.env)) if (key.startsWith("FREE_")) delete process.env[key];
process.env.INTERNAL_SERVICE_KEY = randomUUID();
process.env.JWT_SECRET = randomUUID();
const { default: app } = await import("../src/app.js");
const { usageWindow, runMetered } = await import("../src/services/usage.service.js");
const servers = [];
const users = [];
const pair = { case_one_id: "a".repeat(64), case_two_id: "b".repeat(64) };
const question = { question: "Example" };
let base;
let calls = 0;
let failUpload = false;

async function start(server) {
    const listener = server.listen(0, "127.0.0.1");
    servers.push(listener);
    await once(listener, "listening");
    return "http://127.0.0.1:" + listener.address().port;
}

before(async () => {
    const mock = express();
    mock.use(express.json());
    mock.use(async (req, res) => {
        if (req.get("X-Internal-Key") !== process.env.INTERNAL_SERVICE_KEY)
            return res.sendStatus(401);
        const body = req.body || {};
        calls++;
        if (body.question === "fail") return res.sendStatus(503);
        if (body.question === "slow") await new Promise((resolve) => setTimeout(resolve, 150));
        let data = [];
        if (["/legal/summarize", "/legal/compare"].includes(req.path)) data = body;
        if (req.path === "/agents/research")
            data = {
                result: { answer: "answer" },
                citations: [],
                route: body.case_one_id ? "comparison" : "research",
                execution_trace: [body.question === "fallback" ? "fallback" : "finalize"],
            };
        if (req.path === "/chat/ask") data = { answer: "answer", citations: [] };
        if (req.path === "/reports/generate")
            data = {
                title: "test",
                content: {},
                comparison: !!body.case_one_id,
                citations: [{}],
                verification_status: "source_metadata_validated",
            };
        if (req.path === "/private-documents/ingest") {
            if (failUpload) return res.sendStatus(400);
            data = { total_pages: 1, total_chunks: 2 };
        }
        if (req.path.startsWith("/catalog/"))
            data = { title: "test", document_id: req.path.split("/").pop() };
        res.json({ success: true, data, results: [] });
    });
    process.env.AI_SERVICE_URL = await start(mock);
    base = (await start(app)) + "/api/";
});

async function api(path, token, body, expected = 200) {
    const form = body instanceof FormData;
    const response = await fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: {
            ...(token && { authorization: "Bearer " + token }),
            ...(body && !form && { "Content-Type": "application/json" }),
        },
        body: form ? body : JSON.stringify(body),
    });
    const json = await response.json();
    if (expected) assert.equal(response.status, expected, path + " " + json.message);
    if (response.status === 429) assert.ok(Number(response.headers.get("retry-after")) > 0);
    return { ...json, status: response.status };
}

async function account() {
    const login = { email: randomUUID() + "@example.test", password: randomUUID() };
    const { data } = await api("auth/register", null, { ...login, name: "Usage test" }, 201);
    users.push(data.id);
    assert.equal(data.plan, "FREE");
    const session = await api("auth/login", null, login);
    return { token: session.data.accessToken, id: data.id };
}

after(async () => {
    for (const server of servers) server.close();
    const where = { userId: { in: users } };
    const files = await db.uploadedDocument.findMany({ where });
    for (const file of files) {
        assert.match(file.storageKey, /^[a-f0-9-]{36}\.pdf$/);
        await unlink(join(PRIVATE_UPLOAD_DIR, file.storageKey));
    }
    await db.uploadedDocument.deleteMany({ where });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
});

test("authenticated free plan, structured limits, no client plan selection", async () => {
    await api("usage", null, undefined, 401);
    await api("agents/research", null, question, 401);
    await api(
        "auth/register",
        null,
        { name: "Example", email: "test@example.test", password: randomUUID(), plan: "PRO" },
        400,
    );
    const { token } = await account();
    const { data } = await api("usage", token);
    assert.equal(data.plan, "FREE");
    assert.equal(data.pdfMaxMB, 10);
    assert.deepEqual(
        Object.fromEntries(Object.entries(data.features).map(([k, v]) => [k, v.limit])),
        {
            research: 20,
            searches: 50,
            uploads: 3,
            documentQA: 10,
            comparisons: 5,
            reports: 3,
            library: null,
            bookmarks: null,
        },
    );
    for (const meter of Object.values(data.features)) {
        assert.equal(meter.consumed, 0);
        assert.equal(meter.remaining, meter.limit);
    }
});

test("midnight IST rolls over, older usage and expired leases cannot block today", async () => {
    const before = await usageWindow(db, new Date("2026-12-31T18:29:59.999Z"));
    const after = await usageWindow(db, new Date("2026-12-31T18:30:00Z"));
    assert.equal(before.resetAt.toISOString(), "2026-12-31T18:30:00.000Z");
    assert.equal(after.day.toISOString(), "2027-01-01T00:00:00.000Z");
    assert.equal(after.resetAt - before.resetAt, 86400000);
    const { id: userId, token } = await account();
    const { day } = await usageWindow(db);
    await db.dailyUsage.create({
        data: { userId, feature: "research", day: new Date(day - 86400000), consumed: 20 },
    });
    await db.usageReservation.create({
        data: { requestId: randomUUID(), userId, feature: "research", day, expiresAt: new Date(0) },
    });
    const { data } = await api("usage", token);
    assert.equal(data.features.research.remaining, 20);
    assert.equal(await db.usageReservation.count({ where: { userId } }), 0);
});

test("concurrent admissions, warning threshold, hard cap, per-user isolation and failure release", async () => {
    const { token, id } = await account();
    const other = await account();
    await api("agents/research", token, { question: "fail" }, 503);
    await api("agents/research", token, { question: "fallback" });
    await assert.rejects(
        runMetered(id, ["research"], () => {
            throw Error("server failure");
        }),
    );
    assert.equal((await api("usage", token)).data.features.research.consumed, 0);
    const { day } = await usageWindow(db);
    await db.dailyUsage.create({ data: { userId: id, feature: "research", day, consumed: 15 } });
    const { usage } = await api("agents/research", token, question);
    assert.equal(usage.features.research.warning, true);
    assert.equal(usage.features.research.remaining, 4);
    const start = calls;
    const responses = await Promise.all(
        Array.from({ length: 18 }, () => api("agents/research", token, { question: "slow" }, null)),
    );
    assert.equal(calls - start, 4);
    assert.equal(responses.filter((r) => r.status === 200).length, 4);
    assert.equal(responses.filter((r) => r.status === 429).length, 14);
    const rejected = await api("agents/research", token, question, 429);
    assert.equal(rejected.usage.consumed, 20);
    assert.equal(rejected.usage.limit, 20);
    assert.equal(rejected.usage.remaining, 0);
    assert.equal(rejected.usage.resetAt, usage.resetAt);
    assert.equal((await api("usage", other.token)).data.features.research.remaining, 20);
    await api("agents/research", other.token, question);
    await api("legal/similar-cases", token, question);
});

test("chats, ownership, shared comparisons, metered reports and unlimited operations", async () => {
    const { token } = await account();
    const other = await account();
    const { data } = await api("conversations", token, {}, 201);
    const path = "conversations/" + data.id;
    await api(path + "/chat", other.token, question, 404);
    await api(path + "/chat", token, question, 201);
    await api(path + "/agent-chat", token, question, 201);
    await api("legal/summarize", token, { document_id: pair.case_one_id });
    await api("legal/compare", token, pair);
    await api("agents/research", token, { ...question, ...pair });
    await api(path + "/agent-chat", token, { ...question, ...pair }, 201);
    await api("reports/generate", token, { ...question, ...pair }, 201);
    await api("reports/generate", token, { question: "fail" }, 503);
    await api("reports/generate", token, question, 201);
    await api("reports/generate", token, question, 201);
    await api("reports/generate", token, question, 429);
    await api("legal/compare", token, pair);
    await api("agents/research", token, { ...question, ...pair }, 429);
    await api("legal/compare", token, pair, 429);
    await api("search/semantic?query=privacy", token);
    await api("search/hybrid", token, { query: "privacy" });
    await api("legal/provisions", token, question);
    await api("legal/similar-cases", token, question);
    await api("legal/documents", token);
    await api("bookmarks", token, { documentId: pair.case_one_id }, 201);
    await api("bookmarks", token, { documentId: pair.case_one_id }, 409);
    const { features: f } = (await api("usage", token)).data;
    assert.deepEqual(
        [
            f.research.consumed,
            f.comparisons.consumed,
            f.reports.consumed,
            f.searches.consumed,
            f.library.consumed,
            f.bookmarks.consumed,
        ],
        [3, 5, 3, 4, 1, 1],
    );
    assert.equal((await api("usage", other.token)).data.features.research.consumed, 0);
});

test("search entry points share one quota while library browsing stays available", async () => {
    const { token, id: userId } = await account();
    const { day } = await usageWindow(db);
    await db.dailyUsage.create({ data: { userId, day, feature: "searches", consumed: 49 } });
    await api("search/hybrid", token, { query: "example" });
    await api("legal/provisions", token, question, 429);
    await api("legal/similar-cases", token, question, 429);
    await api("search/semantic?query=example", token, undefined, 429);
    const { usage } = await api("legal/documents", token);
    assert.equal(usage.features.library.remaining, null);
    assert.equal(usage.features.searches.remaining, 0);
    assert.equal(usage.features.research.remaining, 20);
});

test("PDF size boundary, failed ingestion, upload and Q&A quotas", async () => {
    const { token, id } = await account();
    const upload = (size, status = 201) => {
        const bytes = Buffer.alloc(size);
        bytes.write("%PDF-");
        const form = new FormData();
        form.append("file", new Blob([bytes], { type: "application/pdf" }), "usage-test.pdf");
        return api("documents/upload", token, form, status);
    };
    const max = 10 * 1024 * 1024;
    await upload(max + 1, 400);
    failUpload = true;
    const failed = await upload(10);
    assert.equal(failed.data.status, "FAILED");
    assert.equal(failed.usage.features.uploads.consumed, 0);
    failUpload = false;
    const ready = await upload(max);
    assert.equal(ready.data.status, "READY");
    const second = await upload(10);
    await upload(10);
    await upload(10, 429);
    const path = "documents/" + ready.data.id + "/ask";
    const other = await account();
    await api(path, other.token, question, 404);
    const summary = { document_id: ready.data.id };
    const mixed = { ...pair, case_two_id: ready.data.id };
    const before = calls;
    await api("legal/summarize", other.token, summary, 404);
    await api("legal/compare", other.token, mixed, 404);
    await api("legal/summarize", other.token, { ...summary, user_id: id }, 400);
    await api("legal/summarize", token, { document_id: failed.data.id }, 409);
    await api("legal/compare", token, { ...mixed, case_one_id: ready.data.id }, 400);
    assert.equal(calls, before);
    const successful = await api("legal/summarize", token, summary);
    assert.deepEqual(successful.data, { ...summary, user_id: id });
    for (const body of [
        mixed,
        { ...pair, case_one_id: ready.data.id },
        { ...mixed, case_one_id: second.data.id },
    ]) {
        const result = await api("legal/compare", token, body);
        assert.deepEqual(result.data, { ...body, user_id: id });
    }
    const { features } = (await api("usage", token)).data;
    assert.equal(features.research.consumed, 1);
    assert.equal(features.comparisons.consumed, 3);
    assert.equal(features.uploads.consumed, 3);
    assert.equal(features.documentQA.consumed, 0);
    for (let i = 0; i < 10; i++) await api(path, token, question);
    await api(path, token, question, 429);
});

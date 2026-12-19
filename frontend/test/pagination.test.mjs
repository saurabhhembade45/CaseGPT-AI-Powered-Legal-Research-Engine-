// Run with npm run test:pagination and a local Chrome installation.
// Intercept all API calls so the suite never touches user data.
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const records = (n, create) =>
  Array.from({ length: n }, (_, index) => create(index + 1));

test("workspace pagination", async (t) => {
  const server = await createServer({
    server: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  await page.addInitScript(() =>
    sessionStorage.setItem(
      "case-session",
      JSON.stringify({
        user: { name: "Test User" },
        accessToken: "fixture",
      }),
    ),
  );
  page.on("dialog", (d) => d.accept());
  const calls = [],
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const lists = {};
  for (const key of ["bookmarks", "documents", "reports", "conversations"]) {
    lists[key] = records(41, (id) => ({
      id: String(id),
      title: key + " " + id,
      originalName: key + " " + id,
      createdAt: "2026-01-01",
      status: "READY",
      fileSize: 1024,
    }));
  }
  lists.messages = records(74, (id) => ({
    id: String(id),
    role: id % 2 ? "USER" : "ASSISTANT",
    content: "Message " + id,
  })).reverse();
  let failNext = "";
  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const [resource, id, sub] = url.pathname.slice(5).split("/");
    const key = sub || resource;
    const ok = (data, pagination) =>
      route.fulfill({ json: { success: true, data, pagination } });
    if (req.headers().authorization !== "Bearer fixture")
      errors.push("Missing token");
    if (resource === "usage")
      return ok({
        features: {
          research: { remaining: 20, limit: 20, consumed: 0 },
          uploads: {},
          documentQA: {},
          reports: {},
        },
        serverTime: "2026-01-01",
        resetAt: "2026-01-02",
        pdfMaxMB: 10,
      });
    if (req.method() === "DELETE") {
      lists[key] = lists[key].filter((item) => item.id !== id);
      return ok(null);
    }
    const page = Number(url.searchParams.get("page")),
      limit = Number(url.searchParams.get("limit"));
    if (
      !lists[key] ||
      (!sub && id) ||
      !page ||
      limit !== (key === "messages" ? 30 : 20)
    ) {
      errors.push(url.pathname + url.search);
      return route.fulfill({ status: 400 });
    }
    calls.push(key + page);
    await delay(100);
    if (failNext === key + page) {
      failNext = "";
      return route.fulfill({
        status: 503,
        json: { success: false, message: "Retry test" },
      });
    }
    const total = lists[key].length;
    const batch = lists[key].slice((page - 1) * limit, page * limit);
    return ok(key === "messages" ? batch.reverse() : batch, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasPreviousPage: page > 1,
      hasNextPage: page * limit < total,
    });
  });

  const go = (hash) => page.evaluate((hash) => (location.hash = hash), hash);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const twice = (name) =>
    button(name).evaluate((b) => {
      b.click();
      b.click();
    });
  const count = (selector, n) =>
    page.waitForFunction(
      ([s, n]) => document.querySelectorAll(s).length === n,
      [selector, n],
    );
  const items = ".paged-list .sheet";
  const messages = ".chat-messages > *";
  await page.goto(server.resolvedUrls.local[0] + "#workspace");
  await page.locator(".recent button").first().waitFor();
  assert.deepEqual(calls, ["conversations1"]);

  for (const key of ["documents", "reports", "bookmarks"]) {
    await t.test(key + " pages, rapid navigation and deletion", async () => {
      await go(key);
      await page.getByText(key + " 1", { exact: true }).waitFor();
      await count(items, 20);
      assert.ok(await button("Previous").isDisabled());
      await twice("Next");
      await page.getByText(key + " 21", { exact: true }).waitFor();
      assert.equal(calls.filter((k) => k === key + "2").length, 1);
      await click("Previous");
      await page.getByText(key + " 1", { exact: true }).waitFor();
      await click("Page 3");
      await count(items, 1);
      assert.ok(await button("Next").isDisabled());
      await click("Delete " + key + " 41");
      await count(items, 20);
      assert.equal(await button("Page 3").count(), 0);
      assert.equal(
        await page.locator(".page-numbers [aria-current]").innerText(),
        "2",
      );
    });
  }

  await t.test("history appends and retries without duplicates", async () => {
    await go("history");
    await count(items, 20);
    failNext = "conversations2";
    await twice("Load More");
    await twice("Retry");
    await count(items, 40);
    await click("Delete conversations 8");
    await page.getByText("conversations 41", { exact: true }).waitFor();
    await count(items, 40);
    await count(".page-footer button", 0);
    assert.equal(
      new Set(await page.locator(items + " h3").allInnerTexts()).size,
      40,
    );
  });

  await t.test(
    "upward scroll keeps the reading position while prepending",
    async () => {
      await page.locator(".recent button").first().click();
      await count(messages, 30);
      await page.waitForFunction(() => scrollY > 500);
      for (const [size, added] of [
        [60, 30],
        [74, 14],
      ]) {
        const top = await page
          .locator(messages)
          .first()
          .evaluate((el) => {
            window.scrollBy({
              top: el.getBoundingClientRect().top - 100,
              behavior: "instant",
            });
            return el.getBoundingClientRect().top;
          });
        await count(messages, size);
        const after = await page
          .locator(messages)
          .nth(added)
          .evaluate((el) => el.getBoundingClientRect().top);
        assert.ok(Math.abs(after - top) < 2);
      }
      assert.deepEqual(
        calls.filter((k) => k.startsWith("messages")),
        ["messages1", "messages2", "messages3"],
      );
      assert.deepEqual(
        await page.locator(messages).allInnerTexts(),
        records(74, (n) => "Message " + n),
      );
      assert.equal(await button("Load older messages").count(), 0);
    },
  );
  assert.deepEqual(errors, []);
});

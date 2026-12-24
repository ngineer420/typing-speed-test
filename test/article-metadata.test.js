/* Run with:  node --test
   Guards the search-facing metadata of articles/how-to-type-faster.html: the
   phrase it targets, the copies that must agree, and the summary at the top. */

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const URL = "https://wpmflex.com/articles/how-to-type-faster.html";
const PHRASE = "Improve Typing Speed";
const html = fs.readFileSync(
  path.join(__dirname, "..", "articles", "how-to-type-faster.html"),
  "utf8"
);

function capture(re, what) {
  const m = html.match(re);
  assert.ok(m, `${what} not found`);
  return m[1];
}

const metaName = (n) =>
  capture(new RegExp(`<meta name="${n}" content="([^"]*)">`), n);
const metaProp = (p) =>
  capture(new RegExp(`<meta property="${p}" content="([^"]*)">`), p);
const title = () => capture(/<title>([^<]*)<\/title>/, "<title>");
const h1 = () => capture(/<h1>([^<]*)<\/h1>/, "<h1>");

/* JSON.parse throws on a malformed block, which fails the calling test. */
const jsonLd = () =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));

function article() {
  const found = jsonLd().find((b) => b["@type"] === "Article");
  assert.ok(found, "Article JSON-LD not found");
  return found;
}

test("title, h1, og:title and headline all carry the searched phrase", () => {
  for (const text of [title(), h1(), metaProp("og:title"), article().headline]) {
    assert.ok(text.includes(PHRASE), text);
  }
  for (const text of [title(), h1()]) {
    assert.ok(text.startsWith(`How to ${PHRASE}`), text);
  }
});

test("the title is shorter than 60 characters", () => {
  assert.ok(title().length < 60, `${title().length} characters`);
});

test("the description is at most 150 characters and the same everywhere", () => {
  const description = metaName("description");
  assert.ok(description.length <= 150, `${description.length} characters`);
  assert.strictEqual(metaProp("og:description"), description);
  assert.strictEqual(article().description, description);
});

test("JSON-LD parses, and dateModified is not before datePublished", () => {
  assert.strictEqual(jsonLd().length, 2);
  const { datePublished, dateModified } = article();
  const published = Date.parse(datePublished);
  const modified = Date.parse(dateModified);
  assert.ok(!Number.isNaN(published), datePublished);
  assert.ok(!Number.isNaN(modified), dateModified);
  assert.ok(modified >= published);
});

test("the article URL has not moved", () => {
  assert.strictEqual(capture(/<link rel="canonical" href="([^"]*)">/, "canonical"), URL);
  assert.strictEqual(metaProp("og:url"), URL);
  assert.strictEqual(article().url, URL);
});

test("the summary and the test link sit between the h1 and the first h2", () => {
  /* Only inside <main>: the toolbar links to the same test. */
  const main = capture(/<main[^>]*>([\s\S]*?)<\/main>/, "<main>");
  const order = ["<h1>", "<ol>", 'href="/1-minute-typing-test/"', "<h2>"]
    .map((needle) => {
      const at = main.indexOf(needle);
      assert.ok(at >= 0, `${needle} not found in <main>`);
      return at;
    });
  assert.deepStrictEqual(order, [...order].sort((a, b) => a - b));
});

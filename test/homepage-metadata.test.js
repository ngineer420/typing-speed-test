/* Run with:  node --test
   Guards what the homepage says it is: the "WPM test" phrase in its title and
   h1, the brand on its marquee, and the article links that point at it. */

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const ARTICLES = path.join(ROOT, "articles");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

function capture(text, re, what) {
  const m = text.match(re);
  assert.ok(m, `${what} not found`);
  return m[1];
}

const title = () => capture(html, /<title>([^<]*)<\/title>/, "<title>");
const h1 = () => capture(html, /<h1[^>]*>([\s\S]*?)<\/h1>/, "<h1>");
const h1Span = (cls) =>
  capture(h1(), new RegExp(`<span class="${cls}"[^>]*>([^<]*)</span>`), `.${cls}`);

test("the title has the searched phrase and the brand, under 60 characters", () => {
  assert.ok(title().includes("WPM Test"), title());
  assert.ok(title().includes("WPM Flex"), title());
  assert.ok(title().length < 60, `${title().length} characters`);
});

test("og:title and twitter:title are the same as the title", () => {
  assert.strictEqual(
    capture(html, /<meta property="og:title" content="([^"]*)">/, "og:title"),
    title()
  );
  assert.strictEqual(
    capture(html, /<meta name="twitter:title" content="([^"]*)">/, "twitter:title"),
    title()
  );
});

test("the hidden h1 text contains the searched phrase", () => {
  assert.ok(h1Span("visually-hidden").includes("WPM test"), h1());
});

test("the visible marquee reads WPM Flex, with the space", () => {
  const marquee = (h1Span("mq-1") + h1Span("mq-2")).replace(/&nbsp;/g, " ");
  assert.strictEqual(marquee, "WPM Flex");
});

test("every article links to the homepage as a WPM test, in a body paragraph", () => {
  const files = fs.readdirSync(ARTICLES).filter((f) => f.endsWith(".html"));
  assert.ok(files.length > 0, "no articles found");
  for (const file of files) {
    const page = fs.readFileSync(path.join(ARTICLES, file), "utf8");
    /* Only paragraphs in <main>: the header and "Keep reading" do not count. */
    const main = capture(page, /<main[^>]*>([\s\S]*?)<\/main>/, `<main> in ${file}`);
    const links = [...main.matchAll(/<p[\s>][\s\S]*?<\/p>/g)].flatMap(([p]) =>
      [...p.matchAll(/<a href="\/">([\s\S]*?)<\/a>/g)].map((m) => m[1])
    );
    assert.ok(links.some((text) => text.includes("WPM test")), `${file}: ${links}`);
  }
});

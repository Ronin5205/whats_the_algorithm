import * as cheerio from "cheerio";
import sanitizeHtml from "sanitize-html";
import { chromium } from "playwright";

export const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
};

// Scoped strictly to .problem-statement so the tag/sidebar panel
// (which would reveal the quiz answer) is never included.
export function extractStatement(pageHtml) {
  const $ = cheerio.load(pageHtml);
  const statement = $(".problem-statement").first();
  if (statement.length === 0) return null;

  statement.find("script,style,.tex-graphics-error").remove();
  for (const attr of ["src", "href"]) {
    statement.find(`[${attr}]`).each((_, el) => {
      const node = $(el);
      const val = node.attr(attr);
      if (!val) return;
      if (val.startsWith("//")) node.attr(attr, `https:${val}`);
      else if (val.startsWith("/")) node.attr(attr, `https://codeforces.com${val}`);
    });
  }

  return sanitizeHtml(statement.html() ?? "", {
    allowedTags: [
      "div", "p", "span", "br", "b", "i", "strong", "em", "sup", "sub",
      "pre", "code", "table", "thead", "tbody", "tr", "td", "th",
      "img", "ul", "ol", "li", "a", "center",
    ],
    allowedAttributes: {
      img: ["src", "alt"],
      a: ["href"],
      "*": ["class"],
    },
    allowedSchemes: ["https"],
  });
}

// Cheap path: a plain HTTP fetch. Works unless Codeforces/Cloudflare
// challenges the request, which a static client can't solve.
export async function fetchViaHttp(url) {
  const res = await fetch(url, { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`status ${res.status}`);
  return res.text();
}

// Expensive fallback: a real (headless) browser executes the challenge JS
// like a normal visitor would. One browser instance is reused across
// calls within a process; only a lightweight page/context is opened and
// closed per call.
// Thrown when a problem genuinely has no HTML statement to scrape (e.g. its
// page redirects straight to a PDF download). Callers should treat this as
// a permanent, non-retryable outcome rather than a transient failure.
export class NoHtmlStatementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoHtmlStatementError";
  }
}

// Long bulk-scrape runs can churn through thousands of contexts on one
// browser instance; Playwright's driver-side bookkeeping for that many
// context create/close cycles accumulates in the Node process's own heap
// (distinct from Chromium's memory), eventually exhausting it. Recycling
// the browser periodically bounds that growth.
const MAX_CONTEXTS_PER_BROWSER = 200;

let browserPromise = null;
let contextsServed = 0;
function getBrowser() {
  if (!browserPromise) {
    contextsServed = 0;
    browserPromise = chromium.launch({ headless: true }).catch((err) => {
      browserPromise = null;
      throw err;
    });
  }
  return browserPromise;
}

export async function fetchViaBrowser(url, { waitForSelector } = {}) {
  if (contextsServed >= MAX_CONTEXTS_PER_BROWSER) {
    await closeBrowser();
  }
  const browser = await getBrowser();
  contextsServed += 1;
  // Some problems (e.g. gym/PDF-only statements) make this URL trigger a
  // file download instead of a page load. acceptDownloads: false makes
  // Playwright cancel that download outright rather than leaving the
  // context in a broken state that poisons the next call.
  const context = await browser.newContext({
    userAgent: BROWSER_HEADERS["User-Agent"],
    acceptDownloads: false,
  });
  try {
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
    if (waitForSelector) {
      await page.waitForSelector(waitForSelector, { timeout: 15_000 });
      return await page.content();
    }
    return (await page.textContent("body")) ?? "";
  } catch (err) {
    if (err.message?.includes("Download is starting")) {
      throw new NoHtmlStatementError(
        "Page triggered a file download instead of HTML (likely a PDF-only statement)"
      );
    }
    throw err;
  } finally {
    // Best-effort: if the download already corrupted this context, closing
    // it can itself throw — that must never mask the real error above or
    // block the caller from moving on to the next problem.
    await context.close().catch(() => {});
  }
}

export async function closeBrowser() {
  if (!browserPromise) return;
  const browser = await browserPromise.catch(() => null);
  browserPromise = null;
  await browser?.close();
}

// High-level helper shared by the live route and the bulk-scrape script:
// cheap fetch, browser fallback, then extract+sanitize. Throws if both the
// fetch and the browser fallback fail, or the page has no statement.
export async function scrapeStatement(contestId, index) {
  const url = `https://codeforces.com/problemset/problem/${contestId}/${index}`;
  let pageHtml;
  try {
    pageHtml = await fetchViaHttp(url);
  } catch {
    pageHtml = await fetchViaBrowser(url, { waitForSelector: ".problem-statement" });
  }

  const statementHtml = extractStatement(pageHtml);
  if (statementHtml === null) throw new Error("Problem statement not found on page");
  return statementHtml;
}

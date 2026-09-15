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
let browserPromise = null;
function getBrowser() {
  if (!browserPromise) {
    browserPromise = chromium.launch({ headless: true }).catch((err) => {
      browserPromise = null;
      throw err;
    });
  }
  return browserPromise;
}

export async function fetchViaBrowser(url, { waitForSelector } = {}) {
  const browser = await getBrowser();
  const context = await browser.newContext({ userAgent: BROWSER_HEADERS["User-Agent"] });
  try {
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
    if (waitForSelector) {
      await page.waitForSelector(waitForSelector, { timeout: 15_000 });
      return await page.content();
    }
    return (await page.textContent("body")) ?? "";
  } finally {
    await context.close();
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

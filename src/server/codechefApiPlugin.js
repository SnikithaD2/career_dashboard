// Runs only on the Node side (vite dev / vite preview), never shipped to
// the browser bundle. Because the fetch to codechef.com happens
// server-to-server here, there's no browser CORS to fight — the public
// CORS proxies (allorigins/codetabs) were flaky and are no longer needed
// for this one.
import * as cheerio from 'cheerio';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

async function fetchCodechefHtml(username) {
  const res = await fetch(`https://www.codechef.com/users/${encodeURIComponent(username)}`, {
    headers: { 'User-Agent': UA, Accept: 'text/html' },
  });
  if (!res.ok) throw new Error(`CodeChef responded with status ${res.status}.`);
  return await res.text();
}

function parseCodechefHtml(html) {
  const $ = cheerio.load(html);

  if (/page not found/i.test($('title').text()) || /user does not exist/i.test(html)) {
    throw new Error('CodeChef user not found.');
  }

  // Current rating — shown in a big number near the top of the profile.
  let rating = parseInt($('.rating-number').first().text().trim(), 10);
  if (Number.isNaN(rating)) rating = null;

  // "Highest Rating" is usually a small caption right under the rating number.
  let highest = null;
  $('.rating-header small, .rating-star + small, small').each((_, el) => {
    if (highest != null) return;
    const m = $(el).text().match(/Highest Rating[^\d]*(\d+)/i);
    if (m) highest = parseInt(m[1], 10);
  });

  // "Total Problems Solved" appears as a heading inside the problems-solved block.
  let solved = null;
  $('h3, h5, .problems-solved h3, section h3').each((_, el) => {
    if (solved != null) return;
    const m = $(el).text().match(/Total Problems Solved\s*:?\s*(\d+)/i);
    if (m) solved = parseInt(m[1], 10);
  });

  // Contest count + last contest date live in an inline rating-history script,
  // not the DOM, so we still need a small regex over the raw HTML for this part.
  let contests = null;
  let lastContestSeconds = null;
  const histMatch = html.match(/var\s+all_rating\s*=\s*(\[[\s\S]*?\]);/);
  if (histMatch) {
    try {
      const hist = JSON.parse(histMatch[1]);
      if (Array.isArray(hist) && hist.length) {
        contests = hist.length;
        const last = hist[hist.length - 1];
        if (rating == null) rating = parseInt(last.rating, 10) || null;
        if (last.end_date) lastContestSeconds = Math.floor(Date.parse(last.end_date.replace(' ', 'T')) / 1000);
      }
    } catch {
      // Page markup may have shifted — contests/lastSeen just stay null.
    }
  }

  if (rating == null && solved == null) {
    throw new Error('Could not parse CodeChef profile (page layout may have changed).');
  }

  return {
    rating: rating ?? 0,
    delta: rating && highest ? rating - highest : 0,
    solved,
    contests,
    lastSeen: lastContestSeconds,
  };
}

export function codechefApiPlugin() {
  const handler = async (req, res, next) => {
    const match = req.url.match(/^\/api\/codechef\/([^/?]+)/);
    if (!match) return next();
    const username = decodeURIComponent(match[1]);
    try {
      const html = await fetchCodechefHtml(username);
      const data = parseCodechefHtml(html);
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: true, ...data }));
    } catch (err) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: false, error: err.message || 'Failed to fetch CodeChef profile.' }));
    }
  };

  return {
    name: 'codechef-api',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

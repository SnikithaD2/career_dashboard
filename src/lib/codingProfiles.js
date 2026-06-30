export function relTime(dateOrTs) {
  if (!dateOrTs) return '—';
  const then = typeof dateOrTs === 'number' ? dateOrTs * 1000 : new Date(dateOrTs).getTime();
  if (isNaN(then)) return '—';
  const diffMs = Date.now() - then;
  const hrs = diffMs / 36e5;
  if (hrs < 1) return 'just now';
  if (hrs < 24) return `${Math.round(hrs)} hours ago`;
  const days = Math.round(hrs / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

export async function fetchCodeforces(handle) {
  const infoRes = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`);
  const info = await infoRes.json();
  if (info.status !== 'OK') throw new Error(info.comment || 'Codeforces user not found.');
  const u = info.result[0];

  const statusRes = await fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}`);
  const statusData = await statusRes.json();
  let solvedCount = 0;
  const lastSeen = u.lastOnlineTimeSeconds;
  if (statusData.status === 'OK') {
    const solvedSet = new Set();
    statusData.result.forEach((sub) => {
      if (sub.verdict === 'OK') solvedSet.add(`${sub.problem.contestId}-${sub.problem.index}`);
    });
    solvedCount = solvedSet.size;
  }

  const ratingRes = await fetch(`https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`);
  const ratingData = await ratingRes.json();
  const history = ratingData.status === 'OK' ? ratingData.result : [];
  const contests = history.length;
  const delta = history.length >= 2 ? history[history.length - 1].newRating - history[history.length - 2].newRating : 0;

  return { rating: u.rating ?? 0, delta, solved: solvedCount, contests, lastSeen: relTime(lastSeen) };
}

// Generic CORS proxy fallback — needed because some third-party APIs don't
// send Access-Control-Allow-Origin back to this app's origin.
async function corsProxyFetch(url) {
  // allorigins first: codetabs' free proxy has been intermittently
  // rejecting valid, correctly-formatted requests with 400s lately (a
  // known issue on their end, not specific to this app).
  const proxies = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
    `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(url)}`,
  ];
  let lastErr;
  for (const p of proxies) {
    try {
      const res = await fetch(p);
      if (!res.ok) throw new Error(`status ${res.status}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`Request failed via all proxies (${lastErr?.message || 'unknown error'}).`);
}

export async function fetchLeetcode(username) {
  // Community-run unofficial API — no official LeetCode public API exists.
  const base = `https://alfa-leetcode-api.onrender.com`;
  let profile;
  try {
    const res = await fetch(`${base}/${encodeURIComponent(username)}/solved`);
    if (!res.ok) throw new Error(`status ${res.status}`);
    profile = await res.json();
  } catch (e) {
    profile = await corsProxyFetch(`${base}/${encodeURIComponent(username)}/solved`);
  }
  if (!profile || profile.error || profile.errors) throw new Error('LeetCode user not found.');

  let contestData = {};
  try {
    const cRes = await fetch(`${base}/${encodeURIComponent(username)}/contest`);
    if (cRes.ok) contestData = await cRes.json();
  } catch (e) {
    /* contest data optional */
  }

  return {
    rating: Math.round(contestData.contestRating ?? 0) || 0,
    solved: profile.solvedProblem ?? profile.totalSolved ?? 0,
    contests: contestData.contestAttend ?? null,
    lastSeen: null,
  };
}

async function corsProxyFetchText(url) {
  const proxies = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
    `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(url)}`,
  ];
  let lastErr;
  for (const p of proxies) {
    try {
      const res = await fetch(p);
      if (!res.ok) throw new Error(`status ${res.status}`);
      const text = await res.text();
      if (!text || text.length < 200) throw new Error('empty response');
      return text;
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`Could not load page via any proxy (${lastErr?.message || 'unknown error'}).`);
}

async function scrapeCodechefProfile(username) {
  const html = await corsProxyFetchText(`https://www.codechef.com/users/${encodeURIComponent(username)}`);
  if (/Page Not Found|user does not exist/i.test(html)) throw new Error('CodeChef user not found.');

  let contests = null,
    ratingFromHistory = null,
    lastContestTs = null;
  const histMatch = html.match(/var\s+all_rating\s*=\s*(\[[\s\S]*?\]);/);
  if (histMatch) {
    try {
      const hist = JSON.parse(histMatch[1]);
      if (Array.isArray(hist) && hist.length) {
        contests = hist.length;
        const last = hist[hist.length - 1];
        ratingFromHistory = parseInt(last.rating, 10) || null;
        if (last.end_date) lastContestTs = Date.parse(last.end_date.replace(' ', 'T'));
      }
    } catch (e) {
      /* markup may have shifted */
    }
  }

  let rating = ratingFromHistory;
  if (!rating) {
    const ratingMatch = html.match(/rating-number["'][^>]*>\s*([\d]+)/i);
    if (ratingMatch) rating = parseInt(ratingMatch[1], 10);
  }

  let highest = null;
  const highestMatch = html.match(/Highest Rating[^\d]*(\d+)/i);
  if (highestMatch) highest = parseInt(highestMatch[1], 10);

  let solved = null;
  const solvedMatch =
    html.match(/Total Problems Solved\s*:?\s*<span[^>]*>\s*(\d+)/i) || html.match(/Total Problems Solved\s*:?\s*(\d+)/i);
  if (solvedMatch) solved = parseInt(solvedMatch[1], 10);

  if (rating == null && solved == null) throw new Error('Could not parse CodeChef profile (page layout may have changed).');

  return {
    rating: rating ?? 0,
    delta: rating && highest ? rating - highest : 0,
    solved,
    contests,
    lastSeen: lastContestTs ? relTime(lastContestTs) : null,
  };
}

export async function fetchCodechef(username) {
  // First choice: our own dev-server route (src/server/codechefApiPlugin.js),
  // which fetches codechef.com server-side and parses it with cheerio —
  // no browser CORS involved at all. Falls back to the old public-proxy
  // chain below if that route isn't available (e.g. a static deployment
  // with no Node server behind it).
  try {
    const res = await fetch(`/api/codechef/${encodeURIComponent(username)}`);
    const data = await res.json();
    if (res.ok && data.ok) {
      return {
        rating: data.rating ?? 0,
        delta: data.delta ?? 0,
        solved: data.solved,
        contests: data.contests,
        lastSeen: data.lastSeen ? relTime(data.lastSeen) : null,
      };
    }
    if (data?.error) throw new Error(data.error);
  } catch (localErr) {
    // fall through to the legacy scrape/proxy chain below
  }

  try {
    return await scrapeCodechefProfile(username);
  } catch (scrapeErr) {
    const sources = [
      {
        url: `https://codechef-api.vercel.app/handle/${encodeURIComponent(username)}`,
        normalize: (d) =>
          !d || d.success === false
            ? null
            : {
                rating: d.currentRating ?? 0,
                delta: d.currentRating && d.highestRating ? d.currentRating - d.highestRating : 0,
                solved: d.problemsSolved ?? null,
                contests: null,
                lastSeen: null,
              },
      },
      {
        url: `https://competeapi.vercel.app/user/codechef/${encodeURIComponent(username)}/`,
        normalize: (d) =>
          !d || d.error
            ? null
            : {
                rating: d.rating ?? d.currentRating ?? 0,
                delta: 0,
                solved: d.problemsSolved ?? d.fullySolved ?? null,
                contests: d.contestsParticipated ?? null,
                lastSeen: null,
              },
      },
    ];
    for (const src of sources) {
      try {
        const raw = await corsProxyFetch(src.url);
        const normalized = src.normalize(raw);
        if (normalized) return normalized;
      } catch (e) {
        /* try next source */
      }
    }
    throw scrapeErr;
  }
}

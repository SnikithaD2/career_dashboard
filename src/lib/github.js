export function parseGithubUsername(input) {
  const v = (input || '').trim();
  if (!v) return '';
  const m = v.match(/github\.com\/([A-Za-z0-9-]+)/i);
  if (m) return m[1];
  if (/^[A-Za-z0-9-]{1,39}$/.test(v)) return v;
  return '';
}

export async function fetchGithubData(username) {
  const profileRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`);
  if (profileRes.status === 404) throw new Error(`No GitHub user found for "${username}".`);
  if (profileRes.status === 403) throw new Error('GitHub API rate limit hit (60 requests/hour for unauthenticated requests). Try again later.');
  if (!profileRes.ok) throw new Error(`GitHub API error (${profileRes.status}) while fetching profile.`);
  const profile = await profileRes.json();

  const reposRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100`);
  if (reposRes.status === 403) throw new Error('GitHub API rate limit hit (60 requests/hour for unauthenticated requests). Try again later.');
  if (!reposRes.ok) throw new Error(`GitHub API error (${reposRes.status}) while fetching repos.`);
  const repos = await reposRes.json();

  return { profile, repos };
}

export function summarizeGithubData(profile, repos) {
  const nonForkRepos = (repos || []).filter((r) => !r.fork);
  const sortedByStars = [...nonForkRepos].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));
  const topRepos = sortedByStars.slice(0, 12).map((r) => ({
    name: r.name,
    description: r.description || '',
    language: r.language || '',
    stars: r.stargazers_count || 0,
    forks: r.forks_count || 0,
    topics: r.topics || [],
    has_readme_guess: !!r.description,
    updated_at: r.updated_at,
    archived: !!r.archived,
  }));
  const languageCounts = {};
  nonForkRepos.forEach((r) => {
    if (r.language) languageCounts[r.language] = (languageCounts[r.language] || 0) + 1;
  });
  const totalStars = nonForkRepos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const totalForks = nonForkRepos.reduce((s, r) => s + (r.forks_count || 0), 0);

  return {
    username: profile.login,
    name: profile.name || '',
    bio: profile.bio || '',
    company: profile.company || '',
    location: profile.location || '',
    blog: profile.blog || '',
    public_repos: profile.public_repos,
    followers: profile.followers,
    following: profile.following,
    account_created: profile.created_at,
    has_avatar: !!profile.avatar_url,
    has_bio: !!profile.bio,
    has_blog_or_website: !!profile.blog,
    total_non_fork_repos: nonForkRepos.length,
    total_stars: totalStars,
    total_forks: totalForks,
    languages_used: languageCounts,
    top_repos: topRepos,
  };
}

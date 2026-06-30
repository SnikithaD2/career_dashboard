import { useState } from 'react';
import { Topbar, ApiKeyWarning } from '../components/Topbar';
import ProgressSteps from '../components/ProgressSteps';
import CategoryGrid from '../components/CategoryGrid';
import ListCard from '../components/ListCard';
import { callGroq, hasGroqKey } from '../lib/groq';
import { GITHUB_ANALYSIS_PROMPT } from '../lib/prompts';
import { parseGithubUsername, fetchGithubData, summarizeGithubData } from '../lib/github';
import { scoreColor } from '../lib/format';
import { useScores } from '../context/ScoresContext';

const CAT_LABELS = {
  project_diversity: 'Project diversity',
  documentation: 'Documentation',
  activity_consistency: 'Activity',
  code_quality_signals: 'Code quality signals',
  popularity_traction: 'Popularity & traction',
};

const STEP_DEFS = [
  { id: 'fetch', label: 'Fetching GitHub profile & repos' },
  { id: 'analyze', label: 'Analyzing profile with Groq' },
];

export default function GithubInsightsPage() {
  const { setGithub } = useScores();
  const [urlInput, setUrlInput] = useState('');
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  const [analysis, setAnalysis] = useState(null);
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [showResults, setShowResults] = useState(false);

  const username = parseGithubUsername(urlInput);

  function setStep(id, status) {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  }

  function reset() {
    setUrlInput('');
    setAnalysis(null);
    setProfile(null);
    setSummary(null);
    setShowResults(false);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  }

  async function run() {
    if (!hasGroqKey() || !username) return;
    setRunning(true);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
    try {
      setStep('fetch', 'active');
      const { profile: p, repos } = await fetchGithubData(username);
      setProfile(p);
      const sum = summarizeGithubData(p, repos);
      setSummary(sum);
      setStep('fetch', 'done');

      setStep('analyze', 'active');
      const a = await callGroq(GITHUB_ANALYSIS_PROMPT(sum));
      setAnalysis(a);
      setGithub(a);
      setStep('analyze', 'done');

      setShowResults(true);
    } catch (err) {
      setSteps((prev) => prev.map((s) => (s.status === 'active' ? { ...s, status: 'error' } : s)));
      alert(err.message || 'Something went wrong during the GitHub analysis.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <Topbar title="GitHub Insights" tag="Groq-powered profile review" />
      <div className="page">
        <ApiKeyWarning />

        {!showResults && (
          <div>
            <div className="panel" style={{ marginBottom: 18 }}>
              <h3>GitHub profile URL</h3>
              <div className="desc">Paste a profile URL like <code>https://github.com/username</code>, or just the username. We pull public profile + repo data from the GitHub API, then ask Groq to score and suggest improvements.</div>
              <div className="field" style={{ marginBottom: 0 }}>
                <input type="text" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="https://github.com/octocat" />
                <div className="field-hint">
                  {username ? `Will look up: ${username}` : urlInput.trim() ? 'Could not parse a username from that input' : ''}
                </div>
              </div>
            </div>

            <button className="btn-analyze" disabled={!username || running} onClick={run}>Analyze profile</button>
            {running && <ProgressSteps steps={steps} />}
          </div>
        )}

        {showResults && analysis && profile && summary && (
          <Results a={analysis} profile={profile} summary={summary} onReset={reset} />
        )}
      </div>
    </div>
  );
}

function Results({ a, profile, summary, onReset }) {
  const overall = a.overall_score ?? 0;
  return (
    <div>
      <div className="results-head">
        <div className="score-stamp" style={{ borderColor: scoreColor(overall), color: scoreColor(overall) }}>
          <div className="num">{overall}</div>
          <div className="lbl">Profile Score</div>
        </div>
        <div className="verdict-block">
          <div className="vh">{profile.login || ''}{profile.name ? ' · ' + profile.name : ''}</div>
          <p>{a.summary_verdict || ''}</p>
          <p style={{ marginTop: 8, fontSize: 13, color: 'var(--slate)' }}>{summary.public_repos} public repos · {summary.followers} followers · {summary.total_stars} total stars</p>
        </div>
      </div>

      <CategoryGrid labels={CAT_LABELS} scores={a.category_scores} />

      <div className="two-col">
        <ListCard title="Strengths" items={a.strengths} variant="strengths" />
        <ListCard title="Weaknesses" items={a.weaknesses} variant="weaknesses" />
      </div>

      <div className="panel">
        <h3>Missing elements</h3>
        <div className="desc">Things that tend to make a GitHub profile look stronger to recruiters and ATS-adjacent screening.</div>
        <div className="kw-wrap">
          {a.missing_elements?.length ? a.missing_elements.map((k, i) => <span className="kw-chip" key={i}>{k}</span>) : <span style={{ color: 'var(--slate-dim)', fontSize: 13 }}>None flagged</span>}
        </div>
      </div>

      <div className="panel">
        <h3>Repos worth featuring</h3>
        {a.repo_highlights?.length ? (
          a.repo_highlights.map((rh, i) => (
            <div className="rewrite-card" key={i}>
              <div className="rw-label">{rh.name || ''}</div>
              <div className="rw-new">{rh.why_it_stands_out || ''}</div>
            </div>
          ))
        ) : (
          <div style={{ color: 'var(--slate-dim)', fontSize: 13 }}>No highlights suggested.</div>
        )}
      </div>

      <div className="panel">
        <h3>Suggestions</h3>
        <ul style={{ listStyle: 'none' }}>
          {a.suggestions?.length ? (
            a.suggestions.map((s, i) => (
              <li key={i} style={{ fontSize: 13.5, lineHeight: 1.6, padding: '7px 0', borderBottom: '1px solid var(--paper-dim)' }}>{s}</li>
            ))
          ) : (
            <li style={{ color: 'var(--slate-dim)', fontSize: 13 }}>None listed</li>
          )}
        </ul>
      </div>

      <div className="reset-row">
        <button className="btn-ghost" onClick={onReset}>Analyze a different profile</button>
      </div>
    </div>
  );
}

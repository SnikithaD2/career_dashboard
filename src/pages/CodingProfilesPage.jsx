import { useState } from 'react';
import { Topbar, ApiKeyWarning } from '../components/Topbar';
import ProgressSteps from '../components/ProgressSteps';
import CategoryGrid from '../components/CategoryGrid';
import ListCard from '../components/ListCard';
import { fetchLeetcode, fetchCodeforces, fetchCodechef } from '../lib/codingProfiles';
import { callGroq, hasGroqKey } from '../lib/groq';
import { scoreColor } from '../lib/format';
import { useScores } from '../context/ScoresContext';

const STEP_DEFS = [
  { id: 'lc', label: 'Fetching LeetCode stats' },
  { id: 'cf', label: 'Fetching Codeforces stats' },
  { id: 'cc', label: 'Fetching CodeChef stats' },
  { id: 'analyze', label: 'Scoring employability with Groq' },
];

const CAT_LABELS = {
  problem_solving_depth: 'Problem-solving depth',
  consistency: 'Consistency',
  competitive_performance: 'Competitive performance',
  breadth_across_platforms: 'Breadth across platforms',
  interview_readiness: 'Interview readiness',
};

const leetIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFA116" strokeWidth="2"><path d="M16 3l-9 9 6 7"/><path d="M9 14h9"/></svg>
);
const cfIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1F8ACB" strokeWidth="2"><rect x="3" y="10" width="4" height="11"/><rect x="10" y="5" width="4" height="16"/><rect x="17" y="13" width="4" height="8"/></svg>
);
const ccIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5B4638" strokeWidth="2"><circle cx="12" cy="12" r="9"/></svg>
);

const CODING_PROFILES_ANALYSIS_PROMPT = (summary) => `You are a senior technical recruiter and interview coach evaluating a candidate's competitive programming profiles (LeetCode, Codeforces, CodeChef) as a signal of their employability for software engineering roles. You will be given a structured JSON summary of whichever of these platforms the candidate provided.

Return ONLY valid JSON (no markdown fences, no commentary) with exactly this shape:
{
  "overall_score": 0,
  "category_scores": {
    "problem_solving_depth": 0,
    "consistency": 0,
    "competitive_performance": 0,
    "breadth_across_platforms": 0,
    "interview_readiness": 0
  },
  "summary_verdict": "",
  "strengths": [],
  "weaknesses": [],
  "platform_suggestions": [{"platform": "", "suggestion": ""}],
  "suggestions": []
}
Rules:
- All scores are integers 0-100.
- "overall_score" reflects how strong this profile data would look to a recruiter or as a proxy signal in a hiring pipeline, not just raw rating.
- If a platform's data is missing or an error occurred fetching it, do not penalize "breadth_across_platforms" harshly for a single missing platform, but do note it as a gap in "weaknesses" or "platform_suggestions" if the candidate would benefit from having a presence there.
- "platform_suggestions" should contain one entry per platform actually provided (skip platforms with no data), each with a concrete, specific suggestion based on that platform's numbers (e.g. low contest count, low solved count, rating plateaued, inactivity).
- "suggestions" should be 4-8 concrete, actionable, role-relevant steps to improve employability signal overall (e.g. specific problem categories to focus on, contest frequency, diversifying platforms, building a portfolio around solved problems).
- Be specific and critical, like an experienced recruiter who reviews many candidate profiles. Do not invent data not present in the summary.

CODING PROFILES SUMMARY:
${JSON.stringify(summary)}`;

export default function CodingProfilesPage() {
  const { setCoding } = useScores();
  const [lc, setLc] = useState('');
  const [cf, setCf] = useState('');
  const [cc, setCc] = useState('');
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  const [results, setResults] = useState(null); // { lcData, lcErr, cfData, cfErr, ccData, ccErr }
  const [analysis, setAnalysis] = useState(null);

  function setStep(id, status) {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  }

  async function run() {
    setRunning(true);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
    setResults(null);
    setAnalysis(null);

    let lcData = null, cfData = null, ccData = null, lcErr = null, cfErr = null, ccErr = null;

    setStep('lc', lc ? 'active' : 'done');
    if (lc) {
      try { lcData = await fetchLeetcode(lc); setStep('lc', 'done'); }
      catch (e) { lcErr = e.message; setStep('lc', 'error'); }
    }

    setStep('cf', cf ? 'active' : 'done');
    if (cf) {
      try { cfData = await fetchCodeforces(cf); setStep('cf', 'done'); }
      catch (e) { cfErr = e.message; setStep('cf', 'error'); }
    }

    setStep('cc', cc ? 'active' : 'done');
    if (cc) {
      try { ccData = await fetchCodechef(cc); setStep('cc', 'done'); }
      catch (e) { ccErr = e.message; setStep('cc', 'error'); }
    }

    setResults({ lcData, lcErr, cfData, cfErr, ccData, ccErr });

    // Only run the Groq analysis if at least one platform returned data
    // and a key is configured — otherwise there's nothing to score.
    const hasAnyData = lcData || cfData || ccData;
    let analysisResult = null;
    if (hasAnyData && hasGroqKey()) {
      setStep('analyze', 'active');
      try {
        const summary = {
          leetcode: lc ? (lcData ? { handle: lc, ...lcData } : { handle: lc, error: lcErr }) : null,
          codeforces: cf ? (cfData ? { handle: cf, ...cfData } : { handle: cf, error: cfErr }) : null,
          codechef: cc ? (ccData ? { handle: cc, ...ccData } : { handle: cc, error: ccErr }) : null,
        };
        analysisResult = await callGroq(CODING_PROFILES_ANALYSIS_PROMPT(summary));
        setAnalysis(analysisResult);
        setStep('analyze', 'done');
      } catch (err) {
        setStep('analyze', 'error');
        alert(err.message || 'Something went wrong scoring these profiles.');
      }
    } else {
      setStep('analyze', 'done');
    }

    setCoding({ lc, cf, cc, lcData, cfData, ccData, lcErr, cfErr, ccErr, analysis: analysisResult });

    setRunning(false);
  }

  return (
    <div>
      <Topbar title="Coding Profiles" tag="LeetCode · Codeforces · CodeChef" />
      <div className="page">
        <ApiKeyWarning />

        <div className="panel" style={{ marginBottom: 18 }}>
          <h3>Handles</h3>
          <div className="desc">Enter the student's username on each platform. LeetCode and CodeChef stats come from unofficial third-party APIs, since neither platform offers a public API — leave a field blank to skip it.</div>
          <div className="cat-grid" style={{ margin: '0 0 18px' }}>
            <div className="field" style={{ marginBottom: 0 }}><label>LeetCode username</label><input type="text" value={lc} onChange={(e) => setLc(e.target.value)} placeholder="e.g. octocat" /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>Codeforces handle</label><input type="text" value={cf} onChange={(e) => setCf(e.target.value)} placeholder="e.g. tourist" /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>CodeChef username</label><input type="text" value={cc} onChange={(e) => setCc(e.target.value)} placeholder="e.g. gennady.korotkevich" /></div>
          </div>
          <button className="btn-analyze" disabled={running} onClick={run}>Fetch profiles & score</button>
        </div>

        {running && <ProgressSteps steps={steps} />}

        {results && (
          <div className="cat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px,1fr))', marginTop: 22, marginBottom: 22 }}>
            <PlatformCard name="LeetCode" icon={leetIcon} data={results.lcData} err={results.lcErr} />
            <PlatformCard name="Codeforces" icon={cfIcon} data={results.cfData} err={results.cfErr} />
            <PlatformCard name="CodeChef" icon={ccIcon} data={results.ccData} err={results.ccErr} />
          </div>
        )}

        {analysis && <AnalysisResults a={analysis} />}
      </div>
    </div>
  );
}

function PlatformCard({ name, icon, data, err }) {
  if (err) {
    return (
      <div className="platform-card error">
        <div className="ph"><div className="ph-name">{icon}{name}</div></div>
        ⚠ {err}
      </div>
    );
  }
  if (!data) {
    return <div className="platform-card empty">{name} — no handle entered</div>;
  }
  const deltaKnown = typeof data.delta === 'number' && data.delta !== 0;
  return (
    <div className="platform-card">
      <div className="ph"><div className="ph-name">{icon}{name}</div></div>
      <div className="pv">{data.rating ?? '—'}</div>
      {deltaKnown ? (
        <div className={`pd ${data.delta > 0 ? 'up' : 'down'}`}>{data.delta > 0 ? '↗' : '↘'} {data.delta > 0 ? '+' : ''}{data.delta}</div>
      ) : (
        <div className="pd" style={{ color: 'var(--slate-dim)' }}>—</div>
      )}
      <div className="pstat-row">
        <div className="pstat-box"><div className="pl">Problems Solved</div><div className="pn">{data.solved ?? '—'}</div></div>
        <div className="pstat-row two">
          <div className="pstat-box"><div className="pl">Contests</div><div className="pn">{data.contests ?? '—'}</div></div>
          <div className="pstat-box"><div className="pl">Last Seen</div><div className="pn">{data.lastSeen ?? '—'}</div></div>
        </div>
      </div>
    </div>
  );
}

function AnalysisResults({ a }) {
  const overall = a.overall_score ?? 0;
  return (
    <div>
      <div className="results-head">
        <div className="score-stamp" style={{ borderColor: scoreColor(overall), color: scoreColor(overall) }}>
          <div className="num">{overall}</div>
          <div className="lbl">Coding Profiles Score</div>
        </div>
        <div className="verdict-block">
          <div className="vh">Verdict</div>
          <p>{a.summary_verdict || ''}</p>
        </div>
      </div>

      <CategoryGrid labels={CAT_LABELS} scores={a.category_scores} />

      <div className="two-col">
        <ListCard title="Strengths" items={a.strengths} variant="strengths" />
        <ListCard title="Weaknesses" items={a.weaknesses} variant="weaknesses" />
      </div>

      {a.platform_suggestions?.length > 0 && (
        <div className="panel">
          <h3>Per-platform suggestions</h3>
          <div className="desc">Specific, numbers-based feedback for each platform you provided a handle for.</div>
          {a.platform_suggestions.map((p, i) => (
            <div className="rewrite-card" key={i}>
              <div className="rw-label">{p.platform || 'Platform'}</div>
              <div className="rw-new">{p.suggestion || ''}</div>
            </div>
          ))}
        </div>
      )}

      <div className="panel">
        <h3>Suggestions to improve employability</h3>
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
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Topbar, ApiKeyWarning } from '../components/Topbar';
import CategoryGrid from '../components/CategoryGrid';
import ListCard from '../components/ListCard';
import { useScores } from '../context/ScoresContext';
import { callGroq, hasGroqKey } from '../lib/groq';
import { OVERALL_EMPLOYABILITY_PROMPT } from '../lib/prompts';
import { scoreColor } from '../lib/format';

const OVERALL_CAT_LABELS = {
  resume: 'Resume',
  github: 'GitHub',
  linkedin: 'LinkedIn',
  coding_profiles: 'Coding profiles',
};

function SectionCard({ icon, title, hint, filled, scoreLabel, scoreValue, verdict, onClick }) {
  return (
    <button className={`dash-card ${filled ? 'filled' : 'empty'}`} onClick={onClick}>
      <div className="dc-top">
        <div className="dc-icon">{icon}</div>
        {filled ? (
          <div className="dc-score" style={{ color: scoreColor(scoreValue ?? 0) }}>
            {scoreLabel}
          </div>
        ) : (
          <div className="dc-pill">To do</div>
        )}
      </div>
      <div className="dc-title">{title}</div>
      <div className="dc-sub">{filled ? (verdict || 'Looks good — open to review details.') : hint}</div>
      <div className="dc-cta">{filled ? 'View details' : 'Add this'} <span aria-hidden>→</span></div>
    </button>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const scores = useScores();
  const { resume, github, linkedin, coding, overall, setOverall } = scores;
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  const lcOk = coding?.lcData && !coding?.lcErr;
  const cfOk = coding?.cfData && !coding?.cfErr;
  const ccOk = coding?.ccData && !coding?.ccErr;

  const sections = [
    {
      key: 'resume', title: 'Resume', hint: 'Upload your resume to get an ATS score.',
      filled: !!resume, scoreValue: resume?.overall_score, scoreLabel: resume ? `${resume.overall_score}/100` : '',
      verdict: resume?.summary_verdict, route: '/resume',
      icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 2h6l1 4H8l1-4z"/><path d="M5 6h14l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6z"/><path d="M9 11h6M9 15h4"/></svg>),
    },
    {
      key: 'github', title: 'GitHub', hint: 'Add your GitHub profile to get reviewed.',
      filled: !!github, scoreValue: github?.overall_score, scoreLabel: github ? `${github.overall_score}/100` : '',
      verdict: github?.summary_verdict, route: '/github',
      icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.5 0-.24-.01-1.03-.01-1.87-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.34 1.12 2.91.86.09-.66.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.74-.1-.26-.45-1.32.1-2.75 0 0 .84-.27 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.43.2 2.49.1 2.75.64.71 1.03 1.62 1.03 2.74 0 3.93-2.34 4.79-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .28.18.61.69.5C19.14 20.61 22 16.78 22 12.25 22 6.58 17.52 2 12 2z"/></svg>),
    },
    {
      key: 'linkedin', title: 'LinkedIn', hint: 'Paste or upload your LinkedIn profile.',
      filled: !!linkedin, scoreValue: linkedin?.overall_score, scoreLabel: linkedin ? `${linkedin.overall_score}/100` : '',
      verdict: linkedin?.summary_verdict, route: '/linkedin',
      icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 11v5"/><circle cx="8" cy="8" r="1"/><path d="M12 16v-3a2 2 0 0 1 4 0v3"/><path d="M12 11v5"/></svg>),
    },
    {
      key: 'leetcode', title: 'LeetCode', hint: 'Add your LeetCode username.',
      filled: !!lcOk, scoreValue: lcOk ? 75 : 0, scoreLabel: lcOk ? `Rating ${coding.lcData.rating ?? '—'}` : '',
      verdict: lcOk ? `${coding.lcData.solved ?? '—'} problems solved` : '', route: '/coding',
      icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M16 3l-9 9 6 7"/><path d="M9 14h9"/></svg>),
    },
    {
      key: 'codeforces', title: 'Codeforces', hint: 'Add your Codeforces handle.',
      filled: !!cfOk, scoreValue: cfOk ? 75 : 0, scoreLabel: cfOk ? `Rating ${coding.cfData.rating ?? '—'}` : '',
      verdict: cfOk ? `${coding.cfData.solved ?? '—'} problems solved` : '', route: '/coding',
      icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="10" width="4" height="11"/><rect x="10" y="5" width="4" height="16"/><rect x="17" y="13" width="4" height="8"/></svg>),
    },
    {
      key: 'codechef', title: 'CodeChef', hint: 'Add your CodeChef username.',
      filled: !!ccOk, scoreValue: ccOk ? 75 : 0, scoreLabel: ccOk ? `Rating ${coding.ccData.rating ?? '—'}` : '',
      verdict: ccOk ? `${coding.ccData.solved ?? '—'} problems solved` : '', route: '/coding',
      icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/></svg>),
    },
  ];

  const filledCount = sections.filter((s) => s.filled).length;
  const allFilled = filledCount === sections.length;

  async function generateOverall() {
    setGenError('');
    if (!hasGroqKey()) { setGenError('Add a Groq API key in Settings first.'); return; }
    setGenerating(true);
    try {
      const summary = {
        resume: resume ? {
          overall_score: resume.overall_score, verdict: resume.summary_verdict,
          strengths: resume.strengths, weaknesses: resume.weaknesses,
        } : null,
        github: github ? {
          overall_score: github.overall_score, verdict: github.summary_verdict,
          strengths: github.strengths, weaknesses: github.weaknesses,
        } : null,
        linkedin: linkedin ? {
          overall_score: linkedin.overall_score, verdict: linkedin.summary_verdict,
          strengths: linkedin.strengths, weaknesses: linkedin.weaknesses,
        } : null,
        coding_profiles: {
          leetcode: lcOk ? coding.lcData : null,
          codeforces: cfOk ? coding.cfData : null,
          codechef: ccOk ? coding.ccData : null,
          combined_analysis: coding?.analysis ? {
            overall_score: coding.analysis.overall_score, verdict: coding.analysis.summary_verdict,
          } : null,
        },
      };
      const result = await callGroq(OVERALL_EMPLOYABILITY_PROMPT(summary));
      setOverall(result);
    } catch (err) {
      setGenError(err.message || 'Something went wrong generating the overall score.');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div>
      <Topbar title="Dashboard" tag="Your complete profile, in one place" />
      <div className="page">
        <ApiKeyWarning />

        <div className="dash-intro">
          <div>
            <h2 className="dash-h2">Hey there 👋</h2>
            <p className="dash-p">
              {allFilled
                ? "You've filled in every section — generate your overall employability score below."
                : `${filledCount} of ${sections.length} sections done. Click any card below to fill in what's missing.`}
            </p>
          </div>
          <div className="dash-progress">
            <div className="dash-progress-ring" style={{ '--pct': `${(filledCount / sections.length) * 100}%` }}>
              <span>{filledCount}/{sections.length}</span>
            </div>
          </div>
        </div>

        <div className="dash-grid">
          {sections.map((s) => (
            <SectionCard
              key={s.key}
              icon={s.icon}
              title={s.title}
              hint={s.hint}
              filled={s.filled}
              scoreLabel={s.scoreLabel}
              scoreValue={s.scoreValue}
              verdict={s.verdict}
              onClick={() => navigate(s.route)}
            />
          ))}
        </div>

        <div className="panel dash-generate">
          <h3>Overall employability score</h3>
          <div className="desc">
            {allFilled
              ? "We'll weigh your resume, GitHub, LinkedIn, and coding profiles together — the way a recruiter actually would — and tell you exactly what to focus on next."
              : 'Fill in every section above to unlock your combined employability score.'}
          </div>
          {genError && <div className="auth-error" style={{ marginBottom: 16 }}>{genError}</div>}
          <button className="btn-analyze" disabled={!allFilled || generating} onClick={generateOverall}>
            {generating ? 'Crunching your profile…' : 'Generate overall score'}
          </button>
        </div>

        {overall && (
          <div>
            <div className="results-head">
              <div className="score-stamp" style={{ borderColor: scoreColor(overall.overall_score ?? 0), color: scoreColor(overall.overall_score ?? 0) }}>
                <div className="num">{overall.overall_score ?? 0}</div>
                <div className="lbl">Employability</div>
              </div>
              <div className="verdict-block">
                <div className="vh">{overall.headline || 'Verdict'}</div>
                <p>{overall.verdict || ''}</p>
              </div>
            </div>

            <CategoryGrid labels={OVERALL_CAT_LABELS} scores={overall.category_scores} />

            <div className="panel">
              <h3>Where to focus first</h3>
              <div className="desc">Ordered by priority — start from the top.</div>
              {overall.top_focus_areas?.length ? (
                overall.top_focus_areas.map((f, i) => (
                  <div className="rewrite-card" key={i}>
                    <div className="rw-label">{i + 1}. {f.title || ''}</div>
                    <div className="rw-orig" style={{ textDecoration: 'none', color: 'var(--slate)' }}>{f.why_it_matters || ''}</div>
                    <div className="rw-new">→ {f.action || ''}</div>
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--slate-dim)', fontSize: 13 }}>None listed</div>
              )}
            </div>

            <div className="two-col">
              <ListCard title="Strengths" items={overall.strengths} variant="strengths" />
              <ListCard title="Risks" items={overall.risks} variant="weaknesses" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

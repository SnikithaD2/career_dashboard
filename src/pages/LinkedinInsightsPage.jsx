import { useState } from 'react';
import { Topbar, ApiKeyWarning } from '../components/Topbar';
import FileDropzone from '../components/FileDropzone';
import ProgressSteps from '../components/ProgressSteps';
import CategoryGrid from '../components/CategoryGrid';
import ListCard from '../components/ListCard';
import { extractTextFromFile } from '../lib/pdf';
import { callGroq, hasGroqKey } from '../lib/groq';
import { LINKEDIN_EXTRACT_PROMPT, LINKEDIN_ANALYSIS_PROMPT } from '../lib/prompts';
import { scoreColor, scoreDimBg } from '../lib/format';
import { useScores } from '../context/ScoresContext';

const CAT_LABELS = {
  headline_clarity: 'Headline clarity',
  about_section: 'About section',
  experience_detail: 'Experience detail',
  skills_keyword_coverage: 'Skills coverage',
  completeness: 'Completeness',
};

const STEP_DEFS = [
  { id: 'read', label: 'Reading profile content' },
  { id: 'parse', label: 'Parsing profile sections with Groq' },
  { id: 'score', label: 'Running full profile analysis & scoring' },
];

export default function LinkedinInsightsPage() {
  const { setLinkedin } = useScores();
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  const [extracted, setExtracted] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [showResults, setShowResults] = useState(false);

  const ready = text.trim().length > 50 || !!file;

  function setStep(id, status) {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  }

  function reset() {
    setText('');
    setFile(null);
    setExtracted(null);
    setAnalysis(null);
    setShowResults(false);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  }

  async function getSourceText() {
    if (file) return await extractTextFromFile(file);
    return text;
  }

  async function run() {
    if (!hasGroqKey() || !ready) return;
    setRunning(true);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
    try {
      setStep('read', 'active');
      const profileText = await getSourceText();
      if (!profileText || profileText.trim().length < 50) throw new Error('Not enough profile content to analyze. Paste more of your profile or upload a PDF export.');
      setStep('read', 'done');

      setStep('parse', 'active');
      const ex = await callGroq(LINKEDIN_EXTRACT_PROMPT(profileText));
      setExtracted(ex);
      setStep('parse', 'done');

      setStep('score', 'active');
      const a = await callGroq(LINKEDIN_ANALYSIS_PROMPT(ex));
      setAnalysis(a);
      setLinkedin(a);
      setStep('score', 'done');

      setShowResults(true);
    } catch (err) {
      setSteps((prev) => prev.map((s) => (s.status === 'active' ? { ...s, status: 'error' } : s)));
      alert(err.message || 'Something went wrong during the LinkedIn analysis.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <Topbar title="LinkedIn Insights" tag="Groq-powered profile review" />
      <div className="page">
        <ApiKeyWarning />

        {!showResults && (
          <div>
            <div className="panel" style={{ marginBottom: 18 }}>
              <h3>Your LinkedIn profile</h3>
              <div className="desc">LinkedIn doesn't allow pulling profile data from a URL directly, so paste your profile content below — easiest way is opening your profile, clicking "More" → "Save to PDF", then opening that PDF and copying the text in. Or just paste your headline, About section, experience, and skills.</div>
              <div className="field" style={{ marginBottom: 0 }}>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste your LinkedIn profile text here — headline, About, Experience, Education, Skills, everything you've got."
                />
                <div className="field-hint">More complete profile text gives a more accurate analysis.</div>
              </div>
            </div>

            <div className="panel" style={{ marginBottom: 18 }}>
              <h3>Or upload a PDF export</h3>
              <div className="desc">Optional — if you saved your profile as a PDF, upload it here instead of pasting text.</div>
              <FileDropzone
                compact
                accept=".pdf"
                title="Upload LinkedIn PDF export"
                hint=".pdf"
                file={file}
                onFile={(f) => { setFile(f); setShowResults(false); setExtracted(null); setAnalysis(null); }}
                onRemove={() => setFile(null)}
              />
            </div>

            <button className="btn-analyze" disabled={!ready || running} onClick={run}>Analyze profile</button>
            {running && <ProgressSteps steps={steps} />}
          </div>
        )}

        {showResults && analysis && (
          <Results a={analysis} ex={extracted} onReset={reset} />
        )}
      </div>
    </div>
  );
}

function Results({ a, ex, onReset }) {
  const overall = a.overall_score ?? 0;
  return (
    <div>
      <div className="results-head">
        <div className="score-stamp" style={{ borderColor: scoreColor(overall), color: scoreColor(overall) }}>
          <div className="num">{overall}</div>
          <div className="lbl">Profile Score</div>
        </div>
        <div className="verdict-block">
          <div className="vh">{ex?.name || 'Profile'}{ex?.headline ? ' · ' + ex.headline : ''}</div>
          <p>{a.summary_verdict || ''}</p>
        </div>
      </div>

      <CategoryGrid labels={CAT_LABELS} scores={a.category_scores} />

      <div className="two-col">
        <ListCard title="Strengths" items={a.strengths} variant="strengths" />
        <ListCard title="Weaknesses" items={a.weaknesses} variant="weaknesses" />
      </div>

      <div className="panel">
        <h3>Missing keywords</h3>
        <div className="desc">Terms commonly expected for this kind of profile that didn't surface.</div>
        <div className="kw-wrap">
          {a.missing_keywords?.length ? a.missing_keywords.map((k, i) => <span className="kw-chip" key={i}>{k}</span>) : <span style={{ color: 'var(--slate-dim)', fontSize: 13 }}>None flagged</span>}
        </div>
      </div>

      <div className="panel">
        <h3>Section-by-section feedback</h3>
        {Object.entries(a.section_feedback || {}).map(([key, val]) => (
          <div className="section-card" key={key}>
            <div className="sc-head">
              <div className="sc-title">{CAT_LABELS[key] || key.replace(/_/g, ' ')}</div>
              <div className="sc-score" style={{ background: scoreDimBg(val.score || 0), color: scoreColor(val.score || 0) }}>
                {val.score ?? '–'} / 100
              </div>
            </div>
            <div className="sc-issues"><strong>Issues:</strong> {val.issues || '—'}</div>
            <div className="sc-issues"><strong>Suggestions:</strong> {val.suggestions || '—'}</div>
          </div>
        ))}
      </div>

      <div className="panel">
        <h3>Suggested rewrites</h3>
        <div className="desc">Concrete before/after edits pulled directly from your profile content.</div>
        {a.suggested_rewrites?.length ? (
          a.suggested_rewrites.map((r, i) => (
            <div className="rewrite-card" key={i}>
              <div className="rw-label">{r.section || 'Edit'}</div>
              <div className="rw-orig">{r.original || ''}</div>
              <div className="rw-new">→ {r.suggested || ''}</div>
            </div>
          ))
        ) : (
          <div style={{ color: 'var(--slate-dim)', fontSize: 13 }}>No rewrites suggested.</div>
        )}
      </div>

      <div className="reset-row">
        <button className="btn-ghost" onClick={onReset}>Analyze a different profile</button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Topbar, ApiKeyWarning } from '../components/Topbar';
import FileDropzone from '../components/FileDropzone';
import ProgressSteps from '../components/ProgressSteps';
import CategoryGrid from '../components/CategoryGrid';
import ListCard from '../components/ListCard';
import { extractTextFromFile } from '../lib/pdf';
import { callGroq, hasGroqKey } from '../lib/groq';
import { RESUME_VS_JD_PROMPT } from '../lib/prompts';
import { scoreColor, verdictColors } from '../lib/format';

const CAT_LABELS = {
  keyword_match: 'Keyword match',
  skills_alignment: 'Skills alignment',
  experience_relevance: 'Experience fit',
  title_seniority_fit: 'Title & seniority',
  qualifications_match: 'Qualifications',
};

const STEP_DEFS = [
  { id: 'extract', label: 'Extracting resume text' },
  { id: 'compare', label: 'Comparing resume against job description with Groq' },
];

export default function ResumeVsJDPage() {
  const [file, setFile] = useState(null);
  const [jdText, setJdText] = useState('');
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  const [result, setResult] = useState(null);
  const [showResults, setShowResults] = useState(false);

  const ready = !!file && jdText.trim().length > 20;

  function setStep(id, status) {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  }

  function reset() {
    setFile(null);
    setJdText('');
    setResult(null);
    setShowResults(false);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  }

  async function run() {
    if (!hasGroqKey() || !ready) return;
    setRunning(true);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
    try {
      setStep('extract', 'active');
      const resumeText = await extractTextFromFile(file);
      if (!resumeText || resumeText.trim().length < 30) throw new Error('Could not extract meaningful text from this resume file. Try a text-based PDF or a .txt file.');
      setStep('extract', 'done');

      setStep('compare', 'active');
      const r = await callGroq(RESUME_VS_JD_PROMPT(resumeText, jdText));
      setResult(r);
      setStep('compare', 'done');

      setShowResults(true);
    } catch (err) {
      setSteps((prev) => prev.map((s) => (s.status === 'active' ? { ...s, status: 'error' } : s)));
      alert(err.message || 'Something went wrong during the match check.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <Topbar title="Resume vs JD" tag="Groq-powered match check" />
      <div className="page">
        <ApiKeyWarning />

        {!showResults && (
          <div>
            <div className="jd-grid">
              <div className="jd-col">
                <h3>Resume</h3>
                <FileDropzone
                  compact
                  accept=".pdf,.txt"
                  title="Upload resume"
                  hint=".pdf or .txt"
                  file={file}
                  onFile={(f) => { setFile(f); setShowResults(false); setResult(null); }}
                  onRemove={() => setFile(null)}
                />
              </div>
              <div className="jd-col">
                <h3>Job description</h3>
                <div className="field" style={{ marginBottom: 0 }}>
                  <textarea
                    value={jdText}
                    onChange={(e) => setJdText(e.target.value)}
                    placeholder="Paste the full job description here — responsibilities, requirements, qualifications, everything."
                  />
                  <div className="field-hint">Paste the complete posting for the most accurate match — partial JDs lead to partial analysis.</div>
                </div>
              </div>
            </div>

            <button className="btn-analyze" disabled={!ready || running} onClick={run}>Run match check</button>
            {running && <ProgressSteps steps={steps} />}
          </div>
        )}

        {showResults && result && <Results r={result} onReset={reset} />}
      </div>
    </div>
  );
}

function Results({ r, onReset }) {
  const overall = r.match_score ?? 0;
  const vc = verdictColors(r.verdict_label);
  return (
    <div>
      <div className="results-head">
        <div className="fit-stamp" style={{ borderColor: scoreColor(overall), color: scoreColor(overall) }}>
          <div className="num">{overall}</div>
          <div className="lbl">Match Score</div>
        </div>
        <div className="verdict-block">
          <span className="verdict-tag" style={{ background: vc.bg, color: vc.fg }}>{r.verdict_label || ''}</span>
          <div className="vh">Verdict</div>
          <p>{r.verdict || ''}</p>
          {r.ats_pass_likelihood && (
            <p style={{ marginTop: 8, fontSize: 13, color: 'var(--slate)' }}><strong>ATS read:</strong> {r.ats_pass_likelihood}</p>
          )}
        </div>
      </div>

      <CategoryGrid labels={CAT_LABELS} scores={r.category_scores} />

      <div className="two-col">
        <ListCard title="Matched requirements" items={r.matched_requirements} variant="matched" />
        <ListCard title="Gaps vs this JD" items={r.gaps} variant="gaps" />
      </div>

      <div className="two-col">
        <ListCard title="Strengths for this role" items={r.strengths_for_this_role} variant="strengths" />
        <ListCard title="Concerns for this role" items={r.concerns_for_this_role} variant="weaknesses" />
      </div>

      <div className="panel">
        <h3>Keyword match</h3>
        <div className="desc">Terms from the job description checked against your resume.</div>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--slate)', marginBottom: 8 }}>Matched</div>
          <div className="kw-wrap">
            {r.matched_keywords?.length ? r.matched_keywords.map((k, i) => <span className="kw-chip matched" key={i}>{k}</span>) : <span style={{ color: 'var(--slate-dim)', fontSize: 13 }}>None matched</span>}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--slate)', marginBottom: 8 }}>Missing</div>
          <div className="kw-wrap">
            {r.missing_keywords?.length ? r.missing_keywords.map((k, i) => <span className="kw-chip missing" key={i}>{k}</span>) : <span style={{ color: 'var(--slate-dim)', fontSize: 13 }}>None flagged</span>}
          </div>
        </div>
      </div>

      {r.suggested_summary_rewrite && (
        <div className="panel">
          <h3>Tailored summary rewrite</h3>
          <div className="desc">A resume summary written specifically for this job description, based on your real background.</div>
          <div className="rewrite-card" style={{ marginTop: 0 }}>
            <div className="rw-new">{r.suggested_summary_rewrite}</div>
          </div>
        </div>
      )}

      <div className="panel">
        <h3>Suggested resume edits</h3>
        <div className="desc">Concrete before/after edits to align your resume with this specific job description.</div>
        {r.suggested_resume_edits?.length ? (
          r.suggested_resume_edits.map((e, i) => (
            <div className="rewrite-card" key={i}>
              <div className="rw-label">{e.section || 'Edit'}</div>
              <div className="rw-orig">{e.original || ''}</div>
              <div className="rw-new">→ {e.suggested || ''}</div>
              {e.why && <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--slate)' }}>{e.why}</div>}
            </div>
          ))
        ) : (
          <div style={{ color: 'var(--slate-dim)', fontSize: 13 }}>No edits suggested.</div>
        )}
      </div>

      <div className="panel">
        <h3>Recommended next steps</h3>
        <ul style={{ listStyle: 'none' }}>
          {r.recommended_next_steps?.length ? (
            r.recommended_next_steps.map((s, i) => (
              <li key={i} style={{ fontSize: 13.5, lineHeight: 1.6, padding: '7px 0', borderBottom: '1px solid var(--paper-dim)' }}>{s}</li>
            ))
          ) : (
            <li style={{ color: 'var(--slate-dim)', fontSize: 13 }}>None listed</li>
          )}
        </ul>
      </div>

      <div className="reset-row">
        <button className="btn-ghost" onClick={onReset}>Check a different resume / JD</button>
      </div>
    </div>
  );
}

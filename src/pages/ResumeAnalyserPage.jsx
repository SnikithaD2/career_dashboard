import { useState } from 'react';
import { Topbar, ApiKeyWarning } from '../components/Topbar';
import FileDropzone from '../components/FileDropzone';
import ProgressSteps from '../components/ProgressSteps';
import CategoryGrid from '../components/CategoryGrid';
import ListCard from '../components/ListCard';
import { extractTextFromFile } from '../lib/pdf';
import { callGroq, hasGroqKey } from '../lib/groq';
import { EXTRACT_PROMPT, ANALYSIS_PROMPT } from '../lib/prompts';
import { scoreColor, scoreDimBg } from '../lib/format';
import { useScores } from '../context/ScoresContext';

const CAT_LABELS = {
  formatting: 'Formatting',
  keyword_optimization: 'Keywords',
  content_quality: 'Content quality',
  experience_relevance: 'Experience fit',
  completeness: 'Completeness',
};

const STEP_DEFS = [
  { id: 'extract', label: 'Extracting resume text' },
  { id: 'parse', label: 'Parsing sections with Groq' },
  { id: 'score', label: 'Running full ATS analysis & scoring' },
];

export default function ResumeAnalyserPage() {
  const { setResume } = useScores();
  const [file, setFile] = useState(null);
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  const [extracted, setExtracted] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [showResults, setShowResults] = useState(false);

  function setStep(id, status) {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  }

  function reset() {
    setFile(null);
    setExtracted(null);
    setAnalysis(null);
    setShowResults(false);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
  }

  async function runAnalysis() {
    if (!hasGroqKey()) return;
    setRunning(true);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: '' })));
    try {
      setStep('extract', 'active');
      const text = await extractTextFromFile(file);
      if (!text || text.trim().length < 30) throw new Error('Could not extract meaningful text from this file. Try a text-based PDF or a .txt file.');
      setStep('extract', 'done');

      setStep('parse', 'active');
      const ex = await callGroq(EXTRACT_PROMPT(text));
      setExtracted(ex);
      setStep('parse', 'done');

      setStep('score', 'active');
      const an = await callGroq(ANALYSIS_PROMPT(ex));
      setAnalysis(an);
      setResume(an);
      setStep('score', 'done');

      setShowResults(true);
    } catch (err) {
      setSteps((prev) => prev.map((s) => (s.status === 'active' ? { ...s, status: 'error' } : s)));
      alert(err.message || 'Something went wrong during analysis.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <Topbar title="Resume Analyser" tag="Groq-powered ATS scan" />
      <div className="page">
        <ApiKeyWarning />

        {!showResults && (
          <div>
            <FileDropzone
              accept=".pdf,.txt"
              title="Upload your resume"
              hint=".pdf or .txt — we extract the text right here in your browser before sending it anywhere"
              file={file}
              onFile={(f) => { setFile(f); setShowResults(false); setExtracted(null); setAnalysis(null); }}
              onRemove={() => setFile(null)}
            />
            <button className="btn-analyze" disabled={!file || running} onClick={runAnalysis}>
              Run ATS analysis
            </button>
            {running && <ProgressSteps steps={steps} />}
          </div>
        )}

        {showResults && analysis && (
          <Results analysis={analysis} extracted={extracted} onReset={reset} />
        )}
      </div>
    </div>
  );
}

function Results({ analysis: a, extracted: ex, onReset }) {
  const overall = a.overall_score ?? 0;
  return (
    <div>
      <div className="results-head">
        <div className="score-stamp" style={{ borderColor: scoreColor(overall), color: scoreColor(overall) }}>
          <div className="num">{overall}</div>
          <div className="lbl">ATS Score</div>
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

      <div className="panel">
        <h3>Missing keywords</h3>
        <div className="desc">Terms commonly expected for this kind of role that didn't surface in your resume.</div>
        <div className="kw-wrap">
          {a.missing_keywords?.length ? (
            a.missing_keywords.map((k, i) => <span className="kw-chip" key={i}>{k}</span>)
          ) : (
            <span style={{ color: 'var(--slate-dim)', fontSize: 13 }}>None flagged</span>
          )}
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
        <div className="desc">Concrete before/after edits pulled directly from your resume content.</div>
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

      <div className="panel">
        <h3>Extracted resume sections</h3>
        <div className="desc">What Groq parsed out of your file in step one, before scoring.</div>
        <ExtractedView ex={ex} />
      </div>

      <div className="reset-row">
        <button className="btn-ghost" onClick={onReset}>Analyze a different resume</button>
      </div>
    </div>
  );
}

function ExtractedView({ ex }) {
  if (!ex) return null;
  const c = ex.contact_info || {};
  return (
    <div>
      <div className="extracted-section">
        <div className="es-title">Contact</div>
        <div className="es-body">{[c.name, c.email, c.phone, c.location].filter(Boolean).join(' · ') || '—'}</div>
      </div>
      {ex.summary && (
        <div className="extracted-section">
          <div className="es-title">Summary</div>
          <div className="es-body">{ex.summary}</div>
        </div>
      )}
      {ex.work_experience?.length > 0 && (
        <div className="extracted-section">
          <div className="es-title">Work Experience</div>
          <div className="es-body">
            {ex.work_experience.map((w, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <strong>{w.title || ''}</strong> — {w.company || ''}{' '}
                <span style={{ color: 'var(--slate)' }}>({w.start_date || ''} – {w.end_date || ''})</span>
                <br />
                {(w.bullets || []).map((b, j) => <span key={j}>• {b}<br /></span>)}
              </div>
            ))}
          </div>
        </div>
      )}
      {ex.skills?.length > 0 && (
        <div className="extracted-section">
          <div className="es-title">Skills</div>
          <div className="es-body">{ex.skills.join(', ')}</div>
        </div>
      )}
      {ex.education?.length > 0 && (
        <div className="extracted-section">
          <div className="es-title">Education</div>
          <div className="es-body">
            {ex.education.map((e, i) => (
              <span key={i}>{e.degree || ''} {e.field || ''} — {e.institution || ''} ({e.start_date || ''}–{e.end_date || ''}){i < ex.education.length - 1 ? <br /> : null}</span>
            ))}
          </div>
        </div>
      )}
      {ex.certifications?.length > 0 && (
        <div className="extracted-section">
          <div className="es-title">Certifications</div>
          <div className="es-body">{ex.certifications.join(', ')}</div>
        </div>
      )}
      {ex.projects?.length > 0 && (
        <div className="extracted-section">
          <div className="es-title">Projects</div>
          <div className="es-body">
            {ex.projects.map((p, i) => (
              <span key={i}><strong>{p.name || ''}</strong> — {p.description || ''}{i < ex.projects.length - 1 ? <br /> : null}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

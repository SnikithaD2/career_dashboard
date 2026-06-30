export default function ProgressSteps({ steps }) {
  // steps: [{ id, label, status }]  status: '' | 'active' | 'done' | 'error'
  return (
    <div className="progress-wrap">
      {steps.map((s, i) => (
        <div key={s.id} className={`progress-step ${s.status}`}>
          <span className="pmark">
            {s.status === 'active' ? (
              <svg className="spin" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <circle cx="12" cy="12" r="9" strokeDasharray="40" strokeDashoffset="10" />
              </svg>
            ) : s.status === 'done' ? (
              '✓'
            ) : s.status === 'error' ? (
              '✕'
            ) : (
              i + 1
            )}
          </span>
          {s.label}
        </div>
      ))}
    </div>
  );
}

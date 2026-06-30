import { scoreColor } from '../lib/format';

export default function CategoryGrid({ labels, scores }) {
  return (
    <div className="cat-grid">
      {Object.keys(labels).map((k) => {
        const v = scores?.[k] ?? 0;
        return (
          <div className="cat-card" key={k}>
            <div className="cn">{labels[k]}</div>
            <div className="cv" style={{ color: scoreColor(v) }}>{v}</div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${v}%`, background: scoreColor(v) }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

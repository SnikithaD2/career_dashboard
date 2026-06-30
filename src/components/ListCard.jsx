export default function ListCard({ title, items, variant }) {
  return (
    <div className={`list-card ${variant}`}>
      <h4>{title}</h4>
      <ul>
        {items && items.length ? (
          items.map((s, i) => <li key={i}>{s}</li>)
        ) : (
          <li style={{ color: 'var(--slate-dim)' }}>None listed</li>
        )}
      </ul>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { hasGroqKey } from '../lib/groq';

export function Topbar({ title, tag }) {
  return (
    <div className="topbar">
      <h1>{title}</h1>
      
    </div>
  );
}

export function ApiKeyWarning() {
  if (hasGroqKey()) return null;
  return (
    <div className="api-warn">
      ⚠ No Groq API key configured. <Link to="/settings">See setup instructions</Link> — add VITE_GROQ_API_KEY to your .env file.
    </div>
  );
}

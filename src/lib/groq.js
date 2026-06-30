// Groq API key now lives in a .env file (gitignored) instead of being
// typed into a Settings screen and held in memory. Copy .env.example to
// .env and fill in VITE_GROQ_API_KEY / VITE_GROQ_MODEL.
//
// NOTE: Vite inlines VITE_-prefixed vars into the client bundle at build
// time. That's fine for a personal/local tool, but it means the key is
// still visible to anyone with devtools access to the deployed site. For
// a real multi-user deployment, swap this fetch for a call to your own
// backend endpoint that holds the key server-side.

export const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
export const GROQ_MODEL = import.meta.env.VITE_GROQ_MODEL || 'llama-3.3-70b-versatile';

export function hasGroqKey() {
  return !!GROQ_API_KEY && GROQ_API_KEY !== 'gsk_your_key_here';
}

export async function callGroq(prompt) {
  if (!hasGroqKey()) {
    throw new Error(
      'No Groq API key configured. Add VITE_GROQ_API_KEY to your .env file (see .env.example) and restart the dev server.'
    );
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        {
          role: 'system',
          content:
            'You are a precise JSON-generating assistant. Always respond with ONLY valid JSON — no markdown fences, no commentary, no explanation text before or after the JSON.',
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Groq API error (${res.status}): ${errBody.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  const cleaned = text
    .trim()
    .replace(/^```json/i, '')
    .replace(/^```/, '')
    .replace(/```$/, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (e) {
    throw new Error('Could not parse Groq response as JSON. Raw response: ' + cleaned.slice(0, 400));
  }
}

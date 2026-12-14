// Shared Gemini API helper for server routes.
export async function callGeminiJson({ prompt, images = [] }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return { simulated: true, data: null };
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const parts = [
    { text: prompt },
    ...images.filter(Boolean).map((dataUrl) => {
      const [meta, raw] = dataUrl.includes(',') ? dataUrl.split(',') : ['', dataUrl];
      const mimeMatch = meta.match(/data:(.*?);/);
      return {
        inline_data: {
          mime_type: mimeMatch ? mimeMatch[1] : 'image/jpeg',
          data: raw,
        },
      };
    }),
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );

  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error?.message || `AI request failed (${res.status})`);
  }

  const text = payload.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return {
    simulated: false,
    data: JSON.parse(cleaned),
  };
}

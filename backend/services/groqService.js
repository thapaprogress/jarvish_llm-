// Groq — ultra-fast LPU inference. Uses OpenAI-compatible streaming API.
// Free tier: huge daily token allowance, sub-second TTFT.
const Groq = require('groq-sdk');

const MODEL = 'llama-3.3-70b-versatile'; // best general-purpose model on Groq today

async function streamGroqAnalysis(systemPrompt, userPrompt, onChunk, onComplete, onError) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY missing — add it in API Settings');

    const groq = new Groq({ apiKey });

    const stream = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt },
      ],
      temperature: 0.5,
      max_tokens: 800,
      stream: true,
    });

    let full = '';
    for await (const chunk of stream) {
      const delta = chunk?.choices?.[0]?.delta?.content;
      if (delta) {
        full += delta;
        onChunk(delta);
      }
    }
    onComplete(full);
  } catch (err) {
    onError(err);
  }
}

module.exports = { streamGroqAnalysis };

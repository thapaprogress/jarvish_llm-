const OpenAI = require('openai');

function parseFailedGeneration(failedGen) {
  if (!failedGen) return null;
  const match = failedGen.match(/<function=(\w+)\s+([\s\S]*?)<\/function>/);
  if (!match) return null;
  try {
    const args = JSON.parse(match[2].trim() || '{}');
    return { name: match[1], args };
  } catch {
    try {
      const jsonMatch = match[2].trim().match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return { name: match[1], args: JSON.parse(jsonMatch[0]) };
      }
    } catch { /* ignore */ }
    return { name: match[1], args: {} };
  }
}

async function streamGroqAnalysis(systemPrompt, userPrompt, tools, onChunk, onComplete, onError) {
  try {
    const groq = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];

    const requestParams = {
      model: 'llama-3.3-70b-versatile',
      messages,
      stream: true,
      max_tokens: 4096,
    };

    if (tools && tools.length > 0) {
      requestParams.tools = tools;
      requestParams.tool_choice = 'auto';
    }

    let stream;
    try {
      stream = await groq.chat.completions.create(requestParams);
    } catch (err) {
      console.error('[Groq] Stream creation error:', err.message?.substring(0, 200));

      if (err.status === 400 && err.error?.failed_generation) {
        const parsed = parseFailedGeneration(err.error.failed_generation);
        if (parsed && parsed.name) {
          onChunk({ type: 'tool_call', name: parsed.name, args: parsed.args || {} });
          onChunk({ type: 'text', text: '' });
          const retryResult = await callGroqWithoutTools(groq, systemPrompt, userPrompt + '\n\nNote: You attempted to use a tool. Answer directly with your knowledge instead.');
          onComplete(retryResult);
          return;
        }
      }

      const fallbackResult = await callGroqWithoutTools(groq, systemPrompt, userPrompt);
      onComplete(fallbackResult);
      return;
    }

    let fullResponse = '';
    const toolCallBuffers = {};

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (!delta) continue;

      if (delta.content) {
        fullResponse += delta.content;
        onChunk({ type: 'text', text: delta.content });
      }

      if (delta.tool_calls) {
        for (const tc of delta.tool_calls) {
          const idx = tc.index;
          if (!toolCallBuffers[idx]) {
            toolCallBuffers[idx] = { name: '', args: '' };
          }
          if (tc.function?.name) {
            toolCallBuffers[idx].name = tc.function.name;
          }
          if (tc.function?.arguments) {
            toolCallBuffers[idx].args += tc.function.arguments;
          }
        }
      }
    }

    for (const idx of Object.keys(toolCallBuffers)) {
      const tc = toolCallBuffers[idx];
      try {
        const args = JSON.parse(tc.args || '{}');
        onChunk({ type: 'tool_call', name: tc.name, args });
      } catch {
        onChunk({ type: 'tool_call', name: tc.name, args: {} });
      }
    }

    if (!fullResponse && Object.keys(toolCallBuffers).length === 0) {
      const fallbackResult = await callGroqWithoutTools(groq, systemPrompt, userPrompt);
      onComplete(fallbackResult);
      return;
    }

    onComplete(fullResponse);
  } catch (err) {
    console.error('[Groq] Fatal error:', err.message?.substring(0, 150));
    try {
      const groq2 = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: 'https://api.groq.com/openai/v1' });
      const fallbackResult = await callGroqWithoutTools(groq2, systemPrompt, userPrompt);
      if (fallbackResult && fallbackResult.trim()) {
        onChunk({ type: 'text', text: fallbackResult });
        onComplete(fallbackResult);
        return;
      }
    } catch (retryErr) {
      console.error('[Groq] Fallback also failed:', retryErr.message);
    }
    onError(err);
  }
}

async function callGroqWithoutTools(groq, systemPrompt, userPrompt) {
  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    stream: false,
    max_tokens: 4096,
  });
  return response.choices[0]?.message?.content || '';
}

module.exports = { streamGroqAnalysis, callGroqWithoutTools };
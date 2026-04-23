const OpenAI = require('openai');

async function streamOpenAIAnalysis(systemPrompt, userPrompt, tools, onChunk, onComplete, onError) {
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const requestParams = {
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      stream: true,
    };

    if (tools && tools.length > 0) {
      requestParams.tools = tools;
    }

    const stream = await openai.chat.completions.create(requestParams);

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

    onComplete(fullResponse);
  } catch (err) {
    onError(err);
  }
}

module.exports = { streamOpenAIAnalysis };

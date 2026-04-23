const Anthropic = require('@anthropic-ai/sdk');

async function streamClaudeAnalysis(systemPrompt, userPrompt, tools, onChunk, onComplete, onError) {
  try {
    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const messages = [{ role: 'user', content: userPrompt }];

    const requestParams = {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: systemPrompt,
      messages,
      stream: true,
    };

    if (tools && tools.length > 0) {
      requestParams.tools = tools.map(t => ({
        name: t.function.name,
        description: t.function.description,
        input_schema: t.function.parameters,
      }));
    }

    const stream = await anthropic.messages.create(requestParams);

    let fullResponse = '';
    let currentToolCall = null;

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_start') {
        if (chunk.content_block?.type === 'tool_use') {
          currentToolCall = {
            name: chunk.content_block.name,
            id: chunk.content_block.id,
            args: '',
          };
        }
      } else if (chunk.type === 'content_block_delta') {
        if (chunk.delta?.text) {
          fullResponse += chunk.delta.text;
          onChunk({ type: 'text', text: chunk.delta.text });
        } else if (chunk.delta?.partial_json && currentToolCall) {
          currentToolCall.args += chunk.delta.partial_json;
        }
      } else if (chunk.type === 'content_block_stop') {
        if (currentToolCall) {
          try {
            const parsedArgs = JSON.parse(currentToolCall.args || '{}');
            onChunk({ type: 'tool_call', name: currentToolCall.name, args: parsedArgs });
          } catch {
            onChunk({ type: 'tool_call', name: currentToolCall.name, args: {} });
          }
          currentToolCall = null;
        }
      }
    }

    onComplete(fullResponse);
  } catch (err) {
    onError(err);
  }
}

module.exports = { streamClaudeAnalysis };

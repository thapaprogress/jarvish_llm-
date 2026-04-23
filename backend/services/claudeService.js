const Anthropic = require('@anthropic-ai/sdk');

async function streamClaudeAnalysis(systemPrompt, userPrompt, onChunk, onComplete, onError) {
  try {
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    const stream = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
      stream: true,
    });

    let fullResponse = '';
    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.text) {
        fullResponse += chunk.delta.text;
        onChunk(chunk.delta.text);
      }
    }
    onComplete(fullResponse);
  } catch (err) {
    onError(err);
  }
}

module.exports = { streamClaudeAnalysis };

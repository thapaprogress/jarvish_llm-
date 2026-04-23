const { streamOllamaAnalysis } = require('./ollamaService');
const { streamClaudeAnalysis } = require('./claudeService');
const { streamOpenAIAnalysis } = require('./openaiService');
const { streamGroqAnalysis }   = require('./groqService');

async function routeLLMRequest(provider, systemPrompt, userPrompt, onChunk, onComplete, onError) {
  switch (provider) {
    case 'claude':
      if (!process.env.ANTHROPIC_API_KEY) return onError(new Error('Anthropic API key missing'));
      return streamClaudeAnalysis(systemPrompt, userPrompt, onChunk, onComplete, onError);
    case 'openai':
      if (!process.env.OPENAI_API_KEY) return onError(new Error('OpenAI API key missing'));
      return streamOpenAIAnalysis(systemPrompt, userPrompt, onChunk, onComplete, onError);
    case 'groq':
      if (!process.env.GROQ_API_KEY) return onError(new Error('Groq API key missing'));
      return streamGroqAnalysis(systemPrompt, userPrompt, onChunk, onComplete, onError);
    case 'ollama':
    default:
      return streamOllamaAnalysis(systemPrompt, userPrompt, onChunk, onComplete, onError);
  }
}

module.exports = { routeLLMRequest };

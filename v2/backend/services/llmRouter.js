const { streamOllamaAnalysis } = require('./ollamaService');
const { streamClaudeAnalysis } = require('./claudeService');
const { streamOpenAIAnalysis } = require('./openaiService');
const { streamGroqAnalysis, callGroqWithoutTools } = require('./groqService');

const FALLBACK_ORDER = {
  groq: ['ollama', 'claude', 'openai'],
  claude: ['groq', 'ollama', 'openai'],
  openai: ['groq', 'ollama', 'claude'],
  ollama: ['groq', 'claude', 'openai'],
};

function canUseProvider(provider) {
  switch (provider) {
    case 'groq': return !!process.env.GROQ_API_KEY;
    case 'claude': return !!process.env.ANTHROPIC_API_KEY;
    case 'openai': return !!process.env.OPENAI_API_KEY;
    case 'ollama': return true;
    default: return false;
  }
}

const streamFnMap = {
  groq: streamGroqAnalysis,
  claude: streamClaudeAnalysis,
  openai: streamOpenAIAnalysis,
  ollama: streamOllamaAnalysis,
};

async function routeLLMRequest(provider, systemPrompt, userPrompt, tools, onToolCall, onChunk, onComplete, onError) {
  const maxToolRounds = 2;
  let round = 0;

  const runWithTools = async (streamFn, currentProvider) => {
    let accumulated = '';
    let pendingToolCalls = [];

    try {
      await streamFn(
        systemPrompt,
        userPrompt,
        tools,
        (chunk) => {
          if (chunk.type === 'text' && chunk.text) {
            accumulated += chunk.text;
            onChunk(chunk.text);
          } else if (chunk.type === 'tool_call') {
            pendingToolCalls.push(chunk);
          }
        },
        async (fullResult) => {
          const resultText = fullResult || accumulated;

          if (pendingToolCalls.length > 0 && round < maxToolRounds) {
            round++;

            let toolOutput = '';
            for (const tc of pendingToolCalls) {
              try {
                const result = await onToolCall(tc.name, tc.args);
                toolOutput += `\n[Tool: ${tc.name} result]\n${JSON.stringify(result)}\n`;
              } catch (err) {
                toolOutput += `\n[Tool: ${tc.name} error: ${err.message}]\n`;
              }
            }

            const nextPrompt = `${userPrompt}\n\nYou used tools and got these results:${toolOutput}\n\nNow provide a complete, helpful answer based on the tool results above:`;
            pendingToolCalls = [];
            accumulated = '';

            try {
              const nextStreamFn = streamFnMap[currentProvider] || streamOllamaAnalysis;
              await nextStreamFn(
                systemPrompt,
                nextPrompt,
                null,
                (retryChunk) => {
                  if (retryChunk.type === 'text' && retryChunk.text) {
                    onChunk(retryChunk.text);
                  }
                },
                (finalResult) => {
                  onComplete(finalResult || 'I was unable to generate a response.');
                },
                () => {
                  onComplete(resultText + '\n\n' + toolOutput);
                }
              );
            } catch {
              onComplete(resultText + '\n\n' + toolOutput);
            }
          } else {
            const finalText = resultText && resultText.trim()
              ? resultText
              : 'I was unable to generate a response. Please try again.';
            onComplete(finalText);
          }
        },
        async (err) => {
          console.error(`[LLM Router] ${currentProvider} error:`, err.message?.substring(0, 150));

          if (is429Error(err) || isQuotaError(err)) {
            const fallback = getFallbackProvider(currentProvider);
            if (fallback) {
              console.log(`[LLM Router] Falling back from ${currentProvider} to ${fallback}`);
              const fallbackFn = streamFnMap[fallback];
              if (fallbackFn) {
                await runWithTools(fallbackFn, fallback);
                return;
              }
            }
          }

          if (accumulated.trim()) {
            onComplete(accumulated);
          } else {
            const fallback = getFallbackProvider(currentProvider);
            if (fallback && streamFnMap[fallback]) {
              console.log(`[LLM Router] Trying fallback ${fallback}`);
              await runWithTools(streamFnMap[fallback], fallback);
            } else {
              onError(err);
            }
          }
        }
      );
    } catch (err) {
      console.error(`[LLM Router] ${currentProvider} exception:`, err.message?.substring(0, 150));

      if (is429Error(err) || isQuotaError(err)) {
        const fallback = getFallbackProvider(currentProvider);
        if (fallback && streamFnMap[fallback]) {
          console.log(`[LLM Router] Falling back from ${currentProvider} to ${fallback}`);
          await runWithTools(streamFnMap[fallback], fallback);
          return;
        }
      }

      if (accumulated.trim()) {
        onComplete(accumulated);
      } else {
        onError(err);
      }
    }
  };

  let selectedProvider = provider;
  if (!canUseProvider(selectedProvider)) {
    selectedProvider = getFallbackProvider(selectedProvider) || 'ollama';
    console.log(`[LLM Router] ${provider} not available, using ${selectedProvider}`);
  }

  const streamFn = streamFnMap[selectedProvider] || streamGroqAnalysis;
  return runWithTools(streamFn, selectedProvider);
}

function is429Error(err) {
  return err?.status === 429 ||
    (err?.message && err.message.includes('429')) ||
    (err?.message && err.message.includes('Rate limit'));
}

function isQuotaError(err) {
  const msg = err?.message || '';
  return msg.includes('Rate limit') ||
    msg.includes('rate_limit') ||
    msg.includes('quota') ||
    msg.includes('TPD') ||
    msg.includes('tokens per day');
}

function getFallbackProvider(fromProvider) {
  const order = FALLBACK_ORDER[fromProvider] || FALLBACK_ORDER.groq;
  for (const p of order) {
    if (canUseProvider(p)) return p;
  }
  return null;
}

module.exports = { routeLLMRequest };
const http = require('http');

const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3';
const TIMEOUT_MS = 60_000;

async function streamOllamaAnalysis(systemPrompt, userPrompt, tools, onChunk, onComplete, onError) {
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const body = JSON.stringify({
    model: OLLAMA_MODEL,
    messages,
    stream: true,
    options: {
      temperature: 0.7,
      num_predict: 800,
    },
    ...(tools && tools.length > 0 ? { tools } : {}),
  });

  const url = new URL(`${OLLAMA_HOST}/api/chat`);

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port: parseInt(url.port, 10) || 80,
        path: url.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res) => {
        if (res.statusCode !== 200) {
          let errBody = '';
          res.on('data', (c) => errBody += c);
          res.on('end', () => {
            const err = new Error(`Ollama HTTP ${res.statusCode}: ${errBody.slice(0, 200)}`);
            onError(err);
            reject(err);
          });
          return;
        }

        let accumulated = '';
        let completed = false;
        let remainder = '';

        res.on('data', (chunk) => {
          const raw = remainder + chunk.toString();
          const lines = raw.split('\n');
          remainder = lines.pop();

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const parsed = JSON.parse(line);
              const msg = parsed.message;

              if (msg?.tool_calls) {
                for (const tc of msg.tool_calls) {
                  onChunk({
                    type: 'tool_call',
                    name: tc.function?.name,
                    args: (() => {
                      try { return JSON.parse(tc.function?.arguments || '{}'); }
                      catch { return {}; }
                    })(),
                  });
                }
              }

              if (msg?.content) {
                accumulated += msg.content;
                onChunk({ type: 'text', text: msg.content });
              }

              if (parsed.done) {
                if (!completed) {
                  completed = true;
                  onComplete(accumulated);
                  resolve(accumulated);
                }
              }
            } catch { /* malformed line */ }
          }
        });

        res.on('end', () => {
          if (accumulated && !completed && !res.destroyed) {
            completed = true;
            onComplete(accumulated);
            resolve(accumulated);
          }
        });

        res.on('error', (err) => { onError(err); reject(err); });
      }
    );

    req.on('error', (err) => { onError(err); reject(err); });
    req.setTimeout(TIMEOUT_MS, () => req.destroy(new Error(`Ollama timed out after ${TIMEOUT_MS} ms`)));
    req.write(body);
    req.end();
  });
}

module.exports = { streamOllamaAnalysis };

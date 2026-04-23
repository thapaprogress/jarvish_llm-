const http = require('http');

const OLLAMA_HOST  = process.env.OLLAMA_HOST  || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3';
const TIMEOUT_MS   = 20_000;

async function streamOllamaAnalysis(systemPrompt, userPrompt, onChunk, onComplete, onError) {
  const prompt = `${systemPrompt}\n\n${userPrompt}`;
  const body   = JSON.stringify({
    model:   OLLAMA_MODEL,
    prompt,
    stream:  true,
    options: {
      temperature: 0.7, 
      num_predict: 500,
    },
  });

  const url = new URL(`${OLLAMA_HOST}/api/generate`);

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port:     parseInt(url.port, 10) || 80,
        path:     url.pathname,
        method:   'POST',
        headers: {
          'Content-Type':   'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res) => {
        if (res.statusCode !== 200) {
          const err = new Error(`Ollama HTTP ${res.statusCode}`);
          onError(err);
          return reject(err);
        }

        let accumulated = '';
        let remainder   = ''; 

        res.on('data', (chunk) => {
          const raw   = remainder + chunk.toString();
          const lines = raw.split('\n');
          remainder   = lines.pop(); 

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const parsed = JSON.parse(line);
              if (parsed.response) {
                accumulated += parsed.response;
                onChunk(parsed.response);
              }
              if (parsed.done) {
                onComplete(accumulated);
                resolve(accumulated);
              }
            } catch {
              // Malformed line
            }
          }
        });

        res.on('end', () => {
          if (accumulated && !res.destroyed) {
            onComplete(accumulated);
            resolve(accumulated);
          }
        });

        res.on('error', (err) => {
          onError(err);
          reject(err);
        });
      }
    );

    req.on('error', (err) => {
      console.error('[Ollama] Request error:', err.message);
      onError(err);
      reject(err);
    });

    req.setTimeout(TIMEOUT_MS, () => {
      req.destroy(new Error(`Ollama timed out after ${TIMEOUT_MS} ms`));
    });

    req.write(body);
    req.end();
  });
}

module.exports = { streamOllamaAnalysis };

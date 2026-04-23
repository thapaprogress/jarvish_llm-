// STT (Speech-to-Text) service.
//
// When a valid DEEPGRAM_API_KEY is present the service connects to
// Deepgram's Live Transcription API and streams real audio.
//
// When the key is missing / placeholder the mock implementation fires
// canned phrases every 3 s so the rest of the pipeline can be tested
// without spending API credits.

const { createClient, LiveTranscriptionEvents } = require('@deepgram/sdk');

const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY;

// ── Public factory ──────────────────────────────────────────────────────────

function createSTTService(handlers) {
  const hasKey =
    DEEPGRAM_API_KEY &&
    DEEPGRAM_API_KEY !== 'your_deepgram_api_key_here';

  if (!hasKey) {
    console.warn('[STT] No valid Deepgram API key — using mock STT service');
    return _createMock(handlers);
  }

  return _createDeepgram(handlers);
}

// ── Deepgram implementation ─────────────────────────────────────────────────

function _createDeepgram({ onReady, onTranscript, onError, onClose }) {
  const client = createClient(DEEPGRAM_API_KEY);

  let connection = null;
  let ready = false;
  // Buffer chunks that arrive before the connection opens.
  const pending = [];

  const connect = () => {
    connection = client.listen.live({
      model:            'nova-2',
      language:         'en-US',
      smart_format:     true,
      interim_results:  true,
      utterance_end_ms: 1000,
      vad_events:       true,
      // MediaRecorder default in Chrome/Edge
      encoding:  'opus',
      container: 'webm',
    });

    connection.on(LiveTranscriptionEvents.Open, () => {
      console.log('[STT] Deepgram connection open');
      ready = true;
      // Flush buffered audio
      pending.splice(0).forEach((chunk) => connection.send(chunk));
      onReady?.();
    });

    connection.on(LiveTranscriptionEvents.Transcript, (data) => {
      const alt = data?.channel?.alternatives?.[0];
      const text = alt?.transcript;
      if (!text) return;

      const isFinal = Boolean(data.is_final);
      onTranscript?.(text, isFinal);
    });

    connection.on(LiveTranscriptionEvents.UtteranceEnd, () => {
      // Deepgram fires this when the speaker pauses long enough.
      // The preceding `is_final` transcript already triggered our analysis
      // debounce, so no extra action needed here.
    });

    connection.on(LiveTranscriptionEvents.Close, () => {
      console.log('[STT] Deepgram connection closed');
      ready = false;
      onClose?.();
    });

    connection.on(LiveTranscriptionEvents.Error, (err) => {
      console.error('[STT] Deepgram error:', err);
      ready = false;
      onError?.(err instanceof Error ? err : new Error(String(err)));
    });
  };

  connect();

  return {
    send(audioChunk) {
      if (ready && connection) {
        connection.send(audioChunk);
      } else {
        pending.push(audioChunk);
      }
    },
    isReady: () => ready,
    close() {
      ready = false;
      if (connection) {
        try { connection.finish(); } catch { /* ignore */ }
        connection = null;
      }
    },
  };
}

// ── Mock implementation ─────────────────────────────────────────────────────

const MOCK_PHRASES = [
  "I have extensive experience with distributed systems and microservices architecture",
  "In my previous role I led a team of five engineers building a real-time data pipeline",
  "We implemented Kafka for event streaming and Kubernetes for container orchestration",
  "The system processed around two million events per second at peak load",
  "I improved overall query performance by roughly forty percent through index optimisation",
  "I'm passionate about clean code and thorough documentation for maintainability",
  "My approach to problem-solving starts with clearly understanding the requirements",
];

function _createMock({ onReady, onTranscript, onClose }) {
  let phraseIdx = 0;
  let interval  = null;
  let active    = false;

  setTimeout(() => {
    active = true;
    onReady?.();

    interval = setInterval(() => {
      if (!active) return;

      const phrase = MOCK_PHRASES[phraseIdx % MOCK_PHRASES.length];
      phraseIdx++;

      // Emit an interim result first, then a final after a short delay.
      onTranscript?.(phrase, false);
      setTimeout(() => {
        if (active) onTranscript?.(phrase, true);
      }, 400);
    }, 3_500);
  }, 600);

  return {
    send()      { /* mock discards audio */ },
    isReady:    () => active,
    close() {
      active = false;
      clearInterval(interval);
      onClose?.();
    },
  };
}

module.exports = { createSTTService };

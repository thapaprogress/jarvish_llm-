const WebSocket = require('ws');
const { createClient, LiveTranscriptionEvents } = require('@deepgram/sdk');
const { routeLLMRequest } = require('./services/llmRouter');
const { ContextManager } = require('./services/contextManager');
const { buildSystemPrompt } = require('./services/promptEngine');
const memory = require('./services/memoryService');

const getDeepgramKey = () => {
  const k = process.env.DEEPGRAM_API_KEY;
  return k && k !== 'your_deepgram_api_key_here' ? k : null;
};

function initWebSocket(server) {
  const wss = new WebSocket.Server({ server });

  wss.on('connection', (ws) => {
    console.log('[WS] Client connected');
    const sessionId = memory.createSession();
    const context = new ContextManager();
    let currentProvider = 'claude';
    let deepgramConn = null;
    let deepgramReady = false;
    const pendingAudio = [];

    const send = (type, payload = {}) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type, ...payload }));
      }
    };

    const processTranscript = async (text, speakerLabel = null) => {
      context.addMessage('user', text, speakerLabel);
      memory.appendTurn(sessionId, 'user', text, speakerLabel);

      const systemPrompt = buildSystemPrompt(context.getContextForPrompt());
      const recentHistory = context.history
        .slice(-6)
        .map(h => {
          const who = h.role === 'user'
            ? (h.speaker ? `${h.speaker.toUpperCase()}` : 'INTERVIEWER')
            : 'JARVIS';
          return `${who}: ${h.content}`;
        })
        .join('\n');

      const userPrompt = `Recent Conversation:\n${recentHistory}\n\nThe latest input is from ${speakerLabel || 'the interviewer'}. Analyze and respond using the structured format from your system instructions.`;

      try {
        let fullResponse = '';
        await routeLLMRequest(
          currentProvider,
          systemPrompt,
          userPrompt,
          (chunk) => {
            fullResponse += chunk;
            send('suggestion_chunk', { chunk });
          },
          (fullResult) => {
            context.addMessage('assistant', fullResult);
            memory.appendTurn(sessionId, 'assistant', fullResult);
            send('suggestion_complete', { data: fullResult });
          },
          (err) => send('error', { message: `LLM error: ${err.message}` })
        );
      } catch (err) {
        send('error', { message: `Analysis failed: ${err.message}` });
      }
    };

    const startDeepgram = () => {
      const key = getDeepgramKey();
      if (!key) {
        send('stt_error', {
          message: 'Deepgram API key missing. Add it in API Settings → Deepgram.'
        });
        return;
      }
      if (deepgramConn) return;

      console.log('[Deepgram] Opening live nova-3 connection with diarization…');
      const client = createClient(key);

      deepgramConn = client.listen.live({
        model: 'nova-3',
        language: 'en-US',
        smart_format: true,
        interim_results: true,
        utterance_end_ms: 1000,
        vad_events: true,
        diarize: true,           // speaker diarization
        punctuate: true,
        encoding: 'opus',
        container: 'webm',
      });

      deepgramConn.on(LiveTranscriptionEvents.Open, () => {
        console.log('[Deepgram] Connection open');
        deepgramReady = true;
        pendingAudio.splice(0).forEach(chunk => {
          try { deepgramConn.send(chunk); } catch { /* ignore */ }
        });
        send('stt_ready', {});
      });

      deepgramConn.on(LiveTranscriptionEvents.Transcript, (data) => {
        const alt = data?.channel?.alternatives?.[0];
        const text = alt?.transcript?.trim();
        if (!text) return;

        // Extract dominant speaker from word-level diarization
        const words = alt.words || [];
        let speaker = null;
        if (words.length > 0) {
          // Use the most common speaker in this utterance
          const counts = {};
          for (const w of words) {
            if (w.speaker !== undefined) {
              counts[w.speaker] = (counts[w.speaker] || 0) + 1;
            }
          }
          const topSpeaker = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
          if (topSpeaker) speaker = `Speaker ${topSpeaker[0]}`;
        }

        const isFinal = Boolean(data.is_final);
        send('stt_transcript', { text, isFinal, speaker });

        if (isFinal) {
          send('stt_processing', {});
          processTranscript(text, speaker);
        }
      });

      deepgramConn.on(LiveTranscriptionEvents.Error, (err) => {
        console.error('[Deepgram] Error:', err);
        deepgramReady = false;
        send('stt_error', { message: String(err?.message || err) });
      });

      deepgramConn.on(LiveTranscriptionEvents.Close, () => {
        console.log('[Deepgram] Connection closed');
        deepgramReady = false;
        deepgramConn = null;
      });
    };

    const stopDeepgram = () => {
      deepgramReady = false;
      pendingAudio.length = 0;
      if (deepgramConn) {
        try { deepgramConn.finish(); } catch { /* ignore */ }
        deepgramConn = null;
      }
    };

    ws.on('message', async (data, isBinary) => {
      if (isBinary) {
        if (deepgramReady && deepgramConn) {
          try { deepgramConn.send(data); } catch (e) {
            console.error('[WS] Deepgram send error:', e.message);
          }
        } else if (deepgramConn) {
          pendingAudio.push(Buffer.from(data));
        }
        return;
      }

      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        console.warn('[WS] Non-JSON message');
        return;
      }

      switch (msg.type) {
        case 'start_audio_stream':
          startDeepgram();
          break;
        case 'stop_audio_stream':
          stopDeepgram();
          break;
        case 'set_provider':
          currentProvider = msg.provider || 'claude';
          send('status', { message: `Provider set to ${currentProvider}` });
          break;
        case 'set_resume':
          context.setResume(msg.text);
          memory.setResume(sessionId, msg.text);
          break;
        case 'set_jd':
          context.setJD(msg.text);
          memory.setJD(sessionId, msg.text);
          break;
        case 'set_notes':
          context.setNotes(msg.text);
          memory.setNotes(sessionId, msg.text);
          break;
        case 'clear_context':
          context.clear();
          send('status', { message: 'Conversation context cleared' });
          break;
        case 'load_session': {
          const past = memory.getSession(msg.id);
          if (past) {
            context.loadFromSession(past);
            send('session_loaded', { session: past });
          }
          break;
        }
        case 'transcript':
          // Web Speech API (mic mode) — user is the speaker
          if (msg.isFinal && msg.text?.trim()) {
            await processTranscript(msg.text.trim(), 'You');
          }
          break;
        default:
          console.warn('[WS] Unknown message type:', msg.type);
      }
    });

    ws.on('close', () => {
      console.log('[WS] Client disconnected');
      stopDeepgram();
      memory.closeSession(sessionId);
    });

    ws.on('error', (err) => console.error('[WS] Socket error:', err.message));

    send('status', { message: 'Connected to JARVIS', sessionId });
  });

  console.log('[WS] WebSocket server initialized');
}

module.exports = { initWebSocket };

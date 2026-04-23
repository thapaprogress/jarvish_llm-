const WebSocket = require('ws');
const { createClient, LiveTranscriptionEvents } = require('@deepgram/sdk');
const { routeLLMRequest } = require('./services/llmRouter');
const { ContextManager } = require('./services/contextManager');
const { buildSystemPrompt } = require('./services/promptEngine');
const { streamTTS, stopTTS } = require('./services/ttsService');
const { executeTool } = require('./services/toolExecutor');
const { TOOL_SCHEMAS } = require('./services/toolSchemas');

const DEEPGRAM_KEY = process.env.DEEPGRAM_API_KEY;
const HAS_DEEPGRAM = DEEPGRAM_KEY && DEEPGRAM_KEY !== 'your_deepgram_api_key_here';

const sessions = new Map();

function getSession(sessionId) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { context: new ContextManager(), provider: 'groq', lastActive: Date.now() });
  }
  const s = sessions.get(sessionId);
  s.lastActive = Date.now();
  return s;
}

setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sessions) {
    if (now - s.lastActive > 3600000) sessions.delete(id);
  }
}, 300000);

function initWebSocket(server) {
  const wss = new WebSocket.Server({ server });

  wss.on('connection', (ws) => {
    console.log('[WS] Client connected');
    const sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const session = getSession(sessionId);
    const context = session.context;
    let currentProvider = session.provider;
    let deepgramConn = null;
    let deepgramReady = false;
    const pendingAudio = [];
    let ttsActive = false;
    let bargeIn = false;
    let voiceMode = true;

    const send = (type, payload = {}) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type, ...payload }));
      }
    };

    const processTranscript = async (text) => {
      context.addMessage('user', text);
      bargeIn = false;

      if (ttsActive) {
        stopTTS();
        ttsActive = false;
        send('audio_end', {});
      }

      send('analysis_start', {});

      const systemPrompt = buildSystemPrompt(context.getContextForPrompt());
      const historyLines = context.history.slice(-12).map(h => `${h.role === 'user' ? 'USER' : 'JARVIS'}: ${h.content}`).join('\n');
      const lastUserMsg = context.history.filter(h => h.role === 'user').slice(-1)[0]?.content || text;
      const userPrompt = context.history.length <= 2
        ? lastUserMsg
        : `Conversation:\n${historyLines}\n\nLatest message: ${lastUserMsg}`;

      try {
        await routeLLMRequest(
          currentProvider,
          systemPrompt,
          userPrompt,
          TOOL_SCHEMAS,
          async (toolName, toolArgs) => {
            send('tool_executing', { tool: toolName, args: toolArgs });
            const result = await executeTool(toolName, toolArgs, context);
            send('tool_result', { tool: toolName, result });
            return result;
          },
          (chunk) => {
            if (!bargeIn) send('suggestion_chunk', { chunk });
          },
          async (fullResult) => {
            const answer = fullResult || 'I couldn\'t generate a response. Please try again.';
            context.addMessage('assistant', answer);
            send('suggestion_complete', { data: answer });

            if (voiceMode && !bargeIn && answer.trim()) {
              await speakText(answer, context.voiceId);
            }
          },
          (err) => {
            console.error(`[LLM Router] ${currentProvider} error:`, err.message?.substring(0, 100));
            send('error', { message: `Processing error. Trying fallback provider...` });
          }
        );
      } catch (err) {
        console.error('[WS] Analysis failed:', err.message);
        send('error', { message: `Analysis failed: ${err.message}` });
      }
    };

    const speakText = async (text, voiceId) => {
      if (bargeIn || !voiceMode) return;
      ttsActive = true;
      send('audio_start', {});
      try {
        await streamTTS(text, ws, voiceId, () => bargeIn);
      } catch (err) {
        console.error('[TTS] Error:', err.message);
      } finally {
        ttsActive = false;
        send('audio_end', {});
      }
    };

    const startDeepgram = () => {
      if (!HAS_DEEPGRAM) {
        send('stt_error', { message: 'Deepgram API key not set.' });
        return;
      }
      if (deepgramConn) return;

      console.log('[Deepgram] Opening live connection');
      const client = createClient(DEEPGRAM_KEY);

      deepgramConn = client.listen.live({
        model: 'nova-3',
        language: 'en-US',
        smart_format: true,
        interim_results: true,
        utterance_end_ms: 1000,
        vad_events: true,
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

        const isFinal = Boolean(data.is_final);
        send('stt_transcript', { text, isFinal });

        if (isFinal) {
          if (ttsActive) {
            bargeIn = true;
            stopTTS();
            ttsActive = false;
            send('audio_end', {});
          }
          processTranscript(text);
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
          currentProvider = msg.provider || 'groq';
          session.provider = currentProvider;
          send('status', { message: `Provider set to ${currentProvider}` });
          break;

        case 'set_resume':
          context.setResume(msg.text);
          send('status', { message: 'Resume loaded (' + msg.text.length + ' chars)' });
          break;

        case 'set_jd':
          context.setJD(msg.text);
          send('status', { message: 'Job description loaded (' + msg.text.length + ' chars)' });
          break;

        case 'set_notes':
          context.setNotes(msg.text);
          break;

        case 'set_voice':
          context.voiceId = msg.voiceId || 'aura-2-asteria-en';
          send('status', { message: `Voice set to ${context.voiceId}` });
          break;

        case 'set_voice_mode':
          voiceMode = msg.enabled !== false;
          send('status', { message: voiceMode ? 'Voice mode on' : 'Text-only mode' });
          if (!voiceMode) {
            stopTTS();
            ttsActive = false;
            send('audio_end', {});
          }
          break;

        case 'barge_in':
          bargeIn = true;
          if (ttsActive) {
            stopTTS();
            ttsActive = false;
          }
          send('audio_end', {});
          break;

        case 'clear_context':
          context.clear();
          send('status', { message: 'Context cleared' });
          break;

        case 'get_session':
          send('session_info', context.getSummary());
          break;

        case 'transcript':
          if (msg.isFinal && msg.text?.trim()) {
            if (ttsActive) {
              bargeIn = true;
              stopTTS();
              ttsActive = false;
              send('audio_end', {});
            }
            processTranscript(msg.text.trim());
          }
          break;

        case 'speak_text':
          if (msg.text?.trim() && voiceMode) {
            await speakText(msg.text.trim(), context.voiceId);
          }
          break;

        default:
          console.warn('[WS] Unknown message type:', msg.type);
      }
    });

    ws.on('close', () => {
      console.log('[WS] Client disconnected');
      bargeIn = true;
      stopDeepgram();
      stopTTS();
    });

    ws.on('error', (err) => console.error('[WS] Socket error:', err.message));

    send('status', { message: 'Connected to Jarvis v2', sessionId });
    send('voice_mode', { enabled: voiceMode });
  });

  console.log('[WS] WebSocket server initialized');
}

module.exports = { initWebSocket };
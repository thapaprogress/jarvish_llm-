// Captures system/tab audio via getDisplayMedia and streams it in real-time
// to the backend over the shared WebSocket → Deepgram live transcription API.
// Transcripts come back as stt_transcript WebSocket messages.
const CHUNK_MS = 100; // 100ms chunks for low-latency Deepgram streaming

class SystemAudioCapture {
  constructor(onTranscript, onStatusChange, wsRef) {
    this.onTranscript = onTranscript;
    this.onStatusChange = onStatusChange;
    this.wsRef = wsRef; // shared WebSocket ref (ref object, not .current)
    this.stream = null;
    this.mediaRecorder = null;
    this.isCapturing = false;
    this.mimeType = '';
  }

  async start() {
    try {
      this.onStatusChange('requesting');

      // Video must stay alive — Chrome kills the audio stream when video track stops.
      // Use the smallest possible video to save resources.
      this.stream = await navigator.mediaDevices.getDisplayMedia({
        video: { width: 1, height: 1, frameRate: 1 },
        audio: {
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const audioTracks = this.stream.getAudioTracks();
      if (audioTracks.length === 0) {
        this.stream.getTracks().forEach(t => t.stop());
        throw new Error(
          'No audio captured. In the share dialog, select a tab/window and tick "Share tab audio" (Chrome) or "Share system audio".'
        );
      }

      const audioStream = new MediaStream(audioTracks);

      // Prefer opus/webm — matches Deepgram's live streaming encoding config
      this.mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg']
        .find(t => MediaRecorder.isTypeSupported(t)) || '';

      this.mediaRecorder = new MediaRecorder(
        audioStream,
        this.mimeType ? { mimeType: this.mimeType } : {}
      );

      this.mediaRecorder.ondataavailable = (e) => {
        if (!e.data || e.data.size === 0) return;
        const ws = this.wsRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(e.data); // binary frame → backend → Deepgram
        }
      };

      this.mediaRecorder.onerror = (e) => {
        console.error('[SystemAudio] MediaRecorder error:', e);
        this.onStatusChange('error', e.error?.message || 'MediaRecorder error');
      };

      // Tell backend to open Deepgram connection before we start sending audio
      const ws = this.wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'start_audio_stream' }));
      }

      this.mediaRecorder.start(CHUNK_MS);
      this.isCapturing = true;
      this.onStatusChange('capturing');

      // Clean up when user clicks "Stop sharing" in the browser chrome bar
      audioTracks[0].onended = () => this.stop();
      this.stream.getVideoTracks().forEach(t => { t.onended = () => this.stop(); });

    } catch (err) {
      console.error('[SystemAudio] start error:', err);
      this.onStatusChange('error', err.message);
    }
  }

  stop() {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }

    // Tell backend to close the Deepgram connection
    const ws = this.wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'stop_audio_stream' }));
    }

    this.isCapturing = false;
    this.onStatusChange('stopped');
  }

  get active() {
    return this.isCapturing;
  }
}

export default SystemAudioCapture;

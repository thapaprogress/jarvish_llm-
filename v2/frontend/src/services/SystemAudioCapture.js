class SystemAudioCapture {
  constructor(onTranscript, onStatusChange) {
    this.onTranscript = onTranscript;
    this.onStatusChange = onStatusChange;
    this.stream = null;
    this.mediaRecorder = null;
    this.isCapturing = false;
  }

  async start(wsRef) {
    this.wsRef = wsRef;
    try {
      this.onStatusChange('requesting');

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
        throw new Error('No audio captured. Select a tab/window and tick "Share tab audio".');
      }

      const audioStream = new MediaStream(audioTracks);
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus']
        .find(t => MediaRecorder.isTypeSupported(t)) || '';

      this.mediaRecorder = new MediaRecorder(
        audioStream,
        mimeType ? { mimeType } : {}
      );

      this.mediaRecorder.ondataavailable = (e) => {
        if (!e.data || e.data.size === 0) return;
        const ws = this.wsRef?.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(e.data);
        }
      };

      this.mediaRecorder.onerror = (e) => {
        this.onStatusChange('error', e.error?.message || 'MediaRecorder error');
      };

      const ws = this.wsRef?.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'start_audio_stream' }));
      }

      this.mediaRecorder.start(100);
      this.isCapturing = true;
      this.onStatusChange('capturing');

      audioTracks[0].onended = () => this.stop();
      this.stream.getVideoTracks().forEach(t => { t.onended = () => this.stop(); });
    } catch (err) {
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

    const ws = this.wsRef?.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'stop_audio_stream' }));
    }

    this.isCapturing = false;
    this.onStatusChange('stopped');
  }
}

export default SystemAudioCapture;

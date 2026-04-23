export class AudioPlayer {
  constructor() {
    this.audioContext = null;
    this.gainNode = null;
    this.queue = [];
    this.isPlaying = false;
    this.currentSource = null;
    this.currentSampleRate = 24000;
    this.muted = false;
    this.scheduledTime = 0;
    this._init();
  }

  _init() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: this.currentSampleRate,
      });
      this.gainNode = this.audioContext.createGain();
      this.gainNode.connect(this.audioContext.destination);
      this.scheduledTime = 0;
    } catch (e) {
      console.error('[AudioPlayer] Init error:', e);
    }
  }

  async ensureResumed() {
    if (this.audioContext?.state === 'suspended') {
      await this.audioContext.resume();
      this.scheduledTime = this.audioContext.currentTime;
    }
  }

  enqueue(audioData, sampleRate = 24000) {
    if (this.muted || !this.audioContext) return;

    try {
      const float32 = audioData instanceof Float32Array ? audioData : new Float32Array(audioData);
      const audioBuffer = this.audioContext.createBuffer(1, float32.length, sampleRate);
      audioBuffer.getChannelData(0).set(float32);

      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.gainNode);

      const now = this.audioContext.currentTime;
      if (this.scheduledTime < now) {
        this.scheduledTime = now;
      }

      source.start(this.scheduledTime);
      this.scheduledTime += audioBuffer.duration;

      this.isPlaying = true;
      this.currentSource = source;

      source.onended = () => {
        if (this.currentSource === source) {
          this.isPlaying = false;
          this.currentSource = null;
          this.scheduledTime = 0;
        }
      };
    } catch (e) {
      console.error('[AudioPlayer] Play error:', e);
    }
  }

  stop() {
    if (this.currentSource) {
      try { this.currentSource.stop(); } catch { /* already stopped */ }
      this.currentSource = null;
    }
    this.queue = [];
    this.isPlaying = false;
    this.scheduledTime = 0;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.gainNode) {
      this.gainNode.gain.value = muted ? 0 : 1;
    }
  }

  setVolume(volume) {
    if (this.gainNode) {
      this.gainNode.gain.value = volume;
    }
  }

  destroy() {
    this.stop();
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

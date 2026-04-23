class WebSpeechSTT {
  constructor(onTranscript, onStatusChange) {
    this.recognition = null;
    this.onTranscript = onTranscript;
    this.onStatusChange = onStatusChange;
    this.isListening = false;
    this.restartAttempts = 0;
    this.maxRestarts = 10;
    this.init();
  }

  init() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.onStatusChange('error', 'Web Speech API not supported. Use Chrome.');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => {
      this.restartAttempts = 0;
      this.onStatusChange('listening');
    };

    this.recognition.onresult = (event) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t;
        else interim += t;
      }
      if (final) this.onTranscript(final, true);
      else if (interim) this.onTranscript(interim, false);
    };

    this.recognition.onerror = (event) => {
      const err = event.error;
      if (err === 'no-speech' || err === 'aborted') return;
      if (err === 'network') {
        if (this.restartAttempts < 3) { this.restartAttempts++; return; }
      }
      this.isListening = false;
      this.onStatusChange('error', err);
    };

    this.recognition.onend = () => {
      if (!this.isListening) { this.onStatusChange('stopped'); return; }
      if (this.restartAttempts < this.maxRestarts) {
        this.restartAttempts++;
        setTimeout(() => {
          if (this.isListening) {
            try { this.recognition.start(); } catch { /* already started */ }
          }
        }, 100);
      } else {
        this.isListening = false;
        this.onStatusChange('error', 'Recognition kept stopping — check mic permissions.');
      }
    };
  }

  start() {
    if (!this.recognition) return;
    if (this.isListening) return;
    this.isListening = true;
    this.restartAttempts = 0;
    try { this.recognition.start(); } catch (e) { console.warn('[STT] start error:', e); }
  }

  stop() {
    this.isListening = false;
    if (this.recognition) {
      try { this.recognition.stop(); } catch { /* ignore */ }
    }
  }
}

export default WebSpeechSTT;

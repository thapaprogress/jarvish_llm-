// Captures microphone audio via the MediaRecorder API and fires onChunk
// with each raw ArrayBuffer segment at a fixed interval (default 500 ms).
//
// Preferred MIME type order: the first one the browser supports is used.
// Deepgram accepts WebM/Opus natively; the fallback handles Firefox (Ogg/Opus).

const CHUNK_INTERVAL_MS = 500;

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/ogg',
];

export class AudioCapture {
  constructor({ onChunk, onError }) {
    this.onChunk = onChunk;
    this.onError = onError;
    this._recorder = null;
    this._stream   = null;
    this._active   = false;
  }

  // ── Public API ─────────────────────────────────────────────────────────

  async start() {
    this._stream = await this._requestMicrophone();

    const mimeType = this._pickMimeType();
    this._recorder = new MediaRecorder(
      this._stream,
      mimeType ? { mimeType } : {}
    );

    this._recorder.ondataavailable = ({ data }) => {
      if (data && data.size > 0 && this._active) {
        data.arrayBuffer().then((buf) => this.onChunk(buf));
      }
    };

    this._recorder.onerror = (evt) => {
      this.onError(evt.error ?? new Error('MediaRecorder error'));
      this.stop();
    };

    this._recorder.start(CHUNK_INTERVAL_MS);
    this._active = true;
  }

  stop() {
    this._active = false;

    if (this._recorder && this._recorder.state !== 'inactive') {
      this._recorder.stop();
    }
    this._recorder = null;

    this._stream?.getTracks().forEach((t) => t.stop());
    this._stream = null;
  }

  get isActive() {
    return this._active;
  }

  // ── Private helpers ────────────────────────────────────────────────────

  async _requestMicrophone() {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation:   true,
          noiseSuppression:   true,
          autoGainControl:    true,
          channelCount:       1,
          sampleRate:         { ideal: 16_000 },
        },
        video: false,
      });
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        throw new Error('Microphone permission denied. Please allow access and try again.');
      }
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        throw new Error('No microphone detected. Please connect one and try again.');
      }
      throw err;
    }
  }

  _pickMimeType() {
    for (const type of PREFERRED_MIME_TYPES) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return ''; // Let the browser pick its default
  }
}

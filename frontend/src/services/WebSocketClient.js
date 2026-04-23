// Persistent WebSocket client with automatic reconnection.
//
// Text messages are serialised as JSON with a "type" discriminant.
// Binary audio buffers are sent raw (ArrayBuffer) for maximum throughput —
// the server distinguishes them via the isBinary flag on ws.on('message').

const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY_MS     = 3_000;

export class WebSocketClient {
  constructor(url, { onOpen, onClose, onError, onMessage }) {
    this._url        = url;
    this._onOpen     = onOpen;
    this._onClose    = onClose;
    this._onError    = onError;
    this._onMessage  = onMessage;
    this._ws         = null;
    this._attempts   = 0;
    this._closed     = false; // true after explicit close()

    this._connect();
  }

  // ── Public API ─────────────────────────────────────────────────────────

  send(data) {
    if (this._ws?.readyState === WebSocket.OPEN) {
      this._ws.send(JSON.stringify(data));
    }
  }

  sendAudio(buffer) {
    if (this._ws?.readyState === WebSocket.OPEN) {
      this._ws.send(buffer);
    }
  }

  close() {
    this._closed = true;
    this._ws?.close();
  }

  get isConnected() {
    return this._ws?.readyState === WebSocket.OPEN;
  }

  // ── Private ────────────────────────────────────────────────────────────

  _connect() {
    if (this._closed) return;

    try {
      const ws = new WebSocket(this._url);
      ws.binaryType = 'arraybuffer';
      this._ws = ws;

      ws.onopen = () => {
        this._attempts = 0;
        this._onOpen?.();
      };

      ws.onclose = () => {
        this._onClose?.();
        if (!this._closed && this._attempts < MAX_RECONNECT_ATTEMPTS) {
          this._attempts++;
          console.log(`[WS] Reconnect attempt ${this._attempts}/${MAX_RECONNECT_ATTEMPTS}…`);
          setTimeout(() => this._connect(), RECONNECT_DELAY_MS);
        }
      };

      ws.onerror = () => {
        // onerror always precedes onclose — delegate to onClose for retry logic.
        this._onError?.();
      };

      ws.onmessage = ({ data }) => {
        if (typeof data !== 'string') return; // ignore binary frames from server
        try {
          this._onMessage?.(JSON.parse(data));
        } catch {
          console.warn('[WS] Unparseable message:', data);
        }
      };
    } catch (err) {
      console.error('[WS] Failed to create WebSocket:', err);
      this._onError?.();
    }
  }
}

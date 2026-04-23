import { useState, useRef, useCallback } from 'react';
import TranscriptPanel from './TranscriptPanel';
import SuggestionsPanel from './SuggestionsPanel';
import KeywordsPanel from './KeywordsPanel';
import './OverlayUI.css';

// Default position: top-right corner with a comfortable margin.
const DEFAULT_X = typeof window !== 'undefined' ? window.innerWidth - 420 : 900;
const DEFAULT_Y = 24;

export default function OverlayUI({
  finalTranscript,
  partialTranscript,
  suggestion,
  suggestionChunk,
  keywords,
  isRecording,
}) {
  const [pos, setPos]           = useState({ x: DEFAULT_X, y: DEFAULT_Y });
  const [opacity, setOpacity]   = useState(0.92);
  const [minimised, setMinimised] = useState(false);
  const [dragging, setDragging] = useState(false);

  const dragOrigin = useRef(null);  // { mouseX, mouseY, startX, startY }

  // ── Drag handlers ────────────────────────────────────────────────────────

  const handleMouseDown = useCallback((e) => {
    // Allow text selection inside panels without triggering drag.
    if (e.target.closest('.panel-content') || e.target.closest('.overlay-controls')) return;
    setDragging(true);
    dragOrigin.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX: pos.x,
      startY: pos.y,
    };
    e.preventDefault();
  }, [pos]);

  const handleMouseMove = useCallback((e) => {
    if (!dragging || !dragOrigin.current) return;
    const { mouseX, mouseY, startX, startY } = dragOrigin.current;
    setPos({
      x: Math.max(0, startX + (e.clientX - mouseX)),
      y: Math.max(0, startY + (e.clientY - mouseY)),
    });
  }, [dragging]);

  const handleMouseUp = useCallback(() => {
    setDragging(false);
    dragOrigin.current = null;
  }, []);

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div
      className={`overlay ${dragging ? 'is-dragging' : ''} ${minimised ? 'is-minimised' : ''}`}
      style={{ left: pos.x, top: pos.y, opacity }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* ── Header / drag handle ── */}
      <div className="overlay-header">
        <div className="header-left">
          <span className={`rec-dot ${isRecording ? 'is-live' : ''}`} aria-label={isRecording ? 'Recording' : 'Idle'} />
          <span className="overlay-label">AI Coach</span>
        </div>

        <div className="overlay-controls">
          <input
            type="range"
            className="opacity-slider"
            min="0.25"
            max="1"
            step="0.05"
            value={opacity}
            onChange={(e) => setOpacity(parseFloat(e.target.value))}
            title="Adjust overlay opacity"
            onMouseDown={(e) => e.stopPropagation()}
            aria-label="Opacity"
          />
          <button
            className="btn-minimise"
            onClick={() => setMinimised((m) => !m)}
            onMouseDown={(e) => e.stopPropagation()}
            aria-label={minimised ? 'Expand' : 'Minimise'}
          >
            {minimised ? '▲' : '▼'}
          </button>
        </div>
      </div>

      {/* ── Body (hidden when minimised) ── */}
      {!minimised && (
        <div className="overlay-body">
          <TranscriptPanel
            finalTranscript={finalTranscript}
            partialTranscript={partialTranscript}
            isRecording={isRecording}
          />
          <SuggestionsPanel suggestion={suggestion} chunk={suggestionChunk} />
          <KeywordsPanel keywords={keywords} />
        </div>
      )}
    </div>
  );
}

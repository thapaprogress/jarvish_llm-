// Displays the structured JSON analysis streamed from Ollama.
// Three states:
//   1. Empty   — no suggestion yet, no streaming in progress.
//   2. Loading — Ollama is streaming tokens; show spinner.
//   3. Ready   — a complete suggestion object is available.

export default function SuggestionsPanel({ suggestion, chunk }) {
  const isStreaming = Boolean(chunk);

  if (!suggestion && !isStreaming) {
    return (
      <div className="panel">
        <div className="panel-header">AI Suggestions</div>
        <div className="panel-content">
          <div className="suggestion-empty">
            Speak for a few seconds and suggestions will appear here.
          </div>
        </div>
      </div>
    );
  }

  if (isStreaming && !suggestion) {
    return (
      <div className="panel">
        <div className="panel-header">AI Suggestions</div>
        <div className="panel-content">
          <div className="analyzing-row">
            <span className="spinner" aria-hidden="true" />
            Analysing your response…
          </div>
        </div>
      </div>
    );
  }

  const { suggestion: tip, improvement, confidence_score, tone } = suggestion;

  return (
    <div className="panel">
      <div className="panel-header">AI Suggestions</div>
      <div className="panel-content">

        {tip && (
          <div className="sg-row">
            <div className="sg-label">Tip</div>
            <div className="sg-tip">{tip}</div>
          </div>
        )}

        {improvement && (
          <div className="sg-row">
            <div className="sg-label">Try saying</div>
            <div className="sg-improvement">{improvement}</div>
          </div>
        )}

        {confidence_score !== undefined && (
          <div className="sg-row">
            <div className="sg-label">Confidence</div>
            <div className="conf-row">
              <div className="conf-track">
                <div
                  className="conf-fill"
                  style={{ width: `${confidence_score}%` }}
                  role="progressbar"
                  aria-valuenow={confidence_score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
              <span className="conf-value">{confidence_score}%</span>
            </div>
          </div>
        )}

        {tone && (
          <span className={`tone-badge tone-${tone}`}>{tone}</span>
        )}

      </div>
    </div>
  );
}

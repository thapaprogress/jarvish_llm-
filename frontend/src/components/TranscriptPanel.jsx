export default function TranscriptPanel({ finalTranscript, partialTranscript, isRecording }) {
  const hasContent = finalTranscript || partialTranscript;

  return (
    <div className="panel">
      <div className="panel-header">Live Transcript</div>
      <div className="panel-content">
        {hasContent ? (
          <>
            {finalTranscript && (
              <div className="transcript-final">{finalTranscript}</div>
            )}
            {partialTranscript && (
              <div className="transcript-partial">
                {partialTranscript}
                {isRecording && <span className="transcript-cursor" aria-hidden="true" />}
              </div>
            )}
            {!partialTranscript && isRecording && (
              <span className="transcript-cursor" aria-hidden="true" />
            )}
          </>
        ) : (
          <div className="transcript-empty">
            {isRecording ? 'Listening — speak now…' : 'Start recording to see a live transcript'}
          </div>
        )}
      </div>
    </div>
  );
}

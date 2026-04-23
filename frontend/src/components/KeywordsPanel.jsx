export default function KeywordsPanel({ keywords }) {
  return (
    <div className="panel">
      <div className="panel-header">Key Terms</div>
      <div className="panel-content">
        {keywords && keywords.length > 0 ? (
          <div className="keywords-wrap">
            {keywords.map((kw, i) => (
              <span key={`${kw}-${i}`} className="kw-tag">
                {kw}
              </span>
            ))}
          </div>
        ) : (
          <div className="kw-empty">Keywords detected by the AI will appear here.</div>
        )}
      </div>
    </div>
  );
}

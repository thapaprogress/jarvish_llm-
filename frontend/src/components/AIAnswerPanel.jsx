import ReactMarkdown from 'react-markdown';
import { MessageSquareText, Loader, Target, Lightbulb, Key, AlertTriangle, HelpCircle } from 'lucide-react';

const SECTION_DEFS = [
  { key: 'questionType', heading: 'Question Type',          icon: Target,        color: '#58a6ff' },
  { key: 'suggested',    heading: 'Suggested Answer',       icon: Lightbulb,     color: '#3fb950' },
  { key: 'keyPoints',    heading: 'Key Points to Hit',      icon: Key,           color: '#e3b341' },
  { key: 'watchOut',     heading: 'Watch Out',              icon: AlertTriangle, color: '#f85149' },
  { key: 'followUp',     heading: 'Likely Follow-up',       icon: HelpCircle,    color: '#a371f7' },
];

// Robust line-based parser: matches section headers by keyword, tolerant of emoji/##/###/bold variants
function parseStructured(md) {
  if (!md) return null;

  const sections = {};
  let currentKey = null;
  let currentBody = [];

  const flush = () => {
    if (currentKey) {
      const body = currentBody.join('\n').trim();
      if (body) sections[currentKey] = body;
    }
    currentBody = [];
  };

  const classify = (rawHeading) => {
    // Strip emoji, punctuation, symbols — keep alphanumerics and spaces
    const h = rawHeading
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    if (!h) return null;
    if (h.includes('question type') || h.includes('type of question') || h === 'type') return 'questionType';
    if (h.includes('suggested') || h.includes('ideal answer') || h.includes('your answer') || h.includes('response') || h.includes('recommended')) return 'suggested';
    if (h.includes('key point') || h.includes('main point') || h.includes('hit') || h.includes('mention')) return 'keyPoints';
    if (h.includes('watch out') || h.includes('avoid') || h.includes('careful') || h.includes('warning') || h.includes('pitfall') || h.includes('trap')) return 'watchOut';
    if (h.includes('follow') || h.includes('next question') || h.includes('may ask')) return 'followUp';
    return null;
  };

  for (const line of md.split('\n')) {
    // Match ### / ## / # heading OR **bold heading** OR  - Heading:
    const headingMatch =
      line.match(/^#{1,4}\s+(.+?)\s*$/) ||
      line.match(/^\*\*\s*(.+?)\s*\*\*\s*:?\s*$/) ||
      line.match(/^([A-Z][\w\s\/-]{3,40}):\s*$/);

    if (headingMatch) {
      const key = classify(headingMatch[1]);
      if (key) {
        flush();
        currentKey = key;
        continue;
      }
    }
    if (currentKey) currentBody.push(line);
  }
  flush();

  return Object.keys(sections).length > 0 ? sections : null;
}

const SectionCard = ({ heading, icon: Icon, color, children }) => (
  <div style={{
    background: 'linear-gradient(135deg, rgba(13,17,23,0.9), rgba(22,27,34,0.6))',
    border: `1px solid ${color}33`,
    borderLeft: `3px solid ${color}`,
    borderRadius: '8px',
    padding: '14px 16px',
    marginBottom: '12px',
  }}>
    <div style={{
      display: 'flex', alignItems: 'center', gap: '8px',
      marginBottom: '8px',
      color, fontWeight: 700, fontSize: '0.72rem',
      letterSpacing: '1px', textTransform: 'uppercase',
    }}>
      <Icon size={14} />
      {heading}
    </div>
    <div style={{ color: '#c9d1d9', fontSize: '0.93rem', lineHeight: 1.6 }}>
      {children}
    </div>
  </div>
);

const AIAnswerPanel = ({ markdown, isAnalyzing }) => {
  const parsed = parseStructured(markdown);

  return (
    <div style={{ padding: '1.75rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#58a6ff', fontWeight: 700, letterSpacing: '1.5px', fontSize: '0.95rem' }}>
        <MessageSquareText size={18} />
        JARVIS COACHING
        {isAnalyzing && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: '#3fb950', fontWeight: 500, marginLeft: 'auto' }}>
            <Loader size={13} style={{ animation: 'spin 1s linear infinite' }} />
            Thinking…
          </span>
        )}
      </div>

      <div style={{
        flex: 1,
        overflowY: 'auto',
        background: 'rgba(13,17,23,0.5)',
        border: '1px solid #30363d',
        borderRadius: '10px',
        padding: '14px',
      }}>
        {parsed ? (
          <div>
            {SECTION_DEFS.map(def => parsed[def.key] && (
              <SectionCard key={def.key} heading={def.heading} icon={def.icon} color={def.color}>
                <ReactMarkdown>{parsed[def.key]}</ReactMarkdown>
              </SectionCard>
            ))}
            {isAnalyzing && (
              <span style={{
                display: 'inline-block', width: '2px', height: '1em',
                background: '#58a6ff', marginLeft: '2px',
                verticalAlign: 'text-bottom',
                animation: 'blink 0.8s step-end infinite',
              }} />
            )}
          </div>
        ) : markdown ? (
          <div style={{ lineHeight: '1.6', fontSize: '0.92rem', color: '#c9d1d9', padding: '4px' }}>
            <ReactMarkdown>{markdown}</ReactMarkdown>
            {isAnalyzing && (
              <span style={{
                display: 'inline-block', width: '2px', height: '1em',
                background: '#58a6ff', marginLeft: '2px',
                verticalAlign: 'text-bottom',
                animation: 'blink 0.8s step-end infinite',
              }} />
            )}
          </div>
        ) : isAnalyzing ? (
          <div style={{ color: '#8b949e', display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
            <Loader size={28} color="#58a6ff" style={{ animation: 'spin 1s linear infinite' }} />
            <span style={{ fontSize: '0.88rem' }}>JARVIS is analyzing the question…</span>
          </div>
        ) : (
          <div style={{ color: '#484f58', fontStyle: 'italic', display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '24px', fontSize: '0.88rem' }}>
            Waiting for the interviewer to ask a question…
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin  { to { transform: rotate(360deg); } }
        @keyframes blink { 50% { opacity: 0; } }

        h1, h2, h3, h4 { color: #c9d1d9; margin: 0.4rem 0 0.3rem 0; }
        p  { margin: 0 0 0.5rem 0; }
        p:last-child { margin-bottom: 0; }
        ul, ol { margin: 0.2rem 0 0.3rem 1.2rem; padding: 0; }
        li { margin-bottom: 0.25rem; }
        strong { color: #f0f6fc; }
        code {
          background-color: rgba(110,118,129,0.4);
          padding: 0.15em 0.4em;
          border-radius: 4px;
          font-family: ui-monospace, SFMono-Regular, Consolas, Menlo, monospace;
          font-size: 85%;
        }
        pre {
          background-color: #161b22;
          border: 1px solid #30363d;
          border-radius: 6px;
          padding: 0.8rem;
          overflow-x: auto;
          margin: 0.4rem 0;
        }
        pre code { background-color: transparent; padding: 0; }
      `}</style>
    </div>
  );
};

export default AIAnswerPanel;

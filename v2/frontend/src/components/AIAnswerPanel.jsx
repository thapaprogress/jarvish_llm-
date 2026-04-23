import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { MessageSquareText, Loader, Volume2, Send } from 'lucide-react';

const AIAnswerPanel = ({ markdown, isAnalyzing, isSpeaking, onSendMessage, sessionLog = [], voiceMode = true }) => {
  const [chatInput, setChatInput] = useState('');
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [markdown, isAnalyzing]);

  const handleSend = () => {
    const text = chatInput.trim();
    if (!text || isAnalyzing) return;
    setChatInput('');
    if (onSendMessage) onSendMessage(text);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}>
      <div className="panel-section-title">
        <MessageSquareText size={18} />
        JARVIS
        {!voiceMode && <span style={{ fontSize: '0.65rem', color: '#e3b341', fontWeight: 500, letterSpacing: 0 }}>TEXT ONLY</span>}
        {isSpeaking && voiceMode && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: '#3fb950', fontWeight: 400 }}>
            <Volume2 size={12} /> Speaking
          </span>
        )}
        {isAnalyzing && !isSpeaking && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: '#e3b341', fontWeight: 400 }}>
            <Loader size={12} style={{ animation: 'spin 0.8s linear infinite' }} /> Thinking
          </span>
        )}
      </div>

      <div className="jarvis-card" ref={scrollRef} style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        {sessionLog.length > 0 && !markdown && !isAnalyzing && (
          <div style={{ marginBottom: '12px' }}>
            {sessionLog.map((entry, i) => (
              <div key={i} style={{
                marginBottom: '10px',
                padding: '8px 12px',
                borderRadius: '6px',
                backgroundColor: entry.role === 'user' ? 'rgba(31,111,235,0.1)' : 'rgba(35,134,54,0.08)',
                borderLeft: entry.role === 'user' ? '3px solid #58a6ff' : '3px solid #3fb950',
              }}>
                <div style={{ fontSize: '0.7rem', color: entry.role === 'user' ? '#58a6ff' : '#3fb950', fontWeight: 600, marginBottom: '4px' }}>
                  {entry.role === 'user' ? 'You' : 'Jarvis'} <span style={{ color: '#484f58', fontWeight: 400, marginLeft: '4px' }}>{entry.time}</span>
                </div>
                <div style={{ fontSize: '0.85rem', color: '#c9d1d9', lineHeight: '1.5' }}>
                  {entry.role === 'jarvis' ? (
                    <ReactMarkdown>{entry.content.slice(0, 500)}{entry.content.length > 500 ? '...' : ''}</ReactMarkdown>
                  ) : (
                    entry.content
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {markdown ? (
          <div style={{ lineHeight: '1.7', fontSize: '0.9rem' }}>
            <ReactMarkdown>{markdown}</ReactMarkdown>
            {isAnalyzing && (
              <span style={{
                display: 'inline-block', width: '2px', height: '1em',
                background: '#58a6ff', marginLeft: '2px', verticalAlign: 'text-bottom',
                animation: 'blink 0.8s step-end infinite',
              }} />
            )}
          </div>
        ) : isAnalyzing ? (
          <div style={{ color: '#8b949e', display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
            <Loader size={24} color="#58a6ff" style={{ animation: 'spin 0.8s linear infinite' }} />
            <span>Jarvis is thinking...</span>
          </div>
        ) : (
          <div style={{ color: '#8b949e', fontStyle: 'italic', display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
            Type below or speak to ask Jarvis anything...
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <textarea
          ref={inputRef}
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask Jarvis anything..."
          rows={1}
          style={{
            flex: 1,
            backgroundColor: '#0d1117',
            border: '1px solid #30363d',
            borderRadius: '6px',
            color: '#c9d1d9',
            padding: '8px 12px',
            outline: 'none',
            fontSize: '0.85rem',
            fontFamily: 'inherit',
            resize: 'none',
            lineHeight: '1.4',
          }}
        />
        <button
          className="jarvis-button primary"
          onClick={handleSend}
          disabled={isAnalyzing || !chatInput.trim()}
          style={{ padding: '8px 12px', minWidth: '40px' }}
        >
          <Send size={16} />
        </button>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes blink { 50% { opacity: 0; } }
        h1,h2,h3,h4 { color: #c9d1d9; margin-top: 1rem; margin-bottom: 0.5rem; }
        p { margin-bottom: 0.8rem; }
        ul,ol { margin-left: 1.5rem; margin-bottom: 0.8rem; }
        li { margin-bottom: 0.2rem; }
        code { background-color: rgba(110,118,129,0.4); padding: 0.2em 0.4em; border-radius: 6px; font-size: 85%; }
        pre { background-color: #161b22; border: 1px solid #30363d; border-radius: 6px; padding: 1rem; overflow-x: auto; margin-bottom: 1rem; }
        pre code { background-color: transparent; padding: 0; }
      `}</style>
    </div>
  );
};

export default AIAnswerPanel;
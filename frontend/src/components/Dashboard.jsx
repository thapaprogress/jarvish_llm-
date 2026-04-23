import { useState, useEffect, useRef } from 'react';
import { Mic, Activity, Monitor, History, Trash2, X, Play, Square } from 'lucide-react';
import './Dashboard.css';

import WebSpeechSTT from '../services/WebSpeechSTT';
import SystemAudioCapture from '../services/SystemAudioCapture';
import StatusBar from './StatusBar';
import WaveformVisualizer from './WaveformVisualizer';
import ModelSelector from './ModelSelector';
import AIAnswerPanel from './AIAnswerPanel';
import NotesPanel from './NotesPanel';
import SettingsPanel from './SettingsPanel';

const SPEAKER_COLORS = ['#58a6ff', '#f59e0b', '#a371f7', '#3fb950', '#f85149'];

const Dashboard = () => {
  const [sttStatus, setSttStatus]       = useState('stopped');
  const [wsStatus, setWsStatus]         = useState('disconnected');
  const [activeModel, setActiveModel]   = useState('claude');
  const [captureMode, setCaptureMode]   = useState('system');
  const [isAnalyzing, setIsAnalyzing]   = useState(false);
  const [sttError, setSttError]         = useState('');

  const [lines, setLines]               = useState([]);
  const [interim, setInterim]           = useState({ speaker: null, text: '' });
  const [aiAnswer, setAiAnswer]         = useState('');

  const [sessions, setSessions]         = useState([]);
  const [showHistory, setShowHistory]   = useState(false);

  const ws             = useRef(null);
  const stt            = useRef(null);
  const systemCapture  = useRef(null);
  const captureModeRef = useRef('system');
  const transcriptBoxRef = useRef(null);

  const fetchSessions = () => {
    fetch('http://localhost:8080/api/sessions')
      .then(r => r.json())
      .then(d => setSessions(d.sessions || []))
      .catch(() => {});
  };

  useEffect(() => {
    ws.current = new WebSocket('ws://localhost:8080');

    ws.current.onopen  = () => { setWsStatus('connected'); fetchSessions(); };
    ws.current.onclose = () => setWsStatus('disconnected');

    ws.current.onmessage = (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === 'suggestion_chunk') {
        setIsAnalyzing(false);
        setAiAnswer(prev => prev + msg.chunk);
      } else if (msg.type === 'suggestion_complete') {
        setIsAnalyzing(false);
        fetchSessions();
      } else if (msg.type === 'error') {
        setIsAnalyzing(false);
        console.error('[WS] LLM error:', msg.message);
      } else if (msg.type === 'stt_transcript') {
        if (msg.isFinal) {
          setLines(prev => [...prev, { speaker: msg.speaker || 'Speaker', text: msg.text }]);
          setInterim({ speaker: null, text: '' });
        } else {
          setInterim({ speaker: msg.speaker || 'Speaker', text: msg.text });
        }
      } else if (msg.type === 'stt_processing') {
        setAiAnswer('');
        setIsAnalyzing(true);
      } else if (msg.type === 'stt_ready') {
        setSttError('');
      } else if (msg.type === 'stt_error') {
        setSttStatus('error');
        setSttError(msg.message);
        setIsAnalyzing(false);
      } else if (msg.type === 'session_loaded') {
        const sess = msg.session;
        setLines((sess.turns || [])
          .filter(t => t.role === 'user')
          .map(t => ({ speaker: t.speaker || 'Speaker', text: t.content })));
        const lastAssistant = (sess.turns || []).filter(t => t.role === 'assistant').pop();
        setAiAnswer(lastAssistant?.content || '');
      }
    };

    const handleTranscript = (text, isFinal) => {
      if (isFinal) {
        setLines(prev => [...prev, { speaker: 'You', text }]);
        setInterim({ speaker: null, text: '' });
        if (ws.current?.readyState === WebSocket.OPEN) {
          setAiAnswer('');
          setIsAnalyzing(true);
          ws.current.send(JSON.stringify({ type: 'transcript', text, isFinal: true }));
        }
      } else {
        setInterim({ speaker: 'You', text });
      }
    };

    const handleStatus = (status, errorMsg) => {
      setSttStatus(status);
      if (errorMsg) console.error('[Audio]', errorMsg);
    };

    stt.current           = new WebSpeechSTT(handleTranscript, handleStatus);
    systemCapture.current = new SystemAudioCapture(handleTranscript, handleStatus, ws);

    return () => {
      ws.current?.close();
      stt.current?.stop();
      systemCapture.current?.stop();
    };
  }, []);

  // Auto-scroll transcript
  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [lines, interim]);

  const switchMode = (mode) => {
    if (sttStatus === 'listening' || sttStatus === 'capturing' || sttStatus === 'requesting') {
      if (captureModeRef.current === 'mic') stt.current?.stop();
      else systemCapture.current?.stop();
    }
    captureModeRef.current = mode;
    setCaptureMode(mode);
    setSttError('');
  };

  const toggleCapture = () => {
    const isActive = sttStatus === 'listening' || sttStatus === 'capturing';
    if (isActive) {
      if (captureModeRef.current === 'mic') stt.current?.stop();
      else systemCapture.current?.stop();
    } else {
      setSttError('');
      if (captureModeRef.current === 'mic') stt.current?.start();
      else systemCapture.current?.start();
    }
  };

  const handleModelChange = (model) => {
    setActiveModel(model);
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'set_provider', provider: model }));
    }
  };

  const clearSession = () => {
    setLines([]);
    setInterim({ speaker: null, text: '' });
    setAiAnswer('');
    setIsAnalyzing(false);
    setSttError('');
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'clear_context' }));
    }
  };

  const loadSession = (id) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'load_session', id }));
      setShowHistory(false);
    }
  };

  const deleteSession = async (id, e) => {
    e.stopPropagation();
    await fetch(`http://localhost:8080/api/sessions/${id}`, { method: 'DELETE' });
    fetchSessions();
  };

  const isActive = sttStatus === 'listening' || sttStatus === 'capturing';

  const speakerColor = (label) => {
    if (!label) return '#c9d1d9';
    if (label === 'You') return '#3fb950';
    const idx = parseInt((label.match(/\d+/) || [0])[0], 10);
    return SPEAKER_COLORS[idx % SPEAKER_COLORS.length];
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="dashboard-title">
          <Activity size={22} /> JARVIS INTERVIEW ASSISTANT
        </div>
        <StatusBar wsStatus={wsStatus} sttStatus={sttStatus} captureMode={captureMode} />
      </header>

      <aside className="panel-left">
        <SettingsPanel />
        <NotesPanel ws={ws.current} />
      </aside>

      <main className="panel-main">
        {/* Toolbar */}
        <div className="toolbar">
          <ModelSelector activeModel={activeModel} onChange={handleModelChange} />

          <div className="mode-toggle">
            <button
              className={`mode-btn ${captureMode === 'mic' ? 'active' : ''}`}
              onClick={() => switchMode('mic')}
            >
              <Mic size={14} /> Mic
            </button>
            <button
              className={`mode-btn ${captureMode === 'system' ? 'active' : ''}`}
              onClick={() => switchMode('system')}
            >
              <Monitor size={14} /> Screen Audio
            </button>
          </div>

          <button
            className={`primary-btn ${isActive ? 'stopping' : ''}`}
            onClick={toggleCapture}
          >
            {isActive
              ? <><Square size={14} fill="currentColor" /> Stop</>
              : <><Play size={14} fill="currentColor" /> {captureMode === 'mic' ? 'Start Listening' : 'Capture Audio'}</>}
          </button>

          <button
            className="icon-btn"
            onClick={() => { fetchSessions(); setShowHistory(true); }}
            title="Session history"
          >
            <History size={16} /> <span className="history-count">{sessions.length}</span>
          </button>

          <button className="icon-btn danger-btn" onClick={clearSession} title="Clear current session">
            <Trash2 size={16} />
          </button>
        </div>

        <WaveformVisualizer active={isActive} />

        {sttError && (
          <div className="error-banner">
            <AlertTriangleIcon /> <span><strong>Audio capture error:</strong> {sttError}</span>
          </div>
        )}

        {/* Transcript */}
        <div className="transcript-card" ref={transcriptBoxRef}>
          <div className="transcript-header">
            <span className="transcript-title">LIVE TRANSCRIPT</span>
            {captureMode === 'system' && isActive && (
              <span className="transcript-badge">
                <span className="pulse-dot" /> Deepgram Nova-3 · diarization
              </span>
            )}
          </div>

          {lines.length === 0 && !interim.text && (
            <div className="transcript-empty">
              {captureMode === 'mic'
                ? 'Click "Start Listening" to begin…'
                : 'Click "Capture Audio" and share your Zoom/Teams tab with audio enabled…'}
            </div>
          )}

          {lines.map((line, i) => (
            <div key={i} className="transcript-line">
              <span className="speaker-tag" style={{ color: speakerColor(line.speaker), borderColor: speakerColor(line.speaker) }}>
                {line.speaker}
              </span>
              <span className="transcript-text">{line.text}</span>
            </div>
          ))}

          {interim.text && (
            <div className="transcript-line interim">
              <span className="speaker-tag" style={{ color: speakerColor(interim.speaker), borderColor: speakerColor(interim.speaker) }}>
                {interim.speaker || 'Speaker'}
              </span>
              <span className="transcript-text interim-text">{interim.text}</span>
            </div>
          )}
        </div>
      </main>

      <aside className="panel-right">
        <AIAnswerPanel markdown={aiAnswer} isAnalyzing={isAnalyzing} />
      </aside>

      {/* History Modal — positioned fixed so it escapes panel overflow */}
      {showHistory && (
        <div className="modal-backdrop" onClick={() => setShowHistory(false)}>
          <div className="modal-panel" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <History size={18} color="#58a6ff" />
                <h3 style={{ margin: 0, color: '#c9d1d9' }}>Past Sessions</h3>
                <span style={{ color: '#8b949e', fontSize: '0.85rem' }}>({sessions.length})</span>
              </div>
              <button className="icon-btn" onClick={() => setShowHistory(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {sessions.length === 0 ? (
                <div className="modal-empty">
                  No past sessions yet. Capture audio or use the microphone to create one.
                </div>
              ) : sessions.map(s => (
                <div key={s.id} className="session-row" onClick={() => loadSession(s.id)}>
                  <div className="session-info">
                    <div className="session-title">{s.title || `Session ${s.id}`}</div>
                    <div className="session-meta">
                      {new Date(s.created_at).toLocaleString()}
                      <span className="session-turns"> · {s.turn_count} turn{s.turn_count === 1 ? '' : 's'}</span>
                      {s.closed_at && <span className="session-closed"> · closed</span>}
                    </div>
                  </div>
                  <button
                    className="icon-btn danger-btn session-delete"
                    onClick={e => deleteSession(s.id, e)}
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Small inline icon to avoid an extra lucide import just for the error banner
const AlertTriangleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
    <path d="M12 9v4"/>
    <path d="M12 17h.01"/>
  </svg>
);

export default Dashboard;

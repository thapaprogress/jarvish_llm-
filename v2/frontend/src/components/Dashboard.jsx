import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, Activity, Monitor, Volume2, VolumeX, MessageCircle, VolumeOff } from 'lucide-react';
import './Dashboard.css';

import WebSpeechSTT from '../services/WebSpeechSTT';
import SystemAudioCapture from '../services/SystemAudioCapture';
import { AudioPlayer } from '../services/AudioPlayer';
import StatusBar from './StatusBar';
import WaveformVisualizer from './WaveformVisualizer';
import ModelSelector from './ModelSelector';
import AIAnswerPanel from './AIAnswerPanel';
import ToolStatusBar from './ToolStatusBar';
import NotesPanel from './NotesPanel';
import SettingsPanel from './SettingsPanel';
import { WS_URL, API_URL } from '../config';

const Dashboard = () => {
  const [sttStatus, setSttStatus] = useState('stopped');
  const [wsStatus, setWsStatus] = useState('disconnected');
  const [activeModel, setActiveModel] = useState('groq');
  const [captureMode, setCaptureMode] = useState('mic');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [voiceMode, setVoiceMode] = useState(true);

  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [activeTool, setActiveTool] = useState(null);
  const [sessionLog, setSessionLog] = useState([]);

  const ws = useRef(null);
  const stt = useRef(null);
  const systemCapture = useRef(null);
  const audioPlayer = useRef(null);
  const captureModeRef = useRef('mic');
  const isSpeakingRef = useRef(false);
  const voiceModeRef = useRef(true);
  const wasListeningBeforeSpeech = useRef(false);

  useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);
  useEffect(() => { voiceModeRef.current = voiceMode; }, [voiceMode]);

  useEffect(() => {
    audioPlayer.current = new AudioPlayer();

    ws.current = new WebSocket(WS_URL);
    ws.current.binaryType = 'arraybuffer';

    ws.current.onopen = () => setWsStatus('connected');
    ws.current.onclose = () => {
      setWsStatus('disconnected');
      setTimeout(() => {
        try { ws.current = new WebSocket(WS_URL); } catch { /* retry later */ }
      }, 3000);
    };

    ws.current.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        if (!voiceModeRef.current) return;
        const int16 = new Int16Array(event.data);
        const float32 = new Float32Array(int16.length);
        for (let i = 0; i < int16.length; i++) {
          float32[i] = int16[i] / 32768;
        }
        audioPlayer.current?.enqueue(float32, 24000);
        setIsSpeaking(true);
        return;
      }

      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }

      switch (msg.type) {
        case 'suggestion_chunk':
          setIsAnalyzing(false);
          setAiAnswer(prev => prev + msg.chunk);
          break;
        case 'suggestion_complete':
          setIsAnalyzing(false);
          if (msg.data) {
            setSessionLog(prev => [...prev, { role: 'jarvis', content: msg.data, time: new Date().toLocaleTimeString() }]);
          }
          break;
        case 'analysis_start':
          setAiAnswer('');
          setIsAnalyzing(true);
          setActiveTool(null);
          break;
        case 'audio_start':
          setIsSpeaking(true);
          wasListeningBeforeSpeech.current = sttStatus === 'listening' || sttStatus === 'capturing';
          audioPlayer.current?.ensureResumed();
          break;
        case 'audio_end':
          setIsSpeaking(false);
          if (voiceModeRef.current && wasListeningBeforeSpeech.current && captureModeRef.current === 'mic') {
            setTimeout(() => {
              if (stt.current && !isSpeakingRef.current) {
                try { stt.current.start(); setSttStatus('listening'); } catch { /* already started */ }
              }
            }, 300);
          }
          break;
        case 'tool_executing':
          setActiveTool(msg.tool);
          break;
        case 'tool_result':
          setActiveTool(null);
          break;
        case 'stt_transcript':
          if (msg.isFinal) {
            setTranscript(prev => prev + ' ' + msg.text);
            setInterimTranscript('');
          } else {
            setInterimTranscript(msg.text);
          }
          break;
        case 'stt_ready':
          setSttStatus(prev => prev === 'requesting' || prev === 'connecting' ? 'capturing' : prev);
          break;
        case 'stt_error':
          console.error('[STT]', msg.message);
          setSttStatus('error');
          break;
        case 'status':
          console.log('[WS]', msg.message);
          break;
        case 'voice_mode':
          setVoiceMode(msg.enabled !== false);
          break;
        case 'error':
          setIsAnalyzing(false);
          console.error('[WS] Error:', msg.message);
          break;
      }
    };

    const handleTranscript = (text, isFinal) => {
      if (isFinal) {
        setSessionLog(prev => [...prev, { role: 'user', content: text, time: new Date().toLocaleTimeString() }]);
        setTranscript(prev => prev + ' ' + text);
        setInterimTranscript('');
        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
          if (isSpeakingRef.current) {
            ws.current.send(JSON.stringify({ type: 'barge_in' }));
            audioPlayer.current?.stop();
            setIsSpeaking(false);
          }
          setAiAnswer('');
          setIsAnalyzing(true);
          ws.current.send(JSON.stringify({ type: 'transcript', text, isFinal: true }));
        }
      } else {
        setInterimTranscript(text);
      }
    };

    const handleStatus = (status, errorMsg) => {
      setSttStatus(status);
      if (errorMsg) console.error('[Audio]', errorMsg);
    };

    stt.current = new WebSpeechSTT(handleTranscript, handleStatus);
    systemCapture.current = new SystemAudioCapture(handleTranscript, handleStatus);

    return () => {
      ws.current?.close();
      stt.current?.stop();
      systemCapture.current?.stop();
      audioPlayer.current?.destroy();
    };
  }, []);

  const switchMode = (mode) => {
    const isActive = sttStatus === 'listening' || sttStatus === 'capturing';
    if (isActive) {
      if (captureModeRef.current === 'mic') stt.current?.stop();
      else systemCapture.current?.stop();
    }
    captureModeRef.current = mode;
    setCaptureMode(mode);
  };

  const toggleCapture = useCallback(() => {
    const isActive = sttStatus === 'listening' || sttStatus === 'capturing';
    if (isActive) {
      if (captureModeRef.current === 'mic') stt.current?.stop();
      else systemCapture.current?.stop();
      setSttStatus('stopped');
    } else {
      audioPlayer.current?.ensureResumed();
      if (captureModeRef.current === 'mic') {
        stt.current?.start();
        setSttStatus('listening');
      } else {
        systemCapture.current?.start({ current: ws.current });
      }
    }
  }, [sttStatus]);

  const handleModelChange = (model) => {
    setActiveModel(model);
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'set_provider', provider: model }));
    }
  };

  const toggleMute = () => {
    const newMuted = !audioMuted;
    setAudioMuted(newMuted);
    audioPlayer.current?.setMuted(newMuted);
  };

  const toggleVoiceMode = () => {
    const newMode = !voiceMode;
    setVoiceMode(newMode);
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'set_voice_mode', enabled: newMode }));
    }
    if (!newMode) {
      audioPlayer.current?.stop();
      setIsSpeaking(false);
    }
  };

  const clearSession = () => {
    setTranscript('');
    setInterimTranscript('');
    setAiAnswer('');
    setIsAnalyzing(false);
    setActiveTool(null);
    setSessionLog([]);
    audioPlayer.current?.stop();
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'clear_context' }));
    }
  };

  const sendChatMessage = useCallback((text) => {
    if (!text.trim()) return;
    setSessionLog(prev => [...prev, { role: 'user', content: text, time: new Date().toLocaleTimeString() }]);
    setAiAnswer('');
    setIsAnalyzing(true);
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      if (isSpeakingRef.current) {
        ws.current.send(JSON.stringify({ type: 'barge_in' }));
        audioPlayer.current?.stop();
        setIsSpeaking(false);
      }
      ws.current.send(JSON.stringify({ type: 'transcript', text: text.trim(), isFinal: true }));
    }
  }, []);

  const isActive = sttStatus === 'listening' || sttStatus === 'capturing';

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="dashboard-title">
          <Activity size={24} />
          <span>JARVIS</span>
          {isSpeaking && <span className="speaking-indicator">SPEAKING</span>}
          {isAnalyzing && !isSpeaking && <span className="analyzing-indicator">THINKING</span>}
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <StatusBar wsStatus={wsStatus} sttStatus={sttStatus} captureMode={captureMode} />
          <button className={`jarvis-button icon-btn ${voiceMode ? '' : 'muted'}`} onClick={toggleVoiceMode}
            title={voiceMode ? 'Voice mode ON — Jarvis speaks' : 'Text mode ON — read only'}>
            {voiceMode ? <Volume2 size={16} /> : <VolumeOff size={16} />}
          </button>
          <button className="jarvis-button icon-btn" onClick={toggleMute}
            title={audioMuted ? 'Unmute' : 'Mute'}>
            {audioMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      <aside className="panel-left">
        <SettingsPanel ws={ws.current} />
        <NotesPanel ws={ws.current} />
      </aside>

      <main className="panel-main">
        <div className="jarvis-card controls-bar">
          <ModelSelector activeModel={activeModel} onChange={handleModelChange} />

          <div className="mode-toggle">
            <button className={`jarvis-button mode-pill ${captureMode === 'mic' ? 'active' : ''}`}
              onClick={() => switchMode('mic')}>
              <Mic size={14} /> Mic
            </button>
            <button className={`jarvis-button mode-pill ${captureMode === 'system' ? 'active' : ''}`}
              onClick={() => switchMode('system')}>
              <Monitor size={14} /> Screen
            </button>
            <button className={`jarvis-button mode-pill ${voiceMode ? 'active' : ''}`}
              onClick={toggleVoiceMode}>
              {voiceMode ? <Volume2 size={14} /> : <MessageCircle size={14} />}
              {voiceMode ? 'Voice' : 'Text'}
            </button>
          </div>

          <button className={`jarvis-button ${isActive ? 'danger' : 'primary'}`} onClick={toggleCapture}>
            {captureMode === 'mic' ? <Mic size={18} /> : <Monitor size={18} />}
            {isActive ? 'Stop' : 'Listen'}
          </button>

          <button className="jarvis-button danger" onClick={clearSession}>Clear</button>
        </div>

        <WaveformVisualizer active={isActive || isSpeaking} isSpeaking={isSpeaking} />

        <ToolStatusBar tool={activeTool} />

        <div className="jarvis-card transcript-card">
          <h3 className="section-label">
            Live Transcript
            {captureMode === 'system' && isActive && (
              <span className="transcript-badge">Deepgram</span>
            )}
            {!voiceMode && <span className="transcript-badge" style={{ color: '#e3b341' }}>TEXT ONLY</span>}
          </h3>
          {sessionLog.length > 0 && (
            <div style={{ maxHeight: '120px', overflowY: 'auto', marginBottom: '8px', borderBottom: '1px solid #30363d', paddingBottom: '8px' }}>
              {sessionLog.map((entry, i) => (
                <div key={i} style={{ marginBottom: '4px', fontSize: '0.8rem' }}>
                  <span style={{ color: entry.role === 'user' ? '#58a6ff' : '#3fb950', fontWeight: 600 }}>
                    {entry.role === 'user' ? 'You' : 'Jarvis'}
                  </span>
                  <span style={{ color: '#484f58', marginLeft: '6px' }}>{entry.time}</span>
                  <div style={{ color: '#c9d1d9', marginLeft: '8px', whiteSpace: 'pre-wrap', maxHeight: '40px', overflow: 'hidden' }}>
                    {entry.content.slice(0, 150)}{entry.content.length > 150 ? '...' : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="transcript-text">
            {transcript}
            <span className="interim-text">{interimTranscript}</span>
            {!transcript && !interimTranscript && !sessionLog.length && (
              <span className="empty-text">
                Click "Listen" or type below to start
              </span>
            )}
          </p>
        </div>
      </main>

      <aside className="panel-right">
        <AIAnswerPanel markdown={aiAnswer} isAnalyzing={isAnalyzing} isSpeaking={isSpeaking} onSendMessage={sendChatMessage} sessionLog={sessionLog} voiceMode={voiceMode} />
      </aside>
    </div>
  );
};

export default Dashboard;
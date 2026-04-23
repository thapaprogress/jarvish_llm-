import { useState, useEffect } from 'react';
import { Key, Zap } from 'lucide-react';

const SettingsPanel = () => {
  const [claudeKey, setClaudeKey]     = useState('');
  const [openaiKey, setOpenaiKey]     = useState('');
  const [groqKey, setGroqKey]         = useState('');
  const [deepgramKey, setDeepgramKey] = useState('');
  const [message, setMessage]         = useState('');
  const [status, setStatus]           = useState({});

  const refreshStatus = () => {
    fetch('http://localhost:8080/api/models')
      .then(r => r.json())
      .then(setStatus)
      .catch(() => {});
  };

  useEffect(() => { refreshStatus(); }, []);

  const saveKey = async (provider, key, setter) => {
    if (!key) return;
    try {
      const res = await fetch('http://localhost:8080/api/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey: key }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`${provider} key saved!`);
        setter('');
        refreshStatus();
        setTimeout(() => setMessage(''), 2500);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const inputStyle = {
    flex: 1,
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '4px',
    color: '#c9d1d9',
    padding: '6px 10px',
    outline: 'none',
    width: '100%',
  };

  const KeyRow = ({ label, hint, configured, value, setter, provider, placeholder, icon }) => (
    <div>
      <label style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px', color: '#8b949e' }}>
        {icon}
        {label}
        <span style={{ marginLeft: 'auto', fontSize: '0.7rem', color: configured ? '#3fb950' : '#8b949e', fontWeight: 400 }}>
          {configured ? '✓ active' : '— not set'}
        </span>
      </label>
      {hint && <div style={{ fontSize: '0.7rem', color: '#484f58', marginBottom: '6px' }}>{hint}</div>}
      <div style={{ display: 'flex', gap: '6px' }}>
        <input
          type="password"
          placeholder={placeholder}
          value={value}
          onChange={e => setter(e.target.value)}
          style={inputStyle}
        />
        <button className="jarvis-button" onClick={() => saveKey(provider, value, setter)} style={{ padding: '6px 10px', fontSize: '0.8rem' }}>Save</button>
      </div>
    </div>
  );

  return (
    <div style={{ padding: '2rem 2rem 0 2rem', display: 'flex', flexDirection: 'column', gap: '15px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#58a6ff', fontWeight: 600, letterSpacing: '1px' }}>
        <Key size={20} />
        API KEYS
      </div>

      <div className="jarvis-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <KeyRow
          label="DEEPGRAM"
          hint="Required for Screen Audio (real-time transcription)"
          configured={status.deepgram}
          value={deepgramKey}
          setter={setDeepgramKey}
          provider="deepgram"
          placeholder="dg_…"
        />
        <KeyRow
          label="GROQ"
          icon={<Zap size={12} color="#f59e0b" />}
          hint="Free tier — sub-second LLM responses"
          configured={status.groq}
          value={groqKey}
          setter={setGroqKey}
          provider="groq"
          placeholder="gsk_…"
        />
        <KeyRow
          label="ANTHROPIC"
          configured={status.claude}
          value={claudeKey}
          setter={setClaudeKey}
          provider="claude"
          placeholder="sk-ant-…"
        />
        <KeyRow
          label="OPENAI"
          configured={status.openai}
          value={openaiKey}
          setter={setOpenaiKey}
          provider="openai"
          placeholder="sk-proj-…"
        />

        {message && <div style={{ color: '#3fb950', fontSize: '0.8rem' }}>{message}</div>}
      </div>
    </div>
  );
};

export default SettingsPanel;

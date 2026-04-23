import React, { useState } from 'react';
import { Key } from 'lucide-react';
import { API_URL } from '../config';

const SettingsPanel = ({ ws }) => {
  const [claudeKey, setClaudeKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [groqKey, setGroqKey] = useState('');
  const [ollamaModel, setOllamaModel] = useState('');
  const [message, setMessage] = useState('');

  const saveKey = async (provider, value) => {
    if (!value) return;
    try {
      const body = provider === 'ollama'
        ? { provider, model: value }
        : { provider, apiKey: value };
      const res = await fetch(`${API_URL}/api/models`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`${provider} saved!`);
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const inputStyle = {
    flex: 1, backgroundColor: '#0d1117', border: '1px solid #30363d',
    borderRadius: '4px', color: '#c9d1d9', padding: '5px 8px', outline: 'none', fontSize: '0.8rem',
  };

  const labelStyle = { fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px', display: 'block', color: '#8b949e' };

  return (
    <div style={{ padding: '1.5rem 1.5rem 0 1.5rem' }}>
      <div className="panel-section-title" style={{ marginBottom: '12px' }}>
        <Key size={16} /> API SETTINGS
      </div>

      <div className="jarvis-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label style={labelStyle}>GROQ API KEY (Fast Cloud)</label>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input type="password" placeholder="gsk_..." value={groqKey} onChange={e => setGroqKey(e.target.value)} style={inputStyle} />
            <button className="jarvis-button" onClick={() => saveKey('groq', groqKey)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Save</button>
          </div>
        </div>

        <div>
          <label style={labelStyle}>ANTHROPIC API KEY</label>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input type="password" placeholder="sk-ant-..." value={claudeKey} onChange={e => setClaudeKey(e.target.value)} style={inputStyle} />
            <button className="jarvis-button" onClick={() => saveKey('claude', claudeKey)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Save</button>
          </div>
        </div>

        <div>
          <label style={labelStyle}>OPENAI API KEY</label>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input type="password" placeholder="sk-proj-..." value={openaiKey} onChange={e => setOpenaiKey(e.target.value)} style={inputStyle} />
            <button className="jarvis-button" onClick={() => saveKey('openai', openaiKey)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Save</button>
          </div>
        </div>

        <div>
          <label style={labelStyle}>OLLAMA MODEL</label>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input type="text" placeholder="llama3, llama4, qwen3..." value={ollamaModel} onChange={e => setOllamaModel(e.target.value)} style={inputStyle} />
            <button className="jarvis-button" onClick={() => saveKey('ollama', ollamaModel)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Save</button>
          </div>
        </div>

        {message && <div style={{ color: '#3fb950', fontSize: '0.8rem' }}>{message}</div>}
      </div>
    </div>
  );
};

export default SettingsPanel;

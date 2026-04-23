import React from 'react';
import { Cpu } from 'lucide-react';

const ModelSelector = ({ activeModel, onChange }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    <Cpu size={16} color="#58a6ff" />
    <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>ENGINE:</span>
    <select value={activeModel} onChange={(e) => onChange(e.target.value)}
      style={{
        backgroundColor: '#0d1117', color: '#c9d1d9', border: '1px solid #30363d',
        padding: '5px 10px', borderRadius: '4px', outline: 'none', cursor: 'pointer', fontSize: '0.8rem',
      }}>
      <option value="ollama">Local (Ollama)</option>
      <option value="groq">Groq (Fast Cloud)</option>
      <option value="claude">Claude 4 Sonnet</option>
      <option value="openai">OpenAI (GPT-4o mini)</option>
    </select>
  </div>
);

export default ModelSelector;

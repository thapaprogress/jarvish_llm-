import { Cpu, Zap } from 'lucide-react';

const ModelSelector = ({ activeModel, onChange }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      {activeModel === 'groq' ? <Zap size={18} color="#f59e0b" /> : <Cpu size={18} color="#58a6ff" />}
      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>AI ENGINE:</span>
      <select
        value={activeModel}
        onChange={(e) => onChange(e.target.value)}
        style={{
          backgroundColor: '#0d1117',
          color: '#c9d1d9',
          border: '1px solid #30363d',
          padding: '6px 12px',
          borderRadius: '4px',
          outline: 'none',
          cursor: 'pointer',
        }}
      >
        <option value="claude">Claude Sonnet 4 (smartest)</option>
        <option value="groq">Groq Llama 3.3 70B ⚡ (fastest)</option>
        <option value="openai">OpenAI GPT-4o mini</option>
        <option value="ollama">Local Ollama</option>
      </select>
    </div>
  );
};

export default ModelSelector;

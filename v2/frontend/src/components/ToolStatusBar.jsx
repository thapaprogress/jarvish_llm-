import React from 'react';
import { Wrench, Loader } from 'lucide-react';

const toolDisplayNames = {
  search_interview_questions: 'Searching interview questions',
  save_note: 'Saving note',
  analyze_response: 'Analyzing response quality',
  suggest_improvement: 'Generating improvement suggestions',
  generate_followup: 'Generating follow-up questions',
  web_search: 'Searching the web',
  summarize_session: 'Summarizing session',
};

const ToolStatusBar = ({ tool }) => {
  if (!tool) return null;

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '8px 14px',
      backgroundColor: 'rgba(31, 111, 235, 0.1)',
      border: '1px solid rgba(31, 111, 235, 0.2)',
      borderRadius: '6px',
      fontSize: '0.85rem',
      color: '#58a6ff',
    }}>
      <Loader size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
      <Wrench size={14} />
      <span>{toolDisplayNames[tool] || `Executing: ${tool}`}</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default ToolStatusBar;

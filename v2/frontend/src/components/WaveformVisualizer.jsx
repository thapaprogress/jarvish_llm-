import React from 'react';

const WaveformVisualizer = ({ active, isSpeaking }) => {
  const color = isSpeaking ? '#3fb950' : '#58a6ff';
  return (
    <div className="jarvis-card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60px', overflow: 'hidden' }}>
      <div style={{ display: 'flex', gap: '3px', alignItems: 'center', height: '100%', opacity: active ? 1 : 0.15, transition: 'opacity 0.3s' }}>
        {[...Array(24)].map((_, i) => (
          <div key={i} style={{
            width: '6px',
            backgroundColor: color,
            borderRadius: '3px',
            height: active ? `${Math.random() * 50 + 25}%` : '15%',
            transition: 'height 0.1s ease-in-out',
            animation: active ? `waveform-bar ${Math.random() * 0.4 + 0.4}s infinite alternate` : 'none',
          }} />
        ))}
      </div>
      <style>{`
        @keyframes waveform-bar {
          from { height: 20%; }
          to { height: 75%; }
        }
      `}</style>
    </div>
  );
};

export default WaveformVisualizer;

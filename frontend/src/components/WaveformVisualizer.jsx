import React from 'react';

const WaveformVisualizer = ({ active }) => {
  return (
    <div className="jarvis-card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100px', overflow: 'hidden' }}>
      <div style={{ 
        display: 'flex', 
        gap: '4px', 
        alignItems: 'center', 
        height: '100%',
        opacity: active ? 1 : 0.2,
        transition: 'opacity 0.3s'
      }}>
        {[...Array(20)].map((_, i) => (
          <div 
            key={i} 
            style={{
              width: '8px',
              backgroundColor: '#58a6ff',
              borderRadius: '4px',
              height: active ? `${Math.random() * 60 + 20}%` : '20%',
              transition: 'height 0.1s ease-in-out',
              animation: active ? `pulse ${Math.random() * 0.5 + 0.5}s infinite alternate` : 'none'
            }} 
          />
        ))}
      </div>
      <style>
        {`
          @keyframes pulse {
            from { height: 20%; }
            to { height: 80%; }
          }
        `}
      </style>
    </div>
  );
};

export default WaveformVisualizer;

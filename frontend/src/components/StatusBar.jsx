import React from 'react';
import { Wifi, Mic, Monitor } from 'lucide-react';

const StatusBar = ({ wsStatus, sttStatus, captureMode }) => {
  const wsColor = wsStatus === 'connected' ? '#3fb950' : '#8b949e';

  const sttColor = {
    listening:  '#3fb950',
    capturing:  '#3fb950',
    requesting: '#e3b341',
    error:      '#f85149',
  }[sttStatus] || '#8b949e';

  const sttLabel = {
    stopped:    'IDLE',
    listening:  'LISTENING',
    capturing:  'CAPTURING',
    requesting: 'REQUESTING…',
    error:      'ERROR',
  }[sttStatus] || sttStatus.toUpperCase();

  return (
    <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Wifi size={18} color={wsColor} />
        <span style={{ fontSize: '0.85rem', color: wsColor }}>
          WS: {wsStatus.toUpperCase()}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {captureMode === 'system'
          ? <Monitor size={18} color={sttColor} />
          : <Mic size={18} color={sttColor} />}
        <span style={{ fontSize: '0.85rem', color: sttColor }}>
          {sttLabel}
        </span>
      </div>
    </div>
  );
};

export default StatusBar;

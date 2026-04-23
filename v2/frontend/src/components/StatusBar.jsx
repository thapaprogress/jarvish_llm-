import React from 'react';
import { Wifi, Mic, Monitor } from 'lucide-react';

const StatusBar = ({ wsStatus, sttStatus, captureMode }) => {
  const wsColor = wsStatus === 'connected' ? '#3fb950' : '#8b949e';

  const sttColor = {
    listening: '#3fb950',
    capturing: '#3fb950',
    requesting: '#e3b341',
    error: '#f85149',
  }[sttStatus] || '#8b949e';

  const sttLabel = {
    stopped: 'IDLE',
    listening: 'LISTENING',
    capturing: 'CAPTURING',
    requesting: 'REQUESTING',
    error: 'ERROR',
  }[sttStatus] || sttStatus.toUpperCase();

  return (
    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Wifi size={16} color={wsColor} />
        <span style={{ fontSize: '0.8rem', color: wsColor }}>WS: {wsStatus.toUpperCase()}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        {captureMode === 'system' ? <Monitor size={16} color={sttColor} /> : <Mic size={16} color={sttColor} />}
        <span style={{ fontSize: '0.8rem', color: sttColor }}>{sttLabel}</span>
      </div>
    </div>
  );
};

export default StatusBar;

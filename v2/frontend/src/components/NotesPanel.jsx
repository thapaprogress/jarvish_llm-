import React, { useState } from 'react';
import { FileText, Upload, Save } from 'lucide-react';
import { API_URL } from '../config';

const NotesPanel = ({ ws }) => {
  const [manualNotes, setManualNotes] = useState('');
  const [resumeName, setResumeName] = useState('');
  const [jdName, setJdName] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (event, type) => {
    const file = event.target.files[0];
    if (!file) return;

    if (type === 'resume') setResumeName(file.name);
    else setJdName(file.name);

    const formData = new FormData();
    formData.append('document', file);

    try {
      setUploading(true);
      const res = await fetch(`${API_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (data.success && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: type === 'resume' ? 'set_resume' : 'set_jd',
          text: data.text,
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const saveNotes = () => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'set_notes', text: manualNotes }));
    }
  };

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
      <div className="panel-section-title">
        <FileText size={16} /> CONTEXT
      </div>

      <div className="jarvis-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: '#8b949e' }}>RESUME (PDF/TXT)</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label className="jarvis-button" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
              <Upload size={14} /> Upload
              <input type="file" accept=".pdf,.txt" style={{ display: 'none' }} onChange={(e) => handleFileUpload(e, 'resume')} />
            </label>
            <span style={{ fontSize: '0.8rem', color: '#c9d1d9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {uploading ? 'Uploading...' : resumeName || 'None'}
            </span>
          </div>
        </div>

        <div>
          <label style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: '#8b949e' }}>JOB DESCRIPTION (PDF/TXT)</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label className="jarvis-button" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
              <Upload size={14} /> Upload
              <input type="file" accept=".pdf,.txt" style={{ display: 'none' }} onChange={(e) => handleFileUpload(e, 'jd')} />
            </label>
            <span style={{ fontSize: '0.8rem', color: '#c9d1d9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {uploading ? 'Uploading...' : jdName || 'None'}
            </span>
          </div>
        </div>
      </div>

      <div className="jarvis-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#8b949e' }}>MANUAL NOTES</label>
          <button className="jarvis-button" onClick={saveNotes} style={{ padding: '3px 8px', fontSize: '0.7rem' }}>
            <Save size={12} /> Update
          </button>
        </div>
        <textarea
          style={{
            flex: 1, backgroundColor: '#0d1117', border: '1px solid #30363d',
            borderRadius: '6px', color: '#c9d1d9', padding: '8px', resize: 'none',
            outline: 'none', fontFamily: 'inherit', fontSize: '0.85rem', minHeight: '100px',
          }}
          placeholder="Paste company info, specific notes..."
          value={manualNotes}
          onChange={e => setManualNotes(e.target.value)}
        />
      </div>
    </div>
  );
};

export default NotesPanel;

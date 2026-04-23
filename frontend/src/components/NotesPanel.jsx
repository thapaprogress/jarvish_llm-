import React, { useState } from 'react';
import { FileText, Upload, Save } from 'lucide-react';

const NotesPanel = ({ ws }) => {
  const [manualNotes, setManualNotes] = useState('');
  const [resumeName, setResumeName] = useState('');
  const [jdName, setJdName] = useState('');
  
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (event, type) => {
    const file = event.target.files[0];
    if (!file) return;
    
    if (type === 'resume') setResumeName(file.name);
    else if (type === 'jd') setJdName(file.name);

    const formData = new FormData();
    formData.append('document', file);

    try {
      setUploading(true);
      const res = await fetch('http://localhost:8080/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      
      if (data.success && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ 
          type: type === 'resume' ? 'set_resume' : 'set_jd', 
          text: data.text 
        }));
      } else {
        alert(data.error || 'Failed to upload');
      }
    } catch (err) {
      console.error(err);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleNotesChange = (e) => {
    setManualNotes(e.target.value);
  };

  const saveNotes = () => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'set_notes', text: manualNotes }));
    }
  };

  return (
    <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '20px', flex: 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#58a6ff', fontWeight: 600, letterSpacing: '1px' }}>
        <FileText size={20} />
        CONTEXT & NOTES
      </div>
      
      <div className="jarvis-card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <div>
          <label style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px', display: 'block', color: '#8b949e' }}>RESUME UPLOAD (PDF/TXT)</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label className="jarvis-button" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
              <Upload size={16} /> Upload Resume
              <input type="file" accept=".pdf,.txt" style={{ display: 'none' }} onChange={(e) => handleFileUpload(e, 'resume')} />
            </label>
            <span style={{ fontSize: '0.85rem', color: '#c9d1d9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {uploading ? 'Uploading...' : resumeName || 'None'}
            </span>
          </div>
        </div>

        <div>
          <label style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px', display: 'block', color: '#8b949e' }}>JOB DESCRIPTION (PDF/TXT)</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label className="jarvis-button" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
              <Upload size={16} /> Upload JD
              <input type="file" accept=".pdf,.txt" style={{ display: 'none' }} onChange={(e) => handleFileUpload(e, 'jd')} />
            </label>
            <span style={{ fontSize: '0.85rem', color: '#c9d1d9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {uploading ? 'Uploading...' : jdName || 'None'}
            </span>
          </div>
        </div>
      </div>

      <div className="jarvis-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#8b949e' }}>MANUAL NOTES</label>
          <button className="jarvis-button" onClick={saveNotes} style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Save size={14} /> Update
          </button>
        </div>
        <textarea 
          style={{
            flex: 1,
            backgroundColor: '#0d1117',
            border: '1px solid #30363d',
            borderRadius: '6px',
            color: '#c9d1d9',
            padding: '10px',
            resize: 'none',
            outline: 'none',
            fontFamily: 'inherit',
            fontSize: '0.9rem'
          }}
          placeholder="Paste company info or specific notes here..."
          value={manualNotes}
          onChange={handleNotesChange}
        />
      </div>
    </div>
  );
};

export default NotesPanel;

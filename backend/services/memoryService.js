// Persistent memory: every WebSocket connection becomes a "session" stored in SQLite.
// Sessions hold the resume/JD/notes plus the full transcript + AI answer log.
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'jarvis.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT,
    created_at  INTEGER NOT NULL,
    closed_at   INTEGER,
    resume      TEXT,
    jd          TEXT,
    notes       TEXT
  );

  CREATE TABLE IF NOT EXISTS turns (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id  INTEGER NOT NULL,
    role        TEXT NOT NULL,         -- 'user' | 'assistant'
    speaker     TEXT,                  -- diarization label, optional
    content     TEXT NOT NULL,
    created_at  INTEGER NOT NULL,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_turns_session ON turns(session_id);
`);

const stmts = {
  insertSession: db.prepare(`INSERT INTO sessions (title, created_at) VALUES (?, ?)`),
  closeSession:  db.prepare(`UPDATE sessions SET closed_at = ? WHERE id = ?`),
  setResume:     db.prepare(`UPDATE sessions SET resume = ? WHERE id = ?`),
  setJD:         db.prepare(`UPDATE sessions SET jd = ? WHERE id = ?`),
  setNotes:      db.prepare(`UPDATE sessions SET notes = ? WHERE id = ?`),
  setTitle:      db.prepare(`UPDATE sessions SET title = ? WHERE id = ?`),
  insertTurn:    db.prepare(`INSERT INTO turns (session_id, role, speaker, content, created_at) VALUES (?, ?, ?, ?, ?)`),
  getSession:    db.prepare(`SELECT * FROM sessions WHERE id = ?`),
  getTurns:      db.prepare(`SELECT role, speaker, content, created_at FROM turns WHERE session_id = ? ORDER BY id ASC`),
  listSessions:  db.prepare(`
    SELECT s.id, s.title, s.created_at, s.closed_at,
           (SELECT COUNT(*) FROM turns t WHERE t.session_id = s.id) AS turn_count
    FROM sessions s
    ORDER BY s.created_at DESC
    LIMIT 50
  `),
  deleteSession: db.prepare(`DELETE FROM sessions WHERE id = ?`),
};

function createSession(title = null) {
  const ts = Date.now();
  const result = stmts.insertSession.run(title || `Session ${new Date(ts).toLocaleString()}`, ts);
  return result.lastInsertRowid;
}

function closeSession(id) {
  try { stmts.closeSession.run(Date.now(), id); } catch (e) { /* ignore */ }
}

function setResume(id, text) { stmts.setResume.run(text, id); }
function setJD(id, text)     { stmts.setJD.run(text, id); }
function setNotes(id, text)  { stmts.setNotes.run(text, id); }

function appendTurn(sessionId, role, content, speaker = null) {
  stmts.insertTurn.run(sessionId, role, speaker, content, Date.now());

  // Auto-title the session from the first user input
  if (role === 'user') {
    const sess = stmts.getSession.get(sessionId);
    if (sess && (!sess.title || sess.title.startsWith('Session '))) {
      const snippet = content.slice(0, 60).replace(/\s+/g, ' ').trim();
      stmts.setTitle.run(snippet || sess.title, sessionId);
    }
  }
}

function getSession(id) {
  const sess = stmts.getSession.get(id);
  if (!sess) return null;
  const turns = stmts.getTurns.all(id);
  return { ...sess, turns };
}

function listSessions() {
  return stmts.listSessions.all();
}

function deleteSession(id) {
  stmts.deleteSession.run(id);
}

module.exports = {
  createSession,
  closeSession,
  setResume,
  setJD,
  setNotes,
  appendTurn,
  getSession,
  listSessions,
  deleteSession,
};

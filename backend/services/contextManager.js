class ContextManager {
  constructor() {
    this.history = [];   // [{ role, content, speaker? }]
    this.resume = '';
    this.jd = '';
    this.notes = '';
  }

  addMessage(role, content, speaker = null) {
    this.history.push({ role, content, speaker });
    if (this.history.length > 20) this.history.shift();
  }

  setResume(text) { this.resume = text; }
  setJD(text)     { this.jd = text; }
  setNotes(text)  { this.notes = text; }

  loadFromSession(session) {
    if (session.resume) this.resume = session.resume;
    if (session.jd)     this.jd = session.jd;
    if (session.notes)  this.notes = session.notes;
    if (Array.isArray(session.turns)) {
      this.history = session.turns
        .slice(-20)
        .map(t => ({ role: t.role, content: t.content, speaker: t.speaker }));
    }
  }

  getContextForPrompt() {
    return {
      history: this.history,
      resume:  this.resume,
      jd:      this.jd,
      notes:   this.notes,
    };
  }

  clear() { this.history = []; }
}

module.exports = { ContextManager };

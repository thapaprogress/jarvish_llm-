class ContextManager {
  constructor() {
    this.history = [];
    this.resume = '';
    this.jd = '';
    this.notes = '';
    this.voiceId = 'aura-2-asteria-en';
    this.sessionId = `session_${Date.now()}`;
    this.toolResults = [];
  }

  addMessage(role, content) {
    this.history.push({ role, content, timestamp: Date.now() });
    if (this.history.length > 60) {
      this.history.shift();
    }
  }

  setResume(text) { this.resume = text; }
  setJD(text) { this.jd = text; }
  setNotes(text) { this.notes = text; }

  addToolResult(tool, result) {
    this.toolResults.push({ tool, result, timestamp: Date.now() });
    if (this.toolResults.length > 20) {
      this.toolResults.shift();
    }
  }

  getContextForPrompt() {
    return {
      history: this.history,
      resume: this.resume,
      jd: this.jd,
      notes: this.notes,
      toolResults: this.toolResults,
    };
  }

  getSummary() {
    return {
      sessionId: this.sessionId,
      messageCount: this.history.length,
      hasResume: !!this.resume,
      hasJD: !!this.jd,
      hasNotes: !!this.notes,
      lastMessages: this.history.slice(-5).map(h => ({ role: h.role, content: h.content.slice(0, 200) })),
    };
  }

  clear() {
    this.history = [];
    this.toolResults = [];
  }
}

module.exports = { ContextManager };

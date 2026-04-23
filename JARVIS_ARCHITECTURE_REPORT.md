# Project J.A.R.V.I.S.: Interview Assistant Master Research & Implementation Plan

## 1. Executive Summary
**Architecture:** Node.js backend (existing) + incremental service additions.
**Focus:** Ultra-low latency interview coaching with real-time voice output.
**Budget Target:** Hybrid approach — Local Ollama for LLMs, Cloud for STT/TTS (~$10-20/mo).

Your project currently functions as a passive interview coach (listens, transcribes, shows text). The goal of this report is to lay out a structured, 8-step roadmap to transform it into a true "Jarvis"—a bidirectional, voice-first tactical assistant with persistent memory, interruption handling, and lightning-fast responses.

---

## 2. Current State vs. True Jarvis

| Capability | Current State | Jarvis Target |
| :--- | :--- | :--- |
| **Voice Output** | None (text only) | Real-time spoken responses |
| **Conversation Flow** | One-way (listen → suggest) | Bidirectional, natural dialogue |
| **Turn-Taking** | Manual start/stop | Automatic VAD + interruption handling (Barge-in) |
| **Wake Word** | None | "Hey Jarvis" activation |
| **Memory** | Per-session only | Persistent across sessions (SQLite) |
| **Models** | llama3 / haiku / gpt-4o-mini | GPT-5.3 / Claude 4 / Gemini 2.5 / Groq |
| **Transport** | Raw WebSocket | WebRTC (ultra-low latency) |
| **Screen Vision** | None | Screen capture + visual analysis |
| **Tool/Action Use** | None | Function calling, web search, system control |
| **Speaker ID** | None | Diarization (know who's speaking) |

---

## 3. Step-by-Step Implementation Roadmap

### Step 1: Add Voice Output (TTS) — "Jarvis Speaks"
**What:** Backend streams audio to frontend, frontend plays it in real-time.
**Tech:** 
*   **Cartesia Sonic-3** (~90ms latency, $0.06/min) — Best for agent voices.
*   **Fallback:** Deepgram Aura-2 ($0.03/1k chars).
*   **Frontend:** `AudioContext` + `MediaSource` for streaming playback.
**Files to create/modify:**
*   `backend/services/ttsService.js` *(New)* — TTS streaming service.
*   `backend/websocket.js` — Add binary audio output frames.
*   `frontend/src/services/AudioPlayer.js` *(New)* — Streaming audio player.
*   `frontend/src/components/Dashboard.jsx` — Integrate audio player, add mute/voice controls.
**Data Flow:** STT transcript → LLM response → TTS stream chunks → WebSocket binary frames → Frontend plays audio.

### Step 2: Add VAD + Natural Turn-Taking
**What:** Detect when the user stops speaking, automatically trigger the LLM. Handle interruptions (barge-in).
**Tech:** 
*   **Silero VAD** via `@ricky0123/vad-web` (browser-side, ~50ms).
**Files to modify:**
*   `frontend/src/services/AudioCapture.js` — Integrate Silero VAD.
*   `frontend/src/services/WebSpeechSTT.js` — Add VAD events.
*   `backend/websocket.js` — Handle `audio_activity` events.
*   `frontend/src/components/Dashboard.jsx` — Remove manual toggle, add auto-mode.

### Step 3: Upgrade STT to Deepgram Nova-3
**What:** Better transcription accuracy + Speaker Diarization.
**Tech:** 
*   **Deepgram Nova-3** ($0.0077/min). Know when the interviewer vs. the candidate is speaking.
**Files to modify:**
*   `backend/websocket.js` — Change model from `nova-2` to `nova-3`, enable `diarize`.
*   `backend/services/sttService.js` — Model upgrade.
*   `frontend/src/components/TranscriptPanel.jsx` — Show speaker labels (INTERVIEWER / YOU).
*   `frontend/src/components/Dashboard.jsx` — Handle `stt_diarization` events.

### Step 4: Upgrade LLM + Add Groq
**What:** Faster, smarter analysis.
**Tech:** 
*   **Local:** Ollama `llama4` or `qwen3-30b`.
*   **Cloud:** Groq with `llama-4-scout` (OpenAI-compatible, ultra-fast).
*   Upgrade Claude from `haiku` to `claude-sonnet-4-20250514`.
*   Upgrade OpenAI from `gpt-4o-mini` to `gpt-5.3-instant`.
**Files to modify:**
*   `backend/services/groqService.js` *(New)* — Groq API configuration.
*   `backend/services/llmRouter.js` — Add Groq provider.
*   `backend/services/claudeService.js` & `openaiService.js` — Upgrade models.
*   `frontend/src/components/ModelSelector.jsx` — Add Groq option.
*   `backend/.env.example` — Add `GROQ_API_KEY`.

### Step 5: Improve Prompt Engine for Interview Coaching
**What:** Make Jarvis a world-class interview coach with structured JSON output.
**Tech:** 
*   Structured output for coaching dimensions (Confidence scoring, tone analysis, rephrasings, interview phase detection).
**Files to modify:**
*   `backend/services/promptEngine.js` — Major rewrite with structured prompts.
*   `frontend/src/components/AIAnswerPanel.jsx` — Render structured coaching visually.
*   `frontend/src/components/SuggestionsPanel.jsx` — Connect to real structured data.

### Step 6: Persistent Memory
**What:** Remember past interview sessions, track improvement over time.
**Tech:** 
*   **SQLite** via `better-sqlite3` (Zero-config, stores on disk).
*   Store conversations, uploaded resumes/JDs, notes, and session summaries.
**Files to modify/create:**
*   `backend/services/memoryService.js` *(New)* — SQLite persistent storage.
*   `backend/services/contextManager.js` — Load from DB on connect, save on disconnect.
*   `backend/routes/sessions.js` *(New)* — API route for listing past sessions.
*   `frontend/src/components/NotesPanel.jsx` — Add "Past Sessions" dropdown.

### Step 7: Voice Selection + Jarvis Persona
**What:** Pick Jarvis's voice, customize personality.
**Tech:** 
*   Cartesia voice library (30+ preset voices).
*   Customize prompt for different personas (e.g., supportive coach, tough interviewer).
**Files to modify:**
*   `frontend/src/components/SettingsPanel.jsx` — Add voice picker + persona selector.
*   `backend/services/ttsService.js` — Accept voice ID parameter.
*   `backend/services/promptEngine.js` — Persona-based system prompts.

### Step 8 (Optional/Future): OpenAI Realtime API Integration
**What:** Replace the STT→LLM→TTS pipeline with a single WebSocket for ultra-low latency conversations.
**Tech:** 
*   `openai` npm package v6.34+ (`OpenAIRealtimeWebSocket`).
*   Single connection: audio in → audio out, built-in turn detection and interruption.
*   *Note: This is the biggest single upgrade but requires significant backend restructuring. Recommended to complete Steps 1-7 first.*

---

## 4. Summary: What You'll Have After Each Step

| After Step | New Capability Unlocked |
| :--- | :--- |
| **1** | **Jarvis talks back** — Real-time spoken coaching |
| **2** | **Natural conversation** — Auto-detect speech, interruptions |
| **3** | **Speaker identification** — Knows interviewer vs. you |
| **4** | **Faster, smarter AI** — Groq + upgraded models |
| **5** | **Expert coaching** — Structured tips, rephrasing, confidence scoring |
| **6** | **Long-term memory** — Remembers past sessions |
| **7** | **Custom Jarvis** — Choose voice + personality |
| **8** | **Full speech-to-speech** — Sub-300ms conversational AI |

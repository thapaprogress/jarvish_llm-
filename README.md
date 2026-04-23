# Jarvis LLM - Interview Assistant

Jarvis LLM is a real-time, low-latency AI interview coaching assistant. Originally a passive text-based coach, this project is evolving into a bidirectional, voice-first tactical assistant with persistent memory, interruption handling, and lightning-fast responses.

## 🚀 Features & Architecture Roadmap

Our architecture relies on a Node.js backend with incremental service additions, aiming for ultra-low latency interview coaching with real-time voice output. We use a hybrid budget target: local Ollama for LLMs and cloud APIs for STT/TTS.

### Current State vs. True Jarvis

| Capability | Current State | Jarvis Target |
| :--- | :--- | :--- |
| **Voice Output** | None (text only) | Real-time spoken responses |
| **Conversation Flow** | One-way (listen → suggest) | Bidirectional, natural dialogue |
| **Turn-Taking** | Manual start/stop | Automatic VAD + interruption handling (Barge-in) |
| **Wake Word** | None | "Hey Jarvis" activation |
| **Memory** | Per-session only | Persistent across sessions (SQLite + MemPalace) |
| **Models** | llama3 / haiku / gpt-4o-mini | GPT-5.3 / Claude 4 / Gemini 2.5 / Groq |
| **Transport** | Raw WebSocket | WebRTC (ultra-low latency) |
| **Screen Vision** | None | Screen capture + visual analysis |
| **Tool/Action Use** | None | Function calling, web search, system control |
| **Speaker ID** | None | Diarization (know who's speaking) |

### Step-by-Step Implementation Roadmap

- **Step 1: Add Voice Output (TTS) — "Jarvis Speaks"**
  Backend streams audio to frontend (using Cartesia Sonic-3 or Deepgram Aura-2), frontend plays it in real-time.
- **Step 2: Add VAD + Natural Turn-Taking**
  Detect when the user stops speaking, automatically trigger the LLM, and handle interruptions using Silero VAD.
- **Step 3: Upgrade STT to Deepgram Nova-3**
  Better transcription accuracy + Speaker Diarization (know when the interviewer vs. the candidate is speaking).
- **Step 4: Upgrade LLM + Add Groq**
  Faster, smarter analysis with Groq (`llama-4-scout`), and upgraded Claude/OpenAI models.
- **Step 5: Improve Prompt Engine for Interview Coaching**
  Structured output for coaching dimensions (Confidence scoring, tone analysis, rephrasings, interview phase detection).
- **Step 6: Persistent Memory**
  Remember past interview sessions and track improvement over time using MemPalace and SQLite.
- **Step 7: Voice Selection + Jarvis Persona**
  Pick Jarvis's voice and customize personality using Cartesia's voice library.
- **Step 8: OpenAI Realtime API Integration (Future)**
  Replace the STT→LLM→TTS pipeline with a single WebSocket for ultra-low latency conversations.

## 📸 Screenshots

*(Add screenshots of the application here once the UI is finalized)*

* **Dashboard View**: [Screenshot 1]
* **Real-time Transcription & Diarization**: [Screenshot 2]
* **Jarvis Persona & Voice Settings**: [Screenshot 3]

## 🛠 Setup & Installation

1. Clone the repository
2. Install backend dependencies: `cd backend && npm install`
3. Install frontend dependencies: `cd frontend && npm install`
4. Set up your `.env` files in both directories
5. Start the backend: `npm run dev` in the backend folder
6. Start the frontend: `npm run dev` in the frontend folder

## MemPalace MCP Integration

This project uses MemPalace as an MCP server for persistent memory capabilities. See the `mcp_config.json` and the MemPalace repository files for more details.

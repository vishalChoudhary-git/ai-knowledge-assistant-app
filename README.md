# 🤖 AI Knowledge Assistant (RAG-based Chat System)

A production-ready AI chat application built with Node.js, React, and OpenAI APIs.

## 🚀 Features

- 🔍 Retrieval-Augmented Generation (RAG)
- ⚡ Hybrid Search (Vector + Keyword)
- 🧠 Conversation Memory (Redis/In-memory)
- 💬 Streaming Responses (SSE)
- 📄 Multi-document support with metadata filtering
- ✂️ Context Compression for token optimization
- 📊 Semantic caching (vector-based reuse)
- 🎯 Source attribution in UI

## 🧱 Tech Stack

- Backend: Node.js, TypeScript
- Frontend: React (Vite)
- AI: OpenAI API
- Vector DB: ChromaDB
- Cache: Redis

## 🖥️ Demo Flow

1. Select document source (FinPay, HR, etc.)
2. Ask questions
3. Get real-time streaming responses
4. View sources used for answers

## 📌 Key Learnings

- Built scalable RAG architecture
- Optimized token usage using compression
- Implemented hybrid retrieval strategy
- Designed streaming APIs for better UX

## 🏃 Run Locally

### Backend
```bash
npm install
npm run dev

## 📬 Future Improvements
1. Authentication
2. File upload UI
3. LLM-based re-ranking
4. Vector DB optimization
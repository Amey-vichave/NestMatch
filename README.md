<p align="center">
  <h1 align="center">🏠 NestMatch</h1>
  <p align="center">
    <strong>Privacy-First Flat Search & Co-Seeker Matching Agent</strong>
  </p>
  <p align="center">
    An intelligent AI concierge that helps users discover rental properties and find compatible co-seekers while preserving complete privacy through AI agents, deterministic matching, and double-consent information sharing.
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/Google_Gemini-886FBF?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini">
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License">
</p>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Architecture](#-architecture)
- [Features](#-features)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Running](#-running)
- [Testing](#-testing)
- [Privacy Design](#-privacy-design)
- [AI Agent Architecture](#-ai-agent-architecture)
- [Course Concepts](#-course-concepts-demonstrated)
- [Screenshots](#-screenshots)
- [Demo Video](#-demo-video)
- [Future Improvements](#-future-improvements)

---

## 🌟 Overview

**NestMatch** is a production-quality, hackathon-ready application that solves a real-world housing problem: finding the right flat **and** the right flatmate — without compromising anyone's privacy.

Built for the **Google × Kaggle AI Agents Hackathon**, it showcases modern AI Agent design patterns including multi-agent orchestration, Gemini Function Calling, structured outputs, prompt injection protection, and privacy-preserving AI.

### The Problem
- Flat-seekers waste hours browsing unstructured listings.
- Finding a compatible flatmate involves awkward conversations and privacy risks.
- Traditional platforms expose personal information before trust is established.

### The Solution
NestMatch provides:
1. **Natural-language flat search** — describe what you want; the AI finds it.
2. **AI-powered flatmate matching** — deterministic compatibility scoring with lifestyle, budget, and location factors.
3. **Privacy-first design** — names, contacts, and exact budgets are NEVER shared until both parties consent.

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────┐
│          React Frontend (Vite)              │
│         Components + Vanilla CSS            │
└──────────────────┬──────────────────────────┘
                   │ REST API (fetch)
┌──────────────────▼──────────────────────────┐
│           FastAPI Backend                    │
│              server.py                       │
└──────────────────┬──────────────────────────┘
                   │
         ┌─────────▼─────────┐
         │  Privacy Guardian  │  ← Scans EVERY message
         │  (Layer 1: Rules)  │
         │  (Layer 2: LLM)   │
         └─────────┬─────────┘
                   │ safe?
         ┌─────────▼─────────┐
         │   Router Agent     │  ← Classifies intent
         │  SEARCH|MATCH|BOTH │
         └────┬─────────┬────┘
              │         │
    ┌─────────▼──┐ ┌────▼────────┐
    │  Search    │ │   Match     │
    │  Agent     │ │   Agent     │
    │            │ │             │
    │ Gemini FC  │ │  Gemini FC  │
    └─────┬──────┘ └──────┬─────┘
          │               │
    ┌─────▼──────┐ ┌──────▼─────┐
    │ search_    │ │ find_      │
    │ listings() │ │ matches()  │
    │ (Tool)     │ │ (Tool)     │
    └────────────┘ └────────────┘
          │               │
    ┌─────▼───────────────▼─────┐
    │     JSON Data Store       │
    │  listings.json seekers.json│
    └───────────────────────────┘
```

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Clean Architecture** | React UI ↔ FastAPI ↔ Agents ↔ Tools ↔ Data are fully separated |
| **Deterministic Tools** | No LLM inside tools — scoring is reproducible |
| **Redaction at Source** | PII is stripped BEFORE data reaches any LLM |
| **Two-Layer Security** | Fast heuristic scan + LLM semantic analysis |
| **JSON Storage** | Zero infrastructure — works offline, no DB setup |
| **React + Vite** | Modern, fast frontend with component-based architecture |

---

## ✨ Features

### 🔍 Smart Property Search
- Natural language queries: *"2BHK in Andheri under 30K next month"*
- Gemini Function Calling extracts parameters automatically
- Results sorted by rent with AI-generated explanations

### 🤝 Co-Seeker Matching
- **10-point compatibility algorithm** covering:
  - Locality overlap (+2)
  - Budget overlap (+2)
  - BHK match (+1)
  - Move-in timing (+1)
  - Roommate preference (+1)
  - Lifestyle tags (+2, capped)
- Results ranked with detailed compatibility breakdowns

### 🛡️ Privacy Guardian
- **Layer 1**: Fast heuristic scan (30+ attack patterns)
- **Layer 2**: Gemini-powered semantic analysis
- Blocks prompt injection, jailbreak, role-playing, and PII extraction
- Every violation is logged

### 🔒 Double-Consent System
- Contact info requires **both** parties to consent
- Until mutual consent: only anonymised profiles visible
- Consent is persisted and auditable

---

## 📁 Project Structure

```
nestmatch/
├── server.py                     # FastAPI backend (API routes only)
├── requirements.txt              # Python dependencies
├── .env.example                  # Environment template
├── .gitignore
├── README.md
│
├── agents/                       # AI Agent layer
│   ├── __init__.py
│   ├── router.py                 # Intent classifier (SEARCH/MATCH/BOTH/UNCLEAR)
│   ├── search_agent.py           # Property search with Function Calling
│   ├── match_agent.py            # Co-seeker matching with privacy
│   └── privacy_guardian.py       # Two-layer security scanner
│
├── tools/                        # Deterministic business logic
│   ├── __init__.py
│   ├── listing_tools.py          # search_listings() + Gemini schema
│   └── match_tools.py            # find_matches(), redact_profile(), consent
│
├── utils/                        # Shared utilities
│   ├── __init__.py
│   ├── data_store.py             # Atomic JSON read/write
│   ├── logger.py                 # Structured logging (console + file)
│   └── helpers.py                # Date parsing, currency, normalization
│
├── prompts/                      # System prompts (constants, not dynamic)
│   ├── __init__.py
│   └── system_prompts.py         # All agent prompts
│
├── data/                         # JSON data store
│   ├── listings.json             # 15 rental properties
│   └── seekers.json              # 10 seeker profiles
│
├── tests/                        # pytest test suite
│   ├── test_listing_tools.py     # Search tool tests
│   ├── test_match_tools.py       # Matching, redaction, consent tests
│   └── test_agents.py            # Router + Guardian tests (mocked LLM)
│
├── frontend/                     # React application (Vite)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx              # React entry point
│       ├── App.jsx               # Main layout (sidebar + tabs)
│       ├── index.css             # Full design system
│       ├── api.js                # Backend API client
│       └── components/
│           ├── Hero.jsx          # Gradient hero + feature cards
│           ├── Sidebar.jsx       # Architecture, privacy, concepts
│           ├── SearchTab.jsx     # Property search UI
│           ├── MatchTab.jsx      # Co-seeker matching UI
│           ├── ListingCard.jsx   # Property result card
│           └── MatchCard.jsx     # Match card with connect flow
│
└── assets/                       # Static assets
```

---

## 🚀 Installation

### Prerequisites
- Python 3.10 or higher
- Node.js 18+ and npm
- A Google Gemini API key ([get one here](https://aistudio.google.com/app/apikey))

### Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/nestmatch.git
cd nestmatch

# ── Backend ──
python -m venv .venv
source .venv/bin/activate    # Linux/Mac
# .venv\Scripts\activate     # Windows
pip install -r requirements.txt

# ── Frontend ──
cd frontend
npm install
cd ..
```

---

## ⚙️ Configuration

```bash
cp .env.example .env
```

Edit `.env` and add your Gemini API key:

```env
GEMINI_API_KEY=your_actual_api_key_here
GEMINI_MODEL=gemini-2.5-flash
LOG_LEVEL=INFO
```

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GEMINI_API_KEY` | ✅ Yes | — | Google Gemini API key |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model to use |
| `LOG_LEVEL` | No | `INFO` | Logging verbosity |

---

## ▶️ Running

Open **two terminals**:

```bash
# Terminal 1 — Backend
uvicorn server:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm run dev
```

The app will open at `http://localhost:5173`.
The API is available at `http://localhost:8000/docs` (Swagger UI).

---

## 🧪 Testing

```bash
# Run all tests
pytest tests/ -v

# Run specific test file
pytest tests/test_listing_tools.py -v
pytest tests/test_match_tools.py -v
pytest tests/test_agents.py -v
```

All tests are **fully offline** — Gemini responses are mocked.

### Test Coverage

| Module | Tests | Covers |
|--------|-------|--------|
| `test_listing_tools.py` | 11 | Search filters, sorting, capping, edge cases |
| `test_match_tools.py` | 23 | Redaction, all scoring components, consent flow |
| `test_agents.py` | 20 | Router classification, heuristic scan, guardian pipeline |
| **Total** | **74** | |

---

## 🔒 Privacy Design

NestMatch implements **privacy-by-architecture**, not privacy-by-policy:

### 1. Data Redaction at Source
```python
# The LLM NEVER sees this:
{"name": "Priya Sharma", "email": "priya@email.com", "budget_min": 15000}

# The LLM ONLY sees this:
{"budget_band": "₹15K – ₹25K", "lifestyle_tags": ["non_smoker", "bookworm"]}
```

### 2. Double-Consent Reveal
```
User A → "Connect" → Pending
User B → "Connect" → ✅ Mutual Consent → Contacts Revealed
```

### 3. Prompt Injection Protection
- **30+ heuristic patterns** for fast blocking
- **LLM semantic analysis** for sophisticated attacks
- Every violation is logged with threat classification

### 4. No External Data Transfer
- All data stays in local JSON files
- No external databases, no cloud storage
- API calls only go to Google Gemini (for AI responses)

---

## 🤖 AI Agent Architecture

### Agent 1: Router Agent
- **Purpose**: Intent classification
- **Input**: User message
- **Output**: `SEARCH` | `MATCH` | `BOTH` | `UNCLEAR`
- **Tools**: None (pure classification)

### Agent 2: Search Agent
- **Purpose**: Natural language property search
- **Input**: User query + conversation history
- **Output**: AI summary + matched listings
- **Tools**: `search_listings()` via Gemini Function Calling

### Agent 3: Match Agent
- **Purpose**: Privacy-preserving flatmate matching
- **Input**: Seeker ID + user message
- **Output**: AI summary + ranked matches
- **Tools**: `find_matches()` via Gemini Function Calling
- **Privacy**: Force-overrides seeker_id to prevent manipulation

### Agent 4: Privacy Guardian
- **Purpose**: Security scanning
- **Input**: Any user/AI message
- **Output**: `GuardianVerdict` (safe/unsafe + threats + explanation)
- **Layers**: Heuristic scan → LLM semantic scan

---

## 🎓 Course Concepts Demonstrated

| Concept | Implementation |
|---------|---------------|
| **Multi-Agent Systems** | 4 specialized agents with clear responsibilities |
| **Tool Calling** | `search_listings()` and `find_matches()` as Gemini tools |
| **Gemini Function Calling** | Agents extract parameters and call tools via FC |
| **Structured Output** | `GuardianVerdict` dataclass, typed tool schemas |
| **Prompt Engineering** | Carefully crafted system prompts per agent role |
| **Agent Routing** | Router Agent classifies intent before dispatching |
| **Memory / Context** | Conversation history passed across agent calls |
| **Session State** | Server-side session store for conversation memory |
| **Privacy-Preserving AI** | Profile redaction, PII never reaches LLM |
| **AI Security** | Two-layer threat detection, prompt injection protection |
| **Evaluation** | 74 pytest tests with mocked LLM responses |
| **Production Readiness** | Structured logging, error handling, atomic writes |

---

## 📸 Screenshots

*Screenshots will be added after deployment.*

<!-- 
![Home Page](assets/screenshots/home.png)
![Search Results](assets/screenshots/search.png)
![Match Results](assets/screenshots/matches.png)
-->

---

## 🎬 Demo Video

*Demo video will be added after deployment.*

<!-- 
[![NestMatch Demo](assets/demo_thumbnail.png)](https://youtube.com/watch?v=XXXXX)
-->

---

## 🔮 Future Improvements

- [ ] **Map Integration** — Show listings on an interactive map
- [ ] **Chat Interface** — Conversational multi-turn search experience
- [ ] **Notification System** — Email alerts when a co-seeker accepts
- [ ] **Preference Learning** — Adaptive AI that learns from user behaviour
- [ ] **Multi-City Support** — Expand beyond Mumbai
- [ ] **Image Listings** — Property photos with AI-generated descriptions
- [ ] **Landlord Portal** — Property owners can list directly
- [ ] **Advanced Filters** — Pet-friendly, furnished, floor preference
- [ ] **A/B Testing** — Experiment with different matching algorithms
- [ ] **Analytics Dashboard** — Usage metrics and match success rates

---

## 📄 License

This project is licensed under the MIT License.

---

<p align="center">
  Built with ❤️ for the <strong>Google × Kaggle AI Agents Hackathon</strong>
</p>

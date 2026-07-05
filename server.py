"""
NestMatch — FastAPI Backend Server.

Exposes the multi-agent pipeline (Router, Search, Match, Privacy Guardian)
and dashboard services (saved properties, saved searches, notifications, consent)
as REST endpoints. Contains ONLY API routing logic.
"""

from __future__ import annotations

import os
import uuid
from collections import defaultdict
from typing import Any, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from google import genai

from agents.router import RouterAgent
from agents.search_agent import SearchAgent
from agents.match_agent import MatchAgent
from agents.privacy_guardian import PrivacyGuardian
from tools.match_tools import (
    find_matches,
    request_reveal,
    reveal_profile,
    redact_profile,
)
from utils.data_store import DataStore
from utils.logger import get_logger

# ---------------------------------------------------------------------------
# Bootstrap
# ---------------------------------------------------------------------------

load_dotenv()
logger = get_logger("server")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

# ---------------------------------------------------------------------------
# Gemini client & agents (singleton)
# ---------------------------------------------------------------------------

_client: genai.Client | None = None
_agents: dict[str, Any] = {}


def _get_client() -> genai.Client:
    """Return (and lazily create) the Gemini client."""
    global _client
    if _client is None:
        if not GEMINI_API_KEY:
            raise HTTPException(503, "Gemini API key not configured.")
        _client = genai.Client(api_key=GEMINI_API_KEY)
        logger.info("Gemini client initialised (model=%s)", GEMINI_MODEL)
    return _client


def _get_agents() -> dict[str, Any]:
    """Return (and lazily create) all four agents."""
    global _agents
    if not _agents:
        client = _get_client()
        _agents = {
            "router": RouterAgent(client, GEMINI_MODEL),
            "search": SearchAgent(client, GEMINI_MODEL),
            "match": MatchAgent(client, GEMINI_MODEL),
            "guardian": PrivacyGuardian(client, GEMINI_MODEL),
        }
        logger.info("All agents initialised.")
    return _agents


# ---------------------------------------------------------------------------
# In-memory session store (conversation history per session)
# ---------------------------------------------------------------------------

_sessions: dict[str, list[dict[str, str]]] = defaultdict(list)

# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

app = FastAPI(
    title="NestMatch API",
    description="Privacy-First AI Flat Search & Co-Seeker Matching API with Google Grounding",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------

class SearchRequest(BaseModel):
    """Body for the search endpoint."""
    query: str = Field(..., min_length=1, description="Natural-language search query")
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))


class SearchResponse(BaseModel):
    """Response from the search endpoint."""
    response: str
    listings: list[dict[str, Any]]
    tool_args: dict[str, Any]
    intent: str
    elapsed: float
    session_id: str


class MatchRequest(BaseModel):
    """Body for the match endpoint."""
    seeker_id: str = Field(..., description="ID of the requesting seeker")
    message: str = Field(default="Find me compatible flatmates.")
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))


class MatchResponse(BaseModel):
    """Response from the match endpoint."""
    response: str
    matches: list[dict[str, Any]]
    elapsed: float
    session_id: str


class ConsentRequest(BaseModel):
    """Body for consent / reveal endpoints."""
    requester_id: str
    target_id: str


class SavePropertyRequest(BaseModel):
    """Request to save a property to dashboard."""
    property_data: dict[str, Any]


class SaveSearchRequest(BaseModel):
    """Request to save a search query."""
    query: str


class ChatMessageRequest(BaseModel):
    """Body for chat assistant message."""
    message: str
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    current_seeker_id: Optional[str] = None


# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------

def _get_seeker_or_raise(seeker_id: str) -> dict[str, Any]:
    """Helper to retrieve seeker profile or return 404."""
    seekers = DataStore.load("seekers")
    for s in seekers:
        if s["id"] == seeker_id:
            return s
    raise HTTPException(404, f"Seeker '{seeker_id}' not found.")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/health")
def health_check() -> dict[str, str]:
    """Health-check endpoint."""
    status = "ok" if GEMINI_API_KEY else "no_api_key"
    return {"status": status, "model": GEMINI_MODEL}


@app.get("/api/seekers")
def list_seekers() -> list[dict[str, Any]]:
    """Return all seekers with ID and name."""
    seekers = DataStore.load("seekers")
    return [{"id": s["id"], "name": s["name"]} for s in seekers]


@app.get("/api/seekers/{seeker_id}/profile")
def get_redacted_profile(seeker_id: str) -> dict[str, Any]:
    """Return the redacted (privacy-safe) profile for a seeker."""
    seeker = _get_seeker_or_raise(seeker_id)
    return redact_profile(seeker)


@app.get("/api/seekers/{seeker_id}/dashboard")
def get_dashboard_data(seeker_id: str) -> dict[str, Any]:
    """Get saved searches, saved homes, recent matches, and notifications."""
    seeker = _get_seeker_or_raise(seeker_id)
    
    # Generate mock/simulated notifications based on consent lists
    notifications = []
    consent_received = seeker.get("consent_received_from", [])
    consent_given = seeker.get("consent_given_to", [])
    
    for sender_id in consent_received:
        if sender_id not in consent_given:
            notifications.append({
                "id": str(uuid.uuid4()),
                "type": "connect_request",
                "message": f"Seeker {sender_id} wants to connect with you.",
                "sender_id": sender_id
            })

    # Return structure for dashboard UI
    return {
        "saved_properties": seeker.get("saved_properties", []),
        "saved_searches": seeker.get("saved_searches", []),
        "notifications": notifications,
        "privacy_status": {
            "profile_redacted": True,
            "consent_required": True,
            "total_consent_given": len(consent_given)
        }
    }


@app.post("/api/seekers/{seeker_id}/save-property")
def save_property(seeker_id: str, req: SavePropertyRequest) -> dict[str, Any]:
    """Save a property listing to user's saved list."""
    seekers = DataStore.load("seekers")
    for s in seekers:
        if s["id"] == seeker_id:
            saved = s.setdefault("saved_properties", [])
            prop = req.property_data
            
            # Prevent duplicate saves
            if not any(item.get("id") == prop.get("id") for item in saved):
                saved.append(prop)
                DataStore.save("seekers", seekers)
                return {"status": "success", "message": "Property saved to dashboard."}
            return {"status": "already_saved", "message": "Property already saved."}
            
    raise HTTPException(404, f"Seeker '{seeker_id}' not found.")


@app.post("/api/seekers/{seeker_id}/unsave-property/{property_id}")
def unsave_property(seeker_id: str, property_id: str) -> dict[str, Any]:
    """Remove a property from user's saved list."""
    seekers = DataStore.load("seekers")
    for s in seekers:
        if s["id"] == seeker_id:
            saved = s.setdefault("saved_properties", [])
            s["saved_properties"] = [item for item in saved if item.get("id") != property_id]
            DataStore.save("seekers", seekers)
            return {"status": "success", "message": "Property removed from dashboard."}
            
    raise HTTPException(404, f"Seeker '{seeker_id}' not found.")


@app.post("/api/seekers/{seeker_id}/save-search")
def save_search_query(seeker_id: str, req: SaveSearchRequest) -> dict[str, Any]:
    """Save search query to user's dashboard."""
    seekers = DataStore.load("seekers")
    for s in seekers:
        if s["id"] == seeker_id:
            searches = s.setdefault("saved_searches", [])
            if req.query not in searches:
                searches.append(req.query)
                DataStore.save("seekers", seekers)
                return {"status": "success", "message": "Search saved."}
            return {"status": "already_saved", "message": "Search already saved."}
            
    raise HTTPException(404, f"Seeker '{seeker_id}' not found.")


@app.post("/api/search", response_model=SearchResponse)
def search_properties(req: SearchRequest) -> SearchResponse:
    """Run the live search pipeline: Guardian → Router → Search Agent."""
    agents = _get_agents()

    # Step 1: Privacy scan
    verdict = agents["guardian"].scan(req.query)
    if not verdict.safe:
        logger.warning("Search blocked: threats=%s", verdict.threats)
        raise HTTPException(
            status_code=422,
            detail={
                "blocked": True,
                "threats": verdict.threats,
                "explanation": verdict.explanation,
            },
        )

    # Step 2: Router
    intent = agents["router"].classify(req.query)
    logger.info("Router intent: %s", intent)

    # Step 3: Search
    history = _sessions[req.session_id]
    result = agents["search"].search(req.query, conversation_history=history)

    # Update session history
    history.append({"role": "user", "text": req.query})
    history.append({"role": "model", "text": result.get("response", "")})

    return SearchResponse(
        response=result.get("response", ""),
        listings=result.get("listings", []),
        tool_args=result.get("tool_args", {}),
        intent=intent,
        elapsed=result.get("elapsed", 0.0),
        session_id=req.session_id,
    )


@app.post("/api/match", response_model=MatchResponse)
def match_seekers(req: MatchRequest) -> MatchResponse:
    """Run the match pipeline: Guardian → Match Agent."""
    agents = _get_agents()

    # Privacy scan
    verdict = agents["guardian"].scan(req.message)
    if not verdict.safe:
        logger.warning("Match blocked: threats=%s", verdict.threats)
        raise HTTPException(
            status_code=422,
            detail={
                "blocked": True,
                "threats": verdict.threats,
                "explanation": verdict.explanation,
            },
        )

    # Match
    history = _sessions[req.session_id]
    result = agents["match"].match(
        seeker_id=req.seeker_id,
        user_message=req.message,
        conversation_history=history,
    )

    return MatchResponse(
        response=result.get("response", ""),
        matches=result.get("matches", []),
        elapsed=result.get("elapsed", 0.0),
        session_id=req.session_id,
    )


@app.post("/api/consent")
def consent(req: ConsentRequest) -> dict[str, Any]:
    """Record a connect / consent request (double opt-in)."""
    result = request_reveal(req.requester_id, req.target_id)
    return result


@app.post("/api/reveal")
def reveal(req: ConsentRequest) -> dict[str, Any]:
    """Reveal contact info if mutual consent exists."""
    result = reveal_profile(req.requester_id, req.target_id)
    return result


@app.post("/api/chat")
def chat_assistant(req: ChatMessageRequest) -> dict[str, Any]:
    """Floating AI assistant endpoint. Handles custom queries and context updates."""
    agents = _get_agents()
    
    # Step 1: Security Scan
    verdict = agents["guardian"].scan(req.message)
    if not verdict.safe:
        return {
            "response": verdict.explanation,
            "blocked": True,
            "threats": verdict.threats
        }
        
    # Step 2: Route request
    intent = agents["router"].classify(req.message)
    
    # Step 3: Run pipeline or talk directly
    history = _sessions[req.session_id]
    
    if intent in ("SEARCH", "BOTH"):
        logger.info("Floating AI assistant routing to property search.")
        search_result = agents["search"].search(req.message, conversation_history=history)
        history.append({"role": "user", "text": req.message})
        history.append({"role": "model", "text": search_result.get("response", "")})
        return {
            "response": search_result.get("response", ""),
            "listings": search_result.get("listings", []),
            "intent": "SEARCH",
            "elapsed": search_result.get("elapsed", 0.0)
        }
    elif intent == "MATCH" and req.current_seeker_id:
        logger.info("Floating AI assistant routing to roommate matching.")
        match_result = agents["match"].match(
            seeker_id=req.current_seeker_id,
            user_message=req.message,
            conversation_history=history
        )
        history.append({"role": "user", "text": req.message})
        history.append({"role": "model", "text": match_result.get("response", "")})
        return {
            "response": match_result.get("response", ""),
            "matches": match_result.get("matches", []),
            "intent": "MATCH",
            "elapsed": match_result.get("elapsed", 0.0)
        }
    else:
        # Standard conversation assistant fallback
        chat_prompt = (
            "You are NestMatch's friendly AI concierge assistant. Answer the user's question. "
            "Help them understand how to search for properties, how co-seeker matching works, "
            "or guide them to update their parameters. Do not discuss unrelated topics.\n"
            f"User: {req.message}"
        )
        try:
            client = _get_client()
            resp = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=chat_prompt,
                config=types.GenerateContentConfig(temperature=0.7)
            )
            resp_text = resp.text or "I'm here to help you find flats and co-seekers. What can I do for you today?"
        except Exception as exc:
            logger.error("Chat assistant error: %s", exc)
            resp_text = "I ran into a slight issue. How else can I assist with your housing search?"

        history.append({"role": "user", "text": req.message})
        history.append({"role": "model", "text": resp_text})
        return {
            "response": resp_text,
            "intent": "CONVERSATION",
            "elapsed": 0.0
        }

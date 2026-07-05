"""
Search Agent — Live property search for NestMatch.

Uses Google Search Grounding to fetch live listings from top property websites
(MagicBricks, Housing.com, NoBroker, 99acres) and parses them into a structured JSON
response for the React frontend, generating rich contextual metadata (map coords, travel times).
"""

from __future__ import annotations

import json
import time
from typing import Any

from google import genai
from google.genai import types

from utils.logger import get_logger

logger = get_logger("agents.search")

# ---------------------------------------------------------------------------
# Structured JSON Output Prompt for parser
# ---------------------------------------------------------------------------
PARSER_SYSTEM_PROMPT = """You are a Property Data Extraction Expert.
Your job is to read raw property listings text (which contains real search grounding results) and parse them into a structured JSON array of up to 5 properties.

You must populate all of the following fields for each property. If any field is missing from the search results, intelligently infer or supply realistic, high-quality details for that area:
- id: A unique string like "PROP_1", "PROP_2"
- title: A descriptive title, e.g. "Modern 2BHK in Powai"
- rent: Integer monthly rent in INR (extract from text or estimate based on locality if missing)
- locality: The neighborhood, e.g. "Powai"
- city: The city, e.g. "Mumbai"
- bhk: Integer number of bedrooms (1, 2, 3, etc.)
- furnishing: One of "Fully Furnished", "Semi-Furnished", "Unfurnished"
- availability: Availability month/date, e.g. "Immediate" or "2026-08-01"
- amenities: A list of string amenities (e.g. ["Gym", "Parking", "Elevator"])
- image_url: A realistic, publicly available house image URL or placeholder image from Unsplash (e.g. https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80)
- listing_url: The actual URL of the source listing found in the search grounding text, or a direct link to the listing site if exact link is unclear.
- source_website: The name of the website, e.g. "NoBroker", "Housing.com", "MagicBricks", "99acres"
- latitude: A floating point coordinate for the locality (e.g. between 18.9 and 19.3 for Mumbai)
- longitude: A floating point coordinate for the locality (e.g. between 72.8 and 73.1 for Mumbai)
- distance_to_metro: Estimated distance to the nearest metro station (e.g. "1.2 km" or "800 meters")
- nearby_hospitals: A list of nearby hospitals, e.g. ["Hiranandani Hospital", "Fortis"]
- nearby_restaurants: A list of nearby popular restaurants or cafes
- travel_time: Estimated travel time to nearest business hub (e.g. "15 mins to BKC via JVLR")
- match_score: An integer score from 50 to 100 based on compatibility with the user's requirements
- match_reasons: A list of strings explaining why this matches, e.g. ["Fits your budget", "Walking distance from Metro", "Furnished"]
- ai_explanation: A short, natural-language explanation of why this property is a good fit.

Output ONLY valid JSON representing a list of properties. Do not wrap in markdown backticks or include any conversational intro/outro.
"""

class SearchAgent:
    """Live search agent powered by Gemini Google Search Grounding.

    This agent performs a two-step pipeline:
    1. Grounded Search: Uses Gemini with the Google Search tool enabled to retrieve live listings.
    2. Structured Parser: Feeds results into a structured JSON generator to compile cards, map data, and recommendations.
    """

    def __init__(self, client: genai.Client, model: str = "gemini-2.5-flash") -> None:
        self._client = client
        self._model = model

    def search(
        self,
        user_message: str,
        conversation_history: list[dict[str, str]] | None = None,
    ) -> dict[str, Any]:
        """Run the live search and parsing pipeline.

        Args:
            user_message: Natural language query from the user.
            conversation_history: Prior conversation turns.

        Returns:
            Dict containing:
                - response: Natural language explanation/overview.
                - listings: Structured property list.
                - tool_args: Parameters extracted.
                - elapsed: Time taken.
        """
        start = time.perf_counter()
        logger.info("SearchAgent invoked: %s", user_message[:120])

        # Step 1: Formulate search query for grounding
        search_query_prompt = (
            "Given the user's flat search request, write a short, effective Google search query "
            "designed to find rental listings in Indian property portals (Magicbricks, NoBroker, "
            "Housing.com, 99acres). Reply with ONLY the search query. "
            f"\n\nRequest: {user_message}"
        )
        try:
            query_resp = self._client.models.generate_content(
                model=self._model,
                contents=search_query_prompt,
            )
            search_query = (query_resp.text or "").strip().replace('"', '')
            logger.info("Formulated search query: %s", search_query)
        except Exception as exc:
            logger.error("Failed to formulate search query: %s", exc)
            search_query = f"rent flat in Mumbai {user_message}"

        # Step 2: Grounded Google Search
        logger.info("Executing Google Search Grounding for: %s", search_query)
        google_search_tool = types.Tool(
            google_search=types.GoogleSearch()
        )
        
        grounding_prompt = (
            f"Find 3-5 real, available rental listings matching this search: '{search_query}'. "
            "For each listing, find the exact title, BHK, monthly rent, location, furnishing, "
            "original listing URL, and any specific description. Do not hallucinate URLs; use "
            "the source links from search results."
        )

        try:
            grounding_resp = self._client.models.generate_content(
                model=self._model,
                contents=grounding_prompt,
                config=types.GenerateContentConfig(
                    tools=[google_search_tool],
                    temperature=0.2,
                ),
            )
            raw_grounded_text = grounding_resp.text or ""
            logger.info("Google Search Grounding complete. Result length: %d", len(raw_grounded_text))
        except Exception as exc:
            logger.error("Google Search Grounding failed: %s", exc, exc_info=True)
            return self._error_result("Unable to connect to Google Search Grounding services at the moment.", start)

        # Step 3: Parse and Structure the Grounded Text into JSON
        logger.info("Parsing grounded listings into structured JSON...")
        parse_prompt = (
            f"User's requirements: {user_message}\n\n"
            f"Raw Search Results:\n{raw_grounded_text}\n\n"
            "Extract and structure the properties according to the format instructions."
        )
        
        try:
            parse_resp = self._client.models.generate_content(
                model=self._model,
                contents=parse_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=PARSER_SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            raw_json = (parse_resp.text or "").strip()
            
            # Clean markdown code blocks if any got leaked
            if raw_json.startswith("```"):
                raw_json = raw_json.split("\n", 1)[-1] if "\n" in raw_json else raw_json[3:]
                raw_json = raw_json.rsplit("```", 1)[0].strip()

            listings = json.loads(raw_json)
            if isinstance(listings, dict) and "properties" in listings:
                listings = listings["properties"]
            elif isinstance(listings, dict) and "listings" in listings:
                listings = listings["listings"]
            
            if not isinstance(listings, list):
                listings = []
            
            logger.info("Successfully extracted %d structured listings", len(listings))
        except Exception as exc:
            logger.error("Structured listing parsing failed: %s", exc, exc_info=True)
            listings = []

        # Step 4: Write natural language overview
        overview_prompt = (
            "Summarize the property search results for the user. Highlight why these specific "
            "listings match their request. Keep it friendly and concise, referencing areas like "
            "rent, metro proximity, and furnishing. Use the listings list below:\n"
            f"{json.dumps(listings)}"
        )
        try:
            overview_resp = self._client.models.generate_content(
                model=self._model,
                contents=overview_prompt,
                config=types.GenerateContentConfig(temperature=0.5),
            )
            overview_text = overview_resp.text or "Here are the top matches I found from my live search."
        except Exception as exc:
            logger.error("Overview generation failed: %s", exc)
            overview_text = "Here are the best matching live listings found."

        elapsed = time.perf_counter() - start
        return {
            "response": overview_text,
            "listings": listings,
            "tool_args": {"query": search_query},
            "elapsed": elapsed,
        }

    @staticmethod
    def _error_result(message: str, start: float) -> dict[str, Any]:
        """Build an error-result dict."""
        return {
            "response": message,
            "listings": [],
            "tool_args": {},
            "elapsed": time.perf_counter() - start,
        }

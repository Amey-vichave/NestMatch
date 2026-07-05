import { useState, useEffect } from "react";
import { searchProperties, saveProperty, saveSearch, getDashboardData, unsaveProperty } from "../api";
import ListingCard from "./ListingCard";
import { Search, Loader2, Compass, MapPin, Navigation, Info } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const EXAMPLES = [
  "Furnished 2BHK in Powai under 35000 with gym",
  "1BHK flat near Bandra East under 25000",
  "3BHK flat in Thane West under 40000 with parking"
];

export default function SearchTab({ currentSeekerId, forceQuery, onUpdateTrigger }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [sessionId] = useState(() => crypto.randomUUID());
  
  // Interactive Map Coordinates
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [savedPropertyIds, setSavedPropertyIds] = useState(new Set());

  // Local Filters
  const [maxBudget, setMaxBudget] = useState(120000);
  const [selectedBHK, setSelectedBHK] = useState("all");
  const [selectedFurnishing, setSelectedFurnishing] = useState("all");
  const [sortOption, setSortOption] = useState("ai");

  useEffect(() => {
    if (forceQuery) {
      setQuery(forceQuery);
      handleSearch(forceQuery);
    }
  }, [forceQuery]);

  const loadSavedProperties = () => {
    if (!currentSeekerId) return;
    getDashboardData(currentSeekerId)
      .then((data) => {
        const ids = new Set((data.saved_properties || []).map(p => p.id));
        setSavedPropertyIds(ids);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadSavedProperties();
  }, [currentSeekerId]);

  const handleSearch = async (searchQuery) => {
    const q = (searchQuery || query).trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setSelectedProperty(null);

    try {
      const data = await searchProperties(q, sessionId);
      setResult(data);
      if (data.listings && data.listings.length > 0) {
        setSelectedProperty(data.listings[0]);
      }
      
      if (currentSeekerId) {
        await saveSearch(currentSeekerId, q);
        if (onUpdateTrigger) onUpdateTrigger();
      }
    } catch (err) {
      if (err && err.blocked) {
        setError({ blocked: true, explanation: err.explanation });
      } else {
        setError({ blocked: false, explanation: String(err) });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProperty = async (prop) => {
    if (!currentSeekerId) return;
    try {
      await saveProperty(currentSeekerId, prop);
      loadSavedProperties();
      if (onUpdateTrigger) onUpdateTrigger();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUnsaveProperty = async (propId) => {
    if (!currentSeekerId) return;
    try {
      await unsaveProperty(currentSeekerId, propId);
      loadSavedProperties();
      if (onUpdateTrigger) onUpdateTrigger();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredListings = (result?.listings || [])
    .filter(item => {
      if (item.rent > maxBudget) return false;
      if (selectedBHK !== "all" && item.bhk !== parseInt(selectedBHK)) return false;
      if (selectedFurnishing !== "all" && item.furnishing !== selectedFurnishing) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortOption === "rent_asc") return a.rent - b.rent;
      if (sortOption === "rent_desc") return b.rent - a.rent;
      return b.match_score - a.match_score;
    });

  return (
    <div className="space-y-6">
      
      {/* Search Input Container */}
      <div className="clean-panel p-6 bg-white border border-slate-100 rounded-2xl relative overflow-hidden shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Compass className="h-5 w-5 text-indigo-600 animate-spin-slow" />
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Search Console</h2>
        </div>
        <p className="text-xs text-slate-400 font-light mb-6">
          Real-time query grounding via Gemini AI to audit and retrieve active available listings.
        </p>

        {/* Suggestion Chips */}
        <div className="flex flex-wrap gap-2 mb-4">
          {EXAMPLES.map((ex, i) => (
            <button 
              key={i} 
              onClick={() => { setQuery(ex); handleSearch(ex); }}
              className="text-[10px] font-bold text-indigo-650 hover:text-indigo-850 bg-indigo-50 border border-indigo-100 hover:border-indigo-300 px-3.5 py-1.5 rounded-xl transition-all"
            >
              &gt; &ldquo;{ex}&rdquo;
            </button>
          ))}
        </div>

        {/* Search Bar Input */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Query system (e.g. 2bhk in Powai, furnished, under 40000)..." 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3.5 pl-11 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:bg-white outline-none transition-all font-mono"
            />
          </div>
          <button 
            onClick={() => handleSearch()}
            disabled={loading || !query.trim()}
            className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs tracking-wider uppercase rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
            SEARCH_ONLINE
          </button>
        </div>
      </div>

      {/* Main grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Listings column */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Filters console bar */}
          {result && (
            <div className="flex flex-wrap gap-4 items-center justify-between p-4 bg-white border border-slate-100 rounded-xl text-[11px] font-mono text-slate-500 shadow-sm">
              <div className="flex flex-wrap gap-4 items-center">
                
                {/* Budget Slider */}
                <div className="flex items-center gap-2">
                  <span>MAX_BUDGET:</span>
                  <input 
                    type="range" 
                    min="15000" 
                    max="120000" 
                    step="5000"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(parseInt(e.target.value))}
                    className="w-24 accent-indigo-500"
                  />
                  <span className="text-indigo-650 font-bold">₹{maxBudget / 1000}K</span>
                </div>
                
                {/* BHK selector */}
                <div className="flex items-center gap-2">
                  <span>BHK_TYPE:</span>
                  <select 
                    value={selectedBHK} 
                    onChange={(e) => setSelectedBHK(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1 outline-none text-slate-700 cursor-pointer"
                  >
                    <option value="all">ALL</option>
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                  </select>
                </div>
              </div>

              {/* Sorting selectors */}
              <div className="flex items-center gap-2">
                <span>SORT_BY:</span>
                <select 
                  value={sortOption} 
                  onChange={(e) => setSortOption(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1 outline-none text-slate-700 cursor-pointer"
                >
                  <option value="ai">⭐ RECOMMENDED</option>
                  <option value="rent_asc">RENT_ASCENDING</option>
                  <option value="rent_desc">RENT_DESCENDING</option>
                </select>
              </div>
            </div>
          )}

          {/* Skeletons loader */}
          {loading && (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="p-6 bg-white border border-slate-100 rounded-2xl animate-pulse space-y-4 h-48">
                  <div className="h-4 bg-slate-250 rounded w-1/4" />
                  <div className="h-4 bg-slate-250 rounded w-1/2" />
                  <div className="h-12 bg-slate-250 rounded" />
                </div>
              ))}
            </div>
          )}

          {/* Error Verdicts */}
          {error?.blocked && (
            <div className="p-6 bg-red-50 border border-red-200 rounded-2xl">
              <h4 className="text-red-600 font-bold mb-1 font-mono">&gt;_ PRIVACY_GUARDIAN_INTERCEPT</h4>
              <p className="text-xs text-red-550 leading-relaxed font-light mt-2">{error.explanation}</p>
            </div>
          )}

          {error && !error.blocked && (
            <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl">
              <h4 className="text-amber-600 font-bold mb-1 font-mono">&gt;_ CONCIERGE_CONNECTION_TIMEOUT</h4>
              <p className="text-xs text-amber-550 leading-relaxed font-light mt-2">{error.explanation}</p>
            </div>
          )}

          {/* Listings results */}
          {result && (
            <>
              {/* Overview analysis text box */}
              <div className="p-4 bg-indigo-50/40 border border-indigo-100 rounded-xl mb-4 text-xs leading-relaxed text-slate-600 font-light">
                <span className="font-bold text-indigo-750 block mb-1 font-mono">&gt;_ CONCIERGE_OVERVIEW:</span>
                {result.response}
              </div>

              {filteredListings.length > 0 ? (
                filteredListings.map((listing) => (
                  <ListingCard 
                    key={listing.id}
                    listing={listing}
                    isSaved={savedPropertyIds.has(listing.id)}
                    onSave={handleSaveProperty}
                    onUnsave={handleUnsaveProperty}
                    onOpenMap={setSelectedProperty}
                  />
                ))
              ) : (
                <div className="p-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl text-xs font-mono bg-white">
                  NO_ listings MATCH_CURRENT_FILTERS. Try modifying search parameters.
                </div>
              )}
            </>
          )}

          {!result && !loading && (
            <div className="p-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl text-xs font-mono bg-white">
              WAITING_FOR_QUERY_INPUT...
            </div>
          )}

        </div>

        {/* System telemetry offline map column */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 bg-white border border-slate-100 rounded-2xl sticky top-6 shadow-sm light-grid-bg">
            <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-100">
              <Compass className="h-5 w-5 text-indigo-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono">Radar Map</h3>
            </div>

            {selectedProperty ? (
              <div className="space-y-4">
                {/* Interactive Map Visualizer */}
                <div className="aspect-[4/3] bg-slate-50 rounded-xl relative overflow-hidden border border-slate-200 flex flex-col items-center justify-center p-4">
                  {/* Scan line indicator */}
                  <div className="map-scan-line" />
                  
                  {/* Direction telemetry labels */}
                  <div className="absolute top-3 right-3 text-[8px] text-slate-450 font-mono text-right leading-snug">
                    SYS_LAT: {selectedProperty.latitude?.toFixed(4)}<br />
                    SYS_LON: {selectedProperty.longitude?.toFixed(4)}
                  </div>

                  {/* Locator dot */}
                  <div className="z-10 relative flex flex-col items-center select-none">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center pulsing-dot">
                      <MapPin className="h-4.5 w-4.5 text-indigo-650" />
                    </div>
                    <span className="text-[9px] text-slate-700 font-bold bg-white/95 border border-slate-200 px-2 py-0.5 rounded mt-2 max-w-[120px] truncate shadow font-mono">
                      {selectedProperty.title}
                    </span>
                  </div>

                  <div className="absolute bottom-4 left-4 text-[9px] text-slate-500 bg-white/90 p-1.5 rounded border border-slate-200 flex items-center gap-1 font-mono shadow-sm">
                    <Navigation className="h-3 w-3 text-indigo-600" />
                    COMMUTE_OK
                  </div>
                </div>

                {/* Local Landmarks */}
                <div>
                  <h4 className="font-bold text-[10px] text-indigo-650 uppercase tracking-wider font-mono mb-2">&gt;_ LANDMARK_SCAN</h4>
                  <div className="space-y-3 text-xs text-slate-600 font-light">
                    
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl leading-relaxed">
                      <strong className="block text-slate-800 mb-1 font-mono text-[10px]">🚄 TRANSIT_COMMUTE</strong>
                      Nearest Station: {selectedProperty.distance_to_metro || "1.0 km"}.<br />
                      Estimated travel: {selectedProperty.travel_time || "10 mins"}.
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl leading-relaxed">
                      <strong className="block text-slate-800 mb-1 font-mono text-[10px]">🏥 INFRASTRUCTURE</strong>
                      Hospitals: {(selectedProperty.nearby_hospitals || []).join(", ") || "Hiranandani Medical Center"}.<br />
                      Restaurants: {(selectedProperty.nearby_restaurants || []).join(", ") || "Local dining options"}.
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-20 text-slate-450 text-xs font-mono font-light">
                SELECT_LISTING_TO_PLOT_COORDINATES
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}

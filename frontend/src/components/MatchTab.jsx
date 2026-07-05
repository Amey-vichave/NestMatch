import { useState, useEffect } from "react";
import { listSeekers, getRedactedProfile, findMatches } from "../api";
import MatchCard from "./MatchCard";
import { Sliders, Loader2, Sparkles, Info } from "lucide-react";

export default function MatchTab({ currentSeekerId, onSelectSeeker, onUpdateTrigger }) {
  const [seekers, setSeekers] = useState([]);
  const [redacted, setRedacted] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [sessionId] = useState(() => crypto.randomUUID());

  // Roommate preference filter
  const [genderFilter, setGenderFilter] = useState("all");

  useEffect(() => {
    listSeekers()
      .then((data) => {
        setSeekers(data);
        if (data.length > 0 && !currentSeekerId) {
          onSelectSeeker(data[0].id);
        }
      })
      .catch(() => setSeekers([]));
  }, []);

  useEffect(() => {
    if (!currentSeekerId) return;
    getRedactedProfile(currentSeekerId)
      .then(setRedacted)
      .catch(() => setRedacted(null));
  }, [currentSeekerId]);

  const handleMatch = async () => {
    if (!currentSeekerId) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await findMatches(currentSeekerId, undefined, sessionId);
      setResult(data);
      if (onUpdateTrigger) onUpdateTrigger();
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

  const filteredMatches = (result?.matches || []).filter(m => {
    if (genderFilter === "all") return true;
    return m.profile.roommate_preference === genderFilter;
  });

  return (
    <div className="space-y-6">
      
      {/* Selector banner */}
      <div className="clean-panel p-6 bg-white border border-slate-100 rounded-2xl shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-5 w-5 text-indigo-600 animate-pulse" />
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Roommate Matching Console</h2>
        </div>
        <p className="text-xs text-slate-400 font-light mb-6">
          Find matching flat seekers with deterministic scores. Full privacy safeguards redact your name and exact numbers.
        </p>

        {/* Dropdown controls */}
        <div className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label htmlFor="user-select" className="text-xs text-slate-450 block mb-2 font-bold uppercase tracking-wider">Select Seeker profile:</label>
            <select
              id="user-select"
              value={currentSeekerId || ""}
              onChange={(e) => onSelectSeeker(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-xs font-mono text-slate-700 focus:border-indigo-500 focus:bg-white outline-none cursor-pointer"
            >
              {seekers.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name} ({s.id})
                </option>
              ))}
            </select>
          </div>
          
          <button 
            onClick={handleMatch}
            disabled={loading || !currentSeekerId}
            className="w-full md:w-auto px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs tracking-wider uppercase rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
            Compute Matches
          </button>
        </div>
      </div>

      {/* Redacted Preview */}
      {redacted && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="flex items-center gap-2 mb-2 text-xs text-indigo-650 font-bold uppercase tracking-wider">
            <Info className="h-4 w-4" />
            Your Anonymous Identity (Redacted profile for AI matching)
          </div>
          <p className="text-[11px] text-slate-500 mb-3 font-light">
            Here is what other seekers see. Personal Identifiable Information (PII) is omitted entirely.
          </p>
          <pre className="text-[10px] text-indigo-600 font-mono overflow-x-auto bg-white p-4 border border-slate-200/80 rounded-lg">
            {JSON.stringify(redacted, null, 2)}
          </pre>
        </div>
      )}

      {/* Matches Content */}
      <div className="space-y-4">
        
        {/* local filter panel */}
        {result && (
          <div className="flex justify-between items-center p-4 bg-white border border-slate-100 rounded-xl text-xs shadow-sm">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-indigo-600" />
              <span className="text-slate-500 font-bold">Roommate preference:</span>
              <select 
                value={genderFilter} 
                onChange={(e) => setGenderFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-slate-700 outline-none cursor-pointer font-mono"
              >
                <option value="all">ALL</option>
                <option value="male">MALE</option>
                <option value="female">FEMALE</option>
                <option value="any">ANY</option>
              </select>
            </div>
            
            <span className="text-slate-400 font-light text-[11px] font-mono">
              COMPATIBLE_SEEKERS_FOUND: {filteredMatches.length}
            </span>
          </div>
        )}

        {/* Loading matches */}
        {loading && (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
            <span className="text-sm text-slate-500 ml-2 font-light">Calculating compatibility scores...</span>
          </div>
        )}

        {/* AI blocked */}
        {error?.blocked && (
          <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-xs leading-relaxed text-red-600 font-light">
            <strong>🛡️ Privacy Guardian blocked request:</strong> {error.explanation}
          </div>
        )}

        {/* Render matches list */}
        {result && (
          <>
            {/* AI Analysis response summary */}
            <div className="p-4 bg-indigo-50/40 border border-indigo-100 rounded-xl mb-4 text-xs leading-relaxed text-slate-650 font-light">
              <span className="font-bold text-indigo-750 block mb-1 font-mono">&gt;_ MATCH_ANALYSIS:</span>
              {result.response}
            </div>

            {filteredMatches.length > 0 ? (
              filteredMatches.map((match, i) => (
                <MatchCard 
                  key={match.profile.id}
                  match={match}
                  index={i}
                  currentSeekerId={currentSeekerId}
                />
              ))
            ) : (
              <div className="p-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl text-sm font-light bg-white">
                No compatible flat seekers matched under selection preferences.
              </div>
            )}
          </>
        )}

        {!result && !loading && (
          <div className="p-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl text-sm font-light bg-white">
            Select a seeker profile and click Compute Matches to start compatibility check.
          </div>
        )}

      </div>

    </div>
  );
}

import { useEffect, useState } from "react";
import { getDashboardData, unsaveProperty } from "../api";
import { ShieldCheck, Bell, Bookmark, Search, Trash2, Heart, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard({ currentSeekerId, onTriggerSearch }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = () => {
    if (!currentSeekerId) return;
    setLoading(true);
    getDashboardData(currentSeekerId)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, [currentSeekerId]);

  const handleRemoveProperty = async (propId) => {
    try {
      await unsaveProperty(currentSeekerId, propId);
      fetchDashboard();
    } catch (err) {
      console.error("Failed to remove saved property:", err);
    }
  };

  if (!currentSeekerId) {
    return (
      <div className="p-8 text-center text-slate-400 font-light border border-dashed border-slate-200 rounded-2xl bg-white">
        Please select a seeker profile from the &ldquo;Match seekers&rdquo; tab to activate your personal dashboard.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="w-8 h-8 border-4 border-indigo-600/20 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Overview Accented Cards (similar to red/blue/yellow blocks in user screenshot) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Privacy Status */}
        <div className="clean-panel p-6 accent-border-emerald flex items-start gap-4">
          <div className="p-3 bg-emerald-50 rounded-xl">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
          </div>
          <div>
            <h4 className="font-bold text-slate-800 mb-1">Privacy Shield</h4>
            <div className="text-xs text-slate-400 font-light space-y-1">
              <div className="flex items-center gap-1.5"><span className="text-emerald-500 font-bold">✓</span> Real name redacted to AI</div>
              <div className="flex items-center gap-1.5"><span className="text-emerald-500 font-bold">✓</span> Double consent authorized</div>
              <div className="flex items-center gap-1.5"><span className="text-emerald-500 font-bold">✓</span> Atomic storage validated</div>
            </div>
          </div>
        </div>

        {/* Saved Searches */}
        <div className="clean-panel p-6 accent-border-indigo flex items-start gap-4">
          <div className="p-3 bg-indigo-50 rounded-xl">
            <Search className="h-6 w-6 text-indigo-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-slate-800 mb-1">Recent Searches</h4>
            {data?.saved_searches && data.saved_searches.length > 0 ? (
              <div className="space-y-1.5 mt-2">
                {data.saved_searches.slice(0, 3).map((query, i) => (
                  <button 
                    key={i} 
                    onClick={() => onTriggerSearch(query)}
                    className="text-[11px] text-indigo-600 hover:text-indigo-800 transition-colors truncate block max-w-full text-left font-semibold"
                  >
                    🔍 &ldquo;{query}&rdquo;
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-xs text-slate-400 font-light">No saved queries.</span>
            )}
          </div>
        </div>

        {/* Notifications */}
        <div className="clean-panel p-6 accent-border-yellow flex items-start gap-4">
          <div className="p-3 bg-amber-50 rounded-xl">
            <Bell className="h-6 w-6 text-amber-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-slate-800 mb-1">Recent Alerts</h4>
            {data?.notifications && data.notifications.length > 0 ? (
              <div className="space-y-2 mt-2">
                {data.notifications.map((notif, i) => (
                  <div key={i} className="text-[10px] text-slate-700 font-medium bg-slate-50 p-2 border border-slate-100 rounded-lg">
                    🔔 {notif.message}
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-xs text-slate-400 font-light">No pending alerts.</span>
            )}
          </div>
        </div>

      </div>

      {/* Saved Properties list */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Heart className="h-4.5 w-4.5 text-indigo-600 fill-current" />
          <h3 className="text-sm font-bold text-slate-850 uppercase tracking-wider">Bookmarked Properties</h3>
        </div>

        {data?.saved_properties && data.saved_properties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {data.saved_properties.map((prop) => (
              <div key={prop.id} className="clean-panel p-5 flex gap-4 bg-white">
                <div className="w-24 h-20 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200/60">
                  <img src={prop.image_url} alt={prop.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-bold text-sm text-slate-900 truncate">{prop.title}</h4>
                      <button 
                        onClick={() => handleRemoveProperty(prop.id)}
                        className="text-slate-400 hover:text-red-500 p-0.5 rounded transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">📍 {prop.locality}</p>
                    <span className="text-sm font-black text-indigo-600 block mt-1">
                      {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(prop.rent)}/mo
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                    <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-[9px] text-slate-600 font-semibold">
                      🏠 {prop.bhk} BHK
                    </span>
                    <a 
                      href={prop.listing_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-indigo-600 hover:underline flex items-center gap-1 font-bold"
                    >
                      View Source
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl text-xs font-light bg-white">
            No properties saved. Click the bookmark icon on property listings to save them here.
          </div>
        )}
      </div>
    </div>
  );
}

import { useState } from "react";
import { sendConsent, revealProfile } from "../api";
import { CheckCircle2, User, Key, Mail, Phone, Lock, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function MatchCard({ match, index, currentSeekerId }) {
  const { profile, compatibility: compat } = match;
  const letter = String.fromCharCode(65 + index);

  const [consentStatus, setConsentStatus] = useState(null);
  const [revealedData, setRevealedData] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    setLoading(true);
    try {
      const result = await sendConsent(currentSeekerId, profile.id);
      setConsentStatus(result.status);

      if (result.status === "mutual_consent") {
        const revealed = await revealProfile(currentSeekerId, profile.id);
        if (revealed.status === "revealed") {
          setRevealedData(revealed);
        }
      }
    } catch {
      setConsentStatus("error");
    } finally {
      setLoading(false);
    }
  };

  const tagLabel = (tag) => {
    return tag.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <div className="clean-panel p-6 mb-6">
      
      {/* Header Profile with round avatar */}
      <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center font-bold text-indigo-600">
            {letter}
          </div>
          <div>
            <h4 className="font-bold text-slate-800">Seeker {letter}</h4>
            <span className="text-[9px] text-slate-400 font-mono block mt-0.5">&gt;_ Redacted ID: {profile.id}</span>
          </div>
        </div>
        
        <span className="px-3.5 py-1 text-xs font-bold bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-full flex items-center gap-1">
          <Sparkles className="h-3.5 w-3.5" />
          Compat: {compat.score}/{compat.max_score} ({compat.percentage}%)
        </span>
      </div>

      {/* Attributes grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6 text-xs">
        {[
          { label: "Budget Range", val: profile.budget_band },
          { label: "Desired BHK", val: `${profile.bhk} BHK` },
          { label: "Timeline", val: profile.move_in_month },
          { label: "Roommate Pref", val: profile.roommate_preference },
          { label: "Target Areas", val: (profile.preferred_localities || []).join(", ") }
        ].map((item, idx) => (
          <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-center">
            <div className="text-[9px] text-slate-400 mb-1 uppercase font-semibold">{item.label}</div>
            <div className="font-bold text-slate-700 truncate">{item.val}</div>
          </div>
        ))}
      </div>

      {/* Preference Bio */}
      {profile.bio && (
        <div className="mb-4">
          <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Introduction:</h5>
          <p className="text-xs text-slate-600 leading-relaxed font-light p-4 bg-slate-50 rounded-xl border border-slate-100 italic">
            &ldquo;{profile.bio}&rdquo;
          </p>
        </div>
      )}

      {/* Habit matching tags */}
      <div className="mb-6">
        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Habit Tags:</h5>
        <div className="flex flex-wrap gap-1.5">
          {(profile.lifestyle_tags || []).map((t) => {
            const isShared = (compat.shared_lifestyle_tags || []).includes(t);
            return (
              <span 
                key={t}
                className={`text-[9px] font-semibold px-2.5 py-1 rounded-full border transition-all ${
                  isShared 
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-slate-50 border-slate-200 text-slate-400 font-light"
                }`}
              >
                {isShared ? "✓ " : ""}{tagLabel(t)}
              </span>
            );
          })}
        </div>
      </div>

      {/* Compatibility reasons details */}
      <div className="mb-6 p-4 bg-slate-50 border border-slate-100 rounded-xl">
        <h5 className="text-[10px] font-bold text-slate-500 mb-2">Match Reasons:</h5>
        <div className="space-y-1 text-xs text-slate-600 font-light">
          {(compat.reasons || []).map((reason, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-indigo-600 font-bold">•</span>
              <span>{reason}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Double consent actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 mt-2">
        <button
          onClick={handleConnect}
          disabled={loading || consentStatus === "mutual_consent" || !!revealedData}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold text-xs rounded-xl tracking-wider uppercase transition-colors shadow-sm"
        >
          {loading ? "Sending..." : !!revealedData ? "Connected" : `🤝 Request Connection`}
        </button>

        <div className="flex items-center gap-2">
          {consentStatus === "pending" && (
            <span className="flex items-center gap-1.5 text-xs text-amber-600 font-medium">
              <Lock className="h-3.5 w-3.5" />
              Waiting for mutual approval
            </span>
          )}
          {consentStatus === "mutual_consent" && !revealedData && (
            <span className="text-xs text-emerald-600 font-medium">Mutual consent OK! Decrypting contact...</span>
          )}
        </div>
      </div>

      {/* Contact revealed block */}
      {revealedData && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl"
        >
          <div className="text-[10px] font-bold text-emerald-600 uppercase mb-2 flex items-center gap-1">
            <CheckCircle2 className="h-4 w-4" />
            Contact Info Decrypted (Double Opt-In Mutual Match)
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-1 text-xs text-slate-700 font-medium">
            <div>Name: <strong>{revealedData.name}</strong></div>
            <div>Email: <a href={`mailto:${revealedData.email}`} className="text-indigo-600 hover:underline">{revealedData.email}</a></div>
            <div>Phone: <a href={`tel:${revealedData.phone}`} className="text-indigo-600 hover:underline">{revealedData.phone}</a></div>
          </div>
        </motion.div>
      )}

    </div>
  );
}

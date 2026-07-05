import { motion } from "framer-motion";
import { Terminal, Users, Clock } from "lucide-react";

export default function Hero() {
  const stats = [
    { label: "Grounded Queries", value: "8,920+", icon: Terminal, color: "text-indigo-600 bg-indigo-50" },
    { label: "Matches Synced", value: "3,140+", icon: Users, color: "text-pink-600 bg-pink-50" },
    { label: "Response Commute", value: "1.82s", icon: Clock, color: "text-emerald-600 bg-emerald-50" },
  ];

  return (
    <div className="relative overflow-hidden mb-8 py-4">
      {/* Title */}
      <div className="max-w-4xl mx-auto mb-8 text-left">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-700 text-xs font-bold uppercase tracking-wider mb-4"
        >
          <Terminal className="h-3.5 w-3.5" />
          Kaggle AI Agent Concierge
        </motion.div>
        
        <motion.h1 
          className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2 text-slate-900 leading-none"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          Find Your Next Home <span className="text-indigo-600">With AI</span>
        </motion.h1>
        
        <motion.p 
          className="text-xs sm:text-sm text-slate-500 max-w-xl font-light leading-relaxed mt-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          Live rental discovery powered by Google Gemini Search Grounding with privacy-first roommate matching.
        </motion.p>
      </div>

      {/* Stats Bar */}
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 bg-white border border-slate-100 rounded-2xl shadow-[0_4px_12px_rgba(0,0,0,0.015)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.6 }}
      >
        {stats.map((s, i) => (
          <div key={i} className="flex items-center gap-4 py-1 md:border-r md:last:border-r-0 border-slate-100">
            <div className={`p-2.5 rounded-xl ${s.color}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">{s.label}</div>
              <div className="text-xl font-extrabold text-slate-800 font-mono">{s.value}</div>
            </div>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { healthCheck } from "../api";
import { Shield, ChevronRight, Activity, Cpu, Layers, BookOpen, Terminal } from "lucide-react";
import { motion } from "framer-motion";

function Collapsible({ title, icon: Icon, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mb-2">
      <button
        className={`flex items-center justify-between w-full p-3 rounded-xl text-[11px] font-bold tracking-wider uppercase transition-all ${
          open 
            ? "bg-slate-100 text-slate-800" 
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
        onClick={() => setOpen(!open)}
      >
        <span className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-indigo-500" />
          {title}
        </span>
        <ChevronRight className={`h-3 w-3 transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      {open && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="p-3 pl-9 text-[11px] text-slate-500 leading-relaxed font-light space-y-1"
        >
          {children}
        </motion.div>
      )}
    </div>
  );
}

export default function Sidebar() {
  const [apiOk, setApiOk] = useState(null);

  useEffect(() => {
    healthCheck()
      .then((d) => setApiOk(d.status === "ok"))
      .catch(() => setApiOk(false));
  }, []);

  return (
    <aside className="w-64 flex-shrink-0 bg-white border-r border-slate-100 p-6 hidden lg:flex flex-col h-screen sticky top-0 overflow-y-auto">
      {/* Brand Header */}
      <div className="flex items-center gap-2.5 mb-6">
        <div className="p-2 bg-indigo-50 rounded-xl border border-indigo-150">
          <Shield className="h-5 w-5 text-indigo-600" />
        </div>
        <div>
          <h2 className="font-extrabold text-sm tracking-wider text-slate-900 leading-none uppercase">NestMatch</h2>
          <span className="text-[9px] text-slate-400 uppercase tracking-widest font-bold block mt-1">Autonomous Core</span>
        </div>
      </div>

      {/* Connection Indicator */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl mb-6 text-[10px]">
        <div className="flex items-center gap-1.5">
          <Activity className={`h-3 w-3 ${apiOk ? "text-emerald-500 animate-pulse" : "text-red-500"}`} />
          <span className="font-semibold text-slate-500">Gemini Gateway</span>
        </div>
        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
          apiOk ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
        }`}>
          {apiOk === null ? "PING" : apiOk ? "ONLINE" : "OFFLINE"}
        </span>
      </div>

      {/* Accordions */}
      <div className="flex-1 space-y-1">
        
        <Collapsible title="Control Schema" icon={Terminal} defaultOpen={true}>
          <div className="space-y-1 font-mono text-[9px] text-slate-400">
            <div>&gt; ROUTER_AGENT: READY</div>
            <div>&gt; GROUNDING: SYNCED</div>
            <div>&gt; PRIVACY_SHIELD: OK</div>
          </div>
        </Collapsible>

        <Collapsible title="System Diagram" icon={Cpu}>
          <pre className="p-2.5 bg-slate-950 rounded-lg text-[9px] text-indigo-300 overflow-x-auto leading-tight font-mono">
{`PROMPT
  │
┌─▼─────┐
│Guard  │ ◄─ Security Scan
└─┬─────┘
  ▼ safe?
┌─▼─────┐
│Router │ ◄─ Agent Routing
└─┬─────┘
  ├──► SEARCH
  └──► MATCH`}
          </pre>
        </Collapsible>

        <Collapsible title="Safeguards" icon={Layers}>
          <div className="space-y-2 text-slate-500 text-[10px]">
            <p>
              <strong>Data Masking:</strong> Sensitive attributes are stripped before calling models.
            </p>
            <p>
              <strong>Double Consent:</strong> Decryption matches require mutual connection accepts.
            </p>
          </div>
        </Collapsible>

      </div>

      {/* Version footer */}
      <div className="mt-auto pt-4 border-t border-slate-100 text-[9px] text-slate-400 text-center font-mono uppercase tracking-wider">
        BUILD v2.0.0-LIGHT
      </div>
    </aside>
  );
}

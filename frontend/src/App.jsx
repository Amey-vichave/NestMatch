import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Hero from "./components/Hero";
import SearchTab from "./components/SearchTab";
import MatchTab from "./components/MatchTab";
import Dashboard from "./components/Dashboard";
import FloatingChatbot from "./components/FloatingChatbot";
import { Compass, Users, LayoutDashboard, Sparkles } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [currentSeekerId, setCurrentSeekerId] = useState("SKR001");
  const [updateTrigger, setUpdateTrigger] = useState(0);

  // Search synchronization state from chatbot
  const [chatbotSearchResults, setChatbotSearchResults] = useState(null);
  const [chatbotSearchResponse, setChatbotSearchResponse] = useState("");
  const [dashboardTriggeredSearch, setDashboardTriggeredSearch] = useState("");

  const triggerUpdate = () => {
    setUpdateTrigger(prev => prev + 1);
  };

  const handleUpdateListingsFromChatbot = (listings, response) => {
    setChatbotSearchResults(listings);
    setChatbotSearchResponse(response);
    setActiveTab("search");
  };

  const handleTriggerSearchFromDashboard = (query) => {
    setDashboardTriggeredSearch(query);
    setActiveTab("search");
  };

  return (
    <div className="flex min-h-screen bg-[#f8f9fa] app-container">
      {/* Sidebar navigation */}
      <Sidebar />

      {/* Main console layout */}
      <div className="flex-1 flex flex-col p-6 max-w-7xl mx-auto w-full lg:px-8">
        
        {/* Navigation tabs header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            <span className="text-xs font-bold tracking-widest text-slate-800 uppercase font-mono">NestMatch Concierge</span>
          </div>

          <nav className="flex gap-1.5">
            {[
              { id: "home", label: "Home", icon: Sparkles },
              { id: "search", label: "Search flats", icon: Compass },
              { id: "match", label: "Match seekers", icon: Users },
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id !== "search") {
                      setChatbotSearchResults(null);
                      setDashboardTriggeredSearch("");
                    }
                  }}
                  className={`glow-nav-btn ${isActive ? "active" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Dynamic Display Panel */}
        <div className="flex-1">
          {activeTab === "home" && (
            <div className="space-y-12">
              <Hero />
              {/* Quick start banner */}
              <div className="p-8 bg-white border border-slate-100 rounded-3xl text-center space-y-4 max-w-3xl mx-auto shadow-[0_10px_35px_rgba(0,0,0,0.03)]">
                <h2 className="text-xl font-extrabold text-slate-900">Get started with your search:</h2>
                <p className="text-xs text-slate-500 font-light max-w-xl mx-auto leading-relaxed">
                  Toggle the search panel to discover live properties grounded via Gemini search, or navigate matches to securely find compatible co-seekers.
                </p>
                <div className="flex justify-center gap-4 pt-2">
                  <button 
                    onClick={() => setActiveTab("search")}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs tracking-wider uppercase rounded-xl transition-all shadow-sm active:scale-95"
                  >
                    Start Searching
                  </button>
                  <button 
                    onClick={() => setActiveTab("match")}
                    className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs tracking-wider uppercase border border-slate-200 rounded-xl transition-all active:scale-95"
                  >
                    Find seekers
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "search" && (
            <SearchTab 
              currentSeekerId={currentSeekerId} 
              forceQuery={dashboardTriggeredSearch}
              onUpdateTrigger={triggerUpdate}
            />
          )}

          {activeTab === "match" && (
            <MatchTab 
              currentSeekerId={currentSeekerId} 
              onSelectSeeker={setCurrentSeekerId}
              onUpdateTrigger={triggerUpdate}
            />
          )}

          {activeTab === "dashboard" && (
            <Dashboard 
              currentSeekerId={currentSeekerId} 
              onTriggerSearch={handleTriggerSearchFromDashboard}
              key={updateTrigger}
            />
          )}
        </div>

        {/* Floating Chatbot Concierge */}
        <FloatingChatbot 
          currentSeekerId={currentSeekerId} 
          onUpdateListings={handleUpdateListingsFromChatbot}
        />
      </div>
    </div>
  );
}

import { Terminal, Settings, Bell, Activity, Mic, Search } from "lucide-react";

export function Header() {
  return (
    <header className="premium-header">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center">
              <Terminal className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                NexusOps
              </h1>
              <p className="text-xs text-indigo-200">
                Voice AI Platform
              </p>
            </div>
          </div>

          {/* Center - Search (Optional) */}
          <div className="hidden lg:flex flex-1 max-w-md mx-8">
            <div className="w-full relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-300" />
              <input
                type="text"
                placeholder="Search commands, workflows..."
                className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-white/30 focus:bg-white/15 transition-all"
              />
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-indigo-300 bg-white/10 px-1.5 py-0.5 rounded">
                /
              </kbd>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-2">
            {/* Status Indicator */}
            <div className="premium-header-glass flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span className="text-sm text-white font-medium">42</span>
                <span className="text-xs text-indigo-200">Active</span>
              </div>
              <div className="w-px h-4 bg-white/20" />
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-indigo-200">Online</span>
              </div>
            </div>

            {/* Voice Button */}
            <button
              className="premium-header-glass flex items-center gap-2 hover:bg-white/15 transition-colors"
              title="Voice Command"
            >
              <Mic className="w-4 h-4 text-white" />
              <span className="text-sm text-white font-medium hidden sm:inline">Voice</span>
            </button>

            {/* Notifications */}
            <button
              className="relative p-2.5 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 transition-all"
              title="Notifications"
            >
              <Bell className="w-4 h-4 text-white" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-400 rounded-full" />
            </button>

            {/* Settings */}
            <button
              className="p-2.5 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 transition-all group"
              title="Settings"
            >
              <Settings className="w-4 h-4 text-white group-hover:rotate-90 transition-transform duration-300" />
            </button>

            {/* User Avatar */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-sm font-semibold ml-1">
              RM
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

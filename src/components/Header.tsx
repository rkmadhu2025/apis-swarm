import { Terminal, Settings, Bell, Cpu, Mic } from "lucide-react";

export function Header() {
  return (
    <header className="gradient-header text-white py-6 px-6 sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          {/* Logo Section */}
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20">
              <Terminal className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                NexusOps AI
              </h1>
              <p className="text-blue-100 text-sm flex items-center gap-2">
                <Mic className="w-3 h-3" />
                Voice-Powered DevOps Platform
              </p>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-3">
            {/* Agent Status */}
            <div className="hidden md:flex items-center gap-4 px-4 py-2 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Cpu className="w-4 h-4 text-blue-200" />
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                </div>
                <span className="text-sm text-blue-100">
                  <span className="text-white font-semibold">42</span> Agents
                </span>
              </div>
              <div className="w-px h-4 bg-white/30" />
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-400" />
                <span className="text-sm text-blue-100">All Systems Online</span>
              </div>
            </div>

            {/* Notifications */}
            <button
              className="relative p-2.5 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all duration-300"
              aria-label="View notifications"
              title="View notifications"
            >
              <Bell className="w-5 h-5 text-white" />
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-orange-400 rounded-full" aria-hidden="true">
                <span className="absolute inset-0 bg-orange-400 rounded-full animate-ping opacity-75" />
              </span>
            </button>

            {/* Settings */}
            <button
              className="p-2.5 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all duration-300 group"
              aria-label="Application settings"
              title="Application settings"
            >
              <Settings className="w-5 h-5 text-white group-hover:rotate-90 duration-500" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

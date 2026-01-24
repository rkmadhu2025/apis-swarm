import { useState } from "react";
import {
  Mic,
  MessageSquare,
  Activity,
  Zap,
  Shield,
  Database,
  GitBranch,
  Cloud,
  ArrowRight,
  Play,
  Workflow,
  Server,
  BarChart3,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { motion } from "framer-motion";
import { Header } from "@/components/Header";
import { DevOpsChatbot } from "@/components/DevOpsChatbot";
import { HealthDashboard } from "@/components/HealthDashboard";
import { VAPICompleteDemo } from "@/components/VAPICompleteDemo";
import { N8nWorkflowPanel } from "@/components/N8nWorkflowPanel";
import { ActivityLogPanel } from "@/components/ActivityLogPanel";
import { PageTransition, ScrollReveal } from "@/components/animations";

const STATS = [
  { label: "Active Agents", value: "42", change: "+12%", icon: Activity },
  { label: "Workflows", value: "156", change: "+8%", icon: Workflow },
  { label: "Uptime", value: "99.9%", change: "Stable", icon: CheckCircle2 },
  { label: "Avg Response", value: "1.2s", change: "-15%", icon: Clock },
];

const CAPABILITIES = [
  {
    icon: Cloud,
    title: "Multi-Cloud",
    description: "AWS, Azure, GCP unified management",
    color: "from-blue-500 to-cyan-500",
  },
  {
    icon: GitBranch,
    title: "CI/CD",
    description: "Automated pipelines & deployments",
    color: "from-violet-500 to-purple-500",
  },
  {
    icon: Shield,
    title: "Security",
    description: "Real-time threat monitoring",
    color: "from-rose-500 to-pink-500",
  },
  {
    icon: Database,
    title: "Data Ops",
    description: "Database & storage orchestration",
    color: "from-emerald-500 to-teal-500",
  },
];

export default function Index() {
  const [activeTab, setActiveTab] = useState<"voice" | "chat">("voice");

  return (
    <PageTransition>
      <div className="min-h-screen bg-[#f8fafc]">
        <Header />

        <main className="max-w-7xl mx-auto px-6 py-8">
          {/* Hero Section */}
          <section className="mb-12">
            <div className="elevated-card overflow-hidden">
              <div className="grid lg:grid-cols-2">
                {/* Left - Content */}
                <div className="p-10 lg:p-12 flex flex-col justify-center">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    <span className="badge-info mb-4">
                      <Zap className="w-3 h-3" />
                      AI-Powered Platform
                    </span>

                    <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4 leading-tight">
                      Voice-Enabled
                      <br />
                      <span className="gradient-text">Infrastructure</span>
                    </h1>

                    <p className="text-lg text-gray-600 mb-8 max-w-md">
                      Talk to your infrastructure. Execute commands, monitor systems,
                      and manage deployments with natural voice.
                    </p>

                    <div className="flex flex-wrap gap-3">
                      <button className="btn-primary">
                        <Mic className="w-4 h-4" />
                        Start Voice Session
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button className="btn-secondary">
                        <Play className="w-4 h-4" />
                        Watch Demo
                      </button>
                    </div>
                  </motion.div>
                </div>

                {/* Right - Stats Grid */}
                <div className="bg-gradient-to-br from-indigo-50 to-violet-50 p-10 lg:p-12 border-l border-gray-100">
                  <div className="grid grid-cols-2 gap-4">
                    {STATS.map((stat, i) => (
                      <motion.div
                        key={stat.label}
                        className="bg-white rounded-2xl p-5 shadow-sm"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: i * 0.1 }}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <stat.icon className="w-5 h-5 text-indigo-500" />
                          <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                            {stat.change}
                          </span>
                        </div>
                        <div className="stat-value">{stat.value}</div>
                        <div className="stat-label">{stat.label}</div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main Interface Tabs */}
          <section className="mb-12">
            <div className="section-header">
              <div className="section-icon">
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <h2 className="section-title">AI Assistant</h2>
                <p className="section-subtitle">Voice and chat interface for infrastructure control</p>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 mb-6">
              <button
                onClick={() => setActiveTab("voice")}
                className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeTab === "voice"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                    : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Mic className="w-4 h-4" />
                  Voice Assistant
                </span>
              </button>
              <button
                onClick={() => setActiveTab("chat")}
                className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeTab === "chat"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                    : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                }`}
              >
                <span className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Chat Interface
                </span>
              </button>
            </div>

            {/* Tab Content */}
            <div className="premium-card">
              <div className="p-6">
                {activeTab === "voice" ? <VAPICompleteDemo /> : <DevOpsChatbot />}
              </div>
            </div>
          </section>

          {/* Operations Grid */}
          <div className="grid lg:grid-cols-3 gap-6 mb-12">
            {/* Health Dashboard */}
            <ScrollReveal animation="slideUp" className="lg:col-span-2">
              <div className="premium-card h-full">
                <div className="premium-card-header">
                  <div className="flex items-center gap-3">
                    <div className="section-icon-emerald w-10 h-10">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">System Health</h3>
                      <p className="text-sm text-gray-500">Real-time infrastructure status</p>
                    </div>
                  </div>
                </div>
                <div className="premium-card-body">
                  <HealthDashboard />
                </div>
              </div>
            </ScrollReveal>

            {/* Activity Log */}
            <ScrollReveal animation="slideUp" delay={0.1}>
              <div className="premium-card h-full">
                <div className="premium-card-header">
                  <div className="flex items-center gap-3">
                    <div className="section-icon-violet w-10 h-10">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Activity</h3>
                      <p className="text-sm text-gray-500">Recent operations</p>
                    </div>
                  </div>
                </div>
                <div className="premium-card-body h-[350px] overflow-hidden">
                  <ActivityLogPanel />
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* Workflows Section */}
          <ScrollReveal animation="slideUp">
            <section className="mb-12">
              <div className="section-header">
                <div className="section-icon-amber">
                  <Workflow className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="section-title">Workflow Automation</h2>
                  <p className="section-subtitle">n8n powered automation pipelines</p>
                </div>
              </div>

              <div className="premium-card">
                <div className="p-6">
                  <N8nWorkflowPanel />
                </div>
              </div>
            </section>
          </ScrollReveal>

          {/* Capabilities */}
          <ScrollReveal animation="slideUp">
            <section className="mb-12">
              <div className="section-header">
                <div className="section-icon">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="section-title">Platform Capabilities</h2>
                  <p className="section-subtitle">Integrated with 100+ DevOps tools</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {CAPABILITIES.map((cap, i) => (
                  <motion.div
                    key={cap.title}
                    className="premium-card p-6 group cursor-pointer"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.1 }}
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${cap.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
                    >
                      <cap.icon className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">{cap.title}</h3>
                    <p className="text-sm text-gray-500">{cap.description}</p>
                  </motion.div>
                ))}
              </div>
            </section>
          </ScrollReveal>

          {/* Tech Stack Footer */}
          <section className="mb-8">
            <div className="tech-footer">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
                <div className="tech-item">
                  <div className="tech-item-label">Voice AI</div>
                  <div className="tech-item-value">Whisper + ElevenLabs</div>
                </div>
                <div className="tech-item">
                  <div className="tech-item-label">Orchestration</div>
                  <div className="tech-item-value">n8n Self-Hosted</div>
                </div>
                <div className="tech-item">
                  <div className="tech-item-label">LLM</div>
                  <div className="tech-item-value">Ollama / OpenAI</div>
                </div>
                <div className="tech-item">
                  <div className="tech-item-label">Realtime</div>
                  <div className="tech-item-value">LiveKit WebRTC</div>
                </div>
                <div className="tech-item">
                  <div className="tech-item-label">Infrastructure</div>
                  <div className="tech-item-value">Kubernetes</div>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-sm text-gray-500">
                <span className="font-semibold text-gray-700">NexusOps</span> — Enterprise Voice AI Platform
              </div>
              <div className="flex items-center gap-6 text-sm text-gray-500">
                <span>Documentation</span>
                <span>API Reference</span>
                <span>Support</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
}

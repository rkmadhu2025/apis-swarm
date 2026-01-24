import { useState } from "react";
import {
  Cloud,
  Container,
  GitBranch,
  Activity,
  Workflow,
  Zap,
  Bot,
  Video,
  Server,
  ArrowRight,
  Mic,
  Loader2,
  MessageSquare,
  History,
  Database,
  Shield
} from "lucide-react";
import { motion } from "framer-motion";
import { Header } from "@/components/Header";
import { VoiceChat } from "@/components/VoiceChat";
import { CapabilityCard } from "@/components/CapabilityCard";
import { IncidentPanel } from "@/components/IncidentPanel";
import { SystemMetrics } from "@/components/SystemMetrics";
import { ToolBadge } from "@/components/ToolBadge";
import { AlertAutomationFlow } from "@/components/AlertAutomationFlow";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { LiveKitRoom } from "@/components/LiveKitRoom";
import { N8nWorkflowPanel } from "@/components/N8nWorkflowPanel";
import { RAGKnowledgePanel } from "@/components/RAGKnowledgePanel";
import { SelfHostedConfigPanel } from "@/components/SelfHostedConfigPanel";
import { Hero3DScene } from "@/components/Hero3DScene";
import { DevOpsChatbot } from "@/components/DevOpsChatbot";
import { HealthDashboard } from "@/components/HealthDashboard";
import { ActivityLogPanel } from "@/components/ActivityLogPanel";
import { VAPICompleteDemo } from "@/components/VAPICompleteDemo";
import { PageTransition, ScrollReveal, StaggerContainer, StaggerItem } from "@/components/animations";
import {
  SystemMetricsSkeleton,
  IncidentPanelSkeleton,
  VoiceChatSkeleton,
  CapabilityCardGridSkeleton,
  LiveKitRoomSkeleton,
  N8nWorkflowPanelSkeleton,
  RAGKnowledgePanelSkeleton,
} from "@/components/skeletons";

const CAPABILITIES = [
  {
    icon: Cloud,
    title: "Cloud & Infrastructure",
    description: "Manage multi-cloud deployments and infrastructure as code",
    tools: ["AWS", "Azure", "Terraform", "VMware"],
    accentColor: "cyan" as const,
  },
  {
    icon: Container,
    title: "Containerisation",
    description: "Orchestrate containers and manage Kubernetes clusters",
    tools: ["Kubernetes", "Docker", "Helm", "Istio"],
    accentColor: "green" as const,
  },
  {
    icon: GitBranch,
    title: "CI/CD Pipelines",
    description: "Automate builds, tests, and deployments",
    tools: ["Jenkins", "ArgoCD", "GitHub Actions", "GitLab"],
    accentColor: "amber" as const,
  },
  {
    icon: Activity,
    title: "Monitoring & Observability",
    description: "Track metrics, logs, and distributed traces",
    tools: ["Prometheus", "Grafana", "PromQL", "Loki"],
    accentColor: "green" as const,
  },
];

const ACTIVE_TOOLS = [
  { name: "kubectl", status: "active" as const },
  { name: "terraform", status: "active" as const },
  { name: "livekit", status: "active" as const },
  { name: "n8n", status: "active" as const },
  { name: "prometheus", status: "active" as const },
  { name: "whisper", status: "available" as const },
];

const TECH_STACK = [
  { label: "Voice", value: "Whisper + ElevenLabs", color: "text-blue-400" },
  { label: "Orchestration", value: "n8n (self-hosted)", color: "text-orange-400" },
  { label: "Database", value: "Supabase", color: "text-green-400" },
  { label: "Frontend", value: "React + Vite", color: "text-purple-400" },
];

export default function Index() {
  const [showSkeletons, setShowSkeletons] = useState(false);

  return (
    <PageTransition>
      <div className="min-h-screen bg-gray-50">
        {/* Loading State Demo Toggle */}
        <motion.button
          onClick={() => setShowSkeletons(!showSkeletons)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2 bg-white shadow-lg border border-gray-200 rounded-full text-sm font-medium text-gray-600 hover:text-gray-900 hover:border-blue-300 transition-all"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Loader2 className={`w-4 h-4 ${showSkeletons ? "animate-spin text-blue-600" : ""}`} />
          {showSkeletons ? "Hide Skeletons" : "Preview Skeletons"}
        </motion.button>

        <Header />

        <main className="max-w-7xl mx-auto px-6 py-8">
          {/* Hero Section */}
          <section className="relative text-center mb-16 py-12">
            {/* Badge */}
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-full border border-blue-200 mb-8"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Bot className="w-4 h-4" />
              <span className="font-medium text-sm">AI-Powered DevOps Assistant</span>
              <ArrowRight className="w-3 h-3" />
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-gray-900"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            >
              Voice-Enabled{" "}
              <span className="gradient-text">Infrastructure</span>
              <br />
              Management Platform
            </motion.h1>

            {/* Subheadline */}
            <motion.p
              className="text-lg text-gray-600 max-w-2xl mx-auto mb-10"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
            >
              Talk to your infrastructure. Get instant insights, troubleshoot incidents,
              and manage DevOps tools with <span className="text-blue-600 font-semibold">natural voice commands</span>.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.7 }}
            >
              <button className="btn-gradient flex items-center gap-2">
                <Mic className="w-5 h-5" />
                Start Voice Session
                <ArrowRight className="w-4 h-4" />
              </button>
              <button className="px-6 py-3 font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:border-blue-400 hover:text-blue-600 transition-all">
                View Documentation
              </button>
            </motion.div>

            {/* Active Tools */}
            <StaggerContainer className="flex flex-wrap justify-center gap-3 max-w-2xl mx-auto" staggerDelay={0.08}>
              {ACTIVE_TOOLS.map((tool) => (
                <StaggerItem key={tool.name}>
                  <ToolBadge name={tool.name} status={tool.status} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          </section>

          {/* Section 1: Voice AI Assistant */}
          <ScrollReveal animation="slideUp" delay={0.1}>
            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <span className="section-badge-purple">1</span>
                Real-Time Voice Assistant
                <span className="ml-2 px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">NEW</span>
              </h2>
              <div className="voicelead-card p-8">
                <VAPICompleteDemo />
              </div>
            </section>
          </ScrollReveal>

          {/* Section 2: DevOps AI Chatbot */}
          <ScrollReveal animation="slideUp" delay={0.2}>
            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <span className="section-badge-blue">2</span>
                DevOps AI Chatbot
              </h2>
              <div className="voicelead-card p-8">
                <DevOpsChatbot />
              </div>
            </section>
          </ScrollReveal>

          {/* Section 3: Voice Chat + Incidents */}
          <div className="grid lg:grid-cols-3 gap-8 mb-12">
            <ScrollReveal animation="slideLeft" className="lg:col-span-2">
              <section>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <span className="section-badge-green">3</span>
                  Voice Command Interface
                </h2>
                <div className="voicelead-card p-6">
                  {showSkeletons ? <VoiceChatSkeleton /> : <VoiceChat />}
                </div>
              </section>
            </ScrollReveal>

            <div className="space-y-6">
              <ScrollReveal animation="slideRight" delay={0.1}>
                <section>
                  <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Video className="w-5 h-5 text-purple-500" />
                    Live Collaboration
                  </h3>
                  <div className="voicelead-card p-4">
                    {showSkeletons ? <LiveKitRoomSkeleton /> : <LiveKitRoom />}
                  </div>
                </section>
              </ScrollReveal>
              <ScrollReveal animation="slideRight" delay={0.2}>
                <section>
                  <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-red-500" />
                    Active Incidents
                  </h3>
                  <div className="voicelead-card p-4">
                    {showSkeletons ? <IncidentPanelSkeleton /> : <IncidentPanel />}
                  </div>
                </section>
              </ScrollReveal>
            </div>
          </div>

          {/* Section 4: Workflows + Knowledge */}
          <div className="grid lg:grid-cols-2 gap-8 mb-12">
            <ScrollReveal animation="slideUp" delay={0.1}>
              <section>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <span className="section-badge-orange">4</span>
                  n8n Workflow Automation
                </h2>
                <div className="voicelead-card p-6">
                  {showSkeletons ? <N8nWorkflowPanelSkeleton /> : <N8nWorkflowPanel />}
                </div>
              </section>
            </ScrollReveal>
            <ScrollReveal animation="slideUp" delay={0.2}>
              <section>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <span className="section-badge-blue">5</span>
                  RAG Knowledge Base
                </h2>
                <div className="voicelead-card p-6">
                  {showSkeletons ? <RAGKnowledgePanelSkeleton /> : <RAGKnowledgePanel />}
                </div>
              </section>
            </ScrollReveal>
          </div>

          {/* Section 5: Operations Center */}
          <div className="grid lg:grid-cols-2 gap-8 mb-12">
            <ScrollReveal animation="slideUp" delay={0.1}>
              <section>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <span className="section-badge-green">6</span>
                  Operational Health
                </h2>
                <div className="voicelead-card p-6">
                  <HealthDashboard />
                </div>
              </section>
            </ScrollReveal>

            <ScrollReveal animation="slideUp" delay={0.2}>
              <section>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <span className="section-badge-purple">7</span>
                  Audit Trail
                </h2>
                <div className="voicelead-card p-6 h-[400px]">
                  <ActivityLogPanel />
                </div>
              </section>
            </ScrollReveal>
          </div>

          {/* Section 6: System Metrics */}
          <ScrollReveal animation="blur" delay={0.1}>
            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <span className="section-badge-blue">8</span>
                System Metrics
              </h2>
              <div className="voicelead-card p-6">
                {showSkeletons ? <SystemMetricsSkeleton /> : <SystemMetrics />}
              </div>
            </section>
          </ScrollReveal>

          {/* Section 7: Capabilities */}
          <section className="mb-12">
            <ScrollReveal animation="slideUp">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <span className="section-badge-orange">9</span>
                Platform Capabilities
              </h2>
            </ScrollReveal>

            {showSkeletons ? (
              <CapabilityCardGridSkeleton count={4} />
            ) : (
              <StaggerContainer className="grid md:grid-cols-2 gap-6" staggerDelay={0.15}>
                {CAPABILITIES.map((cap) => (
                  <StaggerItem key={cap.title}>
                    <div className="voicelead-card p-6">
                      <CapabilityCard
                        icon={cap.icon}
                        title={cap.title}
                        description={cap.description}
                        tools={cap.tools}
                        accentColor={cap.accentColor}
                      />
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </section>

          {/* Tech Stack Summary */}
          <ScrollReveal animation="slideUp">
            <section className="mb-12">
              <div className="tech-stack-box">
                <h3 className="text-lg font-bold text-white text-center mb-6">Tech Stack Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {TECH_STACK.map((item) => (
                    <div key={item.label} className="text-center">
                      <p className="text-gray-400 text-sm">{item.label}</p>
                      <p className={`font-semibold ${item.color}`}>{item.value}</p>
                    </div>
                  ))}
                </div>
                <p className="text-center text-gray-500 text-sm mt-6">
                  Hosting: Kubernetes | Payments: Ready
                </p>
              </div>
            </section>
          </ScrollReveal>

          {/* Configuration Panels */}
          <div className="grid lg:grid-cols-2 gap-8 mb-12">
            <ScrollReveal animation="scale" delay={0.1}>
              <section>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <span className="section-badge-green">10</span>
                  Architecture
                </h2>
                <div className="voicelead-card p-6">
                  <ArchitectureDiagram />
                </div>
              </section>
            </ScrollReveal>
            <ScrollReveal animation="scale" delay={0.2}>
              <section>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <span className="section-badge-purple">11</span>
                  Configuration
                </h2>
                <div className="voicelead-card p-6">
                  <SelfHostedConfigPanel />
                </div>
              </section>
            </ScrollReveal>
          </div>
        </main>

        {/* Footer */}
        <footer className="text-center py-8 text-gray-500 border-t border-gray-200 bg-white">
          <p className="text-sm font-medium text-gray-700">NexusOps AI - Voice-Powered DevOps Platform</p>
          <p className="text-xs mt-2 text-gray-500">
            Built with LiveKit + n8n + Whisper + ElevenLabs
          </p>
        </footer>
      </div>
    </PageTransition>
  );
}

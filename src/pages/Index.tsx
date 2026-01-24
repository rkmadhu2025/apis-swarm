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
  History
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

const FEATURES = [
  { icon: Zap, label: "24/7 Availability", sublabel: "Always-on support", color: "primary" },
  { icon: Video, label: "LiveKit Voice Rooms", sublabel: "Real-time collaboration", color: "accent" },
  { icon: Server, label: "n8n Automation", sublabel: "Workflow triggers", color: "amber" },
  { icon: Activity, label: "Real-time Monitoring", sublabel: "Instant alerts", color: "primary" },
];

export default function Index() {
  const [showSkeletons, setShowSkeletons] = useState(false);
  
  return (
    <PageTransition>
      <div className="min-h-screen bg-background mesh-bg noise-overlay">
        {/* Animated gradient orbs */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 -left-32 w-96 h-96 bg-aurora-1/10 rounded-full blur-3xl animate-float" />
          <div className="absolute top-1/2 -right-32 w-80 h-80 bg-aurora-3/10 rounded-full blur-3xl float-delayed" />
          <div className="absolute bottom-1/4 left-1/3 w-64 h-64 bg-aurora-2/5 rounded-full blur-3xl animate-float" />
        </div>
        
        {/* Grid pattern overlay */}
        <div className="fixed inset-0 grid-pattern opacity-50 pointer-events-none" />
        
        {/* Loading State Demo Toggle */}
        <motion.button
          onClick={() => setShowSkeletons(!showSkeletons)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2 bg-muted/80 backdrop-blur-sm border border-border rounded-full text-sm font-medium text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Loader2 className={`w-4 h-4 ${showSkeletons ? "animate-spin text-primary" : ""}`} />
          {showSkeletons ? "Hide Skeletons" : "Preview Skeletons"}
        </motion.button>
        
        <Header />

        <main className="relative container mx-auto px-6 py-12">
          {/* Hero Section */}
          <section className="relative text-center mb-20 py-12 min-h-[600px] flex flex-col items-center justify-center">
            {/* 3D Scene Background */}
            <Hero3DScene />
            
            {/* Glowing badge */}
            <motion.div 
              className="inline-flex items-center gap-2 badge-glow mb-8"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Bot className="w-4 h-4" />
              <span className="font-medium">AI-Powered DevOps Assistant</span>
              <ArrowRight className="w-3 h-3" />
            </motion.div>
            
            {/* Main Headline with Serif Accent */}
            <motion.h1 
              className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6 tracking-tight"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            >
              <span className="block text-foreground">Voice-Enabled</span>
              <motion.span 
                className="block mt-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.5 }}
              >
                <span className="font-serif italic text-primary">Infrastructure</span>
                <span className="gradient-text ml-4">Management</span>
              </motion.span>
            </motion.h1>
            
            {/* Subheadline */}
            <motion.p 
              className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 text-balance leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
            >
              Talk to your infrastructure. Get instant insights, troubleshoot incidents, 
              and manage DevOps tools with <span className="text-primary font-medium">natural voice commands</span>.
            </motion.p>

            {/* CTA Button */}
            <motion.div 
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.7 }}
            >
              <motion.button 
                className="btn-magnetic group"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
              >
                <span className="flex items-center gap-2">
                  <Mic className="w-5 h-5" />
                  Start Voice Session
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </motion.button>
              <motion.button 
                className="px-6 py-3 font-medium text-muted-foreground hover:text-foreground border border-border hover:border-primary/30 rounded-xl transition-all duration-300 hover:bg-primary/5"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                View Documentation
              </motion.button>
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

          {/* Section Divider */}
          <ScrollReveal animation="fade">
            <div className="section-divider my-16" />
          </ScrollReveal>

          {/* Alert Automation Flow */}
          <ScrollReveal animation="slideUp" delay={0.1}>
            <section className="mb-16">
              <AlertAutomationFlow />
            </section>
          </ScrollReveal>

          {/* Main Content Grid */}
          <div className="grid lg:grid-cols-3 gap-8 mb-16">
            <ScrollReveal animation="slideLeft" className="lg:col-span-2">
              {showSkeletons ? <VoiceChatSkeleton /> : <VoiceChat />}
            </ScrollReveal>

            <div className="space-y-6">
              <ScrollReveal animation="slideRight" delay={0.1}>
                {showSkeletons ? <LiveKitRoomSkeleton /> : <LiveKitRoom />}
              </ScrollReveal>
              <ScrollReveal animation="slideRight" delay={0.2}>
                {showSkeletons ? <IncidentPanelSkeleton /> : <IncidentPanel />}
              </ScrollReveal>
            </div>
          </div>

          {/* n8n Workflows + RAG Knowledge */}
          <div className="grid lg:grid-cols-2 gap-8 mb-16">
            <ScrollReveal animation="slideUp" delay={0.1}>
              {showSkeletons ? <N8nWorkflowPanelSkeleton /> : <N8nWorkflowPanel />}
            </ScrollReveal>
            <ScrollReveal animation="slideUp" delay={0.2}>
              {showSkeletons ? <RAGKnowledgePanelSkeleton /> : <RAGKnowledgePanel />}
            </ScrollReveal>
          </div>

          {/* Voice AI Assistant (NEW!) */}
          <ScrollReveal animation="slideUp" delay={0.1}>
            <section className="mb-16">
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20">
                  <Mic className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-bold text-foreground">Real-Time Voice Assistant</h2>
                    <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                      <Zap className="w-3 h-3 text-emerald-400" />
                      <span className="text-xs font-medium text-emerald-400">NEW</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">Streaming VAD + STT + LLM + TTS pipeline (750-1600ms latency)</p>
                </div>
              </div>
              <VAPICompleteDemo />
            </section>
          </ScrollReveal>

          {/* DevOps AI Chatbot */}
          <ScrollReveal animation="slideUp" delay={0.2}>
            <section className="mb-16">
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 rounded-xl bg-gradient-to-br from-aurora-1/20 to-aurora-2/20 border border-aurora-1/20">
                  <MessageSquare className="w-5 h-5 text-aurora-1" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-foreground">DevOps AI Chatbot</h2>
                  <p className="text-sm text-muted-foreground">RAG-powered chatbot with 50+ tools knowledge</p>
                </div>
              </div>
              <DevOpsChatbot />
            </section>
          </ScrollReveal>

          {/* Architecture + Config */}
          <div className="grid lg:grid-cols-2 gap-8 mb-16">
            <ScrollReveal animation="scale" delay={0.1}>
              <ArchitectureDiagram />
            </ScrollReveal>
            <ScrollReveal animation="scale" delay={0.2}>
              <SelfHostedConfigPanel />
            </ScrollReveal>
          </div>

          {/* Operations Center: Health + Audit Trail */}
          <div className="grid lg:grid-cols-2 gap-8 mb-16">
            <ScrollReveal animation="slideUp" delay={0.1}>
              <div className="flex flex-col h-full">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20">
                    <Activity className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Operational Health</h2>
                    <p className="text-sm text-muted-foreground">Real-time status of critical infrastructure services</p>
                  </div>
                </div>
                <HealthDashboard />
              </div>
            </ScrollReveal>

            <ScrollReveal animation="slideUp" delay={0.2}>
              <div className="flex flex-col h-full">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500/20 to-blue-500/20 border border-indigo-500/20">
                    <History className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Audit Trail</h2>
                    <p className="text-sm text-muted-foreground">Compliance tracking and system activity logs</p>
                  </div>
                </div>
                <div className="flex-1">
                  <ActivityLogPanel />
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* System Metrics */}
          <ScrollReveal animation="blur" delay={0.1}>
            <div className="mb-16">
              {showSkeletons ? <SystemMetricsSkeleton /> : <SystemMetrics />}
            </div>
          </ScrollReveal>

          {/* Capabilities Section */}
          <section className="mb-16">
            <ScrollReveal animation="slideUp">
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-aurora-2/20 border border-primary/20">
                  <Workflow className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Capabilities</h2>
                  <p className="text-sm text-muted-foreground">Integrated with 100+ DevOps tools</p>
                </div>
              </div>
            </ScrollReveal>

            {showSkeletons ? (
              <CapabilityCardGridSkeleton count={4} />
            ) : (
              <StaggerContainer className="grid md:grid-cols-2 gap-6" staggerDelay={0.15}>
                {CAPABILITIES.map((cap) => (
                  <StaggerItem key={cap.title}>
                    <CapabilityCard
                      icon={cap.icon}
                      title={cap.title}
                      description={cap.description}
                      tools={cap.tools}
                      accentColor={cap.accentColor}
                    />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </section>

          {/* Features Bar */}
          <ScrollReveal animation="slideUp">
            <section className="premium-card p-8">
              <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8" staggerDelay={0.1}>
                {FEATURES.map((feature, i) => (
                  <StaggerItem key={i}>
                    <motion.div 
                      className="flex items-center gap-4 group cursor-pointer"
                      whileHover={{ x: 5 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <div className={`p-3 rounded-xl transition-all duration-300 group-hover:scale-110 ${
                        feature.color === "primary" ? "bg-primary/10 group-hover:bg-primary/20" :
                        feature.color === "accent" ? "bg-accent/10 group-hover:bg-accent/20" :
                        "bg-terminal-amber/10 group-hover:bg-terminal-amber/20"
                      }`}>
                        <feature.icon className={`w-5 h-5 ${
                          feature.color === "primary" ? "text-primary" :
                          feature.color === "accent" ? "text-accent" :
                          "text-terminal-amber"
                        }`} />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{feature.label}</p>
                        <p className="text-sm text-muted-foreground">{feature.sublabel}</p>
                      </div>
                    </motion.div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </section>
          </ScrollReveal>
        </main>

        {/* Footer */}
        <ScrollReveal animation="fade">
          <footer className="relative border-t border-border/50 py-12 mt-16">
            <div className="container mx-auto px-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <motion.div 
                  className="text-center md:text-left"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                >
                  <p className="font-medium text-foreground">NexusOps<span className="text-primary">.</span>AI — Intelligent Infrastructure Platform</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Version 2.0 • Built with <span className="text-primary">♥</span> for DevOps teams
                  </p>
                </motion.div>
                <motion.div 
                  className="flex items-center gap-3"
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  {["LiveKit", "n8n", "Prometheus", "Whisper", "LLM"].map((tech, i) => (
                    <motion.span 
                      key={tech} 
                      className="text-xs font-mono px-3 py-1.5 bg-muted/50 rounded-full text-muted-foreground border border-border/50 hover:border-primary/30 hover:text-primary transition-all cursor-default"
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.3 + i * 0.1 }}
                      whileHover={{ scale: 1.05, y: -2 }}
                    >
                      {tech}
                    </motion.span>
                  ))}
                </motion.div>
              </div>
            </div>
          </footer>
        </ScrollReveal>
      </div>
    </PageTransition>
  );
}

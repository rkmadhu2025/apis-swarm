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
  Mic
} from "lucide-react";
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

export default function Index() {
  return (
    <div className="min-h-screen bg-background mesh-bg noise-overlay">
      {/* Animated gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-aurora-1/10 rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/2 -right-32 w-80 h-80 bg-aurora-3/10 rounded-full blur-3xl float-delayed" />
        <div className="absolute bottom-1/4 left-1/3 w-64 h-64 bg-aurora-2/5 rounded-full blur-3xl animate-float" />
      </div>
      
      {/* Grid pattern overlay */}
      <div className="fixed inset-0 grid-pattern opacity-50 pointer-events-none" />
      
      <Header />

      <main className="relative container mx-auto px-6 py-12">
        {/* Hero Section - Completely Redesigned */}
        <section className="relative text-center mb-20 py-12 min-h-[600px] flex flex-col items-center justify-center">
          {/* 3D Scene Background */}
          <Hero3DScene />
          
          {/* Glowing badge */}
          <div className="inline-flex items-center gap-2 badge-glow mb-8 animate-float">
            <Bot className="w-4 h-4" />
            <span className="font-medium">AI-Powered DevOps Assistant</span>
            <ArrowRight className="w-3 h-3" />
          </div>
          
          {/* Main Headline with Serif Accent */}
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6 tracking-tight">
            <span className="block text-foreground">Voice-Enabled</span>
            <span className="block mt-2">
              <span className="font-serif italic text-primary">Infrastructure</span>
              <span className="gradient-text ml-4">Management</span>
            </span>
          </h1>
          
          {/* Subheadline */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 text-balance leading-relaxed">
            Talk to your infrastructure. Get instant insights, troubleshoot incidents, 
            and manage DevOps tools with <span className="text-primary font-medium">natural voice commands</span>.
          </p>

          {/* CTA Button */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <button className="btn-magnetic group">
              <span className="flex items-center gap-2">
                <Mic className="w-5 h-5" />
                Start Voice Session
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
            <button className="px-6 py-3 font-medium text-muted-foreground hover:text-foreground border border-border hover:border-primary/30 rounded-xl transition-all duration-300 hover:bg-primary/5">
              View Documentation
            </button>
          </div>

          {/* Active Tools - Redesigned */}
          <div className="flex flex-wrap justify-center gap-3 max-w-2xl mx-auto">
            {ACTIVE_TOOLS.map((tool, i) => (
              <div 
                key={tool.name} 
                className="group"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <ToolBadge name={tool.name} status={tool.status} />
              </div>
            ))}
          </div>
        </section>

        {/* Section Divider */}
        <div className="section-divider my-16" />

        {/* Alert Automation Flow */}
        <section className="mb-16">
          <AlertAutomationFlow />
        </section>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-8 mb-16">
          {/* Voice Chat - Main */}
          <div className="lg:col-span-2">
            <VoiceChat />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <LiveKitRoom />
            <IncidentPanel />
          </div>
        </div>

        {/* n8n Workflows + RAG Knowledge */}
        <div className="grid lg:grid-cols-2 gap-8 mb-16">
          <N8nWorkflowPanel />
          <RAGKnowledgePanel />
        </div>

        {/* Architecture + Config */}
        <div className="grid lg:grid-cols-2 gap-8 mb-16">
          <ArchitectureDiagram />
          <SelfHostedConfigPanel />
        </div>

        {/* System Metrics */}
        <div className="mb-16">
          <SystemMetrics />
        </div>

        {/* Capabilities Section - Redesigned */}
        <section className="mb-16">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-aurora-2/20 border border-primary/20">
              <Workflow className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground">Capabilities</h2>
              <p className="text-sm text-muted-foreground">Integrated with 100+ DevOps tools</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {CAPABILITIES.map((cap, i) => (
              <div key={cap.title} style={{ animationDelay: `${i * 100}ms` }}>
                <CapabilityCard
                  icon={cap.icon}
                  title={cap.title}
                  description={cap.description}
                  tools={cap.tools}
                  accentColor={cap.accentColor}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Features Bar - Redesigned */}
        <section className="premium-card p-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: Zap, label: "24/7 Availability", sublabel: "Always-on support", color: "primary" },
              { icon: Video, label: "LiveKit Voice Rooms", sublabel: "Real-time collaboration", color: "accent" },
              { icon: Server, label: "n8n Automation", sublabel: "Workflow triggers", color: "amber" },
              { icon: Activity, label: "Real-time Monitoring", sublabel: "Instant alerts", color: "primary" },
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-4 group">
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
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer - Redesigned */}
      <footer className="relative border-t border-border/50 py-12 mt-16">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <p className="font-medium text-foreground">LinkedEye-FinSpot Enterprise ITSM Platform</p>
              <p className="text-sm text-muted-foreground mt-1">
                Version 2.0 • Built with <span className="text-primary">♥</span> for DevOps teams
              </p>
            </div>
            <div className="flex items-center gap-3">
              {["LiveKit", "n8n", "Prometheus", "Whisper", "LLM"].map((tech) => (
                <span key={tech} className="text-xs font-mono px-3 py-1.5 bg-muted/50 rounded-full text-muted-foreground border border-border/50 hover:border-primary/30 hover:text-primary transition-all cursor-default">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
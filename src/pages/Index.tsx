import { 
  Cloud, 
  Container, 
  GitBranch, 
  Activity, 
  Workflow,
  Zap,
  Bot,
  Video,
  Server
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
    <div className="min-h-screen bg-background">
      {/* Grid background */}
      <div 
        className="fixed inset-0 opacity-[0.02]"
        style={{
          backgroundImage: "linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
      />
      
      <Header />

      <main className="relative container mx-auto px-4 py-8">
        {/* Hero Section */}
        <section className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/30 rounded-full mb-6">
            <Bot className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">AI-Powered DevOps Assistant</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="gradient-text">Voice-Enabled</span>
            <br />
            <span className="text-foreground">Infrastructure Management</span>
          </h1>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Talk to your infrastructure. Get instant insights, troubleshoot incidents, 
            and manage DevOps tools with natural voice commands.
          </p>

          {/* Active Tools */}
          <div className="flex flex-wrap justify-center gap-2 max-w-xl mx-auto">
            {ACTIVE_TOOLS.map((tool) => (
              <ToolBadge key={tool.name} name={tool.name} status={tool.status} />
            ))}
          </div>
        </section>

        {/* Alert Automation Flow */}
        <section className="mb-8">
          <AlertAutomationFlow />
        </section>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6 mb-12">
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
        <div className="grid lg:grid-cols-2 gap-6 mb-12">
          <N8nWorkflowPanel />
          <RAGKnowledgePanel />
        </div>

        {/* Architecture + Config */}
        <div className="grid lg:grid-cols-2 gap-6 mb-12">
          <ArchitectureDiagram />
          <SelfHostedConfigPanel />
        </div>

        {/* System Metrics */}
        <div className="mb-12">
          <SystemMetrics />
        </div>

        {/* Capabilities */}
        <section className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <Workflow className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-semibold">Capabilities</h2>
            <span className="text-xs font-mono px-2 py-1 bg-muted rounded text-muted-foreground">
              100+ Tools Supported
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {CAPABILITIES.map((cap) => (
              <CapabilityCard
                key={cap.title}
                icon={cap.icon}
                title={cap.title}
                description={cap.description}
                tools={cap.tools}
                accentColor={cap.accentColor}
              />
            ))}
          </div>
        </section>

        {/* Features Bar */}
        <section className="terminal-card p-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Zap className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-sm">24/7 Availability</p>
                <p className="text-xs text-muted-foreground">Always-on support</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent/10">
                <Video className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="font-medium text-sm">LiveKit Voice Rooms</p>
                <p className="text-xs text-muted-foreground">Real-time collaboration</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-terminal-amber/10">
                <Server className="w-5 h-5 text-terminal-amber" />
              </div>
              <div>
                <p className="font-medium text-sm">n8n Automation</p>
                <p className="text-xs text-muted-foreground">Workflow triggers</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Activity className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-sm">Real-time Monitoring</p>
                <p className="text-xs text-muted-foreground">Instant alerts</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 mt-12">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>LinkedEye-FinSpot Enterprise ITSM Platform v2.0</p>
          <p className="text-xs mt-1 font-mono">LiveKit • n8n • Prometheus • Whisper + LLM</p>
        </div>
      </footer>
    </div>
  );
}

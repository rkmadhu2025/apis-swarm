import { useState } from "react";
import { 
  Book, 
  Search, 
  ChevronRight,
  FileText,
  Code,
  AlertTriangle,
  Settings,
  Server,
  Network
} from "lucide-react";
import { searchKnowledgeBase, LINKEDEYE_KNOWLEDGE_BASE, type KnowledgeChunk } from "@/lib/knowledgeBase";
import { cn } from "@/lib/utils";

const categoryIcons: Record<string, React.ReactNode> = {
  "Architecture": <Server className="w-4 h-4" />,
  "Windows Monitoring": <Settings className="w-4 h-4" />,
  "Network Monitoring": <Network className="w-4 h-4" />,
  "Configuration": <FileText className="w-4 h-4" />,
  "Operations": <AlertTriangle className="w-4 h-4" />,
  "Best Practices": <Book className="w-4 h-4" />,
  "Kubernetes": <Code className="w-4 h-4" />,
  "Docker": <Code className="w-4 h-4" />,
};

interface KnowledgeCardProps {
  chunk: KnowledgeChunk;
}

function KnowledgeCard({ chunk }: KnowledgeCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-border rounded-lg bg-muted/30">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-3 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            {categoryIcons[chunk.category] || <FileText className="w-4 h-4" />}
          </div>
          <div>
            <p className="font-medium text-sm">{chunk.title}</p>
            <p className="text-xs text-muted-foreground">{chunk.category}</p>
          </div>
        </div>
        <ChevronRight className={cn(
          "w-4 h-4 text-muted-foreground transition-transform",
          expanded && "rotate-90"
        )} />
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-3">
          <div className="bg-background rounded p-3 text-sm whitespace-pre-wrap font-mono text-xs leading-relaxed">
            {chunk.content}
          </div>
          
          {chunk.promql && (
            <div className="bg-primary/5 border border-primary/20 rounded p-2">
              <p className="text-xs font-medium text-primary mb-1">PromQL:</p>
              <code className="text-xs font-mono text-foreground break-all">
                {chunk.promql}
              </code>
            </div>
          )}

          <div className="flex flex-wrap gap-1">
            {chunk.keywords.map(kw => (
              <span 
                key={kw} 
                className="px-2 py-0.5 bg-muted rounded text-xs text-muted-foreground"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function RAGKnowledgePanel() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = ["all", ...new Set(LINKEDEYE_KNOWLEDGE_BASE.map(c => c.category))];
  
  const searchResults = searchQuery.trim() 
    ? searchKnowledgeBase(searchQuery)
    : LINKEDEYE_KNOWLEDGE_BASE;

  const filteredResults = selectedCategory === "all"
    ? searchResults
    : searchResults.filter(c => c.category === selectedCategory);

  return (
    <div className="terminal-card">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Book className="w-4 h-4 text-accent" />
          <span className="font-medium text-sm">LinkedEye Knowledge Base</span>
          <span className="text-xs font-mono px-2 py-0.5 bg-muted rounded text-muted-foreground">
            RAG
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {LINKEDEYE_KNOWLEDGE_BASE.length} documents
        </span>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search knowledge base..."
            className="w-full pl-10 pr-4 py-2 bg-muted border border-border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="p-3 border-b border-border flex gap-2 overflow-x-auto">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              "px-3 py-1 rounded text-xs font-medium capitalize transition-colors whitespace-nowrap",
              selectedCategory === cat
                ? "bg-accent/20 text-accent"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results */}
      <div className="p-3 space-y-2 max-h-[400px] overflow-y-auto">
        {filteredResults.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No results found</p>
          </div>
        ) : (
          filteredResults.map(chunk => (
            <KnowledgeCard key={chunk.id} chunk={chunk} />
          ))
        )}
      </div>
    </div>
  );
}

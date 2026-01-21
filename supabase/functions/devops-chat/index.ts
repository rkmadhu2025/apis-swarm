import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

interface Tool {
  tool_name: string;
  category: string;
  sub_category: string | null;
  vendor: string | null;
  hosting: string | null;
  official_url: string | null;
  description: string | null;
  tech_type: string | null;
}

// Search for relevant tools using full-text search with optional category filter
async function searchTools(supabase: any, query: string, category?: string): Promise<Tool[]> {
  // Build search query - split into terms for flexible matching
  const searchTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  
  // Start building the query
  let dbQuery = supabase.from("devops_tools").select("*");
  
  // Apply category filter if provided
  if (category) {
    dbQuery = dbQuery.eq("category", category);
  }
  
  if (searchTerms.length === 0) {
    // Return tools (filtered by category if set)
    const { data } = await dbQuery.limit(15);
    return data || [];
  }

  // Use full-text search with plainto_tsquery for natural language
  const { data, error } = await dbQuery
    .or(
      searchTerms.map(term => 
        `tool_name.ilike.%${term}%,category.ilike.%${term}%,sub_category.ilike.%${term}%,description.ilike.%${term}%,vendor.ilike.%${term}%`
      ).join(",")
    )
    .limit(15);

  if (error) {
    console.error("Search error:", error);
    return [];
  }

  return data || [];
}

// Format tools into context for the LLM
function formatToolsContext(tools: Tool[]): string {
  if (tools.length === 0) {
    return "No specific tools found matching the query.";
  }

  return tools.map(tool => 
    `**${tool.tool_name}** (${tool.category}/${tool.sub_category || "General"})
- Vendor: ${tool.vendor || "Unknown"}
- Hosting: ${tool.hosting || "Unknown"}
- Type: ${tool.tech_type || "Unknown"}
- Description: ${tool.description || "No description"}
- Docs: ${tool.official_url || "N/A"}`
  ).join("\n\n");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, sessionId, category } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get the latest user message for RAG search
    const latestUserMessage = messages.filter((m: Message) => m.role === "user").pop();
    const searchQuery = latestUserMessage?.content || "";

    // RAG: Search for relevant tools with optional category filter
    console.log("Searching for tools matching:", searchQuery, "category:", category || "all");
    const relevantTools = await searchTools(supabase, searchQuery, category);
    console.log(`Found ${relevantTools.length} relevant tools`);

    const toolsContext = formatToolsContext(relevantTools);

    // Build system prompt with RAG context
    const systemPrompt = `You are an expert DevOps and Cloud Infrastructure assistant. You have deep knowledge of various tools, platforms, and best practices in the DevOps ecosystem.

## Your Knowledge Base
You have access to detailed information about the following tools and technologies:

${toolsContext}

## Instructions
1. Answer questions about DevOps tools, cloud platforms, CI/CD, containers, orchestration, monitoring, and related topics.
2. When discussing a tool, provide practical insights including:
   - What it's used for and key features
   - Common use cases and best practices
   - How it compares to alternatives
   - Integration tips with other tools
3. Always reference the official documentation URLs when available.
4. If asked about tools not in your knowledge base, provide general guidance but note that specific documentation links may not be available.
5. Be concise but thorough. Use markdown formatting for readability.
6. When comparing tools, create helpful comparison tables.

Remember: You're helping engineers make informed decisions about their tech stack.`;

    // Save user message to database
    if (sessionId && latestUserMessage) {
      await supabase.from("chat_messages").insert({
        session_id: sessionId,
        role: "user",
        content: latestUserMessage.content,
      });
    }

    // Call Lovable AI Gateway with streaming
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "API credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Error in devops-chat:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

-- Create table for DevOps tools knowledge base
CREATE TABLE public.devops_tools (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tool_name TEXT NOT NULL,
  category TEXT NOT NULL,
  sub_category TEXT,
  vendor TEXT,
  hosting TEXT,
  official_url TEXT,
  description TEXT,
  tech_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS (public read access for RAG queries)
ALTER TABLE public.devops_tools ENABLE ROW LEVEL SECURITY;

-- Allow public read access for chatbot queries
CREATE POLICY "Anyone can read tools" 
ON public.devops_tools 
FOR SELECT 
USING (true);

-- Create full-text search index for RAG retrieval
CREATE INDEX idx_devops_tools_search ON public.devops_tools 
USING GIN (to_tsvector('english', 
  COALESCE(tool_name, '') || ' ' || 
  COALESCE(category, '') || ' ' || 
  COALESCE(sub_category, '') || ' ' || 
  COALESCE(description, '') || ' ' ||
  COALESCE(vendor, '')
));

-- Create chat messages table for conversation history
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Allow public access for demo (in production, tie to auth.uid())
CREATE POLICY "Anyone can read chat messages" 
ON public.chat_messages 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert chat messages" 
ON public.chat_messages 
FOR INSERT 
WITH CHECK (true);
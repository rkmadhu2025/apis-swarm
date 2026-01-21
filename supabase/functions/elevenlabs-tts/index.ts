import { Hono } from "https://deno.land/x/hono@v3.12.11/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const app = new Hono();

// CORS preflight
app.options("*", (c) => {
  return c.json({}, 200, corsHeaders);
});

app.post("/", async (c) => {
  try {
    const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
    
    const body = await c.req.json();
    const { action, text, voice_id, model_id, voice_settings } = body;
    
    // Test connection
    if (action === "test") {
      if (!apiKey) {
        return c.json({ error: "ElevenLabs API key not configured" }, 200, corsHeaders);
      }
      
      // Fetch user info to verify key
      const userResponse = await fetch("https://api.elevenlabs.io/v1/user", {
        headers: {
          "xi-api-key": apiKey
        }
      });
      
      if (!userResponse.ok) {
        return c.json({ error: "Invalid API key" }, 200, corsHeaders);
      }
      
      const userData = await userResponse.json();
      
      // Fetch available voices
      const voicesResponse = await fetch("https://api.elevenlabs.io/v1/voices", {
        headers: {
          "xi-api-key": apiKey
        }
      });
      
      let voices = [];
      if (voicesResponse.ok) {
        const voicesData = await voicesResponse.json();
        voices = voicesData.voices?.slice(0, 20).map((v: any) => ({
          voice_id: v.voice_id,
          name: v.name,
          category: v.category,
          labels: v.labels
        })) || [];
      }
      
      return c.json({
        connected: true,
        voices,
        charactersRemaining: userData.subscription?.character_count || 0
      }, 200, corsHeaders);
    }
    
    // Get available voices
    if (action === "voices") {
      if (!apiKey) {
        return c.json({ error: "ElevenLabs API key not configured" }, 200, corsHeaders);
      }
      
      const voicesResponse = await fetch("https://api.elevenlabs.io/v1/voices", {
        headers: {
          "xi-api-key": apiKey
        }
      });
      
      if (!voicesResponse.ok) {
        return c.json({ error: "Failed to fetch voices" }, 200, corsHeaders);
      }
      
      const voicesData = await voicesResponse.json();
      const voices = voicesData.voices?.map((v: any) => ({
        voice_id: v.voice_id,
        name: v.name,
        category: v.category,
        labels: v.labels
      })) || [];
      
      return c.json({ voices }, 200, corsHeaders);
    }
    
    // Synthesize speech
    if (action === "synthesize") {
      if (!apiKey) {
        return c.json({ error: "ElevenLabs API key not configured" }, 200, corsHeaders);
      }
      
      if (!text) {
        return c.json({ error: "Text is required" }, 400, corsHeaders);
      }
      
      const selectedVoiceId = voice_id || "21m00Tcm4TlvDq8ikWAM"; // Rachel
      const selectedModelId = model_id || "eleven_multilingual_v2";
      
      console.log(`Synthesizing: "${text.substring(0, 50)}..." with voice ${selectedVoiceId}`);
      
      const synthesisResponse = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}`,
        {
          method: "POST",
          headers: {
            "Accept": "audio/mpeg",
            "Content-Type": "application/json",
            "xi-api-key": apiKey
          },
          body: JSON.stringify({
            text,
            model_id: selectedModelId,
            voice_settings: voice_settings || {
              stability: 0.5,
              similarity_boost: 0.75,
              style: 0.0,
              use_speaker_boost: true
            }
          })
        }
      );
      
      if (!synthesisResponse.ok) {
        const errorText = await synthesisResponse.text();
        console.error("ElevenLabs synthesis error:", errorText);
        return c.json({ error: "Synthesis failed" }, 200, corsHeaders);
      }
      
      // Convert audio to base64
      const audioBuffer = await synthesisResponse.arrayBuffer();
      const base64Audio = btoa(
        String.fromCharCode(...new Uint8Array(audioBuffer))
      );
      
      console.log(`Synthesized ${audioBuffer.byteLength} bytes of audio`);
      
      return c.json({ audio: base64Audio }, 200, corsHeaders);
    }
    
    return c.json({ error: "Invalid action" }, 400, corsHeaders);
    
  } catch (error) {
    console.error("Edge function error:", error);
    return c.json({ 
      error: error instanceof Error ? error.message : "Internal error" 
    }, 500, corsHeaders);
  }
});

Deno.serve(app.fetch);

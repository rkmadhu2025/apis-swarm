# LLM Model Options Reference

Complete list of available models for each provider in SwarmGuard AI.

## 🔵 Google Gemini Models

| Model | Speed | Cost | Best For |
|-------|-------|------|----------|
| `gemini-1.5-flash` | ⚡⚡⚡ Fast | 💰💰💰 Cheap | **Default** - Fast responses, cost-effective |
| `gemini-1.5-pro` | ⚡⚡ Medium | 💰💰 Moderate | More capable, better reasoning |
| `gemini-pro` | ⚡⚡ Medium | 💰💰 Moderate | Legacy model, still supported |
| `gemini-1.0-pro` | ⚡⚡ Medium | 💰💰 Moderate | Older version |

**Recommended:** `gemini-1.5-flash` for best balance of speed and cost

---

## 🟢 OpenAI Models

| Model | Speed | Cost | Best For |
|-------|-------|------|----------|
| `gpt-4o-mini` | ⚡⚡⚡ Fast | 💰💰💰 Cheap | **Default** - Fast, cost-effective |
| `gpt-4o` | ⚡⚡ Medium | 💰💰 Moderate | More capable, better quality |
| `gpt-4-turbo` | ⚡⚡ Medium | 💰💰 Moderate | High quality responses |
| `gpt-4` | ⚡ Slow | 💰💰💰 Expensive | Maximum capability |
| `gpt-3.5-turbo` | ⚡⚡⚡ Fast | 💰💰💰 Very Cheap | Legacy, fastest option |

**Recommended:** `gpt-4o-mini` for best balance

---

## 🟣 Anthropic Claude Models

| Model | Speed | Cost | Best For |
|-------|-------|------|----------|
| `claude-3-5-sonnet-20241022` | ⚡⚡ Medium | 💰💰 Moderate | **Default** - Best balance |
| `claude-3-5-haiku-20241022` | ⚡⚡⚡ Fast | 💰💰💰 Cheap | Fastest, cheapest option |
| `claude-3-opus-20240229` | ⚡ Slow | 💰💰💰 Expensive | Most capable, best quality |
| `claude-3-sonnet-20240229` | ⚡⚡ Medium | 💰💰 Moderate | Previous generation |
| `claude-3-haiku-20240307` | ⚡⚡⚡ Fast | 💰💰💰 Cheap | Previous generation, fast |

**Recommended:** `claude-3-5-sonnet-20241022` for best balance

---

## Quick Configuration Examples

### Google Gemini (Fast & Cheap)
```bash
LLM_PROVIDER=google
GOOGLE_API_KEY=your_key_here
LLM_MODEL=gemini-1.5-flash
```

### OpenAI (Balanced)
```bash
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-your_key_here
LLM_MODEL=gpt-4o-mini
```

### Anthropic Claude (High Quality)
```bash
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-your_key_here
LLM_MODEL=claude-3-5-sonnet-20241022
```

### Anthropic Claude (Fast & Cheap)
```bash
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-your_key_here
LLM_MODEL=claude-3-5-haiku-20241022
```

---

## Cost Comparison (Approximate)

**Cheapest Options:**
1. `gemini-1.5-flash` (Google) - ~$0.075 per 1M tokens
2. `claude-3-5-haiku` (Anthropic) - ~$0.25 per 1M tokens
3. `gpt-4o-mini` (OpenAI) - ~$0.15 per 1M tokens

**Most Capable:**
1. `claude-3-opus` (Anthropic) - Best reasoning
2. `gpt-4o` (OpenAI) - Excellent quality
3. `gemini-1.5-pro` (Google) - Strong performance

**Best Balance (Recommended):**
- `gemini-1.5-flash` - Best value
- `gpt-4o-mini` - Good quality/price
- `claude-3-5-sonnet` - Excellent quality

---

## How to Change Models

1. Edit `.env` file
2. Update `LLM_MODEL` with your chosen model name
3. Restart the server:
   ```bash
   # Stop server
   pkill -f server_production
   
   # Start server
   python3 -m src.server_production
   ```

---

## Model Features

### For Scam Detection (Sentinel Agent)
- **Best:** `claude-3-5-sonnet` or `gpt-4o` (better reasoning)
- **Good:** `gemini-1.5-pro` or `gpt-4o-mini`
- **Fast:** `gemini-1.5-flash` or `claude-3-5-haiku`

### For Engagement (Chameleon Agent)
- **Best:** `claude-3-5-sonnet` (more natural responses)
- **Good:** `gpt-4o-mini` or `gemini-1.5-flash`
- **Fast:** `claude-3-5-haiku` or `gpt-3.5-turbo`

### For Data Extraction (Harvester Agent)
- **Best:** `gpt-4o` or `claude-3-5-sonnet` (better extraction)
- **Good:** `gemini-1.5-pro` or `gpt-4o-mini`
- **Fast:** `gemini-1.5-flash` (still very good)

---

## Current Configuration

Check your current settings:
```bash
grep "LLM_" .env
```

To see what model is active, check server logs:
```bash
tail -f /tmp/swarmguard_server.log | grep "LLM"
```

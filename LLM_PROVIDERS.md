# LLM Provider Configuration Guide

SwarmGuard AI now supports multiple LLM providers: **Google Gemini**, **OpenAI**, and **Anthropic Claude**.

## Quick Setup

### 1. Choose Your Provider

Edit your `.env` file and set `LLM_PROVIDER` to one of:
- `google` - Google Gemini (default)
- `openai` - OpenAI GPT models
- `anthropic` - Anthropic Claude models

### 2. Add Your API Key

Add the corresponding API key based on your provider choice:

**For Google Gemini:**
```bash
LLM_PROVIDER=google
GOOGLE_API_KEY=your_google_api_key_here
```

**For OpenAI:**
```bash
LLM_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key_here
```

**For Anthropic Claude:**
```bash
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

### 3. (Optional) Specify Model

You can optionally specify which model to use:

**Google Models:**
- `gemini-1.5-flash` (default, fast and cost-effective)
- `gemini-1.5-pro` (more capable)
- `gemini-pro` (legacy)

**OpenAI Models:**
- `gpt-4o-mini` (default, fast and cost-effective)
- `gpt-4o` (more capable)
- `gpt-4-turbo`
- `gpt-3.5-turbo`

**Anthropic Models:**
- `claude-3-5-sonnet-20241022` (default, recommended)
- `claude-3-5-haiku-20241022` (faster, cheaper)
- `claude-3-opus-20240229` (most capable)

Example:
```bash
LLM_MODEL=gpt-4o-mini  # For OpenAI
```

## Installation

Make sure you have the required packages installed:

```bash
pip install -r requirements.txt
```

This will install:
- `langchain-google-genai` (for Google)
- `langchain-openai` (for OpenAI)
- `langchain-anthropic` (for Anthropic)

## Example .env Configuration

### Using Google Gemini (Default)
```bash
LLM_PROVIDER=google
GOOGLE_API_KEY=your_google_api_key_here
LLM_MODEL=gemini-1.5-flash
WEBHOOK_SECRET=swarmguard_secret_123
```

### Using OpenAI
```bash
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-your_openai_api_key_here
LLM_MODEL=gpt-4o-mini
WEBHOOK_SECRET=swarmguard_secret_123
```

### Using Anthropic Claude
```bash
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-your_anthropic_api_key_here
LLM_MODEL=claude-3-5-sonnet-20241022
WEBHOOK_SECRET=swarmguard_secret_123
```

## Switching Providers

To switch providers:

1. Update `LLM_PROVIDER` in `.env`
2. Add the corresponding API key
3. (Optional) Update `LLM_MODEL` for the new provider
4. Restart the server

## Troubleshooting

### "API key not valid" Error
- Verify your API key is correct
- Ensure the API key matches the provider you selected
- Check that the API key has proper permissions/quota

### "Module not found" Error
- Run: `pip install -r requirements.txt`
- Ensure you have the correct langchain package for your provider

### "API key must be set" Error
- Check that you've set the correct API key for your selected provider
- Verify the `.env` file is in the project root
- Restart the server after updating `.env`

## Cost Considerations

- **Google Gemini**: Generally most cost-effective, especially `gemini-1.5-flash`
- **OpenAI**: `gpt-4o-mini` is cost-effective, `gpt-4o` is more expensive
- **Anthropic**: `claude-3-5-haiku` is fastest/cheapest, `claude-3-5-sonnet` is balanced

Choose based on your budget and performance requirements!

# How to Use SwarmGuard AI

Complete guide on how to run, test, and use SwarmGuard AI.

## 🚀 Quick Start

### 1. Start the Server

```bash
cd /Users/rajkumarmadhu/Pictures/rajkumar-dea
python3 -m src.server_production
```

Or run in background:
```bash
nohup python3 -m src.server_production > /tmp/swarmguard_server.log 2>&1 &
```

### 2. Check Server Status

```bash
# Health check
curl http://localhost:8000/health

# Should return:
# {"status":"healthy","service":"SwarmGuard AI","version":"1.0.0",...}
```

### 3. View Dashboard

Open in browser:
```
http://localhost:8000
```

---

## 📡 How to Send Scam Messages

### Basic Webhook Request

```bash
curl -X POST http://localhost:8000/webhook/scam \
  -H "Content-Type: application/json" \
  -H "X-API-Key: swarmguard_secret_123" \
  -d '{
    "message": "I am from FedEx. Your package is held. Pay ₹1000 to account 987654321."
  }'
```

### Response Format

```json
{
  "reply": "Agent's response message",
  "is_scam": true,
  "harvested": {
    "bank_accounts": [{"acc_no": "987654321", "ifsc": "HDFC001234"}],
    "upi_vpas": [],
    "phishing_links": [],
    "phone_numbers": []
  },
  "session_id": "uuid-here",
  "threat_level": "High",
  "scam_category": "Payment Scam"
}
```

---

## 🔄 How to Continue a Session

Use the `session_id` from a previous response:

```bash
curl -X POST http://localhost:8000/webhook/scam \
  -H "Content-Type: application/json" \
  -H "X-API-Key: swarmguard_secret_123" \
  -d '{
    "message": "How do I pay?",
    "session_id": "your-session-uuid-here"
  }'
```

---

## 📊 How to View Intelligence Reports

### Get All Sessions

```bash
curl http://localhost:8000/intelligence/report
```

### View in Browser

```
http://localhost:8000/intelligence/report
```

---

## ⚙️ How to Configure

### Change LLM Provider

Edit `.env` file:

**For OpenAI:**
```bash
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-your-key-here
LLM_MODEL=gpt-4o-mini
```

**For Anthropic Claude:**
```bash
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-your-key-here
LLM_MODEL=claude-3-5-sonnet-20241022
```

**For Google Gemini:**
```bash
LLM_PROVIDER=google
GOOGLE_API_KEY=your-key-here
LLM_MODEL=gemini-1.5-flash
```

### Restart Server After Changes

```bash
# Stop server
pkill -f server_production

# Start server
python3 -m src.server_production
```

---

## 🧪 How to Test

### Run Test Suite

```bash
python3 test_server.py
```

### Manual Testing

1. **Health Check:**
   ```bash
   curl http://localhost:8000/health
   ```

2. **Test Webhook:**
   ```bash
   curl -X POST http://localhost:8000/webhook/scam \
     -H "Content-Type: application/json" \
     -H "X-API-Key: swarmguard_secret_123" \
     -d '{"message": "Test message"}'
   ```

3. **Check Intelligence:**
   ```bash
   curl http://localhost:8000/intelligence/report
   ```

---

## 🔍 How to Monitor

### Check Server Logs

```bash
tail -f /tmp/swarmguard_server.log
```

### Check Server Process

```bash
ps aux | grep server_production
```

### Check Port

```bash
lsof -i :8000
```

---

## 🐛 How to Troubleshoot

### Server Not Starting?

1. Check for port conflicts:
   ```bash
   lsof -i :8000
   ```

2. Check Python version:
   ```bash
   python3 --version  # Should be 3.11+
   ```

3. Check dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### API Key Errors?

1. Verify API key in `.env` file
2. Test API key directly:
   ```bash
   python3 test_openai_key.py  # or test_anthropic_key.py
   ```

3. Check server logs for errors:
   ```bash
   tail -50 /tmp/swarmguard_server.log | grep -i error
   ```

### Requests Timing Out?

- LLM calls can take 30-90 seconds
- Increase timeout in request:
  ```bash
  curl --max-time 120 ...
  ```

- Or increase `LLM_TIMEOUT` in `.env`:
  ```bash
  LLM_TIMEOUT=60
  ```

---

## 📝 Common Use Cases

### 1. Process a Scam Message

```bash
curl -X POST http://localhost:8000/webhook/scam \
  -H "Content-Type: application/json" \
  -H "X-API-Key: swarmguard_secret_123" \
  -d '{
    "message": "Your account will be closed. Verify at: http://fake-bank.com"
  }'
```

### 2. Get All Harvested Data

```bash
curl http://localhost:8000/intelligence/report | python3 -m json.tool
```

### 3. View Dashboard

Open: `http://localhost:8000` in your browser

---

## 🔐 Authentication

The webhook requires authentication. Use one of:

1. **Header:**
   ```bash
   -H "X-API-Key: swarmguard_secret_123"
   ```

2. **Bearer Token:**
   ```bash
   -H "Authorization: Bearer swarmguard_secret_123"
   ```

3. **Query Parameter:**
   ```bash
   ?api_key=swarmguard_secret_123
   ```

---

## 📚 Additional Resources

- `QUICK_START.md` - Quick reference
- `LLM_PROVIDERS.md` - LLM provider configuration
- `MODEL_OPTIONS.md` - Available models
- `DEPLOYMENT_GUIDE.md` - Production deployment

---

## ✅ Current Configuration

- **Provider:** OpenAI
- **Model:** gpt-4o-mini
- **Port:** 8000
- **Storage:** In-Memory
- **API Key:** Configured ✅

---

**Need Help?** Check server logs: `tail -f /tmp/swarmguard_server.log`

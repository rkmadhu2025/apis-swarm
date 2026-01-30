# SwarmGuard AI - Quick Start Guide

## ✅ Server Status

Your SwarmGuard AI server is **running successfully**!

- **URL:** http://localhost:8000
- **Health:** http://localhost:8000/health
- **Status:** Healthy and ready

---

## 🚀 Quick Test

### 1. View Dashboard
Open in your browser:
```
http://localhost:8000
```

### 2. Test Webhook Endpoint

**With Authentication:**
```bash
curl -X POST http://localhost:8000/webhook/scam \
  -H "Content-Type: application/json" \
  -H "X-API-Key: swarmguard_secret_123" \
  -d '{
    "message": "I am from FedEx. Your package is held. Pay ₹1000 to bank account 987654321 IFSC HDFC001234."
  }'
```

**Note:** The session_id is optional - if not provided, a UUID will be auto-generated.

### 3. View Intelligence Report
```bash
curl http://localhost:8000/intelligence/report
```

---

## 🔑 Authentication

The webhook endpoint requires authentication. Use one of these methods:

1. **X-API-Key Header:**
   ```bash
   -H "X-API-Key: swarmguard_secret_123"
   ```

2. **Authorization Bearer Token:**
   ```bash
   -H "Authorization: Bearer swarmguard_secret_123"
   ```

3. **Query Parameter:**
   ```bash
   ?api_key=swarmguard_secret_123
   ```

**Current Secret:** `swarmguard_secret_123` (from `.env` file)

---

## ⚙️ Configuration

Your current configuration (`.env`):
- ✅ API Key: Configured
- ✅ Webhook Secret: `swarmguard_secret_123`
- ✅ Storage: In-Memory (development mode)
- ✅ Port: 8000

---

## 📊 Features Working

- ✅ Health check endpoints
- ✅ Authentication middleware
- ✅ Rate limiting (60 req/min)
- ✅ Input validation
- ✅ Error handling
- ✅ Structured logging
- ✅ Session management

---

## 🔧 Next Steps

### For Production:

1. **Set up Redis** (for persistent storage):
   ```bash
   # Add to .env:
   DATABASE_URL=redis://localhost:6379/0
   ```

2. **Change Webhook Secret:**
   ```bash
   # Generate a secure secret:
   openssl rand -hex 32
   # Update WEBHOOK_SECRET in .env
   ```

3. **Enable HTTPS** (use nginx or similar reverse proxy)

4. **Set up Monitoring** (Prometheus, Grafana, etc.)

---

## 🐛 Troubleshooting

### Server Not Responding?
```bash
# Check if server is running:
ps aux | grep server_production

# Check health:
curl http://localhost:8000/health
```

### API Key Issues?
- Verify `GOOGLE_API_KEY` in `.env` is correct
- Check server logs for authentication errors

### Timeout Issues?
- LLM calls may take 10-30 seconds
- Increase `LLM_TIMEOUT` in `.env` if needed

---

## 📝 API Examples

### Create Session and Process Message
```bash
curl -X POST http://localhost:8000/webhook/scam \
  -H "Content-Type: application/json" \
  -H "X-API-Key: swarmguard_secret_123" \
  -d '{
    "message": "Earn 5000 daily working from home! Click here: http://scam-link.com"
  }'
```

### Continue Existing Session
```bash
curl -X POST http://localhost:8000/webhook/scam \
  -H "Content-Type: application/json" \
  -H "X-API-Key: swarmguard_secret_123" \
  -d '{
    "message": "How do I get started?",
    "session_id": "YOUR_SESSION_UUID_HERE"
  }'
```

---

**Last Updated:** 2026-01-25  
**Server Version:** 1.0.0

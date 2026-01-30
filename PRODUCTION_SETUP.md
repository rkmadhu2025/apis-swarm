# Production Setup Guide

## ✅ Current Production Status

Your SwarmGuard AI is now configured for **production-level** deployment!

### Production Features Enabled:

1. ✅ **Security**
   - Secure webhook secret (64-char hex)
   - Authentication required for webhooks
   - Rate limiting (60 req/min)
   - Request size limits (1MB)
   - CORS configured

2. ✅ **Reliability**
   - Comprehensive error handling
   - Health check endpoints
   - Request timeouts
   - Structured logging

3. ✅ **Configuration**
   - Environment-based config
   - Type-safe settings
   - Production defaults

---

## 🚀 Production Deployment Steps

### 1. Current Configuration

Your `.env` file is now configured with:
- `DEBUG=False` - Production mode
- Secure `WEBHOOK_SECRET` - Generated secure key
- `LOG_LEVEL=INFO` - Appropriate logging
- `LOG_FILE=logs/swarmguard.log` - File logging enabled

### 2. Optional: Set Up Redis (Recommended)

For production, use Redis for persistent session storage:

```bash
# Install Redis
# macOS:
brew install redis
brew services start redis

# Ubuntu/Debian:
sudo apt-get install redis-server
sudo systemctl start redis

# Or use Docker:
docker run -d -p 6379:6379 redis:7-alpine
```

Then update `.env`:
```bash
DATABASE_URL=redis://localhost:6379/0
```

### 3. Start Production Server

```bash
# Make sure logs directory exists
mkdir -p logs

# Start server
python3 -m src.server_production
```

Or run in background:
```bash
nohup python3 -m src.server_production > /tmp/swarmguard.log 2>&1 &
```

### 4. Verify Production Setup

```bash
# Health check
curl http://localhost:8000/health

# Should return:
# {"status":"healthy","service":"SwarmGuard AI",...}

# Check logs
tail -f logs/swarmguard.log
```

---

## 🔒 Security Checklist

- [x] `DEBUG=False` - Production mode enabled
- [x] Secure `WEBHOOK_SECRET` - 64-char random hex
- [x] Authentication enabled - Webhooks require API key
- [x] Rate limiting - 60 requests/minute
- [x] Request size limits - 1MB max
- [x] Structured logging - File and console
- [ ] Redis configured (optional but recommended)
- [ ] HTTPS enabled (use reverse proxy like nginx)
- [ ] Firewall rules configured
- [ ] Monitoring/alerting set up

---

## 📊 Production Monitoring

### Health Endpoints

```bash
# Health check
curl http://localhost:8000/health

# Readiness check (for Kubernetes)
curl http://localhost:8000/ready
```

### Logs

```bash
# View logs
tail -f logs/swarmguard.log

# Check for errors
grep ERROR logs/swarmguard.log

# Check request times
grep "Time:" logs/swarmguard.log
```

### Metrics to Monitor

1. **Response Times** - Check log timestamps
2. **Error Rates** - Count ERROR log entries
3. **Rate Limit Hits** - Check for 429 responses
4. **Session Count** - Check `/health` endpoint
5. **LLM API Errors** - Monitor for API failures

---

## 🐳 Docker Deployment (Optional)

See `DEPLOYMENT_GUIDE.md` for Docker and Kubernetes configurations.

---

## 🔧 Production Tuning

### Rate Limits

Adjust based on your needs:
```bash
RATE_LIMIT_PER_MINUTE=120  # Increase for higher traffic
```

### LLM Timeout

```bash
LLM_TIMEOUT=45  # Increase for slower networks
```

### Log Level

```bash
LOG_LEVEL=WARNING  # Reduce verbosity in production
```

---

## 🚨 Troubleshooting

### Server Not Starting?

1. Check port availability:
   ```bash
   lsof -i :8000
   ```

2. Check logs:
   ```bash
   tail -50 logs/swarmguard.log
   ```

3. Verify environment:
   ```bash
   python3 -c "from src.config import settings; print(settings.debug)"
   # Should print: False
   ```

### Authentication Issues?

1. Verify webhook secret matches:
   ```bash
   grep WEBHOOK_SECRET .env
   ```

2. Test with curl:
   ```bash
   curl -X POST http://localhost:8000/webhook/scam \
     -H "X-API-Key: $(grep WEBHOOK_SECRET .env | cut -d= -f2)" \
     -H "Content-Type: application/json" \
     -d '{"message": "test"}'
   ```

---

## 📝 Next Steps

1. ✅ Production configuration complete
2. ⏭️ Set up Redis (optional but recommended)
3. ⏭️ Configure reverse proxy (nginx) for HTTPS
4. ⏭️ Set up monitoring (Prometheus/Grafana)
5. ⏭️ Configure backups for Redis
6. ⏭️ Set up CI/CD pipeline

---

**Your system is production-ready!** 🎉

For more details, see:
- `DEPLOYMENT_GUIDE.md` - Full deployment instructions
- `PRODUCTION_FIXES_SUMMARY.md` - What was implemented
- `HOW_TO_USE.md` - Usage guide

# SwarmGuard AI - Production Deployment Guide

**Version:** 1.0.0  
**Last Updated:** January 25, 2026

---

## 🚀 Quick Start

### Prerequisites

- Python 3.9+
- Redis (optional, for production session storage)
- Google Gemini API Key

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure Environment

Create a `.env` file:

```bash
# Required
GOOGLE_API_KEY=your_gemini_api_key_here

# Security (Recommended for Production)
WEBHOOK_SECRET=your_secure_random_secret_here

# Server Configuration
HOST=0.0.0.0
PORT=8000
DEBUG=False

# LLM Configuration
LLM_MODEL=gemini-1.5-flash
LLM_TEMPERATURE=0.7
LLM_TIMEOUT=30

# Security Settings
MAX_REQUEST_SIZE=1048576  # 1MB
RATE_LIMIT_PER_MINUTE=60

# Database (Optional - for Redis)
DATABASE_URL=redis://localhost:6379/0

# Logging
LOG_LEVEL=INFO
LOG_FILE=logs/swarmguard.log
```

### 3. Run Production Server

```bash
python -m src.server_production
```

The server will start on `http://localhost:8000`

---

## 🔒 Security Configuration

### Authentication

The webhook endpoints require authentication. Set `WEBHOOK_SECRET` in your `.env` file.

**Request Format:**
```bash
# Option 1: Bearer Token in Authorization Header
curl -X POST http://localhost:8000/webhook/scam \
  -H "Authorization: Bearer your_webhook_secret" \
  -H "Content-Type: application/json" \
  -d '{"message": "test message"}'

# Option 2: X-API-Key Header
curl -X POST http://localhost:8000/webhook/scam \
  -H "X-API-Key: your_webhook_secret" \
  -H "Content-Type: application/json" \
  -d '{"message": "test message"}'

# Option 3: Query Parameter (less secure)
curl -X POST "http://localhost:8000/webhook/scam?api_key=your_webhook_secret" \
  -H "Content-Type: application/json" \
  -d '{"message": "test message"}'
```

### Rate Limiting

- **Webhook endpoint:** 60 requests/minute (configurable via `RATE_LIMIT_PER_MINUTE`)
- **Intelligence report:** 30 requests/minute
- Rate limits are per IP address

### CORS Configuration

In production (`DEBUG=False`), CORS is disabled by default. Update the CORS middleware in `server_production.py` to allow specific origins:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://yourdomain.com"],  # Add your domains
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
```

---

## 💾 Database Setup

### Option 1: Redis (Recommended for Production)

1. **Install Redis:**
   ```bash
   # macOS
   brew install redis
   
   # Ubuntu/Debian
   sudo apt-get install redis-server
   
   # Docker
   docker run -d -p 6379:6379 redis:latest
   ```

2. **Configure:**
   ```bash
   DATABASE_URL=redis://localhost:6379/0
   ```

3. **Benefits:**
   - Persistent session storage
   - Horizontal scaling support
   - Automatic TTL (24 hours)
   - Better performance

### Option 2: In-Memory (Development Only)

If `DATABASE_URL` is not set, the system falls back to in-memory storage.

**⚠️ Warning:** Data is lost on server restart!

---

## 📊 Monitoring & Health Checks

### Health Check Endpoint

```bash
curl http://localhost:8000/health
```

Response:
```json
{
  "status": "healthy",
  "service": "SwarmGuard AI",
  "version": "1.0.0",
  "sessions_active": 5,
  "storage_type": "RedisStorage"
}
```

### Readiness Check (Kubernetes)

```bash
curl http://localhost:8000/ready
```

### Logging

Logs are written to:
- **Console:** All log levels (INFO and above)
- **File:** All log levels (if `LOG_FILE` is set)

Log format:
```
2026-01-25 10:30:45 | swarmguard | INFO     | handle_scammer_message:196 | Processing scam message for session: abc12345...
```

---

## 🐳 Docker Deployment

### Dockerfile (Create this file)

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application
COPY src/ ./src/
COPY .env.example .env.example

# Expose port
EXPOSE 8000

# Run server
CMD ["python", "-m", "src.server_production"]
```

### Docker Compose (Create this file)

```yaml
version: '3.8'

services:
  swarmguard:
    build: .
    ports:
      - "8000:8000"
    environment:
      - GOOGLE_API_KEY=${GOOGLE_API_KEY}
      - WEBHOOK_SECRET=${WEBHOOK_SECRET}
      - DATABASE_URL=redis://redis:6379/0
    depends_on:
      - redis
    volumes:
      - ./logs:/app/logs

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  redis_data:
```

### Build and Run

```bash
docker-compose up -d
```

---

## ☸️ Kubernetes Deployment

### Deployment YAML

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: swarmguard-ai
spec:
  replicas: 3
  selector:
    matchLabels:
      app: swarmguard-ai
  template:
    metadata:
      labels:
        app: swarmguard-ai
    spec:
      containers:
      - name: swarmguard
        image: your-registry/swarmguard-ai:latest
        ports:
        - containerPort: 8000
        env:
        - name: GOOGLE_API_KEY
          valueFrom:
            secretKeyRef:
              name: swarmguard-secrets
              key: google-api-key
        - name: WEBHOOK_SECRET
          valueFrom:
            secretKeyRef:
              name: swarmguard-secrets
              key: webhook-secret
        - name: DATABASE_URL
          value: "redis://redis-service:6379/0"
        livenessProbe:
          httpGet:
            path: /health
            port: 8000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: swarmguard-service
spec:
  selector:
    app: swarmguard-ai
  ports:
  - port: 80
    targetPort: 8000
  type: LoadBalancer
```

---

## 🔧 Production Checklist

Before deploying to production:

- [ ] Set `DEBUG=False`
- [ ] Configure `WEBHOOK_SECRET` with a strong random value
- [ ] Set up Redis for session storage
- [ ] Configure CORS with specific allowed origins
- [ ] Set up log rotation (handled automatically if `LOG_FILE` is set)
- [ ] Configure rate limits appropriately
- [ ] Set up monitoring/alerting (Prometheus, Grafana, etc.)
- [ ] Enable HTTPS (use reverse proxy like nginx)
- [ ] Set up backup strategy for Redis
- [ ] Configure firewall rules
- [ ] Review and test all endpoints
- [ ] Set up CI/CD pipeline
- [ ] Document API endpoints for your team

---

## 🧪 Testing

### Test Webhook Endpoint

```bash
curl -X POST http://localhost:8000/webhook/scam \
  -H "Authorization: Bearer your_webhook_secret" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "I am from FedEx. Your package is held. Pay ₹1000 to bank account 987654321 IFSC HDFC001234.",
    "session_id": "test-session-001"
  }'
```

### Test Intelligence Report

```bash
curl http://localhost:8000/intelligence/report
```

### Test Dashboard

Open in browser: `http://localhost:8000/`

---

## 📈 Performance Tuning

### Redis Connection Pooling

The Redis client automatically uses connection pooling. For high traffic, consider:

```python
# In src/database.py, modify RedisStorage.__init__
self.client = redis.from_url(
    redis_url,
    decode_responses=False,
    max_connections=50,  # Adjust based on load
    socket_keepalive=True
)
```

### LLM Timeout

Adjust `LLM_TIMEOUT` based on your needs:
- **Lower (10-15s):** Faster failures, better UX
- **Higher (30-60s):** More reliable but slower

### Rate Limits

Adjust `RATE_LIMIT_PER_MINUTE` based on:
- Expected traffic volume
- LLM API rate limits
- Server capacity

---

## 🐛 Troubleshooting

### Issue: "Failed to initialize session storage"

**Solution:** Check Redis connection:
```bash
redis-cli ping
# Should return: PONG
```

### Issue: "Rate limit exceeded"

**Solution:** Increase `RATE_LIMIT_PER_MINUTE` or implement IP whitelisting

### Issue: "Authentication failed"

**Solution:** Verify `WEBHOOK_SECRET` matches in both client and server

### Issue: "LLM timeout"

**Solution:** Increase `LLM_TIMEOUT` or check network connectivity to Google API

---

## 📞 Support

For issues or questions:
1. Check logs: `tail -f logs/swarmguard.log`
2. Review health endpoint: `curl http://localhost:8000/health`
3. Check Redis: `redis-cli monitor`

---

**Last Updated:** 2026-01-25

## 🚀 Production Deployment Guide

Complete guide to deploying your DevOps Voice Assistant to production with Kubernetes.

---

## 📋 Prerequisites

### Required Services:
- ✅ Kubernetes cluster (v1.24+)
- ✅ Docker registry access
- ✅ Domain name with SSL/TLS certificate
- ✅ ElevenLabs API key
- ✅ Deepgram API key (optional, for ultra-fast mode)
- ✅ OpenAI API key (optional, for ultra-fast mode)

### Self-Hosted Services:
- ✅ Ollama LLM (recommended: GPU-enabled node)
- ✅ Whisper STT (optional, if not using Deepgram)

---

## 🔧 Configuration

### 1. Environment Variables

Create `.env.production`:

```bash
# App Configuration
VITE_APP_ENV=production
VITE_APP_URL=https://your-domain.com

# Supabase (for chat & RAG)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key

# Voice Services
VITE_ELEVENLABS_API_KEY=your_elevenlabs_key
VITE_DEEPGRAM_API_KEY=your_deepgram_key  # Optional
VITE_OPENAI_API_KEY=your_openai_key      # Optional

# Self-Hosted Services
VITE_OLLAMA_URL=http://ollama-service:11434
VITE_WHISPER_API_URL=http://whisper-service:9000  # Optional

# Performance Profile
VITE_LATENCY_PROFILE=balanced  # ultra-fast | balanced | cost-optimized

# Security
VITE_ENABLE_RATE_LIMITING=true
VITE_MAX_REQUESTS_PER_MINUTE=30
```

### 2. Kubernetes Secrets

```bash
# Create namespace
kubectl create namespace devops-voice-assistant

# Create secrets
kubectl create secret generic voice-assistant-secrets \
  --from-literal=elevenlabs-api-key="your_key" \
  --from-literal=deepgram-api-key="your_key" \
  --from-literal=openai-api-key="your_key" \
  --from-literal=supabase-publishable-key="your_key" \
  -n devops-voice-assistant
```

---

## 🐳 Docker Build

### Dockerfile Optimization

```dockerfile
# Multi-stage build for optimal size
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./
COPY vite.config.ts ./

# Install dependencies
RUN npm ci --only=production

# Copy source
COPY src ./src
COPY public ./public
COPY index.html ./

# Build app
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx config
COPY nginx.conf /etc/nginx/nginx.conf

# Health check
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### Build and Push

```bash
# Build
docker build -t your-registry/devops-voice-assistant:v1.0.0 .

# Push
docker push your-registry/devops-voice-assistant:v1.0.0
```

---

## ☸️ Kubernetes Deployment

### 1. Frontend Deployment

`k8s/frontend-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: voice-assistant-frontend
  namespace: devops-voice-assistant
spec:
  replicas: 3
  selector:
    matchLabels:
      app: voice-assistant-frontend
  template:
    metadata:
      labels:
        app: voice-assistant-frontend
    spec:
      containers:
      - name: frontend
        image: your-registry/devops-voice-assistant:v1.0.0
        ports:
        - containerPort: 80
        env:
        - name: VITE_ELEVENLABS_API_KEY
          valueFrom:
            secretKeyRef:
              name: voice-assistant-secrets
              key: elevenlabs-api-key
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /
            port: 80
          initialDelaySeconds: 10
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /
            port: 80
          initialDelaySeconds: 5
          periodSeconds: 10
---
apiVersion: v1
kind: Service
metadata:
  name: voice-assistant-frontend
  namespace: devops-voice-assistant
spec:
  selector:
    app: voice-assistant-frontend
  ports:
  - port: 80
    targetPort: 80
  type: ClusterIP
```

### 2. Ollama LLM Deployment

`k8s/ollama-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ollama
  namespace: devops-voice-assistant
spec:
  replicas: 1  # Single instance for GPU
  selector:
    matchLabels:
      app: ollama
  template:
    metadata:
      labels:
        app: ollama
    spec:
      nodeSelector:
        gpu: "true"  # Schedule on GPU node
      containers:
      - name: ollama
        image: ollama/ollama:latest
        ports:
        - containerPort: 11434
        resources:
          requests:
            memory: "8Gi"
            cpu: "2"
            nvidia.com/gpu: "1"
          limits:
            memory: "16Gi"
            cpu: "4"
            nvidia.com/gpu: "1"
        volumeMounts:
        - name: ollama-data
          mountPath: /root/.ollama
        command:
        - sh
        - -c
        - |
          ollama serve &
          sleep 5
          ollama pull llama2:7b-chat
          wait
      volumes:
      - name: ollama-data
        persistentVolumeClaim:
          claimName: ollama-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: ollama-service
  namespace: devops-voice-assistant
spec:
  selector:
    app: ollama
  ports:
  - port: 11434
    targetPort: 11434
  type: ClusterIP
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: ollama-pvc
  namespace: devops-voice-assistant
spec:
  accessModes:
  - ReadWriteOnce
  resources:
    requests:
      storage: 50Gi
```

### 3. Ingress with SSL

`k8s/ingress.yaml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: voice-assistant-ingress
  namespace: devops-voice-assistant
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
    nginx.ingress.kubernetes.io/proxy-body-size: "50m"
    nginx.ingress.kubernetes.io/proxy-read-timeout: "300"
    nginx.ingress.kubernetes.io/proxy-send-timeout: "300"
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - your-domain.com
    secretName: voice-assistant-tls
  rules:
  - host: your-domain.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: voice-assistant-frontend
            port:
              number: 80
```

---

## 🔒 Security Hardening

### 1. Rate Limiting

Implement rate limiting in nginx:

```nginx
http {
    # Rate limiting zones
    limit_req_zone $binary_remote_addr zone=voice_api:10m rate=30r/m;
    limit_req_zone $binary_remote_addr zone=stt_api:10m rate=50r/m;

    server {
        # Apply rate limits
        location /api/voice {
            limit_req zone=voice_api burst=10 nodelay;
            # ... rest of config
        }

        location /api/stt {
            limit_req zone=stt_api burst=20 nodelay;
            # ... rest of config
        }
    }
}
```

### 2. Content Security Policy

Add CSP headers:

```nginx
add_header Content-Security-Policy "default-src 'self'; \
    script-src 'self' 'unsafe-inline' 'unsafe-eval'; \
    style-src 'self' 'unsafe-inline'; \
    img-src 'self' data: https:; \
    connect-src 'self' https://api.elevenlabs.io https://api.deepgram.com https://api.openai.com wss://api.elevenlabs.io; \
    font-src 'self' data:; \
    media-src 'self' blob:;" always;
```

### 3. API Key Rotation

Create a key rotation script:

```bash
#!/bin/bash
# rotate-keys.sh

# Rotate ElevenLabs key
kubectl patch secret voice-assistant-secrets \
  -p '{"data":{"elevenlabs-api-key":"'$(echo -n $NEW_ELEVENLABS_KEY | base64)'"}}' \
  -n devops-voice-assistant

# Restart pods to pick up new secret
kubectl rollout restart deployment/voice-assistant-frontend \
  -n devops-voice-assistant
```

### 4. Input Sanitization

Already implemented in components. Verify:
- All user input is sanitized before sending to LLM
- No direct eval() of user input
- XSS protection enabled
- SQL injection protection (N/A for this app)

---

## 📊 Monitoring & Observability

### 1. Prometheus Metrics

Add ServiceMonitor:

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: voice-assistant-metrics
  namespace: devops-voice-assistant
spec:
  selector:
    matchLabels:
      app: voice-assistant-frontend
  endpoints:
  - port: metrics
    interval: 30s
```

### 2. Grafana Dashboard

Import the included dashboard (`grafana-dashboard.json`):

**Key Metrics**:
- End-to-end latency (p50, p95, p99)
- Component latency breakdown
- Error rate by component
- Active sessions
- API costs
- Transcription confidence

### 3. Logging

Configure centralized logging:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: fluent-bit-config
  namespace: devops-voice-assistant
data:
  fluent-bit.conf: |
    [INPUT]
        Name tail
        Path /var/log/containers/*voice-assistant*.log
        Parser docker
        Tag voice.*

    [OUTPUT]
        Name es
        Match voice.*
        Host elasticsearch
        Port 9200
        Index voice-logs
```

---

## 🚀 CI/CD Pipeline

### GitHub Actions Example

`.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    tags:
      - 'v*'

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3

    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v2

    - name: Login to Docker Registry
      uses: docker/login-action@v2
      with:
        registry: ${{ secrets.DOCKER_REGISTRY }}
        username: ${{ secrets.DOCKER_USERNAME }}
        password: ${{ secrets.DOCKER_PASSWORD }}

    - name: Build and push
      uses: docker/build-push-action@v4
      with:
        context: .
        push: true
        tags: |
          ${{ secrets.DOCKER_REGISTRY }}/voice-assistant:${{ github.ref_name }}
          ${{ secrets.DOCKER_REGISTRY }}/voice-assistant:latest
        cache-from: type=gha
        cache-to: type=gha,mode=max

    - name: Install kubectl
      uses: azure/setup-kubectl@v3

    - name: Configure kubectl
      run: |
        echo "${{ secrets.KUBECONFIG }}" | base64 -d > kubeconfig
        export KUBECONFIG=./kubeconfig

    - name: Deploy to Kubernetes
      run: |
        kubectl set image deployment/voice-assistant-frontend \
          frontend=${{ secrets.DOCKER_REGISTRY }}/voice-assistant:${{ github.ref_name }} \
          -n devops-voice-assistant

        kubectl rollout status deployment/voice-assistant-frontend \
          -n devops-voice-assistant
```

---

## 🧪 Pre-Production Checklist

### Performance:
- [ ] End-to-end latency < target (500ms ultra-fast, 1000ms balanced)
- [ ] Load test with 100+ concurrent users
- [ ] Check memory usage under load
- [ ] Verify GPU utilization for Ollama

### Security:
- [ ] All API keys in secrets (not hardcoded)
- [ ] Rate limiting configured
- [ ] CSP headers enabled
- [ ] HTTPS/TLS configured
- [ ] Input sanitization verified

### Reliability:
- [ ] Health checks configured
- [ ] Readiness probes working
- [ ] Auto-scaling rules set
- [ ] Backup strategy defined
- [ ] Disaster recovery plan

### Monitoring:
- [ ] Metrics dashboard configured
- [ ] Alerts set up for errors
- [ ] Log aggregation working
- [ ] Cost tracking enabled

### Documentation:
- [ ] User guide published
- [ ] API documentation complete
- [ ] Runbook for operations team
- [ ] Incident response plan

---

## 📈 Scaling Strategy

### Horizontal Pod Autoscaling

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: voice-assistant-hpa
  namespace: devops-voice-assistant
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: voice-assistant-frontend
  minReplicas: 3
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### Ollama Scaling

For high traffic:
- Use multiple Ollama instances with load balancer
- Consider cloud LLM (OpenAI) for burst traffic
- Pre-warm Ollama models on startup

---

## 💰 Cost Optimization

### Recommendations:

**For <1000 users/day**:
- Self-hosted: Ollama + Whisper + ElevenLabs
- Estimated: $50-100/month

**For 1000-10000 users/day**:
- Hybrid: Ollama + Deepgram + ElevenLabs
- Estimated: $200-500/month

**For >10000 users/day**:
- Cloud: OpenAI + Deepgram + ElevenLabs
- Estimated: $1000-3000/month
- Consider negotiating bulk pricing

### Cost Monitoring

Track costs with `voiceMetrics.ts`:
```typescript
import { estimateConversationCost } from '@/lib/voiceMetrics';

// After each conversation
const cost = estimateConversationCost(metrics);
logger.info('[Cost] Conversation cost', { cost });
```

---

## 🔄 Rollback Strategy

### Quick Rollback

```bash
# Rollback to previous version
kubectl rollout undo deployment/voice-assistant-frontend \
  -n devops-voice-assistant

# Rollback to specific revision
kubectl rollout undo deployment/voice-assistant-frontend \
  --to-revision=3 \
  -n devops-voice-assistant
```

### Canary Deployment

Use Flagger or Argo Rollouts for progressive delivery:
- Deploy to 10% of traffic
- Monitor error rates
- Gradual increase to 100%
- Auto-rollback on errors

---

## 🎯 Performance Tuning

### Latency Optimization

**1. Use Ultra-Fast Profile**:
```typescript
import { getOptimizedConfig } from '@/lib/optimizedConfig';

const config = getOptimizedConfig('ultra-fast');
```

**2. Pre-warm Connections**:
```typescript
import { preWarmConnections } from '@/lib/optimizedConfig';

await preWarmConnections(config);
```

**3. Optimize Network**:
- Use CDN for static assets
- Enable HTTP/2
- Use connection pooling
- Minimize round trips

**4. Database Optimization**:
- Index RAG knowledge base
- Cache frequent queries
- Use connection pooling

---

## 📱 Mobile Optimization

Mobile-specific configuration already included in `optimizedConfig.ts`:

```typescript
import { getMobileOptimizedConfig, isMobileDevice } from '@/lib/optimizedConfig';

if (isMobileDevice()) {
  config = getMobileOptimizedConfig(baseConfig);
}
```

**Mobile Optimizations**:
- Larger audio chunks (less network overhead)
- Reduced concurrent requests
- Shorter responses (better for small screens)
- Touch-optimized UI

---

## 🆘 Troubleshooting

### High Latency

**Check**:
1. Component breakdown (VAD/STT/LLM/TTS)
2. Network latency to cloud services
3. Ollama GPU utilization
4. Pod resource limits

**Solutions**:
- Switch to faster providers
- Increase pod resources
- Use smaller LLM model
- Enable caching

### Memory Leaks

**Symptoms**:
- Increasing memory usage over time
- Pod restarts
- OOM kills

**Solutions**:
- Check for WebSocket connection leaks
- Verify cleanup on component unmount
- Increase memory limits temporarily
- Review metrics tracking buffer size

### API Rate Limits

**ElevenLabs**:
- Monitor quota usage
- Implement backoff/retry
- Consider higher tier plan

**Deepgram**:
- Check concurrent streams limit
- Implement queuing

---

## 📚 Additional Resources

- Kubernetes docs: https://kubernetes.io/docs/
- Nginx ingress: https://kubernetes.github.io/ingress-nginx/
- Cert-manager: https://cert-manager.io/
- Prometheus: https://prometheus.io/
- Grafana: https://grafana.com/

---

## ✅ Post-Deployment Checklist

- [ ] Deployment successful
- [ ] Health checks passing
- [ ] Monitoring dashboards showing data
- [ ] SSL/TLS working
- [ ] Voice assistant functional
- [ ] Load test passed
- [ ] Alerts configured
- [ ] Documentation updated
- [ ] Team trained on operations

---

**Your voice assistant is now production-ready!** 🎉

For questions or issues, refer to:
- `VOICE_ASSISTANT_GUIDE.md` - User guide
- `PHASE6_OPTIMIZATION_COMPLETE.md` - Optimization details
- Kubernetes logs: `kubectl logs -f <pod-name> -n devops-voice-assistant`

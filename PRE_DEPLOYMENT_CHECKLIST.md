# 📋 Pre-Deployment Checklist

**Project**: DevOps Voice Companion
**Date**: 2026-01-24
**Target**: Production Kubernetes Deployment

---

## ✅ Checklist Progress

```
[ ] 1. Dockerfile Configuration
[ ] 2. Frontend Build & Configuration
[ ] 3. Backend Services
[ ] 4. Database Schema
[ ] 5. n8n Workflows
[ ] 6. Environment Variables
[ ] 7. Integration Testing
[ ] 8. Kubernetes Manifests
[ ] 9. Security Review
[ ] 10. Documentation Review
```

---

## 1️⃣ Dockerfile Configuration

### Tasks:
- [ ] Create optimized Dockerfile
- [ ] Multi-stage build setup
- [ ] Nginx configuration
- [ ] Health check endpoint
- [ ] Build and test locally
- [ ] Check image size (<500MB target)
- [ ] Verify all assets included

### Verification Commands:
```bash
# Build image
docker build -t devops-voice-companion:test .

# Check size
docker images devops-voice-companion:test

# Run locally
docker run -p 8080:80 devops-voice-companion:test

# Test health
curl http://localhost:8080/

# Check logs
docker logs <container-id>
```

### Expected Results:
- ✅ Build succeeds without errors
- ✅ Image size < 500MB
- ✅ App loads in browser
- ✅ No console errors
- ✅ Health check returns 200

### Status: ⏳ PENDING

---

## 2️⃣ Frontend Build & Configuration

### Tasks:
- [ ] Review package.json dependencies
- [ ] Check TypeScript configuration
- [ ] Verify Vite configuration
- [ ] Test production build
- [ ] Check bundle size
- [ ] Verify all imports resolve
- [ ] Test tree shaking
- [ ] Verify environment variables

### Verification Commands:
```bash
# Install dependencies
npm install

# Type check
npx tsc --noEmit

# Build for production
npm run build

# Check bundle size
ls -lh dist/assets/

# Preview production build
npm run preview
```

### Expected Results:
- ✅ No TypeScript errors
- ✅ Build completes successfully
- ✅ Bundle size reasonable (<5MB total)
- ✅ No build warnings
- ✅ Preview works correctly

### Status: ⏳ PENDING

---

## 3️⃣ Backend Services

### Tasks:
- [ ] Verify Ollama service
- [ ] Check Whisper STT service
- [ ] Test n8n connectivity
- [ ] Verify Supabase connection
- [ ] Check all API endpoints
- [ ] Test service health checks
- [ ] Verify service versions

### Verification Commands:
```bash
# Check Ollama
curl http://localhost:11434/api/tags

# Check Whisper (if running)
curl http://localhost:9000/health

# Check n8n
curl http://localhost:5678/healthz

# Test Supabase
# (check Supabase dashboard)
```

### Expected Results:
- ✅ Ollama responds with model list
- ✅ Whisper health check passes
- ✅ n8n is accessible
- ✅ Supabase connection successful
- ✅ All services healthy

### Status: ⏳ PENDING

---

## 4️⃣ Database Schema

### Tasks:
- [ ] Review Supabase tables
- [ ] Check RAG knowledge base
- [ ] Verify indexes
- [ ] Test queries
- [ ] Check RLS policies
- [ ] Verify migrations
- [ ] Backup schema

### Verification Commands:
```sql
-- Check tables
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public';

-- Check RAG knowledge
SELECT COUNT(*) FROM devops_knowledge;

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public';
```

### Expected Results:
- ✅ All required tables exist
- ✅ Knowledge base populated
- ✅ Indexes created
- ✅ RLS policies configured
- ✅ Schema documented

### Status: ⏳ PENDING

---

## 5️⃣ n8n Workflows

### Tasks:
- [ ] Review all workflows
- [ ] Check credentials
- [ ] Test workflow execution
- [ ] Verify webhooks
- [ ] Check error handling
- [ ] Document workflow purposes
- [ ] Export workflows for backup

### Verification Commands:
```bash
# List workflows
curl http://localhost:5678/api/v1/workflows \
  -H "X-N8N-API-KEY: your_key"

# Test workflow
# (Execute via n8n UI)

# Export workflows
# (Download from n8n UI)
```

### Expected Results:
- ✅ All workflows listed
- ✅ Credentials configured
- ✅ Test executions succeed
- ✅ Webhooks respond correctly
- ✅ Error handling works
- ✅ Workflows exported

### Status: ⏳ PENDING

---

## 6️⃣ Environment Variables

### Tasks:
- [ ] Create .env.example
- [ ] Document all variables
- [ ] Verify required variables
- [ ] Check default values
- [ ] Prepare production .env
- [ ] Create Kubernetes secrets
- [ ] Test with production config

### Required Variables:
```bash
# Core
VITE_APP_ENV=production
VITE_APP_URL=https://your-domain.com

# Supabase
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=

# Voice Services
VITE_ELEVENLABS_API_KEY=
VITE_DEEPGRAM_API_KEY=      # Optional
VITE_OPENAI_API_KEY=        # Optional

# Self-Hosted
VITE_OLLAMA_URL=
VITE_WHISPER_API_URL=       # Optional

# n8n
VITE_N8N_WEBHOOK_URL=

# Performance
VITE_LATENCY_PROFILE=balanced
```

### Verification:
```bash
# Check .env.example exists
cat .env.example

# Validate all required vars
node -e "require('dotenv').config(); console.log(process.env)"
```

### Expected Results:
- ✅ .env.example created
- ✅ All variables documented
- ✅ Production .env prepared
- ✅ No missing required vars

### Status: ⏳ PENDING

---

## 7️⃣ Integration Testing

### Tasks:
- [ ] Test voice assistant (full pipeline)
- [ ] Test traditional chatbot
- [ ] Test mode switching
- [ ] Test on mobile device
- [ ] Test error scenarios
- [ ] Load test (simulate users)
- [ ] Check memory leaks
- [ ] Test all API endpoints

### Test Scenarios:

**Voice Assistant**:
```
1. Start voice mode
2. Say "What is Kubernetes?"
3. Verify transcription
4. Verify AI response
5. Verify audio playback
6. Check latency metrics
```

**Chatbot**:
```
1. Type message
2. Click voice input
3. Verify transcription
4. Get response
5. Click TTS button
6. Verify audio
```

**Error Scenarios**:
```
1. Block microphone → Check error message
2. Stop Ollama → Check graceful failure
3. Invalid API key → Check error handling
4. Network disconnect → Check retry logic
```

### Verification Commands:
```bash
# Run tests
npm test

# Check for memory leaks
npm run test:memory

# Load test
# (Use Apache Bench or similar)
ab -n 100 -c 10 http://localhost:5173/
```

### Expected Results:
- ✅ Voice pipeline works end-to-end
- ✅ Chat mode works correctly
- ✅ Mode switching preserves context
- ✅ Mobile works without issues
- ✅ Errors handled gracefully
- ✅ No memory leaks
- ✅ Performance acceptable under load

### Status: ⏳ PENDING

---

## 8️⃣ Kubernetes Manifests

### Tasks:
- [ ] Create namespace YAML
- [ ] Frontend deployment
- [ ] Frontend service
- [ ] Ollama deployment
- [ ] Ollama service + PVC
- [ ] Secrets manifest
- [ ] ConfigMap
- [ ] Ingress with SSL
- [ ] HPA (autoscaling)
- [ ] ServiceMonitor (monitoring)

### Files to Create:
```
k8s/
├── 00-namespace.yaml
├── 01-secrets.yaml (template)
├── 02-configmap.yaml
├── 03-frontend-deployment.yaml
├── 04-frontend-service.yaml
├── 05-ollama-pvc.yaml
├── 06-ollama-deployment.yaml
├── 07-ollama-service.yaml
├── 08-ingress.yaml
├── 09-hpa.yaml
└── 10-servicemonitor.yaml (optional)
```

### Verification Commands:
```bash
# Validate YAML syntax
yamllint k8s/*.yaml

# Dry-run
kubectl apply -f k8s/ --dry-run=client

# Check resources
kubectl api-resources
```

### Expected Results:
- ✅ All YAML files valid
- ✅ No syntax errors
- ✅ Dry-run succeeds
- ✅ Resource definitions correct

### Status: ⏳ PENDING

---

## 9️⃣ Security Review

### Tasks:
- [ ] Review secrets management
- [ ] Check HTTPS/TLS config
- [ ] Verify CSP headers
- [ ] Test rate limiting
- [ ] Check input sanitization
- [ ] Review CORS policy
- [ ] Verify API key rotation plan
- [ ] Security scan image

### Verification Commands:
```bash
# Scan Docker image
docker scan devops-voice-companion:test

# Check for secrets in code
git secrets --scan

# Test rate limiting
# (Send multiple requests rapidly)

# Check CSP headers
curl -I https://your-domain.com
```

### Expected Results:
- ✅ No secrets in code
- ✅ Image scan passes
- ✅ HTTPS enforced
- ✅ CSP headers present
- ✅ Rate limiting works
- ✅ Input sanitization verified
- ✅ CORS configured correctly

### Status: ⏳ PENDING

---

## 🔟 Documentation Review

### Tasks:
- [ ] Update README.md
- [ ] Review all phase docs
- [ ] Check deployment guide
- [ ] Verify API documentation
- [ ] Update changelog
- [ ] Create runbook
- [ ] Document troubleshooting
- [ ] Create rollback procedure

### Files to Review:
```
✓ README.md
✓ VOICE_ASSISTANT_GUIDE.md
✓ PRODUCTION_DEPLOYMENT.md
✓ PHASE1-6_COMPLETE.md
✓ PROJECT_COMPLETE.md
✓ .env.example
```

### Expected Results:
- ✅ README up to date
- ✅ All guides accurate
- ✅ No broken links
- ✅ Examples work
- ✅ Runbook created

### Status: ⏳ PENDING

---

## 📊 Overall Checklist Status

### Completion:
```
[ ] 1. Dockerfile Configuration          0%
[ ] 2. Frontend Build                    0%
[ ] 3. Backend Services                  0%
[ ] 4. Database Schema                   0%
[ ] 5. n8n Workflows                     0%
[ ] 6. Environment Variables             0%
[ ] 7. Integration Testing               0%
[ ] 8. Kubernetes Manifests              0%
[ ] 9. Security Review                   0%
[ ] 10. Documentation Review             0%

Overall Progress: 0/10 (0%)
```

---

## 🚀 Deployment Readiness Criteria

**MUST HAVE** (Blockers):
- [ ] Frontend builds successfully
- [ ] All TypeScript errors resolved
- [ ] Environment variables configured
- [ ] Secrets prepared
- [ ] Kubernetes manifests created
- [ ] Ollama service running
- [ ] Database schema validated

**SHOULD HAVE** (Important):
- [ ] Docker image < 500MB
- [ ] Integration tests passing
- [ ] Security scan clean
- [ ] Documentation complete
- [ ] Monitoring configured

**NICE TO HAVE** (Optional):
- [ ] Load testing completed
- [ ] Performance optimized
- [ ] Mobile tested
- [ ] CI/CD pipeline ready

---

## 📝 Sign-Off Sheet

Once all items are verified, sign off each section:

| Section | Verified By | Date | Status |
|---------|-------------|------|--------|
| Dockerfile | - | - | ⏳ |
| Frontend | - | - | ⏳ |
| Backend | - | - | ⏳ |
| Database | - | - | ⏳ |
| n8n | - | - | ⏳ |
| Environment | - | - | ⏳ |
| Testing | - | - | ⏳ |
| K8s Manifests | - | - | ⏳ |
| Security | - | - | ⏳ |
| Documentation | - | - | ⏳ |

**Final Approval**: ⏳ PENDING

---

## 🔄 Next Steps

After completing this checklist:

1. **Stage Deployment**:
   - Deploy to staging environment
   - Run smoke tests
   - Monitor for 24 hours

2. **Production Deployment**:
   - Deploy during maintenance window
   - Monitor metrics
   - Verify all services healthy

3. **Post-Deployment**:
   - Update documentation
   - Train team
   - Set up alerts

---

**Let's start with Item #1: Dockerfile Configuration!**

Ready to begin verification? Say "yes" to start checking each item!

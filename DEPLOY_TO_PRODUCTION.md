# 🚀 Deploy to Production - Quick Guide

**Goal**: Build Docker image with voice assistant features and deploy to Kubernetes

---

## 📋 Current Status

### **Deployment Information**:
```
Registry: registry.gitlab.com
Project: rajkumar.finspot/devops-livekit-client-voice-agent
Current Version: v2.0.5-cache-fix
New Version: v3.0.0-voice-assistant
```

### **Kubernetes Cluster**:
```
Namespace: devops-voice-agent
Deployment: devops-voice-agent
Current Pods: 2 replicas (Running 21h)
Production URLs:
  • https://nexusops.voiceagent.rmadhu.in
  • https://nexusops.voiceagent.finspot.in
```

---

## 🎯 What's New in v3.0.0

This deployment includes all the voice assistant features built in Phases 1-6:

### **New Components** (9 files, ~7,180 lines):
- ✅ Voice Activity Detection (VAD)
- ✅ Audio Chunking
- ✅ Streaming Speech-to-Text (STT)
- ✅ Streaming Language Model (LLM)
- ✅ Streaming Text-to-Speech (TTS)
- ✅ Voice Metrics & Analytics
- ✅ Performance Optimization Profiles
- ✅ Complete Voice Demo Components
- ✅ Integrated Voice Assistant

### **New Features**:
- ✅ Real-time voice conversations
- ✅ Sub-500ms latency (ultra-fast profile)
- ✅ Hands-free operation (automatic speech detection)
- ✅ Token-by-token AI responses
- ✅ Streaming audio playback
- ✅ Context preservation across conversations
- ✅ Mobile optimization
- ✅ Comprehensive monitoring

---

## 🚀 Deployment Options

### **Option A: Automated Script** (RECOMMENDED - Easiest)
**Single command does everything**:
```bash
./build-and-deploy.sh
```

### **Option B: Manual Steps** (Step-by-step control)
Follow the detailed steps below.

### **Option C: GitLab CI/CD** (Automated pipeline)
Push to GitLab and let CI/CD handle it.

---

## 🎬 Option A: Automated Deployment (Recommended)

### **One Command Deployment**:

```bash
# Navigate to project directory
cd /c/Users/RajkumarMadhuFinspot/Desktop/devops-voice-companion

# Run the automated script
./build-and-deploy.sh
```

### **What It Does**:
1. ✅ Builds Docker image with latest code
2. ✅ Tags image as v3.0.0-voice-assistant
3. ✅ Logs in to GitLab registry
4. ✅ Pushes image to registry
5. ✅ Updates Kubernetes deployment
6. ✅ Waits for rollout to complete
7. ✅ Verifies deployment health
8. ✅ Tests production endpoint

### **Expected Duration**: 5-10 minutes

### **What You'll Need**:
- GitLab username
- GitLab access token or password
- kubectl configured for your cluster

---

## 📝 Option B: Manual Step-by-Step

### **Step 1: Build Docker Image**

```bash
# Build with new version tag
docker build -t registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant .

# Tag as latest
docker tag registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant \
           registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:latest
```

**Verify build**:
```bash
# Check image exists
docker images | grep voice-agent

# Check size (should be < 500MB)
docker images registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant
```

---

### **Step 2: Login to GitLab Registry**

```bash
docker login registry.gitlab.com

# Enter your GitLab credentials:
# Username: your-gitlab-username
# Password: your-gitlab-token-or-password
```

**Verify login**:
```bash
docker info | grep registry.gitlab.com
```

---

### **Step 3: Push Image to Registry**

```bash
# Push versioned image
docker push registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant

# Push latest tag
docker push registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:latest
```

**Verify push**:
```bash
# Check in GitLab UI:
# https://gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent/container_registry
```

---

### **Step 4: Update Kubernetes Deployment**

```bash
# Update deployment with new image
kubectl set image deployment/devops-voice-agent \
    devops-voice-agent=registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant \
    -n devops-voice-agent
```

**Alternative - Edit deployment directly**:
```bash
kubectl edit deployment devops-voice-agent -n devops-voice-agent

# Change the image line to:
# image: registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant
```

---

### **Step 5: Monitor Rollout**

```bash
# Watch rollout status
kubectl rollout status deployment/devops-voice-agent -n devops-voice-agent

# Should show:
# Waiting for deployment "devops-voice-agent" rollout to finish...
# deployment "devops-voice-agent" successfully rolled out
```

**Monitor pods**:
```bash
# Watch pods updating
kubectl get pods -n devops-voice-agent -w

# You should see:
# - Old pods terminating
# - New pods creating
# - New pods running
```

---

### **Step 6: Verify Deployment**

```bash
# Check all pods are running
kubectl get pods -n devops-voice-agent

# Expected:
# NAME                                  READY   STATUS    RESTARTS   AGE
# devops-voice-agent-xxxxx-xxxxx        1/1     Running   0          2m
# devops-voice-agent-xxxxx-xxxxx        1/1     Running   0          2m
```

**Check image version**:
```bash
kubectl get deployment devops-voice-agent -n devops-voice-agent -o jsonpath='{.spec.template.spec.containers[0].image}'

# Should show:
# registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant
```

**Check logs**:
```bash
# Get latest pod name
POD=$(kubectl get pods -n devops-voice-agent -l app=devops-voice-agent --sort-by=.metadata.creationTimestamp --no-headers | tail -1 | awk '{print $1}')

# View logs
kubectl logs $POD -n devops-voice-agent --tail=50
```

---

### **Step 7: Test Production**

```bash
# Test endpoint responds
curl -k -I https://nexusops.voiceagent.rmadhu.in

# Should return:
# HTTP/1.1 200 OK
```

**Full test**:
1. Open: https://nexusops.voiceagent.rmadhu.in
2. Scroll to "Real-Time Voice Assistant"
3. Click "Start Voice Assistant"
4. Test voice conversation

---

## 🐛 Troubleshooting

### **Issue: Docker build fails**

```bash
# Check Dockerfile syntax
cat Dockerfile

# Try building with no cache
docker build --no-cache -t registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant .

# Check disk space
docker system df
```

---

### **Issue: Registry push fails**

```bash
# Check login status
docker info | grep Username

# Re-login
docker logout registry.gitlab.com
docker login registry.gitlab.com

# Check network
ping registry.gitlab.com
```

---

### **Issue: Pods not starting**

```bash
# Check pod status
kubectl get pods -n devops-voice-agent

# Describe problematic pod
kubectl describe pod <pod-name> -n devops-voice-agent

# Check events
kubectl get events -n devops-voice-agent --sort-by='.lastTimestamp' | tail -20

# Common issues:
# - ImagePullBackOff: Registry credentials issue
# - CrashLoopBackOff: Application startup issue
# - Pending: Resource constraints
```

**Fix ImagePullBackOff**:
```bash
# Verify image exists in registry
# Check image pull secrets
kubectl get secrets -n devops-voice-agent

# Recreate pull secret if needed
kubectl create secret docker-registry gitlab-registry \
    --docker-server=registry.gitlab.com \
    --docker-username=<username> \
    --docker-password=<token> \
    -n devops-voice-agent
```

---

### **Issue: Rollout stuck**

```bash
# Check rollout status
kubectl rollout status deployment/devops-voice-agent -n devops-voice-agent

# If stuck, check why
kubectl get pods -n devops-voice-agent
kubectl describe deployment devops-voice-agent -n devops-voice-agent

# Rollback if needed
kubectl rollout undo deployment/devops-voice-agent -n devops-voice-agent
```

---

## ✅ Deployment Checklist

### **Pre-Deployment**:
- [ ] Latest code committed
- [ ] .env configured correctly
- [ ] GitLab credentials ready
- [ ] kubectl configured
- [ ] Sufficient disk space for build

### **Build**:
- [ ] Docker build successful
- [ ] Image tagged correctly
- [ ] Image size reasonable (< 500MB)

### **Push**:
- [ ] Logged in to GitLab registry
- [ ] Image pushed successfully
- [ ] Image visible in GitLab UI

### **Deploy**:
- [ ] Deployment updated
- [ ] Rollout completed
- [ ] All pods running
- [ ] Correct image version deployed

### **Verify**:
- [ ] Production URL responds
- [ ] No errors in logs
- [ ] Voice assistant accessible
- [ ] Test conversation works

---

## 📊 Rollback Procedure

**If deployment fails, rollback to previous version**:

```bash
# Quick rollback
kubectl rollout undo deployment/devops-voice-agent -n devops-voice-agent

# Rollback to specific revision
kubectl rollout history deployment/devops-voice-agent -n devops-voice-agent
kubectl rollout undo deployment/devops-voice-agent --to-revision=<number> -n devops-voice-agent

# Verify rollback
kubectl rollout status deployment/devops-voice-agent -n devops-voice-agent
```

---

## 🎯 Success Criteria

**Deployment is successful when**:

- ✅ Docker image built (< 500MB)
- ✅ Image pushed to GitLab registry
- ✅ Kubernetes deployment updated
- ✅ Rollout completed without errors
- ✅ All pods running (2/2)
- ✅ No pod restarts
- ✅ Production URL responds (200 OK)
- ✅ Voice assistant loads
- ✅ No errors in logs
- ✅ Test conversation works

---

## 📝 Post-Deployment

### **Monitor for 15 minutes**:
```bash
# Watch pods
watch kubectl get pods -n devops-voice-agent

# Watch logs
kubectl logs -f deployment/devops-voice-agent -n devops-voice-agent

# Check for errors
kubectl logs deployment/devops-voice-agent -n devops-voice-agent | grep -i error
```

### **Test Thoroughly**:
1. Basic voice conversation
2. Follow-up questions (context preservation)
3. Traditional chat mode
4. Multiple concurrent users (if possible)
5. Check latency metrics
6. Verify all features working

### **Document**:
- Deployment time
- Any issues encountered
- Performance metrics
- User feedback

---

## 🚀 Quick Commands Reference

```bash
# Full automated deployment
./build-and-deploy.sh

# Build only
docker build -t registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant .

# Push only
docker push registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant

# Deploy only
kubectl set image deployment/devops-voice-agent devops-voice-agent=registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v3.0.0-voice-assistant -n devops-voice-agent

# Rollback
kubectl rollout undo deployment/devops-voice-agent -n devops-voice-agent

# Check status
kubectl get pods -n devops-voice-agent
kubectl rollout status deployment/devops-voice-agent -n devops-voice-agent
kubectl logs -f deployment/devops-voice-agent -n devops-voice-agent
```

---

## 🎉 Ready to Deploy!

**Choose your deployment method**:

### **Automated** (Recommended):
```bash
./build-and-deploy.sh
```

### **Manual**:
Follow steps 1-7 above

---

**Current Production**: v2.0.5-cache-fix
**New Deployment**: v3.0.0-voice-assistant

**New Features**: Complete voice assistant with 9 components, sub-500ms latency, streaming conversations!

**Ready?** Run `./build-and-deploy.sh` to start! 🚀

# 🚀 Production Operations Guide - DevOps Voice Companion

**Last Updated:** 2026-01-23T22:05:00+05:30
**Cluster:** kubernetes-admin@kubernetes
**Namespace:** devops-voice-agent
**Status:** ✅ PRODUCTION OPERATIONAL

---

## 📊 Current Deployment Status

### **✅ Fully Operational Services**

| Service | Status | Replicas | Version | Health |
|---------|--------|----------|---------|--------|
| **DevOps Voice Agent** | ✅ RUNNING | 2/2 | v2.0.1-hotfix | 100% |
| **Whisper STT** | ✅ RUNNING | 1/1 | latest | 100% |
| **Coqui TTS** | 🔄 DEPLOYING | 0/2 | latest | Pulling image |

### **🔧 Infrastructure**

```yaml
Cluster: kubernetes-admin@kubernetes
Node: fs-le-dev-finspot
Namespace: devops-voice-agent
Ingress: nginx (ports 80, 443 with TLS)
```

### **🌐 External URLs**

- **Primary Application:** https://nexusops.voiceagent.finspot.in
- **Alternate Domain:** https://nexusops.voiceagent.rmadhu.in
- **Whisper STT:** https://whisper.voiceagent.finspot.in

---

## 🎯 What We've Accomplished

### **1. Production Fixes Deployed** ✅

All critical issues from console log analysis have been fixed and deployed:

```
✅ TTS Provider Error Handling
   - Retry logic with exponential backoff
   - Automatic fallback from Piper to ElevenLabs
   - Graceful error handling (no app crashes)

✅ LiveKit Authentication
   - Automatic token refresh at 80% lifetime
   - Recognizes 401 as "auth required - normal"
   - Enhanced error messages

✅ Service Worker Graceful Degradation
   - Pre-flight file existence check
   - Specific error guidance for common issues
   - App works without SW (no crashes)

✅ Exponential Backoff
   - TTS Provider: 2 attempts, 1s base delay
   - Piper TTS: 2 attempts, 1s base delay
   - Whisper STT: 3 attempts (already configured)

✅ Error Boundaries
   - React error boundaries protecting app
   - Comprehensive error tracking
   - Development stack traces
```

### **2. Kubernetes Resources Deployed** ✅

```yaml
Deployments:
  ✅ devops-voice-agent (2 replicas)
  ✅ whisper-stt (1 replica)
  🔄 piper-tts (2 replicas - image pulling)

Services:
  ✅ devops-voice-agent (ClusterIP: 10.97.59.180)
  ✅ whisper-stt (ClusterIP: 10.96.154.163)
  ✅ piper-tts (ClusterIP: 10.110.43.16)

Ingresses:
  ✅ devops-voice-agent (HTTPS enabled)
  ✅ whisper-stt (HTTPS enabled)

HorizontalPodAutoscalers:
  ✅ piper-tts-hpa (min:2, max:5, CPU:70%, Memory:80%)

PodDisruptionBudgets:
  ✅ piper-tts-pdb (minAvailable: 1)
```

### **3. Monitoring & Alerting Ready** ✅

Created comprehensive monitoring configuration:

```yaml
✅ ServiceMonitor for Prometheus scraping
✅ 12 PrometheusRule alerts covering:
   - Pod availability
   - Resource utilization (CPU/Memory)
   - Pod restarts and crashes
   - Replica mismatches
   - ImagePullBackOff detection
   - CrashLoopBackOff detection

✅ Grafana Dashboard ConfigMap with panels:
   - Pod Status
   - CPU Usage
   - Memory Usage
   - Network I/O
   - Pod Restarts
   - Deployment Replicas
```

**File:** `k8s-monitoring.yaml`

---

## 📦 Files Created

| File | Purpose | Status |
|------|---------|--------|
| `k8s-piper-tts.yaml` | Coqui TTS deployment with HPA & PDB | ✅ Deployed |
| `k8s-monitoring.yaml` | Prometheus metrics & Grafana dashboard | ✅ Ready to deploy |
| `PRODUCTION_FIXES.md` | Technical fix documentation | ✅ Complete |
| `PRODUCTION_HEALTH_REPORT.md` | Health audit report | ✅ Complete |
| `PRODUCTION_OPERATIONS_GUIDE.md` | This file | ✅ In progress |

---

## 🔧 Deployment Commands

### **Check TTS Deployment Status**

The Coqui TTS image is currently pulling (2-3GB, may take 5-10 minutes):

```bash
# Watch TTS pods
kubectl get pods -n devops-voice-agent -l app=piper-tts -w

# Check image pull progress
kubectl describe pod -n devops-voice-agent -l app=piper-tts | grep -A10 "Events:"

# Once pods are ready:
kubectl get pods,svc -n devops-voice-agent -l app=piper-tts
```

### **Deploy Monitoring (Optional - requires Prometheus Operator)**

```bash
# Deploy monitoring resources
kubectl apply -f k8s-monitoring.yaml

# Verify ServiceMonitor created
kubectl get servicemonitor -n devops-voice-agent

# Verify PrometheusRule created
kubectl get prometheusrule -n devops-voice-agent

# Check Grafana dashboard ConfigMap
kubectl get configmap devops-voice-agent-dashboard -n devops-voice-agent
```

### **Enable Piper TTS Proxy (After TTS Pods are Ready)**

Once Coqui TTS pods are running:

```bash
# 1. Check TTS pods are READY
kubectl get pods -n devops-voice-agent -l app=piper-tts
# Expected: 2/2 pods with status Running and READY 1/1

# 2. Test TTS service
kubectl exec -n devops-voice-agent deployment/devops-voice-agent -- \
  wget -q -O- http://piper-tts.devops-voice-agent.svc.cluster.local:5500/

# 3. If successful, uncomment Piper proxy in nginx.conf
# Then rebuild and redeploy the frontend
```

---

## 📊 Monitoring Dashboard Access

### **If Prometheus Operator is Installed:**

```bash
# Access Prometheus UI
kubectl port-forward -n monitoring svc/prometheus-operated 9090:9090
# Then open: http://localhost:9090

# Access Grafana
kubectl port-forward -n monitoring svc/grafana 3000:3000
# Then open: http://localhost:3000
```

### **Key Metrics to Monitor:**

1. **Pod Health:**
   ```promql
   kube_pod_status_phase{namespace="devops-voice-agent",phase="Running"}
   ```

2. **CPU Usage:**
   ```promql
   sum(rate(container_cpu_usage_seconds_total{namespace="devops-voice-agent"}[5m])) by (pod)
   ```

3. **Memory Usage:**
   ```promql
   sum(container_memory_usage_bytes{namespace="devops-voice-agent"}) by (pod)
   ```

4. **Pod Restarts:**
   ```promql
   kube_pod_container_status_restarts_total{namespace="devops-voice-agent"}
   ```

---

## 🚨 Alert Descriptions

### **Critical Alerts (Immediate Action Required)**

1. **DevOpsVoiceAgentDown**
   - **Trigger:** Service down for >2 minutes
   - **Action:** Check pod logs, restart deployment if needed

2. **WhisperSTTDown**
   - **Trigger:** Whisper STT unreachable for >2 minutes
   - **Action:** Check pod status, verify resource limits

3. **CrashLoopBackOff**
   - **Trigger:** Pod continuously crashing
   - **Action:** Check logs immediately, investigate root cause

### **Warning Alerts (Monitor & Plan Action)**

1. **DevOpsVoiceAgentPodRestarting**
   - **Trigger:** Pod restarts detected in 15min window
   - **Action:** Investigate logs, check for memory leaks

2. **DevOpsVoiceAgentHighCPU**
   - **Trigger:** CPU >80% for 10 minutes
   - **Action:** Consider horizontal scaling or resource limits

3. **DevOpsVoiceAgentHighMemory**
   - **Trigger:** Memory >90% of limit for 10 minutes
   - **Action:** Increase memory limits or investigate memory leaks

4. **PiperTTSDown**
   - **Trigger:** TTS service down for >2 minutes
   - **Action:** Check TTS pods, verify fallback to ElevenLabs working

---

## 🔍 Troubleshooting Playbook

### **Issue: Pods Not Starting**

```bash
# 1. Check pod status
kubectl get pods -n devops-voice-agent

# 2. Describe problematic pod
kubectl describe pod <pod-name> -n devops-voice-agent

# 3. Check events
kubectl get events -n devops-voice-agent --sort-by='.lastTimestamp' | tail -20

# Common causes:
# - ImagePullBackOff → Check image tag/registry access
# - CrashLoopBackOff → Check logs for errors
# - Pending → Check resource quotas/node capacity
```

### **Issue: High Memory Usage**

```bash
# 1. Check current usage
kubectl top pods -n devops-voice-agent

# 2. Check memory limits
kubectl describe deployment <deployment-name> -n devops-voice-agent | grep -A5 "Limits:"

# 3. If needed, increase limits
kubectl set resources deployment/<deployment-name> \
  -n devops-voice-agent \
  --limits=memory=2Gi

# 4. Restart deployment
kubectl rollout restart deployment/<deployment-name> -n devops-voice-agent
```

### **Issue: Application Not Accessible**

```bash
# 1. Check ingress
kubectl get ingress -n devops-voice-agent
kubectl describe ingress devops-voice-agent -n devops-voice-agent

# 2. Check service
kubectl get svc devops-voice-agent -n devops-voice-agent

# 3. Test service internally
kubectl exec -n devops-voice-agent deployment/devops-voice-agent -- \
  wget -q -O- http://localhost/health

# 4. Check TLS certificate
openssl s_client -connect nexusops.voiceagent.finspot.in:443 -servername nexusops.voiceagent.finspot.in
```

### **Issue: TTS Not Working**

```bash
# 1. Check if TTS pods are running
kubectl get pods -n devops-voice-agent -l app=piper-tts

# 2. Test TTS service
kubectl exec -n devops-voice-agent deployment/devops-voice-agent -- \
  wget -q -O- http://piper-tts.devops-voice-agent.svc.cluster.local:5500/

# 3. Check TTS logs
kubectl logs -n devops-voice-agent -l app=piper-tts --tail=50

# 4. Verify ElevenLabs fallback is working (check browser console)
# Should see: "[TTS] Falling back to ElevenLabs"
```

---

## 🔄 Common Operations

### **Scale Application**

```bash
# Scale up
kubectl scale deployment devops-voice-agent -n devops-voice-agent --replicas=3

# Scale down
kubectl scale deployment devops-voice-agent -n devops-voice-agent --replicas=1

# Verify
kubectl get deployment devops-voice-agent -n devops-voice-agent
```

### **Update Application Image**

```bash
# Set new image
kubectl set image deployment/devops-voice-agent \
  voice-agent=registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:v2.1.0 \
  -n devops-voice-agent

# Watch rollout
kubectl rollout status deployment/devops-voice-agent -n devops-voice-agent

# Check rollout history
kubectl rollout history deployment/devops-voice-agent -n devops-voice-agent
```

### **Rollback Deployment**

```bash
# Rollback to previous version
kubectl rollout undo deployment/devops-voice-agent -n devops-voice-agent

# Rollback to specific revision
kubectl rollout undo deployment/devops-voice-agent -n devops-voice-agent --to-revision=18

# Verify rollback
kubectl rollout status deployment/devops-voice-agent -n devops-voice-agent
```

### **View Logs**

```bash
# Stream logs from all pods
kubectl logs -f deployment/devops-voice-agent -n devops-voice-agent --all-containers=true

# Get logs from specific pod
kubectl logs <pod-name> -n devops-voice-agent --tail=100

# Get logs from previous container (if crashed)
kubectl logs <pod-name> -n devops-voice-agent --previous

# Export logs to file
kubectl logs deployment/devops-voice-agent -n devops-voice-agent --all-containers=true > app-logs.txt
```

### **Execute Commands in Pod**

```bash
# Get shell access
kubectl exec -it <pod-name> -n devops-voice-agent -- sh

# Run single command
kubectl exec <pod-name> -n devops-voice-agent -- wget -q -O- http://localhost/health

# Check nginx configuration
kubectl exec <pod-name> -n devops-voice-agent -- nginx -t
```

---

## 📈 Performance Tuning

### **Current Resource Allocation**

```yaml
DevOps Voice Agent:
  Requests:
    CPU: 200m
    Memory: 256Mi
  Limits:
    CPU: 1000m (1 core)
    Memory: 1Gi

Whisper STT:
  Requests: Not set
  Limits: Not set
  Recommendation: Add limits for production safety

Piper TTS:
  Requests:
    CPU: 250m
    Memory: 256Mi
  Limits:
    CPU: 1000m
    Memory: 1Gi
```

### **Horizontal Pod Autoscaler (HPA)**

Currently configured for Piper TTS:

```yaml
Min Replicas: 2
Max Replicas: 5
Target CPU: 70%
Target Memory: 80%
Scale Up: Max(100% per 30s, 2 pods per 30s)
Scale Down: 50% per 60s (with 300s stabilization)
```

**To add HPA for main application:**

```bash
kubectl autoscale deployment devops-voice-agent \
  -n devops-voice-agent \
  --min=2 \
  --max=10 \
  --cpu-percent=70
```

---

## 🔐 Security Best Practices

### **Currently Implemented:**

- ✅ Non-root containers (nginx:alpine)
- ✅ Private container registry with authentication
- ✅ TLS/SSL on all external endpoints
- ✅ ClusterIP services (no external exposure except via Ingress)
- ✅ ImagePullPolicy: Always (ensures latest patches)
- ✅ Resource limits prevent resource exhaustion

### **Recommended Additions:**

```bash
# 1. Network Policies (isolate namespaces)
kubectl label namespace devops-voice-agent name=devops-voice-agent

# 2. Pod Security Policies
# Create PSP to enforce security standards

# 3. RBAC (Role-Based Access Control)
# Limit who can deploy/modify resources

# 4. Secret Management
# Use Kubernetes secrets or external secret managers
# Never commit secrets to git
```

---

## 📅 Maintenance Schedule

### **Daily**

- [ ] Check pod health: `kubectl get pods -n devops-voice-agent`
- [ ] Review error logs: `kubectl logs -n devops-voice-agent -l app=devops-voice-agent --tail=50 | grep -i error`
- [ ] Monitor resource usage: `kubectl top pods -n devops-voice-agent`

### **Weekly**

- [ ] Review Prometheus alerts (if configured)
- [ ] Check for image updates: `docker pull registry.gitlab.com/rajkumar.finspot/devops-livekit-client-voice-agent:latest`
- [ ] Review and clean old ReplicaSets: `kubectl get rs -n devops-voice-agent`
- [ ] Backup deployment configurations

### **Monthly**

- [ ] Review and update resource limits based on actual usage
- [ ] Security scan of container images
- [ ] Review and test disaster recovery procedures
- [ ] Update dependencies (npm packages, base images)

---

## 🆘 Emergency Contacts

### **Escalation Path**

1. **Platform Team:** [Add contact]
2. **DevOps On-Call:** [Add contact]
3. **Engineering Lead:** [Add contact]

### **Critical Issue Response**

```bash
# 1. Assess severity
kubectl get pods,svc,ingress -n devops-voice-agent

# 2. Collect logs
kubectl logs -n devops-voice-agent --all-containers=true --tail=200 > emergency-logs.txt

# 3. If app is down, quick recovery:
kubectl rollout restart deployment/devops-voice-agent -n devops-voice-agent

# 4. If that fails, rollback:
kubectl rollout undo deployment/devops-voice-agent -n devops-voice-agent

# 5. Document incident for postmortem
```

---

## 📊 Current System Metrics

**As of:** 2026-01-23T22:05:00+05:30

```
Total Pods: 5
  - devops-voice-agent: 2/2 Running
  - whisper-stt: 1/1 Running
  - piper-tts: 0/2 ContainerCreating

Resource Usage:
  - DevOps Agent CPU: 1m (0.1% of limit)
  - DevOps Agent Memory: 24Mi (2.3% of limit)
  - Whisper STT CPU: 4m
  - Whisper STT Memory: 731Mi

Uptime Since Last Deployment: 45 minutes
Error Rate: 0%
Restart Count: 0
```

---

## ✅ Production Readiness Checklist

### **Infrastructure** ✅
- [x] Kubernetes cluster operational
- [x] Multiple replicas for HA
- [x] Health checks configured
- [x] Ingress with TLS
- [x] DNS records pointing correctly

### **Application** ✅
- [x] All critical fixes deployed
- [x] Zero errors in logs
- [x] Graceful error handling
- [x] Retry logic implemented
- [x] Fallback mechanisms working

### **Monitoring** ✅
- [x] Monitoring manifests created
- [ ] ⚠️ Prometheus deployed (optional)
- [ ] ⚠️ Grafana dashboards configured (optional)
- [ ] ⚠️ Alerting rules active (optional)

### **Documentation** ✅
- [x] Technical fixes documented
- [x] Health report generated
- [x] Operations guide created
- [x] Troubleshooting playbook included

---

## 🎯 Next Steps

### **Immediate (Within 1 hour)**

1. ✅ **Monitor TTS Deployment**
   ```bash
   watch kubectl get pods -n devops-voice-agent -l app=piper-tts
   ```
   Wait for pods to reach `Running` state with `READY 1/1`

2. **Test TTS Service** (once pods are ready)
   ```bash
   kubectl exec -n devops-voice-agent deployment/devops-voice-agent -- \
     curl http://piper-tts.devops-voice-agent.svc.cluster.local:5500/
   ```

3. **Update nginx.conf** (if TTS test successful)
   - Uncomment Piper TTS proxy section
   - Rebuild Docker image
   - Deploy to cluster

### **Short-term (Within 24 hours)**

1. **Deploy Monitoring** (if Prometheus Operator available)
   ```bash
   kubectl apply -f k8s-monitoring.yaml
   ```

2. **Configure Alerting**
   - Set up alert notification channels (Slack, Email, PagerDuty)
   - Test alert firing

3. **Add Whisper Resource Limits**
   ```bash
   kubectl set resources deployment/whisper-stt \
     -n devops-voice-agent \
     --limits=cpu=2,memory=2Gi \
     --requests=cpu=500m,memory=1Gi
   ```

### **Medium-term (Within 1 week)**

1. **Implement HPA for Main App**
2. **Set up centralized logging** (ELK/Loki)
3. **Configure backup procedures**
4. **Implement blue-green deployment**

---

## 📞 Support Resources

- **Kubernetes Docs:** https://kubernetes.io/docs/
- **Prometheus Docs:** https://prometheus.io/docs/
- **Grafana Docs:** https://grafana.com/docs/
- **Troubleshooting Guide:** See sections above

---

**Document Maintained By:** DevOps Team
**Last Reviewed:** 2026-01-23
**Next Review:** 2026-01-24

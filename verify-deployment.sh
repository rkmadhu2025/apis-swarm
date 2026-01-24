#!/bin/bash

# Deployment Verification Script
# Tests all endpoints and services after v2.0.5-cache-fix deployment

set -e

NAMESPACE="devops-voice-agent"
DEPLOYMENT="devops-voice-agent"
EXPECTED_VERSION="v2.0.5-cache-fix"

echo "========================================="
echo "DevOps Voice Companion - Deployment Verification"
echo "========================================="
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASSED=0
FAILED=0

test_passed() {
    echo -e "${GREEN}✅ PASS${NC}: $1"
    ((PASSED++))
}

test_failed() {
    echo -e "${RED}❌ FAIL${NC}: $1"
    ((FAILED++))
}

test_warning() {
    echo -e "${YELLOW}⚠️  WARN${NC}: $1"
}

echo "1. Checking Deployment Version..."
CURRENT_VERSION=$(kubectl get deployment $DEPLOYMENT -n $NAMESPACE -o jsonpath='{.spec.template.spec.containers[0].image}' | grep -o 'v[0-9]\.[0-9]\.[0-9]-[a-z-]*')
if [[ "$CURRENT_VERSION" == "$EXPECTED_VERSION" ]]; then
    test_passed "Deployed version: $CURRENT_VERSION"
else
    test_failed "Expected $EXPECTED_VERSION, got $CURRENT_VERSION"
fi
echo ""

echo "2. Checking Pod Status..."
POD_STATUS=$(kubectl get pods -n $NAMESPACE -l app=devops-voice-agent -o jsonpath='{.items[*].status.phase}')
POD_COUNT=$(kubectl get pods -n $NAMESPACE -l app=devops-voice-agent --no-headers | wc -l)
RUNNING_COUNT=$(echo $POD_STATUS | grep -o "Running" | wc -l)

if [[ $RUNNING_COUNT -eq $POD_COUNT ]]; then
    test_passed "All $POD_COUNT pods are Running"
else
    test_failed "Expected $POD_COUNT running pods, got $RUNNING_COUNT"
fi

# Check for restarts
RESTART_COUNT=$(kubectl get pods -n $NAMESPACE -l app=devops-voice-agent -o jsonpath='{.items[*].status.containerStatuses[*].restartCount}' | awk '{s+=$1} END {print s}')
if [[ $RESTART_COUNT -eq 0 ]]; then
    test_passed "Zero pod restarts"
else
    test_warning "Pods have restarted $RESTART_COUNT times"
fi
echo ""

echo "3. Testing Health Endpoint..."
HEALTH_RESPONSE=$(kubectl exec -n $NAMESPACE deployment/$DEPLOYMENT -- curl -s http://localhost/health)
if [[ "$HEALTH_RESPONSE" == "healthy" ]]; then
    test_passed "Health endpoint responding: $HEALTH_RESPONSE"
else
    test_failed "Health endpoint returned: $HEALTH_RESPONSE"
fi
echo ""

echo "4. Testing Ollama Proxy..."
OLLAMA_RESPONSE=$(kubectl exec -n $NAMESPACE deployment/$DEPLOYMENT -- curl -s -o /dev/null -w "%{http_code}" http://localhost/api/ollama/api/tags --max-time 10)
if [[ "$OLLAMA_RESPONSE" == "200" ]]; then
    test_passed "Ollama API proxy: HTTP $OLLAMA_RESPONSE"
else
    test_failed "Ollama API proxy: HTTP $OLLAMA_RESPONSE"
fi
echo ""

echo "5. Testing Whisper Proxy..."
WHISPER_RESPONSE=$(kubectl exec -n $NAMESPACE deployment/$DEPLOYMENT -- curl -s -o /dev/null -w "%{http_code}" http://localhost/api/whisper/openapi.json --max-time 10)
if [[ "$WHISPER_RESPONSE" == "200" ]]; then
    test_passed "Whisper API proxy: HTTP $WHISPER_RESPONSE"
else
    test_failed "Whisper API proxy: HTTP $WHISPER_RESPONSE"
fi
echo ""

echo "6. Checking nginx Cache Headers..."
CACHE_HEADER=$(kubectl exec -n $NAMESPACE deployment/$DEPLOYMENT -- curl -sI http://localhost/assets/index.js 2>/dev/null | grep -i "Cache-Control" || echo "")
if [[ "$CACHE_HEADER" == *"max-age=300"* ]] || [[ "$CACHE_HEADER" == *"300"* ]]; then
    test_passed "Cache headers updated (5 minutes)"
elif [[ -n "$CACHE_HEADER" ]]; then
    test_warning "Cache headers: $CACHE_HEADER (verify it's not 1 year)"
else
    test_warning "Could not verify cache headers (file may not exist)"
fi
echo ""

echo "7. Checking Environment Variables..."
API_KEY_SET=$(kubectl exec -n $NAMESPACE deployment/$DEPLOYMENT -- printenv VITE_ELEVENLABS_API_KEY 2>/dev/null | head -c 10)
if [[ -n "$API_KEY_SET" ]]; then
    test_passed "ElevenLabs API key configured (${API_KEY_SET}...)"
else
    test_failed "ElevenLabs API key NOT set"
fi
echo ""

echo "8. Checking Recent Logs for Errors..."
ERROR_COUNT=$(kubectl logs -n $NAMESPACE deployment/$DEPLOYMENT --tail=100 --since=10m 2>/dev/null | grep -i "error\|cors\|failed" | grep -v "401" | wc -l)
if [[ $ERROR_COUNT -eq 0 ]]; then
    test_passed "No errors in recent logs"
else
    test_warning "$ERROR_COUNT error-like messages in logs (review manually)"
fi
echo ""

echo "9. Checking Service Connectivity..."
# Test Whisper service
WHISPER_SVC=$(kubectl get svc -n $NAMESPACE whisper-stt -o jsonpath='{.spec.clusterIP}' 2>/dev/null || echo "")
if [[ -n "$WHISPER_SVC" ]]; then
    test_passed "Whisper service found: $WHISPER_SVC"
else
    test_failed "Whisper service not found"
fi
echo ""

echo "10. Verifying nginx Configuration..."
NGINX_CONFIG=$(kubectl exec -n $NAMESPACE deployment/$DEPLOYMENT -- cat /etc/nginx/conf.d/default.conf 2>/dev/null | grep -c "api/elevenlabs" || echo "0")
if [[ $NGINX_CONFIG -gt 0 ]]; then
    test_passed "nginx has ElevenLabs proxy configuration"
else
    test_failed "nginx missing ElevenLabs proxy configuration"
fi
echo ""

echo "========================================="
echo "Verification Summary"
echo "========================================="
echo -e "${GREEN}Passed: $PASSED${NC}"
if [[ $FAILED -gt 0 ]]; then
    echo -e "${RED}Failed: $FAILED${NC}"
fi
echo ""

if [[ $FAILED -eq 0 ]]; then
    echo -e "${GREEN}🎉 All critical tests passed!${NC}"
    echo ""
    echo "Next Steps:"
    echo "1. Open https://nexusops.voiceagent.rmadhu.in"
    echo "2. Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)"
    echo "3. Open DevTools (F12) → Console tab"
    echo "4. Send a message to test TTS"
    echo "5. Verify no CORS errors and audio plays"
    echo ""
    echo "Expected Console Output:"
    echo "  ✅ [INFO] [ElevenLabs] Synthesizing: \"...\""
    echo "  ✅ [INFO] [ElevenLabs] Synthesis successful"
    echo ""
    echo "Should NOT see:"
    echo "  ❌ Access to fetch... blocked by CORS policy"
    exit 0
else
    echo -e "${RED}⚠️  Some tests failed. Review errors above.${NC}"
    exit 1
fi

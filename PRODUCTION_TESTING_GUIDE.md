#!/bin/bash
# Production Testing Script for DevOps Voice Companion

set -e

echo "🧪 DevOps Voice Companion - Production Test Suite"
echo "=================================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

NAMESPACE="devops-voice-agent"
APP_URL="https://nexusops.voiceagent.finspot.in"
FAILED_TESTS=0
PASSED_TESTS=0

# Test functions
test_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ PASSED${NC}: $2"
        ((PASSED_TESTS++))
    else
        echo -e "${RED}❌ FAILED${NC}: $2"
        ((FAILED_TESTS++))
    fi
}

echo "Test 1: Pod Status"
echo "-------------------"
kubectl get pods -n $NAMESPACE
POD_COUNT=$(kubectl get pods -n $NAMESPACE --field-selector=status.phase=Running | grep -c devops-voice-agent || true)
if [ "$POD_COUNT" -ge 2 ]; then
    test_result 0 "At least 2 application pods running"
else
    test_result 1 "Expected 2+ pods, found $POD_COUNT"
fi
echo ""

echo "Test 2: Health Endpoint"
echo "------------------------"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" $APP_URL/health)
if [ "$HTTP_CODE" = "200" ]; then
    test_result 0 "Health endpoint returns 200 OK"
else
    test_result 1 "Health endpoint returned $HTTP_CODE"
fi
echo ""

echo "Test 3: Main Application"
echo "-------------------------"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" $APP_URL)
if [ "$HTTP_CODE" = "200" ]; then
    test_result 0 "Main application accessible"
else
    test_result 1 "Main application returned $HTTP_CODE"
fi
echo ""

echo "Test 4: HTTPS/TLS"
echo "------------------"
if curl -s $APP_URL | grep -q "<!DOCTYPE html>"; then
    test_result 0 "HTTPS serving HTML content"
else
    test_result 1 "HTTPS not serving valid HTML"
fi
echo ""

echo "Test 5: Pod Restarts"
echo "---------------------"
RESTART_COUNT=$(kubectl get pods -n $NAMESPACE -o jsonpath='{range .items[*]}{.status.containerStatuses[*].restartCount}{"\n"}{end}' | awk '{sum+=$1} END {print sum}')
if [ "$RESTART_COUNT" -le 2 ]; then
    test_result 0 "Low restart count ($RESTART_COUNT restarts)"
else
    test_result 1 "High restart count ($RESTART_COUNT restarts)"
fi
echo ""

echo "Test 6: Service Endpoints"
echo "--------------------------"
SVC_COUNT=$(kubectl get svc -n $NAMESPACE | grep -c ClusterIP || true)
if [ "$SVC_COUNT" -ge 2 ]; then
    test_result 0 "Services configured ($SVC_COUNT services)"
else
    test_result 1 "Expected 2+ services, found $SVC_COUNT"
fi
echo ""

echo "Test 7: Application Logs"
echo "-------------------------"
ERROR_COUNT=$(kubectl logs -n $NAMESPACE deployment/devops-voice-agent --tail=100 --all-containers=true 2>&1 | grep -ic "error\|fatal\|critical" || true)
if [ "$ERROR_COUNT" -le 1 ]; then
    test_result 0 "No critical errors in logs"
else
    test_result 1 "Found $ERROR_COUNT errors in logs"
fi
echo ""

echo "Test 8: Whisper STT Service"
echo "----------------------------"
WHISPER_POD=$(kubectl get pods -n $NAMESPACE -l app=whisper-stt -o jsonpath='{.items[0].metadata.name}' 2>/dev/null || echo "")
if [ -n "$WHISPER_POD" ]; then
    WHISPER_STATUS=$(kubectl get pod $WHISPER_POD -n $NAMESPACE -o jsonpath='{.status.phase}')
    if [ "$WHISPER_STATUS" = "Running" ]; then
        test_result 0 "Whisper STT service running"
    else
        test_result 1 "Whisper STT status: $WHISPER_STATUS"
    fi
else
    test_result 1 "Whisper STT pod not found"
fi
echo ""

echo "Test 9: Resource Usage"
echo "-----------------------"
kubectl top pods -n $NAMESPACE 2>/dev/null || echo "Metrics not available (install metrics-server)"
echo ""

echo "Test 10: Ingress Configuration"
echo "--------------------------------"
INGRESS_COUNT=$(kubectl get ingress -n $NAMESPACE | grep -c devops-voice-agent || true)
if [ "$INGRESS_COUNT" -ge 1 ]; then
    test_result 0 "Ingress configured"
else
    test_result 1 "Ingress not found"
fi
echo ""

# Summary
echo "=================================================="
echo "Test Summary"
echo "=================================================="
echo -e "${GREEN}Passed: $PASSED_TESTS${NC}"
echo -e "${RED}Failed: $FAILED_TESTS${NC}"
echo ""

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed! Production is healthy.${NC}"
    exit 0
else
    echo -e "${RED}⚠️  Some tests failed. Check the output above.${NC}"
    exit 1
fi

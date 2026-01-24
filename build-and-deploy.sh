#!/bin/bash

# Build and Deploy Script for DevOps Voice Companion
# Builds Docker image, pushes to GitLab registry, and deploys to Kubernetes

set -e  # Exit on error

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
REGISTRY="registry.gitlab.com"
PROJECT="rajkumar.finspot/devops-livekit-client-voice-agent"
IMAGE_NAME="${REGISTRY}/${PROJECT}"
NEW_VERSION="v3.0.0-voice-assistant"  # New version with voice assistant features
NAMESPACE="devops-voice-agent"
DEPLOYMENT_NAME="devops-voice-agent"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}DevOps Voice Companion - Build & Deploy${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${YELLOW}New Version:${NC} ${GREEN}${NEW_VERSION}${NC}"
echo -e "${YELLOW}Image:${NC} ${IMAGE_NAME}:${NEW_VERSION}"
echo ""

# Step 1: Build Docker Image
echo -e "${BLUE}[1/7] Building Docker image...${NC}"
docker build -t ${IMAGE_NAME}:${NEW_VERSION} .

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Docker image built successfully${NC}"
else
    echo -e "${RED}✗ Docker build failed${NC}"
    exit 1
fi

# Also tag as latest
docker tag ${IMAGE_NAME}:${NEW_VERSION} ${IMAGE_NAME}:latest
echo -e "${GREEN}✓ Tagged as latest${NC}"

# Step 2: Check image size
echo -e "\n${BLUE}[2/7] Checking image size...${NC}"
IMAGE_SIZE=$(docker images ${IMAGE_NAME}:${NEW_VERSION} --format "{{.Size}}")
echo -e "${GREEN}✓ Image size: ${IMAGE_SIZE}${NC}"

# Step 3: Login to GitLab Registry
echo -e "\n${BLUE}[3/7] Logging in to GitLab Container Registry...${NC}"
echo -e "${YELLOW}Please enter your GitLab credentials${NC}"

# Check if already logged in
docker info | grep -q "registry.gitlab.com" 2>/dev/null
if [ $? -ne 0 ]; then
    docker login ${REGISTRY}
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ Login successful${NC}"
    else
        echo -e "${RED}✗ Login failed${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✓ Already logged in${NC}"
fi

# Step 4: Push image to registry
echo -e "\n${BLUE}[4/7] Pushing image to registry...${NC}"
echo -e "${YELLOW}Pushing ${IMAGE_NAME}:${NEW_VERSION}${NC}"
docker push ${IMAGE_NAME}:${NEW_VERSION}

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Image pushed successfully${NC}"
else
    echo -e "${RED}✗ Push failed${NC}"
    exit 1
fi

# Push latest tag
echo -e "${YELLOW}Pushing ${IMAGE_NAME}:latest${NC}"
docker push ${IMAGE_NAME}:latest
echo -e "${GREEN}✓ Latest tag pushed${NC}"

# Step 5: Update Kubernetes deployment
echo -e "\n${BLUE}[5/7] Updating Kubernetes deployment...${NC}"
kubectl set image deployment/${DEPLOYMENT_NAME} \
    devops-voice-agent=${IMAGE_NAME}:${NEW_VERSION} \
    -n ${NAMESPACE}

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Deployment updated${NC}"
else
    echo -e "${RED}✗ Deployment update failed${NC}"
    exit 1
fi

# Step 6: Wait for rollout to complete
echo -e "\n${BLUE}[6/7] Waiting for rollout to complete...${NC}"
kubectl rollout status deployment/${DEPLOYMENT_NAME} -n ${NAMESPACE} --timeout=5m

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Rollout completed successfully${NC}"
else
    echo -e "${RED}✗ Rollout failed or timed out${NC}"
    echo -e "${YELLOW}Checking pod status...${NC}"
    kubectl get pods -n ${NAMESPACE}
    echo -e "${YELLOW}Checking recent events...${NC}"
    kubectl get events -n ${NAMESPACE} --sort-by='.lastTimestamp' | tail -10
    exit 1
fi

# Step 7: Verify deployment
echo -e "\n${BLUE}[7/7] Verifying deployment...${NC}"

# Check pods
echo -e "${YELLOW}Pod Status:${NC}"
kubectl get pods -n ${NAMESPACE} -l app=devops-voice-agent

# Check if pods are running
RUNNING_PODS=$(kubectl get pods -n ${NAMESPACE} -l app=devops-voice-agent --field-selector=status.phase=Running --no-headers | wc -l)
TOTAL_PODS=$(kubectl get pods -n ${NAMESPACE} -l app=devops-voice-agent --no-headers | wc -l)

echo ""
echo -e "${YELLOW}Running Pods: ${GREEN}${RUNNING_PODS}/${TOTAL_PODS}${NC}"

if [ ${RUNNING_PODS} -eq ${TOTAL_PODS} ] && [ ${RUNNING_PODS} -gt 0 ]; then
    echo -e "${GREEN}✓ All pods are running${NC}"
else
    echo -e "${YELLOW}⚠ Some pods are not running yet${NC}"
fi

# Check deployment image
CURRENT_IMAGE=$(kubectl get deployment ${DEPLOYMENT_NAME} -n ${NAMESPACE} -o jsonpath='{.spec.template.spec.containers[0].image}')
echo -e "${YELLOW}Deployed Image: ${GREEN}${CURRENT_IMAGE}${NC}"

# Get pod logs (latest pod)
echo -e "\n${YELLOW}Recent logs from new pod:${NC}"
LATEST_POD=$(kubectl get pods -n ${NAMESPACE} -l app=devops-voice-agent --sort-by=.metadata.creationTimestamp --no-headers | tail -1 | awk '{print $1}')
if [ ! -z "$LATEST_POD" ]; then
    kubectl logs ${LATEST_POD} -n ${NAMESPACE} --tail=20 || echo -e "${YELLOW}Logs not available yet${NC}"
fi

# Test endpoint
echo -e "\n${YELLOW}Testing production endpoint...${NC}"
RESPONSE=$(curl -k -s -o /dev/null -w "%{http_code}" https://nexusops.voiceagent.rmadhu.in)
if [ "${RESPONSE}" == "200" ]; then
    echo -e "${GREEN}✓ Production endpoint responding: ${RESPONSE}${NC}"
else
    echo -e "${YELLOW}⚠ Production endpoint response: ${RESPONSE}${NC}"
fi

# Summary
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Deployment Summary${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}✓ Build Complete${NC}"
echo -e "${GREEN}✓ Image Pushed:${NC} ${IMAGE_NAME}:${NEW_VERSION}"
echo -e "${GREEN}✓ Deployment Updated${NC}"
echo -e "${GREEN}✓ Rollout Complete${NC}"
echo -e "${GREEN}✓ Pods Running: ${RUNNING_PODS}/${TOTAL_PODS}${NC}"
echo ""
echo -e "${YELLOW}Production URLs:${NC}"
echo -e "  • https://nexusops.voiceagent.rmadhu.in"
echo -e "  • https://nexusops.voiceagent.finspot.in"
echo ""
echo -e "${YELLOW}What's New in ${NEW_VERSION}:${NC}"
echo -e "  • Real-time voice assistant (VAD + STT + LLM + TTS)"
echo -e "  • Streaming conversations (<500ms latency possible)"
echo -e "  • 9 new voice components"
echo -e "  • Performance optimization profiles"
echo -e "  • Comprehensive metrics & analytics"
echo -e "  • Mobile optimization"
echo -e "  • Production-ready deployment"
echo ""
echo -e "${GREEN}🎉 Deployment successful!${NC}"
echo -e "\n${YELLOW}Next steps:${NC}"
echo -e "  1. Open: https://nexusops.voiceagent.rmadhu.in"
echo -e "  2. Scroll to 'Real-Time Voice Assistant'"
echo -e "  3. Click 'Start Voice Assistant'"
echo -e "  4. Test voice conversation!"
echo ""
echo -e "${BLUE}========================================${NC}"

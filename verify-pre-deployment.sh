#!/bin/bash

# Pre-Deployment Verification Script
# Systematically checks all components before deployment

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

CHECKLIST_FILE="PRE_DEPLOYMENT_CHECKLIST.md"
STATUS_FILE="pre-deployment-status.log"

# Clear previous status
> $STATUS_FILE

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Pre-Deployment Verification Started${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Function to log status
log_status() {
    local item=$1
    local status=$2
    local message=$3

    echo "[$status] $item: $message" >> $STATUS_FILE

    if [ "$status" == "PASS" ]; then
        echo -e "${GREEN}✓${NC} $item: $message"
    elif [ "$status" == "FAIL" ]; then
        echo -e "${RED}✗${NC} $item: $message"
    elif [ "$status" == "WARN" ]; then
        echo -e "${YELLOW}⚠${NC} $item: $message"
    else
        echo -e "${BLUE}ℹ${NC} $item: $message"
    fi
}

# 1. DOCKERFILE CONFIGURATION
echo -e "\n${BLUE}[1/10] Checking Dockerfile...${NC}"

if [ -f "Dockerfile" ]; then
    log_status "Dockerfile" "PASS" "Found"

    # Check multi-stage build
    if grep -q "FROM.*AS builder" Dockerfile; then
        log_status "Dockerfile" "PASS" "Multi-stage build detected"
    else
        log_status "Dockerfile" "WARN" "No multi-stage build found"
    fi

    # Check health check
    if grep -q "HEALTHCHECK" Dockerfile; then
        log_status "Dockerfile" "PASS" "Health check configured"
    else
        log_status "Dockerfile" "FAIL" "No health check found"
    fi

    # Check .env copy (should not be there in production)
    if grep -q "COPY .env" Dockerfile; then
        log_status "Dockerfile" "WARN" "Copying .env file - should use build args instead"
    fi
else
    log_status "Dockerfile" "FAIL" "Not found"
fi

# 2. FRONTEND BUILD
echo -e "\n${BLUE}[2/10] Checking Frontend...${NC}"

if [ -f "package.json" ]; then
    log_status "Frontend" "PASS" "package.json found"

    # Check if node_modules exists
    if [ -d "node_modules" ]; then
        log_status "Frontend" "PASS" "Dependencies installed"
    else
        log_status "Frontend" "WARN" "Dependencies not installed - run: npm install"
    fi

    # Check TypeScript config
    if [ -f "tsconfig.json" ]; then
        log_status "Frontend" "PASS" "TypeScript configured"
    fi

    # Check Vite config
    if [ -f "vite.config.ts" ]; then
        log_status "Frontend" "PASS" "Vite configured"
    fi

    # Check if dist exists (built)
    if [ -d "dist" ]; then
        DIST_SIZE=$(du -sh dist | cut -f1)
        log_status "Frontend" "PASS" "Build exists (size: $DIST_SIZE)"
    else
        log_status "Frontend" "WARN" "No build found - run: npm run build"
    fi
else
    log_status "Frontend" "FAIL" "package.json not found"
fi

# 3. BACKEND SERVICES
echo -e "\n${BLUE}[3/10] Checking Backend Services...${NC}"

# Check Ollama
if curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
    MODEL_COUNT=$(curl -s http://localhost:11434/api/tags | grep -o '"name"' | wc -l)
    log_status "Ollama" "PASS" "Running ($MODEL_COUNT models)"
else
    log_status "Ollama" "FAIL" "Not accessible at localhost:11434"
fi

# Check Whisper (optional)
if curl -s http://localhost:9000/health > /dev/null 2>&1; then
    log_status "Whisper" "PASS" "Running"
else
    log_status "Whisper" "INFO" "Not running (optional - using cloud STT)"
fi

# Check n8n
if curl -s http://localhost:5678/healthz > /dev/null 2>&1; then
    log_status "n8n" "PASS" "Running"
else
    log_status "n8n" "WARN" "Not accessible at localhost:5678"
fi

# 4. DATABASE SCHEMA
echo -e "\n${BLUE}[4/10] Checking Database...${NC}"

if [ -d "supabase" ]; then
    log_status "Database" "PASS" "Supabase directory found"

    # Check migrations
    if [ -d "supabase/migrations" ]; then
        MIGRATION_COUNT=$(ls -1 supabase/migrations/*.sql 2>/dev/null | wc -l)
        log_status "Database" "PASS" "$MIGRATION_COUNT migrations found"
    fi
else
    log_status "Database" "INFO" "No local Supabase directory"
fi

# 5. N8N WORKFLOWS
echo -e "\n${BLUE}[5/10] Checking n8n Workflows...${NC}"

if [ -d "n8n-workflows" ]; then
    WORKFLOW_COUNT=$(ls -1 n8n-workflows/*.json 2>/dev/null | wc -l)
    log_status "n8n" "PASS" "$WORKFLOW_COUNT workflow files found"
else
    log_status "n8n" "INFO" "No n8n-workflows directory"
fi

if [ -f "workflows_list.json" ]; then
    log_status "n8n" "PASS" "Workflows list exported"
fi

# 6. ENVIRONMENT VARIABLES
echo -e "\n${BLUE}[6/10] Checking Environment Variables...${NC}"

if [ -f ".env.example" ]; then
    log_status "Environment" "PASS" ".env.example found"

    # Count required variables
    VAR_COUNT=$(grep -c "^VITE_" .env.example 2>/dev/null || echo "0")
    log_status "Environment" "INFO" "$VAR_COUNT environment variables defined"
else
    log_status "Environment" "FAIL" ".env.example not found"
fi

if [ -f ".env" ]; then
    log_status "Environment" "WARN" ".env found (should not be committed)"

    # Check critical variables
    if grep -q "VITE_ELEVENLABS_API_KEY" .env; then
        log_status "Environment" "PASS" "ElevenLabs API key configured"
    fi

    if grep -q "VITE_SUPABASE_URL" .env; then
        log_status "Environment" "PASS" "Supabase configured"
    fi
fi

# 7. KUBERNETES MANIFESTS
echo -e "\n${BLUE}[7/10] Checking Kubernetes Manifests...${NC}"

K8S_COUNT=$(ls -1 k8s*.yaml 2>/dev/null | wc -l)
if [ $K8S_COUNT -gt 0 ]; then
    log_status "Kubernetes" "PASS" "$K8S_COUNT manifest files found"

    # Check specific files
    for file in k8s-deployment.yaml k8s-whisper.yaml k8s-monitoring.yaml; do
        if [ -f "$file" ]; then
            log_status "Kubernetes" "PASS" "$file exists"
        fi
    done
else
    log_status "Kubernetes" "WARN" "No k8s manifest files found"
fi

# Check for k8s/ directory
if [ -d "k8s" ]; then
    K8S_DIR_COUNT=$(ls -1 k8s/*.yaml 2>/dev/null | wc -l)
    log_status "Kubernetes" "PASS" "k8s/ directory with $K8S_DIR_COUNT files"
fi

# 8. SECURITY
echo -e "\n${BLUE}[8/10] Security Checks...${NC}"

# Check .gitignore
if [ -f ".gitignore" ]; then
    if grep -q ".env" .gitignore; then
        log_status "Security" "PASS" ".env excluded from git"
    else
        log_status "Security" "FAIL" ".env not in .gitignore"
    fi

    if grep -q "node_modules" .gitignore; then
        log_status "Security" "PASS" "node_modules excluded"
    fi
fi

# Check for secrets in code
if grep -r "sk-" src/ --include="*.ts" --include="*.tsx" 2>/dev/null | grep -v "placeholder" > /dev/null; then
    log_status "Security" "FAIL" "Potential API keys found in source code"
else
    log_status "Security" "PASS" "No hardcoded API keys in source"
fi

# Check nginx config
if [ -f "nginx.conf" ]; then
    log_status "Security" "PASS" "nginx.conf found"

    if grep -q "add_header" nginx.conf; then
        log_status "Security" "PASS" "Security headers configured"
    fi
fi

# 9. DOCUMENTATION
echo -e "\n${BLUE}[9/10] Checking Documentation...${NC}"

DOCS=(
    "README.md"
    "VOICE_ASSISTANT_GUIDE.md"
    "PRODUCTION_DEPLOYMENT.md"
    "PROJECT_COMPLETE.md"
)

for doc in "${DOCS[@]}"; do
    if [ -f "$doc" ]; then
        log_status "Documentation" "PASS" "$doc exists"
    else
        log_status "Documentation" "WARN" "$doc missing"
    fi
done

# 10. VOICE ASSISTANT COMPONENTS
echo -e "\n${BLUE}[10/10] Checking Voice Assistant Components...${NC}"

COMPONENTS=(
    "src/lib/vadService.ts"
    "src/lib/audioChunker.ts"
    "src/lib/streamingSTT.ts"
    "src/lib/streamingLLM.ts"
    "src/lib/streamingTTS.ts"
    "src/lib/voiceMetrics.ts"
    "src/lib/optimizedConfig.ts"
    "src/components/VAPICompleteDemo.tsx"
    "src/components/DevOpsVoiceAssistant.tsx"
)

for component in "${COMPONENTS[@]}"; do
    if [ -f "$component" ]; then
        log_status "Components" "PASS" "$(basename $component) exists"
    else
        log_status "Components" "FAIL" "$(basename $component) missing"
    fi
done

# SUMMARY
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Verification Summary${NC}"
echo -e "${BLUE}========================================${NC}\n"

PASS_COUNT=$(grep -c "\[PASS\]" $STATUS_FILE || echo "0")
FAIL_COUNT=$(grep -c "\[FAIL\]" $STATUS_FILE || echo "0")
WARN_COUNT=$(grep -c "\[WARN\]" $STATUS_FILE || echo "0")
INFO_COUNT=$(grep -c "\[INFO\]" $STATUS_FILE || echo "0")

echo -e "${GREEN}✓ PASS:${NC} $PASS_COUNT"
echo -e "${RED}✗ FAIL:${NC} $FAIL_COUNT"
echo -e "${YELLOW}⚠ WARN:${NC} $WARN_COUNT"
echo -e "${BLUE}ℹ INFO:${NC} $INFO_COUNT"

echo -e "\nDetailed log saved to: ${BLUE}$STATUS_FILE${NC}"

# Deployment readiness
echo -e "\n${BLUE}========================================${NC}"
if [ $FAIL_COUNT -eq 0 ]; then
    echo -e "${GREEN}✓ DEPLOYMENT READY${NC}"
    echo -e "No critical failures found."
    echo -e "\nNext steps:"
    echo -e "1. Review warnings in $STATUS_FILE"
    echo -e "2. Build Docker image: ${BLUE}docker build -t devops-voice-companion:v1.0.0 .${NC}"
    echo -e "3. Test locally: ${BLUE}docker run -p 8080:80 devops-voice-companion:v1.0.0${NC}"
    echo -e "4. Push to registry and deploy to Kubernetes"
else
    echo -e "${RED}✗ NOT READY FOR DEPLOYMENT${NC}"
    echo -e "Please fix $FAIL_COUNT critical issue(s) before deploying."
    echo -e "\nReview failed checks in: ${BLUE}$STATUS_FILE${NC}"
fi
echo -e "${BLUE}========================================${NC}"

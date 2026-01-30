#!/bin/bash
set -e

echo "🚀 Deploying SwarmGuard AI to Kubernetes..."

# 1. Apply Namespace
echo "→ Creating Namespace..."
kubectl apply -f k8s/01-namespace.yaml

# 2. Check for Secrets
if ! kubectl get secret swarmguard-secrets -n swarmguard > /dev/null 2>&1; then
    echo "⚠️  Secret 'swarmguard-secrets' not found!"
    echo "   Please create it using k8s/02-secrets-template.yaml as a reference."
    echo "   Running: cp k8s/02-secrets-template.yaml k8s/02-secrets.yaml"
    if [ ! -f k8s/02-secrets.yaml ]; then
        cp k8s/02-secrets-template.yaml k8s/02-secrets.yaml
    fi
    echo "   ❌ PLEASE EDIT 'k8s/02-secrets.yaml' with real API keys and run this script again."
    exit 1
else
    echo "→ Secrets found."
fi

# 3. Apply Redis
echo "→ Deploying Redis..."
kubectl apply -f k8s/03-redis.yaml

# 4. Apply App
echo "→ Deploying Application..."
kubectl apply -f k8s/04-app.yaml

echo "✅ Deployment commands sent."
echo "   Monitor status with: kubectl get pods -n swarmguard -w"
echo "   Access service with: kubectl get svc -n swarmguard"

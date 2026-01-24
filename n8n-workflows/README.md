# n8n Workflow Import Guide

## 📁 Workflow Files

I've created 5 separate JSON files ready for import:

1. **1-kubernetes-controller.json** - Pod management, scaling, restarts
2. **2-incident-responder.json** - Auto-create incidents in your platform
3. **3-database-health-backup.json** - PostgreSQL/MySQL health checks
4. **4-prometheus-alert-handler.json** - Automated alert remediation
5. **5-log-analyzer.json** - AI-powered log analysis

## 🚀 How to Import

### Step 1: Open n8n
Go to: `https://santhira.n8n.rmadhu.in/`

### Step 2: Import Each Workflow
For each JSON file:

1. Click **"Add Workflow"** (top right)
2. Click the **3-dot menu** → **"Import from JSON"**
3. Open the JSON file in a text editor
4. **Copy the entire content**
5. **Paste** into n8n
6. Click **"Import"**
7. Click **"Save"**

### Step 3: Configure Credentials

#### For Database Health & Backup (File #3):
- Click on **"Postgres Check"** node
- Add PostgreSQL credentials:
  - Host: `pg-cluster`
  - Port: `5432`
  - Database: `postgres`
  - User: `postgres`
  - Password: `Le#!Finspot2026!`
- Click on **"MySQL Check"** node
- Add MySQL credentials:
  - Host: `mysql-master`
  - Port: `3306`
  - User: `root`
  - Password: `Le#!Finspot2026!`

#### For Kubernetes Controller (File #1):
- Add Kubernetes credentials (if not already configured)
- Point to your cluster

#### For Incident Responder (File #2):
- Update Teams webhook URL (replace `...` with your actual webhook)
- Configure WhatsApp API if needed

### Step 4: Activate Workflows
- Toggle the **"Active"** switch (top right) for each workflow

## ✅ Test the Workflows

### Test Database Health:
```bash
curl -X POST https://santhira.n8n.rmadhu.in/webhook/db/health-check
```

### Test Incident Creation:
```bash
curl -X POST https://santhira.n8n.rmadhu.in/webhook/incident/notify \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Incident",
    "message": "Testing from NexusOps",
    "severity": "high"
  }'
```

### Test Kubernetes:
```bash
curl -X POST https://santhira.n8n.rmadhu.in/webhook/k8s/pod-status \
  -H "Content-Type: application/json" \
  -d '{"namespace": "default"}'
```

## 🎯 Recommended Import Order

1. **Start with #3** (Database Health) - Easiest to test
2. **Then #2** (Incident Responder) - Integrates with your platform
3. **Then #4** (Prometheus Alerts) - Connects to monitoring
4. **Then #1** (Kubernetes) - Requires K8s credentials
5. **Finally #5** (Log Analyzer) - Most complex

## 📝 Notes

- All workflows use your production URLs
- Incident workflows create tickets in `fs-le-dev-inc.finspot.in`
- Database credentials are already in the JSON (you just need to add them in n8n)
- Prometheus alerts will auto-create incidents when configured

## 🆘 Troubleshooting

**Workflow not triggering?**
- Check the workflow is **Active** (toggle switch)
- Verify the webhook URL is correct
- Check n8n logs for errors

**Credentials not working?**
- Double-check the hostname (e.g., `pg-cluster` not `localhost`)
- Verify the password matches exactly
- Test connection in n8n credential settings

**Incident not created?**
- Check your incident platform API is accessible
- Verify the API endpoint: `/api/incidents`
- Check n8n execution logs for the response

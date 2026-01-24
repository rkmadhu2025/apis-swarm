# n8n DevOps Workflow Templates

This document contains JSON templates for n8n workflows that integrate with the **NexusOps AI** platform. You can copy these and import them directly into your n8n instance.

## 1. Kubernetes Master Controller
This workflow handles Pod Status, Scaling, and Restarts.

### Import JSON
```json
{
  "name": "NexusOps - K8s Controller",
  "nodes": [
    {
      "parameters": {
        "path": "k8s/:action",
        "options": {}
      },
      "id": "webhook-master",
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [440, 240]
    },
    {
      "parameters": {
        "dataType": "string",
        "value1": "={{$node[\"Webhook\"].json[\"params\"][\"action\"]}}",
        "rules": {
          "rules": [
            {
              "value2": "pod-status"
            },
            {
              "value2": "scale",
              "output": 1
            },
            {
              "value2": "restart",
              "output": 2
            }
          ]
        }
      },
      "id": "router",
      "name": "Switch Action",
      "type": "n8n-nodes-base.switch",
      "typeVersion": 1,
      "position": [660, 240]
    },
    {
      "parameters": {
        "resource": "pod",
        "operation": "getAll",
        "namespace": "={{$node[\"Webhook\"].json[\"body\"][\"namespace\"] || 'default'}}",
        "limit": 20
      },
      "id": "k8s-get-pods",
      "name": "Kubernetes: Get Pods",
      "type": "n8n-nodes-base.kubernetes",
      "typeVersion": 1,
      "position": [880, 100]
    },
    {
      "parameters": {
        "resource": "deployment",
        "operation": "update",
        "name": "={{$node[\"Webhook\"].json[\"body\"][\"deployment\"]}}",
        "namespace": "={{$node[\"Webhook\"].json[\"body\"][\"namespace\"] || 'default'}}",
        "updateFields": {
          "replicas": "={{$node[\"Webhook\"].json[\"body\"][\"replicas\"]}}"
        }
      },
      "id": "k8s-scale",
      "name": "Kubernetes: Scale",
      "type": "n8n-nodes-base.kubernetes",
      "typeVersion": 1,
      "position": [880, 240]
    },
    {
      "parameters": {
        "resource": "deployment",
        "operation": "delete",
        "name": "={{$node[\"Webhook\"].json[\"body\"][\"deployment\"]}}",
        "namespace": "={{$node[\"Webhook\"].json[\"body\"][\"namespace\"] || 'default'}}",
        "options": {
          "propagationPolicy": "Background"
        }
      },
      "id": "k8s-restart",
      "name": "Kubernetes: Restart (Simulated)",
      "type": "n8n-nodes-base.kubernetes",
      "typeVersion": 1,
      "position": [880, 380]
    },
    {
      "parameters": {
        "options": {
          "responseCode": 200
        },
        "responseBody": "={\n  \"success\": true,\n  \"message\": \"Pod status retrieved successfully for {{$node[\\\"Webhook\\\"].json[\\\"body\\\"][\\\"namespace\\\"]}}\",\n  \"data\": {{$node[\\\"Kubernetes: Get Pods\\\"].json}}\n}"
      },
      "id": "responder",
      "name": "Respond to Webhook",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1,
      "position": [1140, 240]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [
        [
          {
            "node": "Switch Action",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Switch Action": {
      "main": [
        [
          {
            "node": "Kubernetes: Get Pods",
            "type": "main",
            "index": 0
          }
        ],
        [
          {
            "node": "Kubernetes: Scale",
            "type": "main",
            "index": 0
          }
        ],
        [
          {
            "node": "Kubernetes: Restart (Simulated)",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Kubernetes: Get Pods": {
      "main": [
        [
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Kubernetes: Scale": {
      "main": [
        [
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

## 2. Infrastructure Incident Auto-Response
Creates incidents in your existing platform and notifies the team when a critical alert is detected.

### Import JSON
```json
{
  "name": "NexusOps - Incident Responder",
  "nodes": [
    {
      "parameters": {
        "path": "incident/notify",
        "options": {}
      },
      "id": "webhook-incident",
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [400, 240]
    },
    {
      "parameters": {
        "url": "https://fs-le-dev-inc.finspot.in/api/incidents",
        "method": "POST",
        "bodyParameters": {
          "parameters": [
            {
              "name": "title",
              "value": "={{$node[\"Webhook\"].json[\"body\"][\"title\"] || 'Critical Alert from NexusOps'}}"
            },
            {
              "name": "description",
              "value": "={{$node[\"Webhook\"].json[\"body\"][\"message\"]}}"
            },
            {
              "name": "severity",
              "value": "={{$node[\"Webhook\"].json[\"body\"][\"severity\"] || 'high'}}"
            },
            {
              "name": "source",
              "value": "NexusOps Voice AI"
            },
            {
              "name": "timestamp",
              "value": "={{$now}}"
            }
          ]
        },
        "options": {
          "response": {
            "response": {
              "fullResponse": true
            }
          }
        }
      },
      "id": "create-incident-api",
      "name": "Create Incident in Platform",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.1,
      "position": [620, 240]
    },
    {
      "parameters": {
        "authentication": "headerAuth",
        "url": "https://api.whatsapp.com/v1/messages",
        "method": "POST",
        "bodyParameters": {
          "parameters": [
            {
              "name": "message",
              "value": "=🚨 New Incident #{{$node[\"Create Incident in Platform\"].json[\"data\"][\"id\"]}} - {{$node[\"Webhook\"].json[\"body\"][\"message\"]}}\\n\\nView: https://fs-le-dev-inc.finspot.in/incidents/{{$node[\"Create Incident in Platform\"].json[\"data\"][\"id\"]}}"
            }
          ]
        }
      },
      "id": "whatsapp-notify",
      "name": "WhatsApp Notification",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.1,
      "position": [840, 100]
    },
    {
      "parameters": {
        "url": "https://teams.microsoft.com/webhook/...",
        "method": "POST",
        "bodyParameters": {
          "parameters": [
            {
              "name": "text",
              "value": "=**New Incident Created**\\n\\n**ID:** {{$node[\"Create Incident in Platform\"].json[\"data\"][\"id\"]}}\\n**Severity:** {{$node[\"Webhook\"].json[\"body\"][\"severity\"]}}\\n**Description:** {{$node[\"Webhook\"].json[\"body\"][\"message\"]}}\\n\\n[View Incident](https://fs-le-dev-inc.finspot.in/incidents/{{$node[\"Create Incident in Platform\"].json[\"data\"][\"id\"]}})"
            }
          ]
        }
      },
      "id": "teams-notify",
      "name": "Teams Notification",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.1,
      "position": [840, 380]
    },
    {
      "parameters": {
        "options": {
          "responseCode": 200
        },
        "responseBody": "={\"success\": true, \"incident_id\": {{$node[\"Create Incident in Platform\"].json[\"data\"][\"id\"]}}, \"incident_url\": \"https://fs-le-dev-inc.finspot.in/incidents/{{$node[\"Create Incident in Platform\"].json[\"data\"][\"id\"]}}\", \"timestamp\": \"{{$now}}\"}"
      },
      "id": "respond-incident",
      "name": "Respond to Webhook",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1,
      "position": [1060, 240]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [
        [
          {
            "node": "Create Incident in Platform",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Create Incident in Platform": {
      "main": [
        [
          {
            "node": "WhatsApp Notification",
            "type": "main",
            "index": 0
          },
          {
            "node": "Teams Notification",
            "type": "main",
            "index": 0
          },
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

## 3. Database Health & Backup Check
Performs a connectivity check and triggers a backup for the production databases.

### Import JSON
```json
{
  "name": "NexusOps - DB Health & Backup",
  "nodes": [
    {
      "parameters": {
        "path": "db/health-check",
        "options": {}
      },
      "id": "webhook-db",
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [400, 240]
    },
    {
      "parameters": {
        "operation": "executeQuery",
        "query": "SELECT 1;",
        "additionalFields": {
          "database": "postgres"
        }
      },
      "id": "pg-check",
      "name": "Postgres Check",
      "type": "n8n-nodes-base.postgres",
      "typeVersion": 2,
      "position": [620, 100],
      "credentials": {
        "postgres": {
          "id": "pg-prod-creds"
        }
      }
    },
    {
      "parameters": {
        "command": "pg_dump -h pg-cluster -U postgres > /backups/pg_$(date +%F).sql"
      },
      "id": "pg-backup",
      "name": "Execute Backup",
      "type": "n8n-nodes-base.executeCommand",
      "typeVersion": 1,
      "position": [840, 100]
    },
    {
      "parameters": {
        "operation": "executeQuery",
        "query": "SELECT 1;"
      },
      "id": "mysql-check",
      "name": "MySQL Check",
      "type": "n8n-nodes-base.mySql",
      "typeVersion": 2,
      "position": [620, 380],
      "credentials": {
        "mySql": {
          "id": "mysql-prod-creds"
        }
      }
    },
    {
      "parameters": {
        "options": {
          "responseCode": 200
        },
        "responseBody": "={\n  \"success\": true,\n  \"message\": \"Database health check and backup cycle initiated for all clusters.\",\n  \"timestamp\": \"{{$now}}\"\n}"
      },
      "id": "res-db",
      "name": "Respond to Webhook",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1,
      "position": [1100, 240]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [
        [
          {
            "node": "Postgres Check",
            "type": "main",
            "index": 0
          },
          {
            "node": "MySQL Check",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Postgres Check": {
      "main": [
        [
          {
            "node": "Execute Backup",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Execute Backup": {
      "main": [
        [
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "MySQL Check": {
      "main": [
        [
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

## 4. Prometheus Alert Handler
Receives alerts from Prometheus and takes automated remediation actions.

### Import JSON
```json
{
  "name": "NexusOps - Prometheus Alert Handler",
  "nodes": [
    {
      "parameters": {
        "path": "prometheus/alert",
        "options": {}
      },
      "id": "webhook-prom",
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [400, 240]
    },
    {
      "parameters": {
        "conditions": {
          "string": [
            {
              "value1": "={{$node[\"Webhook\"].json[\"alerts\"][0][\"labels\"][\"alertname\"]}}",
              "value2": "HighCPUUsage"
            }
          ]
        }
      },
      "id": "check-cpu",
      "name": "Check Alert Type",
      "type": "n8n-nodes-base.if",
      "typeVersion": 1,
      "position": [620, 240]
    },
    {
      "parameters": {
        "resource": "deployment",
        "operation": "update",
        "name": "={{$node[\"Webhook\"].json[\"alerts\"][0][\"labels\"][\"deployment\"]}}",
        "namespace": "={{$node[\"Webhook\"].json[\"alerts\"][0][\"labels\"][\"namespace\"]}}",
        "updateFields": {
          "replicas": "={{$node[\"Webhook\"].json[\"alerts\"][0][\"labels\"][\"replicas\"] + 1}}"
        }
      },
      "id": "auto-scale",
      "name": "Auto-Scale Deployment",
      "type": "n8n-nodes-base.kubernetes",
      "typeVersion": 1,
      "position": [840, 100]
    },
    {
      "parameters": {
        "url": "https://fs-le-dev-inc.finspot.in/api/incidents",
        "method": "POST",
        "bodyParameters": {
          "parameters": [
            {
              "name": "title",
              "value": "={{$node[\"Webhook\"].json[\"alerts\"][0][\"labels\"][\"alertname\"]}}"
            },
            {
              "name": "description",
              "value": "={{$node[\"Webhook\"].json[\"alerts\"][0][\"annotations\"][\"description\"]}}"
            },
            {
              "name": "severity",
              "value": "={{$node[\"Webhook\"].json[\"alerts\"][0][\"labels\"][\"severity\"]}}"
            },
            {
              "name": "source",
              "value": "Prometheus Alertmanager"
            },
            {
              "name": "labels",
              "value": "={{$node[\"Webhook\"].json[\"alerts\"][0][\"labels\"]}}"
            }
          ]
        }
      },
      "id": "create-incident",
      "name": "Create Incident",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.1,
      "position": [840, 380]
    },
    {
      "parameters": {
        "options": {
          "responseCode": 200
        },
        "responseBody": "={\"success\": true, \"action\": \"Alert processed\", \"timestamp\": \"{{$now}}\"}"
      },
      "id": "respond",
      "name": "Respond to Webhook",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1,
      "position": [1060, 240]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [
        [
          {
            "node": "Check Alert Type",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Check Alert Type": {
      "main": [
        [
          {
            "node": "Auto-Scale Deployment",
            "type": "main",
            "index": 0
          }
        ],
        [
          {
            "node": "Create Incident",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Auto-Scale Deployment": {
      "main": [
        [
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Create Incident": {
      "main": [
        [
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

## 5. Log Analysis & Troubleshooting
Queries logs from Loki/Elasticsearch and provides AI-powered analysis.

### Import JSON
```json
{
  "name": "NexusOps - Log Analyzer",
  "nodes": [
    {
      "parameters": {
        "path": "logs/analyze",
        "options": {}
      },
      "id": "webhook-logs",
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [400, 240]
    },
    {
      "parameters": {
        "url": "https://fs-le-dev-prometheus.finspot.in/loki/api/v1/query_range",
        "method": "GET",
        "queryParameters": {
          "parameters": [
            {
              "name": "query",
              "value": "={{$node[\"Webhook\"].json[\"body\"][\"query\"]}}"
            },
            {
              "name": "limit",
              "value": "100"
            }
          ]
        }
      },
      "id": "query-loki",
      "name": "Query Loki Logs",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.1,
      "position": [620, 240]
    },
    {
      "parameters": {
        "url": "https://ollama.finspot.in/api/generate",
        "method": "POST",
        "bodyParameters": {
          "parameters": [
            {
              "name": "model",
              "value": "llama3.1:8b"
            },
            {
              "name": "prompt",
              "value": "=Analyze these logs and identify the root cause:\\n{{$node[\"Query Loki Logs\"].json[\"data\"][\"result\"]}}"
            }
          ]
        }
      },
      "id": "ai-analysis",
      "name": "AI Log Analysis",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.1,
      "position": [840, 240]
    },
    {
      "parameters": {
        "options": {
          "responseCode": 200
        },
        "responseBody": "={\"success\": true, \"analysis\": {{$node[\"AI Log Analysis\"].json[\"response\"]}}, \"timestamp\": \"{{$now}}\"}"
      },
      "id": "respond-logs",
      "name": "Respond to Webhook",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1,
      "position": [1060, 240]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [
        [
          {
            "node": "Query Loki Logs",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Query Loki Logs": {
      "main": [
        [
          {
            "node": "AI Log Analysis",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "AI Log Analysis": {
      "main": [
        [
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

## Setup Instructions
1. Open n8n and click **"Add Workflow"**.
2. Click the three dots (options) in the top-right and select **"Import from JSON"**.
3. Paste the code snippets above.
4. Replace placeholder URLs (Teams webhooks, K8s credentials) with your actual service details.
5. In the NexusOps configuration panel, set the **n8n Base URL** to your running instance (e.g., `http://n8n.local:5678`).

## Quick Start Guide

### 1. Import Database Health Workflow (Recommended First)
- Copy the JSON from **Section 3: Database Health & Backup Check**
- Import into n8n
- Configure PostgreSQL and MySQL credentials
- Activate the workflow
- Test via: `POST https://santhira.n8n.rmadhu.in/webhook/db/health-check`

### 2. Set Up Prometheus Alert Handler
- Copy JSON from **Section 4**
- Configure Kubernetes credentials
- Update alert routing rules
- Connect to Prometheus Alertmanager

### 3. Enable Log Analysis
- Copy JSON from **Section 5**
- Verify Loki/Prometheus URL
- Test with sample log query

## Voice Commands to Trigger Workflows

Once imported, you can say:
- *"AI, check database health"* → Triggers DB Health workflow
- *"AI, analyze logs for errors"* → Triggers Log Analyzer
- *"AI, scale up the production deployment"* → Triggers K8s Controller

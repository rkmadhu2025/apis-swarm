import { useActivityLog } from './activityLog';
import { logger } from './logger';

export function useSecurityAudit() {
  const { addLog } = useActivityLog();

  const auditConfigChange = (service: string, change: string, status: 'success' | 'error' = 'success') => {
    addLog({
      type: 'SECURITY',
      message: `Configuration update for ${service}: ${change}`,
      status: status,
      metadata: { service, action: 'config_update' }
    });
  };

  const auditAccess = (resource: string, action: string, status: 'success' | 'error' = 'success') => {
    addLog({
      type: 'SECURITY',
      message: `Access ${action} to ${resource}`,
      status: status,
      metadata: { resource, action }
    });
  };

  const auditWorkflow = (name: string, status: 'success' | 'error') => {
    addLog({
      type: 'WORKFLOW',
      message: `Workflow ${name} ${status === 'success' ? 'completed successfully' : 'failed'}`,
      status: status,
      metadata: { workflow: name }
    });
  };

  return { auditConfigChange, auditAccess, auditWorkflow };
}

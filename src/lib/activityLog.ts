import { useState, useEffect } from 'react';
import { logger } from './logger';

export type ActivityType = 
  | 'SECURITY' 
  | 'WORKFLOW' 
  | 'CHAT' 
  | 'SYSTEM' 
  | 'VOICE' 
  | 'KNOWLEDGE';

export interface ActivityEntry {
  id: string;
  timestamp: string;
  type: ActivityType;
  message: string;
  status: 'success' | 'warning' | 'error' | 'info';
  metadata?: any;
}

const STORAGE_KEY = 'nexusops_activity_logs';
const MAX_LOGS = 50;

export function useActivityLog() {
  const [logs, setLogs] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    const savedLogs = localStorage.getItem(STORAGE_KEY);
    if (savedLogs) {
      try {
        setLogs(JSON.parse(savedLogs));
      } catch (e) {
        logger.error('Failed to parse activity logs from storage', { error: e });
      }
    }
  }, []);

  const addLog = (entry: Omit<ActivityEntry, 'id' | 'timestamp'>) => {
    const newEntry: ActivityEntry = {
      ...entry,
      id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
    };

    setLogs(prev => {
      const updated = [newEntry, ...prev].slice(0, MAX_LOGS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    // Mirror to professional logger
    const logLevel = entry.status === 'error' ? 'error' : 
                    entry.status === 'warning' ? 'warn' : 'info';
    
    logger[logLevel](`[Activity:${entry.type}] ${entry.message}`, entry.metadata);
  };

  const clearLogs = () => {
    localStorage.removeItem(STORAGE_KEY);
    setLogs([]);
  };

  return { logs, addLog, clearLogs };
}

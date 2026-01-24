type LogLevel = "debug" | "info" | "warn" | "error";

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: any;
  context?: string;
}

class Logger {
  private isDevelopment = import.meta.env.DEV;
  private logs: LogEntry[] = [];
  private maxLogs = 100;
  private context?: string;

  constructor(context?: string) {
    this.context = context;
  }

  private log(level: LogLevel, message: string, ...args: any[]) {
    const timestamp = new Date().toISOString();
    const contextPrefix = this.context ? `[${this.context}]` : "";
    const prefix = `${timestamp} [${level.toUpperCase()}]${contextPrefix}`;

    // Store log entry
    this.logs.push({
      timestamp,
      level,
      message,
      data: args.length > 0 ? args : undefined,
      context: this.context,
    });

    // Keep only last N logs
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Console output
    if (!this.isDevelopment && level === "debug") return;

    const consoleArgs = args.length > 0 ? [prefix, message, ...args] : [prefix, message];

    switch (level) {
      case "error":
        console.error(...consoleArgs);
        // TODO: Send to error tracking service (Sentry, LogRocket)
        break;
      case "warn":
        console.warn(...consoleArgs);
        break;
      case "info":
        console.info(...consoleArgs);
        break;
      case "debug":
        console.log(...consoleArgs);
        break;
    }
  }

  debug(message: string, ...args: any[]) {
    this.log("debug", message, ...args);
  }

  info(message: string, ...args: any[]) {
    this.log("info", message, ...args);
  }

  warn(message: string, ...args: any[]) {
    this.log("warn", message, ...args);
  }

  error(message: string, ...args: any[]) {
    this.log("error", message, ...args);
  }

  getLogs(level?: LogLevel): LogEntry[] {
    if (level) {
      return this.logs.filter(log => log.level === level);
    }
    return [...this.logs];
  }

  clearLogs() {
    this.logs = [];
  }

  // Create a child logger with context
  child(context: string): Logger {
    return new Logger(this.context ? `${this.context}:${context}` : context);
  }
}

// Global logger instance
export const logger = new Logger();

// Create contextual loggers
export const createLogger = (context: string) => new Logger(context);

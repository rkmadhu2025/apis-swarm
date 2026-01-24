import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { captureException, addBreadcrumb } from "@/lib/errorTracking";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  componentName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  eventId: string | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    eventId: null,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("🔴 Uncaught error:", error, errorInfo);

    this.setState({ errorInfo });

    // Send to error tracking service
    captureException(error, {
      component: this.props.componentName || "Unknown",
      extra: {
        componentStack: errorInfo.componentStack,
      },
      tags: {
        errorBoundary: "true",
      },
    });

    // Add breadcrumb for debugging
    addBreadcrumb({
      category: "error-boundary",
      message: `Error caught in ${this.props.componentName || "ErrorBoundary"}`,
      level: "error",
      data: {
        errorMessage: error.message,
        errorName: error.name,
      },
    });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
          <div className="glass-card p-8 max-w-lg w-full">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-destructive" />
              </div>
              
              <h2 className="text-2xl font-bold mb-2 text-foreground">
                Something went wrong
              </h2>
              
              <p className="text-muted-foreground mb-6">
                {this.state.error?.message || "An unexpected error occurred"}
              </p>

              {import.meta.env.DEV && this.state.errorInfo && (
                <details className="w-full mb-6 text-left">
                  <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground mb-2">
                    Error Details (Development Only)
                  </summary>
                  <pre className="text-xs bg-muted/50 p-4 rounded-lg overflow-auto max-h-48 border border-border">
                    {this.state.error?.stack}
                    {"\n\n"}
                    {this.state.errorInfo.componentStack}
                  </pre>
                </details>
              )}

              <div className="flex gap-3">
                <Button 
                  onClick={this.handleReset}
                  className="bg-gradient-to-r from-aurora-1 to-aurora-2"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reload Application
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={() => window.history.back()}
                >
                  Go Back
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

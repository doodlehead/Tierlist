import { Component, type ReactNode } from "react";
import { Alert, Button } from "@mui/material";
import { trackError } from "../analytics/analytics";

interface Props {
  fallback: ReactNode;
  children: ReactNode;
}

// React only catches rendering errors, including failed lazy imports, in a class.
// It logs them to the console itself.
export default class ErrorBoundary extends Component<
  Props,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    trackError(error, "screen");
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// Reloading also picks up new file names after a deploy, which a retry can't.
export function CrashAlert({ children }: { children: ReactNode }) {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" onClick={() => location.reload()}>
          Reload
        </Button>
      }
    >
      {children}
    </Alert>
  );
}

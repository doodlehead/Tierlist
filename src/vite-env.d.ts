/// <reference types="vite/client" />

interface ImportMetaEnv {
  // PostHog's public project key. Without it, nothing is counted.
  readonly VITE_POSTHOG_KEY?: string;
}

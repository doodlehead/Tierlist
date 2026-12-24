import posthog from "posthog-js/dist/module.slim";
import { AnalyticsExtensions } from "posthog-js/dist/extension-bundles";

// A shared link holds someone's whole ranking in its query, so only the plain
// address may leave the browser.
const plainAddress = (value: unknown) =>
  typeof value === "string" && /^https?:/.test(value)
    ? value.replace(/[?#].*$/s, "")
    : value;

export function start(key: string) {
  posthog.init(key, {
    // vercel.json passes this on to PostHog.
    api_host: "/relay",
    ui_host: "https://us.posthog.com",
    cookieless_mode: "always",
    person_profiles: "never",
    capture_pageview: "history_change",
    // Only page visits and the events in analytics.ts. No recordings, clicks or
    // scripts and settings from PostHog.
    disable_session_recording: true,
    autocapture: false,
    rageclick: false,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    capture_performance: false,
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    extensionClasses: {
      historyAutocapture: AnalyticsExtensions.historyAutocapture,
    },
    before_send: (event) => {
      if (!event) return event;
      // The page's title can be a category that someone typed.
      const { title, ...properties } = event.properties;
      if (!event.event.startsWith("$")) properties.title = title;
      for (const name in properties)
        properties[name] = plainAddress(properties[name]);
      return { ...event, properties };
    },
  });
}

export default posthog;

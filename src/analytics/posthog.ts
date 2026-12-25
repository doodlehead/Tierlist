import posthog from "posthog-js/dist/module.slim";
import {
  AnalyticsExtensions,
  ErrorTrackingExtensions,
} from "posthog-js/dist/extension-bundles";
// Measures page speed. PostHog would otherwise fetch this from its own servers.
import "posthog-js/dist/web-vitals";
import { withoutQueries, withoutQuotes } from "./redact";

export function start(key: string) {
  posthog.init(key, {
    // vercel.json passes this on to PostHog.
    api_host: "/relay",
    ui_host: "https://us.posthog.com",
    cookieless_mode: "always",
    person_profiles: "never",
    capture_pageview: "history_change",
    // Only page visits, page speed, errors and the events in analytics.ts. No
    // recordings, clicks or scripts and settings from PostHog.
    disable_session_recording: true,
    autocapture: false,
    rageclick: false,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    capture_performance: {
      web_vitals: true,
      // Would name the slowest picture, which can give away a typed list.
      web_vitals_attribution: false,
      network_timing: false,
    },
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    extensionClasses: {
      historyAutocapture: AnalyticsExtensions.historyAutocapture,
      webVitalsAutocapture: AnalyticsExtensions.webVitalsAutocapture,
      // Only sends what trackError reports.
      exceptions: ErrorTrackingExtensions.exceptions,
    },
    before_send: (event) => {
      if (!event) return event;
      // The page's title can be a category that someone typed.
      const { title, ...properties } = event.properties;
      if (!event.event.startsWith("$")) properties.title = title;
      if (event.event === "$exception")
        properties.$exception_list = withoutQuotes(properties.$exception_list);
      return { ...event, properties: withoutQueries(properties) };
    },
  });
}

export default posthog;

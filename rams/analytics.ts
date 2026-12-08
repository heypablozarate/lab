import {
  isGoogleAnalyticsCollectionDisabled,
  trackGaPageView,
} from "@/lib/ga-events";
import {
  GOOGLE_ANALYTICS_ID,
  isPublicAnalyticsUrl,
  resolvePublicAnalyticsReferrer,
  setPublicAnalyticsDocumentEligibility,
} from "@/lib/public-analytics";

// Count the introduction and catalog as separate documents. Catalog hash navigation and embedded previews do not send another pageview.
const page = new URL(window.location.href);
page.hash = "";
if (
  window.top === window &&
  (page.pathname === "/rams" || page.pathname === "/rams/catalog") &&
  !document.documentElement.hasAttribute("data-rams-catalog-redirect") &&
  isPublicAnalyticsUrl(page) &&
  !isGoogleAnalyticsCollectionDisabled()
) {
  setPublicAnalyticsDocumentEligibility(true);
  trackGaPageView({
    pageLocation: page.href,
    pageReferrer: resolvePublicAnalyticsReferrer({
      documentReferrer: document.referrer,
    }),
  });

  const load = () => {
    window.clearTimeout(timeout);
    window.removeEventListener("pointerdown", load, true);
    window.removeEventListener("keydown", load, true);
    if (isGoogleAnalyticsCollectionDisabled()) return;

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_ID}`;
    document.head.append(script);
  };
  const timeout = window.setTimeout(load, 10_000);
  window.addEventListener("pointerdown", load, { capture: true, passive: true });
  window.addEventListener("keydown", load, { capture: true });
}

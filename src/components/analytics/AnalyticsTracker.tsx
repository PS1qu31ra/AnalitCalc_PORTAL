import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { logEvent } from "firebase/analytics";
import { getPortalAnalytics } from "@/lib/firebase";

/**
 * Registra navegação interna sem enviar e-mail, UID ou outros dados pessoais.
 * O evento customizado complementa a coleta automática padrão do GA4.
 */
export default function AnalyticsTracker() {
  const location = useLocation();
  const lastTrackedPath = useRef("");

  useEffect(() => {
    const pagePath = `${location.pathname}${location.search}`;
    if (lastTrackedPath.current === pagePath) return;
    lastTrackedPath.current = pagePath;

    let active = true;
    void getPortalAnalytics().then((analytics) => {
      if (!active || !analytics) return;
      logEvent(analytics, "portal_navigation", {
        page_path: pagePath,
        page_title: document.title,
        page_location: window.location.href,
      });
    });

    return () => {
      active = false;
    };
  }, [location.pathname, location.search]);

  return null;
}

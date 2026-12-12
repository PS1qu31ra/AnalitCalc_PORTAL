import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { LanguageProvider } from "./components/i18n/LanguageProvider";
import App from "./App";
import AnalyticsTracker from "./components/analytics/AnalyticsTracker";
import "./global.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter><LanguageProvider><AnalyticsTracker /><App /></LanguageProvider></BrowserRouter>
  </React.StrictMode>
);

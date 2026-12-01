"use client";

import { useEffect } from "react";

// Registers /service-worker.js so browsers treat the site as an installable app.
// Skipped in development so the worker never interferes with hot reloading.
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).catch((err) => {
      console.error("Service worker registration failed:", err);
    });
  }, []);
  return null;
}

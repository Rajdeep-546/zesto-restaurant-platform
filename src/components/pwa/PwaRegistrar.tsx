"use client";

import { useEffect, useState } from "react";
import { WifiOff, Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegistrar() {
  const [offline, setOffline] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  return (
    <>
      {offline && (
        <div
          role="status"
          className="fixed top-0 inset-x-0 z-[100] bg-charcoal text-cream px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 text-mango" />
          You&apos;re offline — browsing cached menu. Checkout pauses until you reconnect.
        </div>
      )}
      {installPrompt && !dismissed && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-3 rounded-2xl bg-charcoal text-cream px-4 py-3 shadow-warm-lg border border-white/10 max-w-xs">
          <div className="w-9 h-9 rounded-xl bg-chilli flex items-center justify-center shrink-0 font-display font-black text-lg">
            Z
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold leading-tight">Install ZESTO App</p>
            <p className="text-[11px] text-cream/70">Faster ordering & live tracking</p>
          </div>
          <button
            onClick={handleInstall}
            className="ml-auto inline-flex items-center gap-1 rounded-full bg-mango text-charcoal px-3 py-1.5 text-xs font-bold hover:brightness-95 transition"
          >
            <Download className="w-3 h-3" /> Add
          </button>
          <button
            onClick={() => setDismissed(true)}
            aria-label="Dismiss install banner"
            className="text-cream/50 hover:text-cream"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "error_auto_install_dismissed_v1";

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isStandalone) return;

    const wasDismissed = window.localStorage.getItem(DISMISS_KEY) === "1";
    if (wasDismissed) return;

    const ua = window.navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);

    if (isIos && isSafari) {
      setIsIosSafari(true);
      setDismissed(false);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDismissed(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore
    }
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDismissed(true);
      }
      setDeferredPrompt(null);
      return;
    }
    if (isIosSafari) {
      setShowIosGuide((prev) => !prev);
    }
  };

  if (dismissed || (!deferredPrompt && !isIosSafari)) {
    return null;
  }

  return (
    <div className="border-b border-[#222834] bg-[#13171F] px-3 py-2.5 text-slate-100">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#090B0E]">
            <Smartphone className="h-5 w-5 text-[#EF4444]" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-xs font-bold tracking-wide text-white sm:text-sm">
              Install ERROR AUTOMOTIVE App
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {isIosSafari
                ? "Add to Home Screen for 1-tap fitment & order tracking"
                : "Fast offline garage, instant fitment & deal alerts"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleInstallClick}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#EF4444] px-3.5 text-xs font-bold text-white transition hover:bg-red-600 active:scale-[0.98]"
          >
            <Download className="h-4 w-4" />
            <span>{isIosSafari ? "How to Install" : "Install App"}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install banner"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#222834] bg-[#090B0E] text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isIosSafari && showIosGuide && (
        <div className="mx-auto mt-2.5 max-w-7xl rounded-xl border border-[#222834] bg-[#090B0E] p-3 text-xs text-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#F59E0B]">
              <Share className="h-4 w-4" /> 1. Tap Share in Safari
            </span>
            <span className="text-slate-500">→</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <PlusSquare className="h-4 w-4 text-[#EF4444]" /> 2. Select &ldquo;Add to Home Screen&rdquo;
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ResponsiveSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  desktopMode?: "drawer" | "modal";
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function ResponsiveSheet({
  open,
  onClose,
  title,
  subtitle,
  desktopMode = "drawer",
  children,
  footer,
}: ResponsiveSheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const isDrawer = desktopMode === "drawer";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Panel: bottom sheet on mobile (<768px), drawer or modal on desktop (>=768px) */}
      <div
        className={
          isDrawer
            ? "relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-2xl border border-[#222834] bg-[#13171F] shadow-2xl md:fixed md:top-0 md:right-0 md:bottom-0 md:max-h-none md:w-full md:max-w-md md:rounded-none md:rounded-l-2xl md:border-r-0"
            : "relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-2xl border border-[#222834] bg-[#13171F] shadow-2xl md:max-w-lg md:rounded-2xl"
        }
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden">
          <span className="h-1.5 w-12 rounded-full bg-[#222834]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#222834] px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate font-display text-base font-bold text-white sm:text-lg">
              {title}
            </h2>
            {subtitle && (
              <p className="truncate text-xs text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#222834] bg-[#090B0E] text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>

        {/* Optional footer */}
        {footer && (
          <div className="border-t border-[#222834] bg-[#090B0E]/90 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

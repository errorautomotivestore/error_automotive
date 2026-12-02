"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Instagram,
  Sparkles,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { storeConfig } from "@/lib/store-config";

export function StoryHighlightsStrip() {
  const { stories } = useStore();
  const activeStories = useMemo(
    () => stories.filter((s) => s.active !== false),
    [stories]
  );

  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const goNext = useCallback(() => {
    setOpenIndex((prev) => {
      if (prev === null) return null;
      if (prev + 1 >= activeStories.length) return null;
      return prev + 1;
    });
  }, [activeStories.length]);

  const goPrev = useCallback(() => {
    setOpenIndex((prev) => {
      if (prev === null) return null;
      return Math.max(0, prev - 1);
    });
  }, []);

  useEffect(() => {
    if (openIndex === null) return;
    const timer = setTimeout(goNext, 6500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenIndex(null);
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [openIndex, goNext, goPrev]);

  const currentStory =
    openIndex !== null ? activeStories[openIndex] || null : null;

  return (
    <>
      {/* Horizontal Offer Status Highlights Strip */}
      <section aria-label="Instagram and Offer Status Highlights">
        <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none sm:gap-5">
          {/* Option 4: Fixed First Circle — Instagram Story Ring */}
          <a
            href={storeConfig.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Follow ${storeConfig.instagramHandle} on Instagram`}
            className="group flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 text-center sm:w-[78px]"
          >
            <div className="relative h-14 w-14 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] p-[2.5px] transition group-hover:scale-105 sm:h-16 sm:w-16">
              <div className="flex h-full w-full items-center justify-center rounded-full border-2 border-white bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white">
                <Instagram className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
            </div>
            <span className="w-full truncate text-[11px] font-bold text-[#DD2A7B] transition group-hover:text-[#8134AF] sm:text-xs">
              @error_auto
            </span>
          </a>

          {activeStories.map((story, idx) => (
            <button
              key={story.id}
              type="button"
              onClick={() => setOpenIndex(idx)}
              className="group flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 text-center sm:w-[78px]"
            >
              <div className="relative h-14 w-14 rounded-full bg-gradient-to-tr from-[#0F294A] via-[#2563EB] to-[#38BDF8] p-[2.5px] transition group-hover:scale-105 sm:h-16 sm:w-16">
                <div className="h-full w-full overflow-hidden rounded-full border-2 border-white bg-[#151A22]">
                  <img
                    src={story.image || "/products/splitter.jpg"}
                    alt={story.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <span className="w-full truncate text-[11px] font-semibold text-[#111318] transition group-hover:text-[#0F294A] sm:text-xs">
                {story.title}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Interactive Story Status Viewer Modal */}
      {currentStory && openIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={currentStory.title}
        >
          <div className="relative flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-[#0B0D11] text-white sm:h-[82vh] sm:max-h-[760px] sm:rounded-3xl sm:border sm:border-white/15 sm:shadow-2xl">
            {/* Top Progress Segments + Controls */}
            <div className="relative z-20 space-y-2.5 bg-gradient-to-b from-black/80 to-transparent px-3 pt-3 pb-6">
              <div className="flex gap-1.5">
                {activeStories.map((st, idx) => (
                  <div
                    key={st.id}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                  >
                    <div
                      className={`h-full rounded-full bg-white transition-all ${
                        idx < openIndex
                          ? "w-full"
                          : idx === openIndex
                          ? "w-full"
                          : "w-0"
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <img
                    src="/logo.png"
                    alt="Error Automotive"
                    className="h-7 w-auto object-contain"
                  />
                  <div className="leading-tight">
                    <p className="text-xs font-extrabold tracking-wide text-white">
                      {currentStory.title}
                    </p>
                    <p className="text-[10px] font-semibold text-sky-300 uppercase">
                      {currentStory.badge || "OFFER"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenIndex(null)}
                  aria-label="Close offer highlight"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Fullscreen Highlight Image + Left/Right Tap Navigation */}
            <div className="relative flex-1 overflow-hidden">
              <img
                src={currentStory.image || "/products/splitter.jpg"}
                alt={currentStory.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />

              {/* Left / Right Invisible Tap Zones */}
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous highlight"
                className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-pointer"
              />
              <button
                type="button"
                onClick={goNext}
                aria-label="Next highlight"
                className="absolute inset-y-0 right-0 z-10 w-1/3 cursor-pointer"
              />

              {/* Prev / Next Visual Arrows on Desktop */}
              {openIndex > 0 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous slide"
                  className="pointer-events-auto absolute top-1/2 left-2.5 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/80 sm:flex"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {openIndex + 1 < activeStories.length && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next slide"
                  className="pointer-events-auto absolute top-1/2 right-2.5 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/80 sm:flex"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Bottom Offer Overlay + Admin-Configured Shop Now CTA */}
            <div className="relative z-20 space-y-3 bg-gradient-to-t from-black via-black/95 to-black/70 px-5 pt-4 pb-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F294A] px-3 py-1 text-[11px] font-bold tracking-wide text-white uppercase">
                <Sparkles className="h-3 w-3 text-sky-300" />
                {currentStory.badge || "SPECIAL OFFER"}
              </span>

              <h2 className="font-display text-xl leading-tight font-extrabold text-white">
                {currentStory.title}
              </h2>

              {currentStory.offerText && (
                <p className="text-xs leading-relaxed text-zinc-200 sm:text-sm">
                  {currentStory.offerText}
                </p>
              )}

              <Link
                href={currentStory.ctaHref || "/products"}
                onClick={() => setOpenIndex(null)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-extrabold text-[#111318] shadow-lg transition hover:bg-zinc-200"
              >
                <span>{currentStory.ctaLabel || "Shop Now"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

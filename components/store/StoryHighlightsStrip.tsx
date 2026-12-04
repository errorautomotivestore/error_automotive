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
import { StoryHighlight } from "@/lib/types";

const VIEWED_STORIES_STORAGE_KEY = "error_auto_viewed_stories_v1";
const INSTAGRAM_STORY_KEY = "instagram-profile";

function getStorySeenKey(story: StoryHighlight): string {
  return `${story.id}::${story.title}|${story.image}|${story.offerText}|${story.badge}`;
}

export function StoryHighlightsStrip() {
  const { stories } = useStore();
  const activeStories = useMemo(
    () => stories.filter((s) => s.active !== false),
    [stories]
  );

  const [viewedMap, setViewedMap] = useState<Record<string, boolean>>({});
  const [modalStories, setModalStories] = useState<StoryHighlight[]>([]);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(VIEWED_STORIES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, boolean>;
        if (parsed && typeof parsed === "object") {
          setViewedMap(parsed);
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const markKeysViewed = useCallback((keys: string[]) => {
    setViewedMap((prev) => {
      if (keys.every((k) => prev[k])) return prev;
      const next = { ...prev };
      keys.forEach((k) => {
        next[k] = true;
      });
      try {
        window.localStorage.setItem(
          VIEWED_STORIES_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const displayStories = useMemo(() => {
    const unviewed = activeStories.filter((s) => !viewedMap[getStorySeenKey(s)]);
    const viewed = activeStories.filter((s) => viewedMap[getStorySeenKey(s)]);
    return [...unviewed, ...viewed];
  }, [activeStories, viewedMap]);

  const closeViewer = useCallback(() => {
    setOpenIndex(null);
    setModalStories([]);
  }, []);

  const openStoryAt = useCallback(
    (idx: number) => {
      const snapshot = [...displayStories];
      const chosen = snapshot[idx];
      if (chosen) {
        markKeysViewed([getStorySeenKey(chosen)]);
      }
      setModalStories(snapshot);
      setOpenIndex(idx);
    },
    [displayStories, markKeysViewed]
  );

  const goNext = useCallback(() => {
    setOpenIndex((prev) => {
      if (prev === null) return null;
      if (prev + 1 >= modalStories.length) {
        setModalStories([]);
        return null;
      }
      return prev + 1;
    });
  }, [modalStories.length]);

  const goPrev = useCallback(() => {
    setOpenIndex((prev) => {
      if (prev === null) return null;
      return Math.max(0, prev - 1);
    });
  }, []);

  useEffect(() => {
    if (openIndex === null) return;
    const activeSlide = modalStories[openIndex];
    if (activeSlide) {
      markKeysViewed([getStorySeenKey(activeSlide)]);
    }
    const timer = setTimeout(goNext, 6500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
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
  }, [openIndex, modalStories, markKeysViewed, goNext, goPrev, closeViewer]);

  const currentStory =
    openIndex !== null ? modalStories[openIndex] || null : null;
  const igSeen = Boolean(viewedMap[INSTAGRAM_STORY_KEY]);

  return (
    <>
      {/* Horizontal Offer Status Highlights Strip */}
      <section aria-label="Instagram and Offer Status Highlights">
        <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none sm:gap-5">
          {/* Fixed First Circle — Instagram Story Ring (ring removes once viewed) */}
          <a
            href={storeConfig.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => markKeysViewed([INSTAGRAM_STORY_KEY])}
            aria-label={`Follow ${storeConfig.instagramHandle} on Instagram`}
            className="group flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 text-center sm:w-[78px]"
          >
            <div
              className={`relative h-14 w-14 rounded-full transition-all duration-200 group-hover:scale-105 sm:h-16 sm:w-16 ${
                igSeen
                  ? "bg-transparent p-0"
                  : "bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] p-[2.5px]"
              }`}
            >
              <div
                className={`flex h-full w-full items-center justify-center rounded-full text-white transition-all duration-200 ${
                  igSeen
                    ? "border border-[#ECEDEF] bg-zinc-600 opacity-85"
                    : "border-2 border-white bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]"
                }`}
              >
                <Instagram className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
            </div>
            <span
              className={`w-full truncate text-[11px] transition sm:text-xs ${
                igSeen
                  ? "font-medium text-zinc-500"
                  : "font-bold text-[#DD2A7B] group-hover:text-[#8134AF]"
              }`}
            >
              @error_auto
            </span>
          </a>

          {displayStories.map((story, idx) => {
            const seen = Boolean(viewedMap[getStorySeenKey(story)]);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => openStoryAt(idx)}
                className="group flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 text-center sm:w-[78px]"
              >
                <div
                  className={`relative h-14 w-14 rounded-full transition-all duration-200 group-hover:scale-105 sm:h-16 sm:w-16 ${
                    seen
                      ? "bg-transparent p-0"
                      : "bg-gradient-to-tr from-[#0F294A] via-[#2563EB] to-[#38BDF8] p-[2.5px]"
                  }`}
                >
                  <div
                    className={`h-full w-full overflow-hidden rounded-full bg-[#151A22] transition-all duration-200 ${
                      seen
                        ? "border border-[#ECEDEF] opacity-80"
                        : "border-2 border-white"
                    }`}
                  >
                    <img
                      src={story.image || "/logo.png"}
                      alt={story.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <span
                  className={`w-full truncate text-[11px] transition sm:text-xs ${
                    seen
                      ? "font-medium text-zinc-500"
                      : "font-semibold text-[#111318] group-hover:text-[#0F294A]"
                  }`}
                >
                  {story.title}
                </span>
              </button>
            );
          })}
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
                {modalStories.map((st, idx) => (
                  <div
                    key={st.id}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                  >
                    <div
                      className={`h-full rounded-full bg-white transition-all ${
                        idx <= openIndex ? "w-full" : "w-0"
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
                  onClick={closeViewer}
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
                src={currentStory.image || "/logo.png"}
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
              {openIndex + 1 < modalStories.length && (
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
                onClick={closeViewer}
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

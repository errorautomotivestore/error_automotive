"use client";

import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

export function FlashCountdown({ endsAt }: { endsAt?: string }) {
  const [remainingText, setRemainingText] = useState("14:22:09");

  useEffect(() => {
    const targetMs = endsAt
      ? new Date(endsAt).getTime()
      : Date.now() + 14 * 3600 * 1000;

    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setRemainingText("05:59:59");
      } else {
        setRemainingText(formatRemaining(diff));
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  return (
    <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#0F294A]/15 bg-[#F4F5F7] px-3 py-1 text-[11px] font-bold text-[#0F294A]">
      <Clock className="h-3.5 w-3.5 text-[#0F294A]" />
      <span>Ends in {remainingText}</span>
    </span>
  );
}

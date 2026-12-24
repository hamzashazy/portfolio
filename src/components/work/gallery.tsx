"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import type { Category, Screenshot } from "@/data/types";
import { cn } from "@/lib/utils";
import { DeviceFrame } from "./device-frame";

export function Gallery({ shots, title, category }: { shots: Screenshot[]; title: string; category: Category }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const shot = shots[index];
  const portrait = shot.frame === "phone";

  const go = (next: number) => setIndex((next + shots.length) % shots.length);

  return (
    <div>
      <div className={cn("relative overflow-hidden rounded-2xl border border-border bg-card", portrait ? "aspect-[16/11] sm:aspect-[16/9]" : "aspect-[16/10]")}>
        <div className="absolute inset-0">
          <DeviceFrame shot={shot} title={title} category={category} sizes="(min-width: 1280px) 1080px, 90vw" priority={index === 0} />
        </div>
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          aria-label="Open full size"
          className="absolute top-3 right-3 z-10 inline-flex size-9 pointer-coarse:size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground backdrop-blur transition-colors hover:text-foreground"
        >
          <Maximize2 className="size-4" />
        </button>
        {shots.length > 1 ? (
          <>
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous screenshot" className="absolute top-1/2 left-3 z-10 inline-flex size-9 pointer-coarse:size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/80 backdrop-blur transition-colors hover:text-primary">
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next screenshot" className="absolute top-1/2 right-3 z-10 inline-flex size-9 pointer-coarse:size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/80 backdrop-blur transition-colors hover:text-primary">
              <ChevronRight className="size-4" />
            </button>
          </>
        ) : null}
      </div>
      <p className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>{shot.alt}</span>
        <span>
          {index + 1} / {shots.length}
        </span>
      </p>
      {shots.length > 1 ? (
        <ul className="scrollbar-none mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Screenshots">
          {shots.map((s, i) => (
            <li key={s.src} className="shrink-0">
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Show screenshot ${i + 1}: ${s.alt}`}
                aria-current={i === index}
                className={cn(
                  "relative block h-16 w-24 cursor-pointer overflow-hidden rounded-lg border transition-all duration-200",
                  i === index ? "border-primary ring-2 ring-primary/30" : "border-border opacity-70 hover:opacity-100",
                )}
              >
                <Image src={s.src} alt="" fill sizes="96px" className="object-cover object-top" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {/* A lazy image inside a closed dialog is not downloaded. */}
      <dialog
        ref={dialog}
        aria-label={shot.alt}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto h-[92dvh] w-[96vw] max-w-none rounded-2xl border border-border bg-background p-2 text-foreground"
      >
        <div className="relative h-full w-full">
          <Image src={shot.src} alt={shot.alt} fill sizes="96vw" className="object-contain" />
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
            className="absolute top-2 right-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <X className="size-4" />
          </button>
        </div>
      </dialog>
    </div>
  );
}

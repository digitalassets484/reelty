"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

export type HomeVideo = { src: string; title: string; poster?: string };

/**
 * Home page explainer videos. They play muted, one after another, like a
 * gallery. "Play with sound" restarts the current one with audio; after that,
 * each video still rolls into the next when it ends.
 */
export function HomeVideos({ videos }: { videos: HomeVideo[] }) {
  const [i, setI] = useState(0);
  const [muted, setMuted] = useState(true);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = muted;
    v.play().catch(() => {
      /* autoplay refused: the controls are still there */
    });
  }, [i, muted]);

  if (!videos.length) return null;
  const cur = videos[i % videos.length];

  const go = (n: number) => {
    setI(n);
  };

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-ink shadow-2xl ring-1 ring-ink/10">
        <video
          key={cur.src}
          ref={ref}
          src={cur.src}
          poster={cur.poster}
          controls={!muted}
          autoPlay
          muted={muted}
          playsInline
          preload="metadata"
          onEnded={() => go((i + 1) % videos.length)}
          className="aspect-video w-full"
        />
        {muted && (
          <button
            type="button"
            onClick={() => {
              if (ref.current) ref.current.currentTime = 0;
              setMuted(false);
            }}
            className="absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink shadow-lg transition hover:bg-white/90"
          >
            <Volume2 size={16} /> Play with sound
          </button>
        )}
        {!muted && (
          <button
            type="button"
            aria-label="Mute"
            onClick={() => setMuted(true)}
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur"
          >
            <VolumeX size={16} />
          </button>
        )}
      </div>
      {videos.length > 1 && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {videos.map((v, n) => (
            <button
              key={v.src}
              type="button"
              onClick={() => go(n)}
              className={`chip px-4 py-2 text-sm ring-1 transition ${
                n === i % videos.length
                  ? "bg-brand text-white ring-brand"
                  : "bg-white text-ink/70 ring-ink/10 hover:ring-ink/25"
              }`}
            >
              {v.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

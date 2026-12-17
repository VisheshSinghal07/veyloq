"use client";

import { Maximize2, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props = { name: "platform" | "nfc"; label: string; chapters: readonly (readonly [string, number])[] };

/**
 * A silent film that plays itself while on screen, with its chapters underneath as the controls.
 * Visitors who ask for less motion get the still picture until they press play.
 */
export function Film({ name, label, chapters }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  // Set once the visitor presses pause, so scrolling back does not start it again.
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const player = video.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) player.pause();
      else if (!calm && !stopped.current) player.play().catch(() => {});
    }, { threshold: 0.5 });
    watch.observe(player);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const follow = () => {
      const player = video.current!;
      const now = player.currentTime;
      const at = chapters.findLastIndex(([, from]) => now >= from);
      const from = chapters[at][1], to = chapters[at + 1]?.[1] ?? player.duration;
      setChapter(at);
      bar.current?.style.setProperty("--done", String(Math.min(1, (now - from) / (to - from || 1))));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [playing, chapters]);

  // On a phone the chapters scroll sideways; keep the current one in view without moving the page.
  useEffect(() => {
    const strip = bar.current!;
    const item = strip.children[chapter] as HTMLElement;
    strip.scrollTo({ left: item.offsetLeft - strip.offsetLeft - strip.clientWidth / 3, behavior: "smooth" });
  }, [chapter]);

  const toggle = () => {
    const player = video.current!;
    stopped.current = !player.paused;
    if (player.paused) player.play().catch(() => {});
    else player.pause();
  };

  const jump = (index: number) => {
    const player = video.current!;
    stopped.current = false;
    player.currentTime = chapters[index][1] + 0.4; // past the dip to black between scenes
    setChapter(index);
    bar.current?.style.setProperty("--done", "0");
    player.play().catch(() => {});
  };

  // iPhones only let the video itself go full screen.
  const enlarge = () => {
    const player = video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (player.requestFullscreen) void player.requestFullscreen();
    else player.webkitEnterFullscreen?.();
  };

  return (
    <div className="lp-player" data-reveal>
      <div className="lp-screen">
        <video ref={video} muted loop playsInline preload="none" poster={`/media/${name}.jpg`} aria-label={label}
          onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
          <source src={`/media/${name}.mp4`} type="video/mp4" />
        </video>
        <div className="lp-controls">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"}>
            {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          </button>
          <button type="button" onClick={enlarge} aria-label="Full screen"><Maximize2 className="size-4" aria-hidden /></button>
        </div>
      </div>
      <div ref={bar} className="lp-chapters" role="group" aria-label={`${label}: chapters`}>
        {chapters.map(([title], i) => (
          <button key={title} type="button" aria-current={i === chapter ? "step" : undefined} data-past={i < chapter || undefined} onClick={() => jump(i)}>
            <span>{title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

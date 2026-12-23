"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/** The sign-in film: a muted loop beside the form. It never starts with reduced motion on,
 *  and it can always be paused. */
export function LoginFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [src, setSrc] = useState<string | null>(null);

  // 4K (3840x2160) only where the screen can show it; 1080p everywhere else.
  useEffect(() => {
    const px = window.innerWidth * (window.devicePixelRatio || 1);
    setSrc(px >= 2400 ? "/login-film-4k.mp4" : "/login-film.mp4");
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [src]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
    else { v.pause(); setPlaying(false); }
  };

  return (
    <section className="si-film" aria-label="Tool Connected film">
      <video ref={ref} src={src ?? undefined} poster="/login-film-poster.jpg" muted loop playsInline preload="auto" aria-hidden="true" />
      <div className="si-cap">
        <div className="si-eyebrow">Out of the box, onto the job</div>
        <p>Every tool that leaves the box has a name next to it.</p>
      </div>
      <button type="button" className="si-play" onClick={toggle} aria-label={playing ? "Pause the film" : "Play the film"} aria-pressed={!playing}>
        {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
      </button>
    </section>
  );
}

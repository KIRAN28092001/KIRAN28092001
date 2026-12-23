"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/** The sign-in film: a muted loop beside the form. It never starts with reduced motion on,
 *  and it can always be paused. */
export function LoginFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
    else { v.pause(); setPlaying(false); }
  };

  return (
    <section className="si-film" aria-label="Tool Connected film">
      <video ref={ref} src="/login-film.mp4" poster="/login-film-poster.jpg" muted loop playsInline preload="auto" aria-hidden="true" />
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

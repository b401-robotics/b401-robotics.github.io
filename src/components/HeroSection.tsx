import { useState, useEffect } from "react";
import { heroEN } from "../contents/HeroContent";
import { useReducedMotion } from "../hooks/useReducedMotion";
import Ur5Image from "../assets/webp/ur5.webp";
import NrfImage from "../assets/webp/nrf.webp";
import DroneImage from "../assets/webp/drone.webp";

const ROTATION_MS = 5000;
const FADE_MS = 2000;

export function HeroSection() {
  const t = heroEN;
  const reduceMotion = useReducedMotion();
  const backgrounds: readonly string[] = t.images ?? [Ur5Image, NrfImage, DroneImage];
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    if (backgrounds.length <= 1 || reduceMotion) return;
    const id = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % backgrounds.length);
    }, ROTATION_MS);
    return () => clearInterval(id);
  }, [backgrounds.length, reduceMotion]);

  // Warm the next background so the crossfade never flashes a blank frame.
  useEffect(() => {
    if (backgrounds.length <= 1) return;
    const next = backgrounds[(bgIndex + 1) % backgrounds.length];
    if (!next) return;
    const img = new Image();
    img.src = next;
  }, [bgIndex, backgrounds]);

  return (
    <section
      id="hero"
      className="relative min-h-[calc(100vh-4.5rem)] md:min-h-[85vh] flex items-end px-6 md:px-10 lg:px-14 pt-24 pb-14 md:pb-20 overflow-hidden"
    >
      {/* Rotating background images with crossfade */}
      {backgrounds.map((src, idx) => (
        <img
          key={src}
          src={src}
          alt=""
          aria-hidden="true"
          loading={idx === 0 ? "eager" : "lazy"}
          fetchPriority={idx === 0 ? "high" : "auto"}
          decoding={idx === 0 ? "sync" : "async"}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity ease-in-out ${
            idx === bgIndex ? "opacity-100" : "opacity-0"
          }`}
          style={{
            transitionDuration: reduceMotion ? "0ms" : `${FADE_MS}ms`,
          }}
        />
      ))}

      {/* Dim overlay */}
      <div
        className="absolute inset-0 bg-black/35 pointer-events-none"
        aria-hidden="true"
      />

      {/* Content wrapper — aligned to the same max-width as every other section */}
      <div className="relative z-10 max-w-[85rem] w-full mx-auto">
        <div className="max-w-4xl animate-fade-in">
          {/* Kicker — sanctioned exception, home hero only */}
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/75 mb-4">
            {t.kicker}
          </p>
          <span aria-hidden="true" className="block h-px w-12 bg-white/40 mb-8" />

          {/* Slogan */}
          <h1 className="font-display font-extrabold tracking-tight text-4xl sm:text-5xl md:text-6xl leading-[1.05] text-white">
            {t.slogan}
          </h1>
        </div>
      </div>
    </section>
  );
}

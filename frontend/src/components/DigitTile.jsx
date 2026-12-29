import { useEffect, useRef } from "react";

const N = 20, PX = 320;
const initials = (name) => name.replace(/\./g, " ").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** A portrait for people without a photo: their initials written in 0s and 1s. Digits flip on hover. */
export default function DigitTile({ name, tone = "orange" }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current, card = canvas.closest("[data-card]") ?? canvas;
    let timer = 0, dead = false, paint = () => {};
    document.fonts.load('800 13px "Archivo Variable"').catch(() => {}).then(() => {
      if (dead) return;
      const m = document.createElement("canvas"); m.width = m.height = N * 8;
      const mg = m.getContext("2d", { willReadFrequently: true });
      mg.font = `800 ${N * 4.4}px "Archivo Variable", sans-serif`; mg.textAlign = "center"; mg.textBaseline = "middle";
      mg.fillText(initials(name), N * 4, N * 4.3, N * 7);
      const mask = mg.getImageData(0, 0, N * 8, N * 8).data;
      const g = canvas.getContext("2d"), cell = PX / N, ink = tone === "ink" ? "#f9a318" : "#15171a";
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ink;
      const digits = Array.from({ length: N * N }, () => (Math.random() < 0.5 ? "0" : "1"));
      paint = (share) => {
        g.clearRect(0, 0, PX, PX);
        for (let i = 0; i < N * N; i++) {
          if (Math.random() < share) digits[i] = digits[i] === "0" ? "1" : "0";
          const x = i % N, y = Math.floor(i / N);
          const on = mask[((y * 8 + 4) * N * 8 + x * 8 + 4) * 4 + 3] > 100;
          g.globalAlpha = on ? 1 : 0.17;
          g.font = `${on ? 800 : 500} ${on ? 17 : 12}px "Archivo Variable", sans-serif`;
          g.fillText(digits[i], (x + 0.5) * cell, (y + 0.5) * cell);
        }
      };
      paint(0);
    });
    const stop = () => { clearInterval(timer); timer = 0; };
    const go = () => { if (!timer) timer = setInterval(() => paint(0.22), 80); };
    card.addEventListener("pointerenter", go); card.addEventListener("pointerleave", stop);
    return () => { dead = true; stop(); card.removeEventListener("pointerenter", go); card.removeEventListener("pointerleave", stop); };
  }, [name, tone]);

  return <canvas ref={ref} width={PX} height={PX} className={`tile ${tone}`} aria-hidden="true" />;
}

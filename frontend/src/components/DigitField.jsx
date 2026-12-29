import { useEffect, useRef } from "react";
import { useTheme } from "../theme.js";

const COLOR = { light: "#15171a", dark: "#f9a318" };
const FONT = '"Archivo Variable", sans-serif';

/** Turns text into points spread between -1 and 1, with a little depth. */
function textShape(text, count) {
  const c = document.createElement("canvas");
  c.width = 420; c.height = 200;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.font = `800 150px ${FONT}`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 210, 106, 400);
  const { data } = g.getImageData(0, 0, 420, 200);
  const hits = [];
  for (let y = 0; y < 200; y += 2) for (let x = 0; x < 420; x += 2) if (data[(y * 420 + x) * 4 + 3] > 128) hits.push([x, y]);
  return Array.from({ length: count }, () => {
    const [x, y] = hits[Math.floor(Math.random() * hits.length)];
    return [(x - 210) / 150, (y - 100) / 150, (Math.random() - 0.5) * 0.28];
  });
}

/** Points spaced evenly over a ball. */
function globe(count) {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    return [Math.cos(a) * r * 0.85, y * 0.85, Math.sin(a) * r * 0.85];
  });
}

/** Binary digits that fly in, build a shape, and rebuild as the next one. They scatter from the pointer. */
export default function DigitField() {
  const ref = useRef(null);
  const theme = useTheme();
  const recolor = useRef(() => {});
  const color = useRef(COLOR[theme]);
  useEffect(() => { color.current = COLOR[theme]; recolor.current(); }, [theme]);

  useEffect(() => {
    const canvas = ref.current, g = canvas.getContext("2d"), host = canvas.parentElement;
    let w = 0, h = 0, frame = 0, visible = true, dead = false, last = 0, clock = 0, shapes = [], dots = [], sprites = [], active = -1;
    const pointer = { x: -1e4, y: -1e4 };

    const makeSprites = () => ["0", "1"].map((d) => {
      const s = document.createElement("canvas"); s.width = s.height = 48;
      const c = s.getContext("2d");
      c.fillStyle = color.current; c.font = `700 42px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(d, 24, 26);
      return s;
    });

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = host.clientWidth; h = host.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (dt) => {
      clock += dt;
      const wide = w > 860;
      const size = wide ? Math.min(w * 0.235, h * 0.5) : Math.min(w * 0.33, 170);
      const cx = wide ? w * 0.745 : w * 0.5, cy = wide ? h * 0.5 : h - size - 24;
      const next = Math.floor(clock / 5) % shapes.length;
      if (next !== active) { active = next; dots.forEach((d, i) => { d.to = shapes[active][i]; }); }
      const isGlobe = active === shapes.length - 1;
      const angle = isGlobe ? clock * 0.5 : Math.sin(clock * 0.8) * 0.45;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      g.clearRect(0, 0, w, h);
      for (const d of dots) {
        const k = 1 - Math.exp(-dt * d.speed);
        d.x += (d.to[0] - d.x) * k; d.y += (d.to[1] - d.y) * k; d.z += (d.to[2] - d.z) * k;
        const rx = d.x * cos + d.z * sin, rz = d.z * cos - d.x * sin, p = 2.6 / (2.6 + rz);
        let x = cx + rx * size * p, y = cy + d.y * size * p;
        const dx = x - pointer.x, dy = y - pointer.y, dist = Math.hypot(dx, dy);
        const push = dist < 110 && dist > 0 ? (110 - dist) * 0.7 : 0;
        d.px += ((push ? (dx / dist) * push : 0) - d.px) * Math.min(1, dt * 9);
        d.py += ((push ? (dy / dist) * push : 0) - d.py) * Math.min(1, dt * 9);
        x += d.px; y += d.py;
        const s = d.size * p * (wide ? 1 : 0.78);
        g.globalAlpha = Math.max(0.12, Math.min(1, 0.72 - rz * 0.62));
        g.drawImage(sprites[d.digit], x - s / 2, y - s / 2, s, s);
      }
    };

    const loop = (now) => {
      frame = 0;
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      draw(dt);
      if (visible && !dead) frame = requestAnimationFrame(loop);
    };
    const start = () => { if (!frame && !dead && dots.length) { last = performance.now(); frame = requestAnimationFrame(loop); } };

    const observer = new ResizeObserver(resize);
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    const move = (e) => { const r = canvas.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };
    const leave = () => { pointer.x = pointer.y = -1e4; };

    // A click blows the shape apart. The digits then find their own way back.
    const burst = () => dots.forEach((d) => { d.x += (Math.random() - 0.5) * 5; d.y += (Math.random() - 0.5) * 3.5; d.z += (Math.random() - 0.5) * 2; });

    // The shapes are drawn from the web font, so wait for it.
    document.fonts.load(`800 150px ${FONT}`).catch(() => {}).then(() => {
      if (dead) return;
      const count = host.clientWidth > 860 ? 1500 : 750;
      sprites = makeSprites();
      recolor.current = () => { sprites = makeSprites(); };
      shapes = [textShape("</>", count), textShape("CS", count), textShape("IEEE", count), textShape("01", count), globe(count)];
      dots = Array.from({ length: count }, () => ({
        x: (Math.random() - 0.7) * 7, y: (Math.random() - 0.5) * 5, z: Math.random() * 3 - 1.2, px: 0, py: 0,
        speed: 1.6 + Math.random() * 2.6, size: 8 + Math.random() * 8, digit: Math.random() < 0.5 ? 0 : 1, to: [0, 0, 0]
      }));
      observer.observe(host); seen.observe(canvas);
      host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave); host.addEventListener("click", burst);
      resize(); start();
    });
    return () => {
      dead = true; cancelAnimationFrame(frame); observer.disconnect(); seen.disconnect();
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave); host.removeEventListener("click", burst);
    };
  }, []);

  return <canvas ref={ref} className="field" aria-hidden="true" />;
}

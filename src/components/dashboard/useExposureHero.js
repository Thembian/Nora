import { useEffect } from 'react';

function cubicBezier(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y
  };
}

function samplePath(segments, u) {
  const clamped = Math.max(0, Math.min(0.9999, u));
  const scaled = clamped * segments.length;
  const idx = Math.floor(scaled);
  const localT = scaled - idx;
  const seg = segments[idx];
  return cubicBezier(seg[0], seg[1], seg[2], seg[3], localT);
}

// Exact cubic Bézier coordinates matching the static SVG contour paths (viewBox 680x220)
const CURVE_NAVY = [
  [{ x: 330, y: 220 }, { x: 405, y: 188 }, { x: 458, y: 176 }, { x: 518, y: 144 }],
  [{ x: 518, y: 144 }, { x: 578, y: 112 }, { x: 622, y: 92 }, { x: 680, y: 76 }]
];

const CURVE_AMBER = [
  [{ x: 372, y: 220 }, { x: 438, y: 196 }, { x: 488, y: 190 }, { x: 542, y: 168 }],
  [{ x: 542, y: 168 }, { x: 596, y: 146 }, { x: 636, y: 130 }, { x: 680, y: 120 }]
];

const NODES = [
  { x: 518, y: 144, rgb: '227, 232, 246', period: 3.2, offset: 0 },
  { x: 614, y: 140, rgb: '255, 203, 143', period: 3.8, offset: 1.4 }
];

// Subtle 2D canvas overlay aligned to the static SVG (xMaxYMid slice projection)
export function useExposureHero(canvasRef) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const VB_W = 680;
    const VB_H = 220;
    let w = 0;
    let h = 0;
    let rafId = null;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.max(1, Math.floor(rect.width * dpr));
      const nh = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
      w = rect.width;
      h = rect.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Minimal ambient dust motes drifting upward on the right side
    const motes = Array.from({ length: 18 }, (_, i) => ({
      x: 360 + ((i * 73) % 310),
      y: ((i * 47) % 210),
      r: 0.7 + (i % 3) * 0.45,
      speed: 5 + (i % 4) * 2.5,
      drift: (i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 2),
      amber: i % 4 === 0,
      phase: i * 0.9
    }));

    let start = null;
    function frame(now) {
      if (!canvas.isConnected) return;
      if (start === null) start = now;
      const t = (now - start) * 0.001;

      resize();
      ctx.clearRect(0, 0, w, h);

      // Replicate SVG preserveAspectRatio="xMaxYMid slice"
      const scale = Math.max(w / VB_W, h / VB_H);
      const offsetX = w - VB_W * scale;
      const offsetY = (h - VB_H * scale) * 0.5;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // 1. Subtle sweeping orbital arc glints around (628, 12)
      const arcConfigs = [
        { r: 118, speed: 0.24, span: 0.52, phase: 0.2, rgb: '227, 232, 246', alpha: 0.26 },
        { r: 176, speed: -0.17, span: 0.44, phase: 2.1, rgb: '227, 232, 246', alpha: 0.20 },
        { r: 236, speed: 0.13, span: 0.36, phase: 4.0, rgb: '255, 203, 143', alpha: 0.18 }
      ];
      for (const a of arcConfigs) {
        const startAng = Math.PI * 0.52 + ((t * a.speed + a.phase) % (Math.PI * 0.95));
        const endAng = startAng + a.span;
        ctx.strokeStyle = `rgba(${a.rgb}, ${a.alpha})`;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(628, 12, a.r, startAng, endAng);
        ctx.stroke();
      }

      // 2. Smooth luminous trails gliding along both SVG contour curves
      const trails = [
        { curve: CURVE_NAVY, speed: 0.21, offset: 0.0, rgb: '227, 232, 246', len: 0.16, width: 1.8 },
        { curve: CURVE_NAVY, speed: 0.21, offset: 0.52, rgb: '154, 172, 224', len: 0.12, width: 1.4 },
        { curve: CURVE_AMBER, speed: 0.17, offset: 0.28, rgb: '255, 203, 143', len: 0.17, width: 1.7 }
      ];
      for (const tr of trails) {
        const head = (t * tr.speed + tr.offset) % 1.18 - 0.08;
        const steps = 14;
        for (let s = 0; s < steps; s++) {
          const u1 = head - (s / steps) * tr.len;
          const u2 = head - ((s + 1) / steps) * tr.len;
          if (u1 <= 0 || u2 >= 1) continue;
          const p1 = samplePath(tr.curve, u1);
          const p2 = samplePath(tr.curve, u2);
          const edgeFade = Math.sin(Math.max(0, Math.min(1, u1)) * Math.PI);
          const tailFade = 1 - s / steps;
          ctx.strokeStyle = `rgba(${tr.rgb}, ${edgeFade * tailFade * 0.72})`;
          ctx.lineWidth = tr.width * (0.45 + 0.55 * tailFade);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
        if (head > 0.01 && head < 0.99) {
          const hp = samplePath(tr.curve, head);
          const edgeFade = Math.sin(head * Math.PI);
          const glow = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, 7);
          glow.addColorStop(0, `rgba(${tr.rgb}, ${0.65 * edgeFade})`);
          glow.addColorStop(1, `rgba(${tr.rgb}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Expanding calm ripple rings on the two static SVG precision nodes
      for (const n of NODES) {
        const p = ((t + n.offset) % n.period) / n.period;
        const ease = 1 - Math.pow(1 - p, 2.2);
        const rad = 4 + ease * 20;
        const alpha = (1 - ease) * 0.55;
        ctx.strokeStyle = `rgba(${n.rgb}, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, rad, 0, Math.PI * 2);
        ctx.stroke();

        // Soft pulsing core aura
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + n.offset);
        const aura = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 8 + pulse * 3);
        aura.addColorStop(0, `rgba(${n.rgb}, ${0.28 + pulse * 0.22})`);
        aura.addColorStop(1, `rgba(${n.rgb}, 0)`);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 8 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Quiet upward-drifting ambient dust motes
      for (const m of motes) {
        const my = (m.y - t * m.speed) % 220;
        const y = my < 0 ? my + 220 : my;
        const x = m.x + Math.sin(t * 0.55 + m.phase) * m.drift;
        const fadeY = Math.sin((y / 220) * Math.PI);
        const alpha = fadeY * (0.14 + 0.16 * Math.sin(t * 1.4 + m.phase));
        if (alpha <= 0.02) continue;
        const rgb = m.amber ? '255, 203, 143' : '199, 214, 245';
        ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [canvasRef]);
}

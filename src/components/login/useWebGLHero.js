import { useEffect } from 'react';

export function useWebGLHero(canvasRef, active) {
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const heroEl = canvas.closest('.login-hero');
    let w = 0;
    let h = 0;
    let rafId = null;
    let targetMx = 0;
    let targetMy = 0;
    let mx = 0;
    let my = 0;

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

    function onPointerMove(e) {
      if (!heroEl) return;
      const rect = heroEl.getBoundingClientRect();
      targetMx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      targetMy = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    }

    function onPointerLeave() {
      targetMx = 0;
      targetMy = 0;
    }

    // 1. 3D Fibonacci orbital sphere aligned with the upper-right globe & AI chip
    const SPHERE_COUNT = 135;
    const phi = Math.PI * (3 - Math.sqrt(5));
    const spherePts = Array.from({ length: SPHERE_COUNT }, (_, i) => {
      const y = 1 - (i / (SPHERE_COUNT - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = phi * i;
      return {
        x: Math.cos(th) * r,
        y,
        z: Math.sin(th) * r,
        amber: i % 5 === 0,
        phase: i * 0.37
      };
    });

    // 2. Drifting 3D horizon wave motes
    const WAVE_COUNT = 54;
    const waveMotes = Array.from({ length: WAVE_COUNT }, (_, i) => ({
      u: i / WAVE_COUNT,
      lane: i % 2,
      speed: 0.018 + (i % 5) * 0.004,
      amp: 0.04 + (i % 3) * 0.02,
      amber: i % 4 === 0,
      size: 1 + (i % 3) * 0.45,
      phase: i * 0.6
    }));

    // 3. Occasional warm amber data pulses along the ribbon arc
    const pulses = Array.from({ length: 6 }, (_, i) => ({
      t: i / 6,
      speed: 0.18 + (i % 3) * 0.04,
      amber: i % 2 === 0
    }));

    let start = null;
    function frame(now) {
      if (!canvas.isConnected) return;
      if (start === null) start = now;
      const t = (now - start) * 0.001;

      resize();
      ctx.clearRect(0, 0, w, h);

      mx += (targetMx - mx) * 0.06;
      my += (targetMy - my) * 0.06;

      // Globe center positioned over upper-right artwork
      const gx = w * 0.72 + mx * 6;
      const gy = h * 0.38 + my * 5;
      const globeR = Math.min(w, h) * 0.28;

      // Soft ambient glow around AI core
      const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, globeR * 1.45);
      glow.addColorStop(0, 'rgba(255, 171, 76, 0.14)');
      glow.addColorStop(0.5, 'rgba(47, 79, 163, 0.10)');
      glow.addColorStop(1, 'rgba(1, 20, 63, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, globeR * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Rotate and project 3D sphere points
      const rotY = t * 0.18 + mx * 0.18;
      const rotX = 0.25 + Math.sin(t * 0.22) * 0.08 + my * 0.12;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected = spherePts.map(p => {
        const pulse = 1 + Math.sin(t * 1.6 + p.phase) * 0.03;
        const px = p.x * pulse;
        const py = p.y * pulse;
        const pz = p.z * pulse;
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;
        const depth = (z2 + 1.4) / 2.4;
        return {
          sx: gx + x1 * globeR + mx * z2 * 7,
          sy: gy + y2 * globeR + my * z2 * 5,
          z: z2,
          depth,
          amber: p.amber
        };
      }).sort((a, b) => a.z - b.z);

      // Faint 3D constellation links on front hemisphere
      ctx.lineWidth = 0.7;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        if (a.z < 0.05) continue;
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          if (b.z < 0.05) continue;
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const d2 = dx * dx + dy * dy;
          if (d2 < 950) {
            const alpha = (1 - d2 / 950) * 0.16 * a.depth;
            ctx.strokeStyle = a.amber ? `rgba(255, 171, 76, ${alpha})` : `rgba(147, 197, 253, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // Draw 3D sphere particles with depth-based glow halos
      for (const p of projected) {
        const r = 0.65 + p.depth * 1.65;
        const alpha = 0.1 + p.depth * 0.72;
        const rgb = p.amber ? '255, 171, 76' : '147, 197, 253';

        if (p.depth > 0.52) {
          const halo = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r * 3);
          halo.addColorStop(0, `rgba(${rgb}, ${alpha * 0.48})`);
          halo.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r * 3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
        ctx.fill();
      }

      // Draw drifting 3D horizon wave motes with soft glow
      for (const m of waveMotes) {
        const u = (m.u + t * m.speed) % 1;
        const x = u * w;
        const baseH = m.lane === 0 ? h * 0.74 : h * 0.80;
        const y = baseH + Math.sin(u * Math.PI * 3.2 + t * 0.9 + m.phase) * h * m.amp + my * 4;
        const edgeFade = Math.sin(u * Math.PI);
        const alpha = edgeFade * (0.24 + 0.28 * Math.sin(t * 2 + m.phase));
        if (alpha <= 0.02) continue;
        const rgb = m.amber ? '255, 171, 76' : '186, 214, 255';

        ctx.beginPath();
        ctx.arc(x, y, m.size * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${alpha * 0.22})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, m.size * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
        ctx.fill();
      }

      // Draw data-pulse sparks with soft comet trails flowing toward the AI core
      for (const p of pulses) {
        const u = (p.t + t * p.speed) % 1;
        const x0 = w * 0.44, y0 = h * 0.08;
        const cx1 = w * 0.36, cy1 = h * 0.44;
        const x2 = gx - globeR * 0.25, y2 = gy + globeR * 0.12;
        const rgb = p.amber ? '255, 171, 76' : '125, 211, 252';
        const fade = Math.sin(u * Math.PI);

        for (let s = 3; s >= 0; s--) {
          const su = Math.max(0, u - s * 0.018);
          const inv = 1 - su;
          const px = inv * inv * x0 + 2 * inv * su * cx1 + su * su * x2;
          const py = inv * inv * y0 + 2 * inv * su * cy1 + su * su * y2;
          const stepFade = fade * (1 - s * 0.24);
          const rad = s === 0 ? 2.1 : 1.6 - s * 0.25;
          if (s === 0) {
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${rgb}, ${0.22 * fade})`;
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.6, rad), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${0.82 * stepFade})`;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(frame);
    }

    if (heroEl) {
      heroEl.addEventListener('pointermove', onPointerMove);
      heroEl.addEventListener('pointerleave', onPointerLeave);
    }
    rafId = requestAnimationFrame(frame);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (heroEl) {
        heroEl.removeEventListener('pointermove', onPointerMove);
        heroEl.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [canvasRef, active]);
}

(() => {
  'use strict';

  function initWebGLHero(canvasId = 'nora-webgl-hero') {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof canvas.getContext !== 'function' || canvas.dataset.glActive === '1') return;
    canvas.dataset.glActive = '1';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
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

    function makeRandomTrace() {
      const side = Math.floor(Math.random() * 4); // 0=left, 1=right, 2=top, 3=bottom
      let x = side === 0 ? 0 : side === 1 ? 1 : 0.08 + Math.random() * 0.84;
      let y = side === 2 ? 0 : side === 3 ? 1 : 0.08 + Math.random() * 0.84;
      const dx = side === 0 ? 1 : side === 1 ? -1 : 0;
      const dy = side === 2 ? 1 : side === 3 ? -1 : 0;
      const pts = [{ x, y }];
      const segs = 3 + Math.floor(Math.random() * 3);

      for (let s = 0; s < segs; s++) {
        const len = 0.05 + Math.random() * 0.11;
        if (s % 2 === 1 && Math.random() > 0.35) {
          const turn = Math.random() > 0.5 ? 1 : -1;
          x += (dx || turn * 0.7) * len * 0.7;
          y += (dy || turn * 0.7) * len * 0.7;
        } else {
          x += (dx || (Math.random() - 0.5) * 0.6) * len;
          y += (dy || (Math.random() - 0.5) * 0.6) * len;
        }
        pts.push({ x, y });
      }
      return {
        pts,
        t: Math.random() * 0.2,
        speed: 0.0014 + Math.random() * 0.0016,
        amber: Math.random() < 0.38
      };
    }

    const traces = Array.from({ length: 22 }, () => {
      const tr = makeRandomTrace();
      tr.t = Math.random();
      return tr;
    });

    function tracePoint(pts, u) {
      const segs = pts.length - 1;
      const scaled = u * segs;
      const idx = Math.min(segs - 1, Math.floor(scaled));
      const f = scaled - idx;
      const a = pts[idx];
      const b = pts[idx + 1];
      return { x: (a.x + (b.x - a.x) * f) * w, y: (a.y + (b.y - a.y) * f) * h };
    }

    function frame() {
      if (!canvas.isConnected) return;
      resize();
      ctx.clearRect(0, 0, w, h);

      // Subtle HUD crosshair grid
      const step = 96;
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.06)';
      ctx.lineWidth = 0.8;
      for (let gx = step; gx < w; gx += step) {
        for (let gy = step; gy < h; gy += step) {
          ctx.beginPath();
          ctx.moveTo(gx - 3.5, gy);
          ctx.lineTo(gx + 3.5, gy);
          ctx.moveTo(gx, gy - 3.5);
          ctx.lineTo(gx, gy + 3.5);
          ctx.stroke();
        }
      }

      // Dynamic randomized circuit traces + data packets
      for (let i = 0; i < traces.length; i++) {
        const tr = traces[i];
        tr.t += tr.speed;
        if (tr.t >= 1.15) {
          traces[i] = makeRandomTrace();
          continue;
        }
        const fade = tr.t > 0.9 ? Math.max(0, 1 - (tr.t - 0.9) / 0.25) : 1;

        ctx.beginPath();
        tr.pts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x * w, p.y * h);
          else ctx.lineTo(p.x * w, p.y * h);
        });
        ctx.strokeStyle = tr.amber ? `rgba(246, 166, 76, ${0.12 * fade})` : `rgba(96, 165, 250, ${0.10 * fade})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        const u = Math.min(1, tr.t);
        const head = tracePoint(tr.pts, u);
        const tail = tracePoint(tr.pts, Math.max(0, u - 0.16));
        const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        grad.addColorStop(0, 'rgba(4, 22, 61, 0)');
        grad.addColorStop(1, tr.amber ? `rgba(246, 166, 76, ${0.55 * fade})` : `rgba(56, 189, 248, ${0.50 * fade})`);
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(head.x, head.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const end = tr.pts[tr.pts.length - 1];
        ctx.beginPath();
        ctx.arc(end.x * w, end.y * h, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = tr.amber ? `rgba(246, 166, 76, ${0.30 * fade})` : `rgba(96, 165, 250, ${0.25 * fade})`;
        ctx.fill();
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  NORA.components.initWebGLHero = initWebGLHero;
})();

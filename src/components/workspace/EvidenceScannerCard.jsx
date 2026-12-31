import React, { useEffect, useRef } from 'react';
import noraHorizontalLight from '../../assets/brand/horizontal-light.svg';

const SCANNER_CSS = `
.nora-es-card{position:relative;overflow:hidden;isolation:isolate;background:#fff;border:1px solid #dce2ec;border-radius:18px;box-shadow:0 2px 3px #04163d03,0 10px 30px #233c6510,0 32px 72px -48px #0b255946;font-family:var(--font-body,'Inter',system-ui,-apple-system,sans-serif)}
.nora-es-card::before{content:"";position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,#fff,transparent);z-index:2}
.nora-es-main{display:grid;grid-template-columns:minmax(0,1fr) 236px;gap:22px;align-items:center;padding:22px 22px 18px}
.nora-es-copy{padding:2px 0 0 2px}
.nora-es-wordmark{display:flex;align-items:center;margin-bottom:14px}
.nora-es-logo{display:block;height:24px;width:auto}
.nora-es-copy h3{font-size:32px;line-height:1.04;letter-spacing:-.045em;font-weight:700;margin:0 0 10px;color:#01143f}
.nora-es-copy p{font-size:13px;line-height:1.6;margin:0;color:#475569;max-width:340px}
.nora-es-scanner{height:186px;isolation:isolate;position:relative;overflow:hidden;border-radius:12px;background:radial-gradient(ellipse at 52% 39%,#244b82 0%,#102b57 37%,#0a1e43 70%,#06162f 100%);border:1px solid #0d2b57;box-shadow:inset 0 1px 0 #ffffff20,0 5px 13px #04163d16}
.nora-es-scanner:before{content:"";position:absolute;inset:0;background-image:linear-gradient(#a1bdd017 1px,transparent 1px),linear-gradient(90deg,#a1bdd017 1px,transparent 1px);background-size:15px 15px;mask-image:radial-gradient(ellipse at center,#000,transparent 88%);opacity:.85}
.nora-es-scanner:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(120deg,#fff1,transparent 32%,transparent 72%,#06122d66);border-radius:inherit}
.nora-es-stage{position:absolute;inset:12px 14px 24px;display:grid;place-items:center;perspective:650px}
.nora-es-stage:before{content:"";position:absolute;width:160px;height:28px;bottom:4px;background:#0008;border-radius:50%;filter:blur(13px)}
.nora-es-target{position:absolute;width:160px;height:138px;left:50%;top:50%;transform:translate(-50%,-50%);border:1px solid #7f9ec82b;border-radius:4px;background:linear-gradient(transparent 48%,#7f9ec81a 49% 50%,transparent 51%),linear-gradient(90deg,transparent 49%,#7f9ec81a 50% 51%,transparent 52%)}
.nora-es-corner{position:absolute;width:14px;height:14px;border-color:#a8c0e6;border-style:solid;opacity:.85;animation:nora-es-corners 3.2s ease-in-out infinite}
@keyframes nora-es-corners{0%,100%{border-color:#a8c0e6;opacity:.7}50%{border-color:#ffcb8f;opacity:1}}
.nora-es-corner.tl{top:-1px;left:-1px;border-width:1.5px 0 0 1.5px;border-radius:3px 0 0 0}
.nora-es-corner.tr{top:-1px;right:-1px;border-width:1.5px 1.5px 0 0;border-radius:0 3px 0 0}
.nora-es-corner.bl{bottom:-1px;left:-1px;border-width:0 0 1.5px 1.5px;border-radius:0 0 0 3px}
.nora-es-corner.br{bottom:-1px;right:-1px;border-width:0 1.5px 1.5px 0;border-radius:0 0 3px 0}
.nora-es-stack{position:relative;width:90px;height:110px;transform:rotate(-8deg) rotateY(-9deg) rotateX(4deg);transform-style:preserve-3d;filter:drop-shadow(6px 11px 8px #010c2670);animation:nora-es-float 4.2s ease-in-out infinite}
@keyframes nora-es-float{0%,100%{transform:rotate(-8deg) rotateY(-9deg) rotateX(4deg) translateY(0)}50%{transform:rotate(-6deg) rotateY(-4deg) rotateX(6deg) translateY(-4px)}}
.nora-es-sheet{position:absolute;inset:0;border:1px solid #b4c7e0;border-radius:6px}
.nora-es-sheet.back{transform:translate(10px,-5px) rotate(12deg);background:linear-gradient(130deg,#7f9fca,#b7cbe3);border-color:#b9cde5}
.nora-es-sheet.middle{transform:translate(5px,-2px) rotate(6deg);background:linear-gradient(130deg,#a5bbd7,#e2ebf7);border-color:#e2ecfa}
.nora-es-sheet.front{background:linear-gradient(145deg,#fff 18%,#e7effa 100%);border:1px solid #fff;padding:12px 10px 9px;overflow:hidden;box-shadow:inset 0 0 5px #fff}
.nora-es-sheet.front:after{content:"";position:absolute;right:0;top:0;width:15px;height:15px;background:linear-gradient(225deg,#9eb6d7 50%,#e3eaf4 51%);border-radius:0 4px 0 4px}
.nora-es-sbrand{display:flex;align-items:center;gap:4px;margin-bottom:8px}
.nora-es-sbrand i{height:7px;width:7px;background:#022169;border-radius:1px;display:block}
.nora-es-sbrand b{display:block;width:24px;height:3px;border-radius:3px;background:#022169}
.nora-es-sline{height:3px;border-radius:4px;background:#a5b5cc;margin-bottom:5px;animation:nora-es-line-scan 2.6s ease-in-out infinite}
.nora-es-sline.short{width:65%;animation-delay:.35s}
.nora-es-sline.light{background:#c2cfe0;animation-delay:.7s}
@keyframes nora-es-line-scan{0%,60%,100%{background:#a5b5cc}25%{background:#ffab4c}}
.nora-es-stable{display:grid;grid-template-columns:1fr 14px;gap:4px;margin:8px 0 6px;border-top:1px solid #afc2dc;padding-top:5px}
.nora-es-stable i{display:block;background:#b3c4d9;height:3px;border-radius:3px;animation:nora-es-cell-scan 3s ease-in-out infinite}
.nora-es-stable i:nth-child(2n){background:#57749c;animation-delay:.4s}
.nora-es-stable i:nth-child(3n){animation-delay:.85s}
@keyframes nora-es-cell-scan{0%,65%,100%{opacity:1}30%{opacity:.45;background:#2f4fa3}}
.nora-es-sfoot{display:flex;justify-content:space-between;align-items:center}
.nora-es-sfoot i:first-child{width:28px;height:3px;border-radius:5px;background:#b1c1d7;display:block}
.nora-es-sfoot i:last-child{width:11px;height:11px;border:1px solid #7897bd;border-radius:50%;display:block;background:repeating-linear-gradient(135deg,transparent 0 2px,#7897bd55 2px 3px)}
.nora-es-plane{position:absolute;z-index:5;top:12%;left:0;right:0;height:2px;background:linear-gradient(90deg,#f6a64c00,#ffc775 15%,#fff1d1 50%,#ffc775 85%,#f6a64c00);box-shadow:0 0 12px 2px #f6a64cbd,0 -5px 24px 7px #f6a64c38;animation:nora-es-sweep 4.5s cubic-bezier(.48,.03,.52,.97) infinite alternate;will-change:top}
.nora-es-plane:before{content:"";position:absolute;left:10%;right:10%;height:34px;bottom:0;background:linear-gradient(0deg,#f6a64c35,transparent);clip-path:polygon(0 100%,100% 100%,87% 0,13% 0)}
.nora-es-plane:after{content:"";position:absolute;top:-2px;right:6px;width:6px;height:6px;background:#ffe0aa;border-radius:50%;box-shadow:0 0 9px #f6a64c}
@keyframes nora-es-sweep{0%{top:9%;opacity:.75}100%{top:90%;opacity:1}}
.nora-es-tick{position:absolute;width:9px;height:1px;top:50%;background:#95b2dc80}
.nora-es-tick.left{left:5px}.nora-es-tick.right{right:5px}
.nora-es-readout{position:absolute;left:11px;right:11px;bottom:8px;display:flex;justify-content:space-between;align-items:center;color:#c7d6f5;font-size:9px;line-height:1.2;letter-spacing:.05em;text-transform:uppercase;font-variant-numeric:tabular-nums}
.nora-es-readout span:first-child{display:flex;align-items:center;gap:5px}
.nora-es-signal{width:5px;height:5px;border-radius:50%;background:#ffab4c;box-shadow:0 0 8px #ffab4c90;display:inline-block;animation:nora-es-pulse 1.8s ease-in-out infinite}
@keyframes nora-es-pulse{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.45);opacity:1}}
.nora-es-bars{display:flex;gap:2px;align-items:flex-end;height:9px}
.nora-es-bars i{display:block;width:2px;height:var(--h);background:#7898bf;border-radius:1px;animation:nora-es-bar 1.4s ease-in-out infinite}
.nora-es-bars i:nth-child(2){animation-delay:.18s}
.nora-es-bars i:nth-child(3){animation-delay:.36s}
.nora-es-bars i:last-child{background:#ffab4c;animation-delay:.54s}
@keyframes nora-es-bar{0%,100%{transform:scaleY(1);transform-origin:bottom}50%{transform:scaleY(.45);transform-origin:bottom}}
.nora-es-wf{margin:0 22px 16px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.nora-es-step{position:relative;display:flex;align-items:center;gap:7px;min-width:0;padding:9px 9px;border:1px solid #e1e6ef;background:#f8fafc;border-radius:var(--radius-control,9px);font-size:11px;line-height:1.2;color:#334155;font-weight:600}
.nora-es-shape{width:18px;height:18px;flex:none;display:grid;place-items:center;border-radius:5px;background:#eaf0f7;color:#022169;position:relative}
.nora-es-shape:before,.nora-es-shape:after{content:"";position:absolute}
.nora-es-shape.identity:before{width:5px;height:5px;border:1.3px solid currentColor;border-radius:50%;top:3px}
.nora-es-shape.identity:after{width:9px;height:5px;border:1.3px solid currentColor;border-bottom:0;border-radius:8px 8px 0 0;top:9px}
.nora-es-shape.evidence:before{width:8px;height:10px;border:1.3px solid currentColor;border-radius:2px}
.nora-es-shape.evidence:after{width:4px;height:1px;background:currentColor;box-shadow:0 3px currentColor;top:7px}
.nora-es-shape.risk:before{width:8px;height:8px;border:1.3px solid currentColor;transform:rotate(45deg);border-radius:2px}
.nora-es-shape.risk:after{width:1.4px;height:4px;background:currentColor;box-shadow:0 5px 0 -0.1px currentColor;top:5px}
.nora-es-shape.policy:before{width:10px;height:11px;border:1.3px solid currentColor;border-radius:2px 2px 6px 6px}
.nora-es-shape.policy:after{width:5px;height:3px;border-left:1.4px solid currentColor;border-bottom:1.4px solid currentColor;transform:rotate(-45deg);top:7px}
.nora-es-foot{border-top:1px solid #e1e6ed;background:linear-gradient(#fafbfd,#fff);display:flex;align-items:center;gap:14px;justify-content:space-between;padding:14px 22px}
.nora-es-safe{display:flex;align-items:center;gap:9px;font-size:11.5px;line-height:1.45;color:#475569;max-width:340px}
.nora-es-lock-wrap{height:27px;width:27px;border:1px solid #dce4ef;display:grid;place-items:center;flex-shrink:0;border-radius:7px;background:#f2f5f9}
.nora-es-lock{position:relative;width:11px;height:9px;border:1.3px solid #607796;border-radius:2px;margin-top:4px;display:block}
.nora-es-lock:before{content:"";position:absolute;left:1px;right:1px;bottom:100%;height:5px;border:1.3px solid #607796;border-bottom:0;border-radius:4px 4px 0 0}
.nora-es-action{position:relative;min-width:176px;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:0 12px 0 16px;height:44px;border:1px solid #06204e;background:linear-gradient(115deg,#01143f,#0e3169);color:#fff;font:600 13px/1.2 var(--font-body,'Inter',system-ui,sans-serif);border-radius:var(--radius-control,9px);cursor:pointer;box-shadow:0 3px 6px #04163d20,inset 0 1px 0 #ffffff16;white-space:nowrap;transition:transform .2s,box-shadow .2s,filter .2s}
.nora-es-action:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 6px 15px #04163d34;filter:brightness(1.12)}
.nora-es-action:active:not(:disabled){transform:translateY(0)}
.nora-es-action:focus-visible{outline:3px solid #ffab4c;outline-offset:3px}
.nora-es-action:disabled{opacity:.55;cursor:not-allowed}
.nora-es-arrow{display:grid;place-items:center;width:26px;height:26px;border:1px solid #ffffff29;border-radius:6px;font-weight:400;font-size:16px;line-height:1;color:#fff;transition:transform .2s}
.nora-es-action:hover:not(:disabled) .nora-es-arrow{transform:translateX(2px)}
@media(max-width:680px){
  .nora-es-main{grid-template-columns:1fr;gap:16px}
  .nora-es-wf{grid-template-columns:repeat(2,minmax(0,1fr))}
  .nora-es-foot{flex-direction:column-reverse;align-items:stretch}
  .nora-es-action{width:100%}
}
@media(prefers-reduced-motion:reduce){
  .nora-es-plane,.nora-es-stack,.nora-es-corner,.nora-es-sline,.nora-es-stable i,.nora-es-signal,.nora-es-bars i{animation:none!important}
  .nora-es-plane{top:50%}
  .nora-es-action,.nora-es-arrow{transition:none!important}
}
`;

export function EvidenceScannerCard({ onAnalyze, disabled, disabledReason }) {
  const planeRef = useRef(null);
  const stackRef = useRef(null);

  // Drive sweep + gentle float via rAF so animation stays smooth regardless of CSS keyframe throttling
  useEffect(() => {
    let rafId = null;
    const start = performance.now();
    const tick = (now) => {
      const t = (now - start) * 0.001;
      const wave = 0.5 - 0.5 * Math.cos(t * 1.45); // smooth 0..1..0 sweep
      if (planeRef.current) {
        planeRef.current.style.top = `${10 + wave * 78}%`;
        planeRef.current.style.opacity = `${0.75 + wave * 0.25}`;
      }
      if (stackRef.current) {
        const fy = Math.sin(t * 1.5) * 3.5;
        const ry = -9 + Math.sin(t * 1.1) * 4;
        const rz = -8 + Math.cos(t * 1.1) * 1.5;
        stackRef.current.style.transform = `rotate(${rz}deg) rotateY(${ry}deg) rotateX(4deg) translateY(${fy}px)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => { if (rafId !== null) cancelAnimationFrame(rafId); };
  }, []);

  return (
    <article className="nora-es-card" aria-labelledby="noraEsTitle">
      <style>{SCANNER_CSS}</style>
      <div className="nora-es-main">
        <div className="nora-es-copy">
          <div className="nora-es-wordmark">
            <img className="nora-es-logo" src={noraHorizontalLight} alt="NORA" />
          </div>
          <h3 id="noraEsTitle">Run analysis</h3>
          <p>
            NORA will check identity, evidence, risk, and policy rules, then prepare an editable reply draft for your review.
          </p>
        </div>

        <div className="nora-es-scanner" aria-hidden="true">
          <div className="nora-es-stage">
            <span className="nora-es-tick left" />
            <span className="nora-es-tick right" />
            <div className="nora-es-target">
              <span className="nora-es-corner tl" />
              <span className="nora-es-corner tr" />
              <span className="nora-es-corner bl" />
              <span className="nora-es-corner br" />
            </div>
            <div className="nora-es-stack" ref={stackRef}>
              <div className="nora-es-sheet back" />
              <div className="nora-es-sheet middle" />
              <div className="nora-es-sheet front">
                <div className="nora-es-sbrand"><i /><b /></div>
                <div className="nora-es-sline" />
                <div className="nora-es-sline short" />
                <div className="nora-es-sline light" />
                <div className="nora-es-stable"><i /><i /><i /><i /><i /><i /></div>
                <div className="nora-es-sfoot"><i /><i /></div>
              </div>
            </div>
            <div className="nora-es-plane" ref={planeRef} />
          </div>
          <div className="nora-es-readout">
            <span><i className="nora-es-signal" /><span>Ready to analyze</span></span>
            <span className="nora-es-bars">
              <i style={{ '--h': '3px' }} />
              <i style={{ '--h': '5px' }} />
              <i style={{ '--h': '7px' }} />
              <i style={{ '--h': '9px' }} />
            </span>
          </div>
        </div>
      </div>

      <div className="nora-es-wf" aria-label="Analysis stages">
        <div className="nora-es-step"><span className="nora-es-shape identity" aria-hidden="true" />Identity</div>
        <div className="nora-es-step"><span className="nora-es-shape evidence" aria-hidden="true" />Evidence</div>
        <div className="nora-es-step"><span className="nora-es-shape risk" aria-hidden="true" />Risk</div>
        <div className="nora-es-step"><span className="nora-es-shape policy" aria-hidden="true" />Policy rules</div>
      </div>

      <footer className="nora-es-foot">
        <div className="nora-es-safe">
          <span className="nora-es-lock-wrap" aria-hidden="true"><span className="nora-es-lock" /></span>
          <span>{disabled && disabledReason ? disabledReason : 'Nothing is sent to the customer until you approve.'}</span>
        </div>
        <button className="nora-es-action" type="button" disabled={disabled} onClick={onAnalyze}>
          <span>Analyze case</span>
          <span className="nora-es-arrow" aria-hidden="true">↗</span>
        </button>
      </footer>
    </article>
  );
}

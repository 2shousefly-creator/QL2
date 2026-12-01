import React, { useEffect, useRef } from "react";

export type XpPlasmaBurstSignal = {
  seq: number;
  deltaXp: number;
  intense: boolean;
};

export type XpPlasmaOverlayProps = {
  targetPercentage: number; // 0..100
  multiplier: number; // 1..4
  hasEnergyBoost: boolean;
  isNearPromotion: boolean; // >= 95% && < 100%
  isFull: boolean;
  compact?: boolean;
  reducedMotion?: boolean;
  burstSignal: XpPlasmaBurstSignal;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
};

type Shockwave = {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
};

type FloatingText = {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
};

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  jitter: number,
  color: string,
  width: number
): void {
  const segs = 8;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const bx = x1 + (x2 - x1) * t;
    const by = y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter;
    ctx.lineTo(bx, by);
  }
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.shadowColor = color;
  ctx.shadowBlur = 9;
  ctx.stroke();
  ctx.restore();
}

export const XpPlasmaOverlay: React.FC<XpPlasmaOverlayProps> = (props) => {
  const { reducedMotion = false, compact = false } = props;

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const innerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef<XpPlasmaOverlayProps>(props);
  propsRef.current = props;

  const lastSeqRef = useRef<number>(props.burstSignal.seq);

  useEffect(() => {
    if (reducedMotion) return;

    const wrapper = wrapperRef.current;
    const innerCanvas = innerCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    if (!wrapper || !innerCanvas || !fxCanvas) return;

    const innerCtx = innerCanvas.getContext("2d");
    const fxCtx = fxCanvas.getContext("2d");
    if (!innerCtx || !fxCtx) return;

    let innerW = 1;
    let innerH = 1;
    let fxW = 1;
    let fxH = 1;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r1 = innerCanvas.getBoundingClientRect();
      innerW = Math.max(1, r1.width);
      innerH = Math.max(1, r1.height);
      innerCanvas.width = Math.max(1, Math.round(innerW * dpr));
      innerCanvas.height = Math.max(1, Math.round(innerH * dpr));
      innerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const r2 = fxCanvas.getBoundingClientRect();
      fxW = Math.max(1, r2.width);
      fxH = Math.max(1, r2.height);
      fxCanvas.width = Math.max(1, Math.round(fxW * dpr));
      fxCanvas.height = Math.max(1, Math.round(fxH * dpr));
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(wrapper);

    let visualPct = Math.max(0, Math.min(100, propsRef.current.targetPercentage));
    let time = 0;
    let burstFlash = 0;
    let rafId = 0;
    let lastTs = performance.now();
    let hidden = typeof document !== "undefined" ? document.hidden : false;

    const sparks: Spark[] = [];
    const shockwaves: Shockwave[] = [];
    const floatingTexts: FloatingText[] = [];

    const spawnSpark = (x: number, y: number, intensity: number, explode: boolean, isCool: boolean) => {
      const hardCap = propsRef.current.compact ? 24 : 48;
      if (sparks.length >= hardCap) return;
      const angle = explode
        ? Math.random() * Math.PI * 2
        : Math.PI * 0.75 + (Math.random() - 0.5) * 1.15;
      const speed = (explode ? 72 + Math.random() * 128 : 26 + Math.random() * 68) * intensity;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (explode ? 16 : 6),
        life: 0,
        maxLife: 0.34 + Math.random() * 0.4,
        size: (propsRef.current.compact ? 1.1 : 1.35) + Math.random() * (explode ? 2.6 : 1.7),
        hue: isCool ? 194 + Math.random() * 18 : 32 + Math.random() * 24,
      });
    };

    const triggerImpactBurst = (deltaXp: number, intense: boolean, tipFxX: number, midY: number, isCool: boolean) => {
      burstFlash = Math.max(burstFlash, intense ? 1.0 : 0.48);
      const isCompact = Boolean(propsRef.current.compact);
      shockwaves.push({
        x: tipFxX,
        y: midY,
        radius: isCompact ? 4 : 6,
        maxRadius: isCompact ? (intense ? 40 : 24) : (intense ? 68 : 36),
        alpha: intense ? 0.95 : 0.72,
        color: isCool ? "125, 211, 252" : "254, 240, 138",
      });

      const sparkBurstCount = isCompact ? (intense ? 10 : 4) : (intense ? 20 : 7);
      for (let i = 0; i < sparkBurstCount; i++) {
        spawnSpark(tipFxX, midY + (Math.random() - 0.5) * (isCompact ? 16 : 24), intense ? 1.25 : 0.9, true, isCool);
      }

      if (deltaXp > 0 && !isCompact) {
        floatingTexts.push({
          x: Math.min(fxW - 44, Math.max(44, tipFxX)),
          y: midY - 10,
          text: `+${deltaXp.toLocaleString("vi-VN")} XP`,
          life: 0,
          maxLife: 0.95,
        });
      }
    };

    const onVisibilityChange = () => {
      hidden = document.hidden;
      if (!hidden) {
        lastTs = performance.now();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      if (hidden) return;

      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const cur = propsRef.current;
      const target = Math.max(0, Math.min(100, cur.targetPercentage));
      if (target < visualPct - 20) {
        visualPct = target;
      } else {
        visualPct += (target - visualPct) * Math.min(1, dt * 10);
      }

      const speedMult =
        cur.multiplier >= 4
          ? 1.95
          : cur.multiplier === 3
          ? 1.5
          : cur.multiplier === 2
          ? 1.1
          : 0.72;
      const overdrive = cur.isNearPromotion || cur.isFull ? 1.35 : 1;
      time += dt * speedMult * overdrive;
      burstFlash = Math.max(0, burstFlash - dt * 2.5);

      const fillW = visualPct <= 0.1 ? 0 : Math.max(2, (innerW * visualPct) / 100);
      const isCool = !cur.hasEnergyBoost && !cur.isNearPromotion && !cur.isFull;

      const padX = Math.max(0, (fxW - innerW) * 0.5);
      const tipFxX = padX + fillW;
      const midY = fxH * 0.5;

      // Consume pending burst signal
      if (cur.burstSignal.seq !== lastSeqRef.current) {
        lastSeqRef.current = cur.burstSignal.seq;
        triggerImpactBurst(cur.burstSignal.deltaXp, cur.burstSignal.intense, tipFxX, midY, isCool);
      }

      // ---- 1. Inner Clipped Plasma Core ----
      innerCtx.clearRect(0, 0, innerW, innerH);

      // Subtle tactical grid in unfilled track
      const gridStep = cur.compact ? 12 : 16;
      innerCtx.strokeStyle = "rgba(148, 163, 184, 0.09)";
      innerCtx.lineWidth = 1;
      for (let gx = gridStep; gx < innerW; gx += gridStep) {
        innerCtx.beginPath();
        innerCtx.moveTo(gx, 0);
        innerCtx.lineTo(gx, innerH);
        innerCtx.stroke();
      }

      if (fillW > 0) {
        innerCtx.save();
        innerCtx.beginPath();
        innerCtx.rect(0, 0, fillW, innerH);
        innerCtx.clip();

        // Multi-stop plasma metallic gradient
        const grad = innerCtx.createLinearGradient(0, 0, fillW, 0);
        if (cur.isFull) {
          grad.addColorStop(0, "#ea580c");
          grad.addColorStop(0.45, "#f59e0b");
          grad.addColorStop(0.82, "#fde047");
          grad.addColorStop(1, "#fffbeb");
        } else if (cur.isNearPromotion) {
          grad.addColorStop(0, "#dc2626");
          grad.addColorStop(0.55, "#f97316");
          grad.addColorStop(0.88, "#facc15");
          grad.addColorStop(1, "#ffffff");
        } else if (cur.hasEnergyBoost) {
          grad.addColorStop(0, "#b45309");
          grad.addColorStop(0.45, "#f59e0b");
          grad.addColorStop(0.85, "#fde047");
          grad.addColorStop(1, "#fef9c3");
        } else {
          grad.addColorStop(0, "#0369a1");
          grad.addColorStop(0.55, "#0ea5e9");
          grad.addColorStop(0.9, "#38bdf8");
          grad.addColorStop(1, "#e0f2fe");
        }
        innerCtx.fillStyle = grad;
        innerCtx.fillRect(0, 0, fillW, innerH);

        // 2 counter-flowing molten plasma wave layers
        const waveStep = cur.compact ? 7 : 6;
        for (let layer = 0; layer < 2; layer++) {
          innerCtx.beginPath();
          const amp = (cur.compact ? 0.68 : 1) * (layer === 0 ? 5.2 : 3.8);
          const freq = layer === 0 ? 0.045 : 0.078;
          const phase = time * (layer === 0 ? 5.2 : -3.8);
          innerCtx.moveTo(0, innerH);
          for (let x = 0; x <= fillW; x += waveStep) {
            const y = innerH * (layer === 0 ? 0.46 : 0.64) + Math.sin(x * freq - phase) * amp;
            innerCtx.lineTo(x, y);
          }
          innerCtx.lineTo(fillW, innerH);
          innerCtx.closePath();
          innerCtx.fillStyle = isCool
            ? layer === 0
              ? "rgba(224, 242, 254, 0.24)"
              : "rgba(56, 189, 248, 0.28)"
            : layer === 0
            ? "rgba(255, 251, 235, 0.24)"
            : "rgba(251, 146, 60, 0.26)";
          innerCtx.fill();
        }

        // Bright undulating plasma core filament
        innerCtx.beginPath();
        for (let x = 0; x <= fillW; x += waveStep) {
          const y =
            innerH * 0.5 +
            Math.sin(x * 0.065 - time * 6.4) * (cur.compact ? 2.2 : 3.4) +
            Math.cos(x * 0.12 + time * 4.1) * (cur.compact ? 1.1 : 1.8);
          if (x === 0) innerCtx.moveTo(x, y);
          else innerCtx.lineTo(x, y);
        }
        innerCtx.strokeStyle = isCool ? "rgba(224, 242, 254, 0.48)" : "rgba(255, 251, 235, 0.52)";
        innerCtx.lineWidth = cur.compact ? 1.2 : 1.7;
        innerCtx.stroke();

        // Kinetic light sweep
        const sweepX = ((time * 175) % (fillW + 130)) - 65;
        const sweepW = cur.compact ? 64 : 90;
        const sweepGrad = innerCtx.createLinearGradient(sweepX - sweepW * 0.5, 0, sweepX + sweepW * 0.5, 0);
        sweepGrad.addColorStop(0, "rgba(255,255,255,0)");
        sweepGrad.addColorStop(0.5, `rgba(255,255,255,${0.44 + burstFlash * 0.4})`);
        sweepGrad.addColorStop(1, "rgba(255,255,255,0)");
        innerCtx.fillStyle = sweepGrad;
        innerCtx.fillRect(sweepX - sweepW * 0.5, 0, sweepW, innerH);

        // Impact burst flash
        if (burstFlash > 0.01) {
          innerCtx.fillStyle = `rgba(255, 255, 255, ${burstFlash * 0.55})`;
          innerCtx.fillRect(0, 0, fillW, innerH);
        }

        // Top glossy bevel
        const topGloss = innerCtx.createLinearGradient(0, 0, 0, innerH * 0.45);
        topGloss.addColorStop(0, "rgba(255,255,255,0.42)");
        topGloss.addColorStop(1, "rgba(255,255,255,0)");
        innerCtx.fillStyle = topGloss;
        innerCtx.fillRect(0, 0, fillW, innerH * 0.45);

        innerCtx.restore();

        // Blazing Plasma Head at leading edge
        if (!cur.isFull && visualPct > 0.5) {
          const glowR = cur.compact ? 14 : 22;
          const pulse = 0.85 + 0.15 * Math.sin(time * 9);
          const tipGlow = innerCtx.createRadialGradient(fillW, innerH * 0.5, 1, fillW, innerH * 0.5, glowR * pulse);
          tipGlow.addColorStop(0, "rgba(255, 255, 255, 1)");
          tipGlow.addColorStop(0.35, isCool ? "rgba(186, 230, 253, 0.9)" : "rgba(254, 240, 138, 0.92)");
          tipGlow.addColorStop(1, isCool ? "rgba(14, 165, 233, 0)" : "rgba(251, 146, 60, 0)");
          innerCtx.fillStyle = tipGlow;
          innerCtx.fillRect(fillW - glowR, 0, glowR * 2, innerH);
        }
      }

      // ---- 2. Overflow Sparks, Plasma Arcs, Shockwaves, Floating +XP ----
      fxCtx.clearRect(0, 0, fxW, fxH);

      const continuousCap = cur.compact ? 16 : 32;
      const sparkRate = cur.isFull
        ? 0.85
        : cur.isNearPromotion
        ? 0.72
        : cur.hasEnergyBoost
        ? 0.24 + cur.multiplier * 0.16
        : 0.14;

      if (fillW > 2 && sparks.length < continuousCap && Math.random() < sparkRate) {
        const sx = cur.isFull ? padX + Math.random() * innerW : tipFxX;
        const sy = midY + (Math.random() - 0.5) * (innerH * 0.72);
        spawnSpark(sx, sy, cur.isNearPromotion || cur.isFull ? 1.25 : 0.92, cur.isFull, isCool);
      }

      // Crackling plasma electric arcs
      if (fillW > 12) {
        const arcChance =
          cur.isNearPromotion || cur.isFull
            ? 0.42
            : cur.hasEnergyBoost
            ? cur.multiplier >= 3
              ? 0.24
              : 0.14
            : 0.045;
        if (Math.random() < arcChance) {
          const arcSpan = cur.compact ? 42 : 70;
          const startX = Math.max(padX + 6, tipFxX - arcSpan - Math.random() * (cur.compact ? 25 : 48));
          const endX = cur.isNearPromotion || cur.isFull ? fxW - 2 : tipFxX + 5;
          drawLightningBolt(
            fxCtx,
            startX,
            midY + (Math.random() - 0.5) * (innerH * 0.42),
            endX,
            midY + (Math.random() - 0.5) * (innerH * 0.34),
            cur.isFull ? 16 : 11,
            cur.isFull ? "#fef08a" : isCool ? "#7dd3fc" : "#fde047",
            cur.isFull ? 2.0 : 1.4
          );
        }
      }

      // Update & draw sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 45 * dt;
        const a = 1 - p.life / p.maxLife;
        fxCtx.save();
        fxCtx.globalAlpha = a;
        fxCtx.fillStyle = `hsl(${p.hue}, 100%, ${65 + a * 30}%)`;
        fxCtx.shadowColor = `hsl(${p.hue}, 100%, 60%)`;
        fxCtx.shadowBlur = 7;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      // Update & draw shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const s = shockwaves[i];
        s.radius += dt * (cur.compact ? 140 : 195);
        s.alpha -= dt * 2.1;
        if (s.alpha <= 0 || s.radius >= s.maxRadius) {
          shockwaves.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.strokeStyle = `rgba(${s.color}, ${s.alpha})`;
        fxCtx.lineWidth = Math.max(1, 3 * s.alpha);
        fxCtx.beginPath();
        fxCtx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        fxCtx.stroke();
        fxCtx.restore();
      }

      // Update & draw floating +XP text
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const f = floatingTexts[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          floatingTexts.splice(i, 1);
          continue;
        }
        f.y -= dt * 32;
        const a = 1 - Math.pow(f.life / f.maxLife, 1.8);
        fxCtx.save();
        fxCtx.globalAlpha = a;
        fxCtx.font = "900 12px system-ui, -apple-system, sans-serif";
        fxCtx.textAlign = "center";
        fxCtx.fillStyle = "#fef08a";
        fxCtx.shadowColor = "rgba(0,0,0,0.95)";
        fxCtx.shadowBlur = 4;
        fxCtx.fillText(f.text, f.x, f.y);
        fxCtx.restore();
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div ref={wrapperRef} className="absolute inset-0 pointer-events-none" aria-hidden="true">
      {/* Layer 1: Inner clipped plasma core aligned inside track padding */}
      <div
        className={`absolute ${
          compact ? "inset-[2px]" : "inset-[4px]"
        } overflow-hidden z-10 pointer-events-none`}
      >
        <canvas ref={innerCanvasRef} className="w-full h-full block" />
      </div>

      {/* Layer 2: Overflow sparks, plasma electric arcs, shockwaves & +XP */}
      <div
        className={`absolute ${
          compact ? "-inset-x-1.5 -inset-y-2.5" : "-inset-x-2.5 -inset-y-4"
        } z-25 pointer-events-none`}
      >
        <canvas ref={fxCanvasRef} className="w-full h-full block" />
      </div>
    </div>
  );
};

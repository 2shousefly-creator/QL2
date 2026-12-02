import React, { useEffect, useRef } from "react";

export type XpPlasmaBurstSignal = {
  seq: number;
  intense: boolean;
};

export type XpPlasmaOverlayProps = {
  targetPercentage: number; // 0..100
  multiplier: number; // 1..4
  hasEnergyBoost: boolean;
  isNearPromotion: boolean; // >= 95% && < 100%
  isFull: boolean;
  totalXpEarnedTicks: number;
  activeRateTicksPerMs: number;
  xpTicksPerXp?: number;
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
  startX: number;
  startY: number;
  ctrlOffsetX: number;
  ctrlOffsetY: number;
  x: number;
  y: number;
  repulseX: number;
  repulseY: number;
  w: number;
  h: number;
  text: string;
  life: number;
  holdDuration: number;
  maxLife: number;
  isBigBurst: boolean;
  isCool: boolean;
};

const EMIT_INTERVAL_SEC = 0.75;
const HOLD_DURATION_SEC = 0.45;
const FADE_DURATION_SEC = 0.45;
const MAX_FLOATING_LIFE_SEC = HOLD_DURATION_SEC + FADE_DURATION_SEC;

function formatFloatingXp(roundedXp: number): string {
  const fixed = roundedXp.toFixed(4);
  const [intPart, decPart] = fixed.split(".");
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const trimmedDec = decPart.replace(/0+$/, "");
  return trimmedDec ? `+${formattedInt},${trimmedDec} XP` : `+${formattedInt} XP`;
}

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
    let offsetX = 10;
    let offsetY = 16;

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
      offsetX = r1.left - r2.left;
      offsetY = r1.top - r2.top;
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

    // Accurate 0.25s floating XP reconciliation state
    let reconciledTotalTicks = propsRef.current.totalXpEarnedTicks;
    let unconfirmedPassiveTicks = 0;
    let pendingEmitTicks = 0;
    let emitTimer = 0;
    let laneFlip = 1;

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

    const spawnConvergingFloatingXp = (
      roundedXp: number,
      targetX: number,
      targetY: number,
      isCool: boolean,
      isCompact: boolean
    ) => {
      const text = formatFloatingXp(roundedXp);
      const isBigBurst = roundedXp >= 0.5;
      const estW = text.length * (isCompact ? 4.0 : isBigBurst ? 5.1 : 4.6) + 8;
      const estH = isCompact ? 10 : isBigBurst ? 14 : 12;
      const marginX = estW * 0.5 + 4;
      const marginY = estH * 0.5 + 3;
      const minX = Math.min(fxW * 0.5, marginX);
      const maxX = Math.max(minX, fxW - marginX);
      const minY = Math.min(fxH * 0.5, marginY);
      const maxY = Math.max(minY, fxH - marginY);
      const clampX = (val: number) => Math.max(minX, Math.min(maxX, val));
      const clampY = (val: number) => Math.max(minY, Math.min(maxY, val));

      laneFlip *= -1;
      const minRadius = isCompact ? 22 : 30;
      const maxRadius = isCompact ? 36 : 54;

      // Sample 12 outer-ring candidates biased toward upper/lower arcs around the focal tip
      let bestX = clampX(targetX + laneFlip * 24);
      let bestY = clampY(targetY - (isCompact ? 24 : 34));
      let bestMinDist = -1;

      for (let i = 0; i < 12; i++) {
        const verticalSign = (i % 3 === 2 ? -1 : 1) * (laneFlip > 0 ? -1 : 1);
        const horizSpread = (Math.random() - 0.5) * 2.1; // wide arc across top/bottom
        const angle = (verticalSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) + horizSpread * 0.95;
        const radius = minRadius + Math.random() * (maxRadius - minRadius);
        const cx = clampX(targetX + Math.cos(angle) * radius * 1.25);
        const cy = clampY(targetY + Math.sin(angle) * radius);

        let minClearance = Number.POSITIVE_INFINITY;
        for (const other of floatingTexts) {
          const dx = Math.abs(cx - other.x) / ((estW + other.w) * 0.55);
          const dy = Math.abs(cy - other.y) / ((estH + other.h) * 0.95);
          const dist = Math.hypot(dx, dy);
          if (dist < minClearance) minClearance = dist;
        }
        if (minClearance > bestMinDist) {
          bestMinDist = minClearance;
          bestX = cx;
          bestY = cy;
        }
      }

      // Randomized perpendicular Bézier curve bend for natural magnetic plasma absorption
      const dxToTip = targetX - bestX;
      const dyToTip = targetY - bestY;
      const len = Math.max(1, Math.hypot(dxToTip, dyToTip));
      const perpX = -dyToTip / len;
      const perpY = dxToTip / len;
      const bendDir = Math.random() < 0.5 ? -1 : 1;
      const bendMag = ((isCompact ? 6 : 10) + Math.random() * (isCompact ? 6 : 12)) * bendDir;

      floatingTexts.push({
        startX: bestX,
        startY: bestY,
        ctrlOffsetX: perpX * bendMag,
        ctrlOffsetY: perpY * bendMag,
        x: bestX,
        y: bestY,
        repulseX: 0,
        repulseY: 0,
        w: estW,
        h: estH,
        text,
        life: 0,
        holdDuration: HOLD_DURATION_SEC,
        maxLife: MAX_FLOATING_LIFE_SEC,
        isBigBurst,
        isCool,
      });

      if (floatingTexts.length > 12) {
        floatingTexts.shift();
      }
    };

    const triggerImpactBurst = (intense: boolean, tipFxX: number, midY: number, isCool: boolean) => {
      burstFlash = Math.max(burstFlash, intense ? 1.0 : 0.48);
      const isCompact = Boolean(propsRef.current.compact);
      shockwaves.push({
        x: tipFxX,
        y: midY,
        radius: isCompact ? 4 : 6,
        maxRadius: isCompact ? (intense ? 40 : 24) : intense ? 68 : 36,
        alpha: intense ? 0.95 : 0.72,
        color: isCool ? "125, 211, 252" : "254, 240, 138",
      });

      const sparkBurstCount = isCompact ? (intense ? 10 : 4) : intense ? 20 : 7;
      for (let i = 0; i < sparkBurstCount; i++) {
        spawnSpark(tipFxX, midY + (Math.random() - 0.5) * (isCompact ? 16 : 24), intense ? 1.25 : 0.9, true, isCool);
      }
    };

    const onVisibilityChange = () => {
      hidden = document.hidden;
      if (!hidden) {
        lastTs = performance.now();
        reconciledTotalTicks = propsRef.current.totalXpEarnedTicks;
        unconfirmedPassiveTicks = 0;
        pendingEmitTicks = 0;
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

      const tipFxX = offsetX + fillW;
      const midY = offsetY + innerH * 0.5;

      // Consume pending impact burst signal (visual shockwave + sparks)
      if (cur.burstSignal.seq !== lastSeqRef.current) {
        lastSeqRef.current = cur.burstSignal.seq;
        triggerImpactBurst(cur.burstSignal.intense, tipFxX, midY, isCool);
      }

      // ---- Reconcile real XP received & emit every 0.25s ----
      const settledTotal = cur.totalXpEarnedTicks;
      if (settledTotal < reconciledTotalTicks) {
        reconciledTotalTicks = settledTotal;
        unconfirmedPassiveTicks = 0;
        pendingEmitTicks = 0;
      } else if (settledTotal > reconciledTotalTicks) {
        const settledDelta = settledTotal - reconciledTotalTicks;
        reconciledTotalTicks = settledTotal;
        const excess = settledDelta - unconfirmedPassiveTicks;
        if (excess >= 0) {
          unconfirmedPassiveTicks = 0;
          pendingEmitTicks += excess;
        } else {
          unconfirmedPassiveTicks = -excess;
        }
      }

      if (cur.activeRateTicksPerMs > 0) {
        const maxBuffer = cur.activeRateTicksPerMs * 1200;
        if (unconfirmedPassiveTicks < maxBuffer) {
          const addPassive = Math.min(
            cur.activeRateTicksPerMs * dt * 1000,
            maxBuffer - unconfirmedPassiveTicks
          );
          unconfirmedPassiveTicks += addPassive;
          pendingEmitTicks += addPassive;
        }
      }

      emitTimer += dt;
      if (emitTimer >= EMIT_INTERVAL_SEC) {
        emitTimer %= EMIT_INTERVAL_SEC;
        if (pendingEmitTicks > 0) {
          const ticksToShow = pendingEmitTicks;
          pendingEmitTicks = 0;
          const xpPerUnit = cur.xpTicksPerXp ?? 600_000;
          const roundedXp = Math.round((ticksToShow / xpPerUnit) * 10_000) / 10_000;
          if (roundedXp > 0) {
            spawnConvergingFloatingXp(
              roundedXp,
              tipFxX,
              midY,
              isCool,
              Boolean(cur.compact)
            );
          }
        }
      }

      // ---- 1. Inner Clipped Plasma Core ----
      innerCtx.clearRect(0, 0, innerW, innerH);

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

        const sweepX = ((time * 175) % (fillW + 130)) - 65;
        const sweepW = cur.compact ? 64 : 90;
        const sweepGrad = innerCtx.createLinearGradient(sweepX - sweepW * 0.5, 0, sweepX + sweepW * 0.5, 0);
        sweepGrad.addColorStop(0, "rgba(255,255,255,0)");
        sweepGrad.addColorStop(0.5, `rgba(255,255,255,${0.44 + burstFlash * 0.4})`);
        sweepGrad.addColorStop(1, "rgba(255,255,255,0)");
        innerCtx.fillStyle = sweepGrad;
        innerCtx.fillRect(sweepX - sweepW * 0.5, 0, sweepW, innerH);

        if (burstFlash > 0.01) {
          innerCtx.fillStyle = `rgba(255, 255, 255, ${burstFlash * 0.55})`;
          innerCtx.fillRect(0, 0, fillW, innerH);
        }

        const topGloss = innerCtx.createLinearGradient(0, 0, 0, innerH * 0.45);
        topGloss.addColorStop(0, "rgba(255,255,255,0.42)");
        topGloss.addColorStop(1, "rgba(255,255,255,0)");
        innerCtx.fillStyle = topGloss;
        innerCtx.fillRect(0, 0, fillW, innerH * 0.45);

        innerCtx.restore();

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
        const sx = cur.isFull ? offsetX + Math.random() * innerW : tipFxX;
        const sy = midY + (Math.random() - 0.5) * (innerH * 0.72);
        spawnSpark(sx, sy, cur.isNearPromotion || cur.isFull ? 1.25 : 0.92, cur.isFull, isCool);
      }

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
          const startX = Math.max(offsetX + 6, tipFxX - arcSpan - Math.random() * (cur.compact ? 25 : 48));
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

      // Update converging +XP numbers along curved Bézier trajectories into the focal tip
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const f = floatingTexts[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          floatingTexts.splice(i, 1);
          // Absorption glint & mini-sparks at the focal tip when XP packet merges into bar
          if (fillW > 2) {
            burstFlash = Math.min(1, burstFlash + (f.isBigBurst ? 0.45 : 0.16));
            const absorbSparks = cur.compact ? (f.isBigBurst ? 4 : 1) : f.isBigBurst ? 6 : 2;
            for (let k = 0; k < absorbSparks; k++) {
              spawnSpark(tipFxX, midY + (Math.random() - 0.5) * 10, f.isBigBurst ? 1.05 : 0.72, true, f.isCool);
            }
          }
          continue;
        }
        const u = Math.min(1, f.life / f.maxLife);
        // Gentle outside hover during hold, then accelerating magnetic pull into the tip
        const t = 0.25 * u + 0.75 * (u * u * u);
        const ctrlX = (f.startX + tipFxX) * 0.5 + f.ctrlOffsetX;
        const ctrlY = (f.startY + midY) * 0.5 + f.ctrlOffsetY;
        const oneMinusT = 1 - t;
        const baseX = oneMinusT * oneMinusT * f.startX + 2 * oneMinusT * t * ctrlX + t * t * tipFxX;
        const baseY = oneMinusT * oneMinusT * f.startY + 2 * oneMinusT * t * ctrlY + t * t * midY;

        // Dampen anti-overlap offset smoothly to 0 as packet merges into focal tip
        const repulseWeight = Math.max(0, 1 - u * u);
        f.repulseX *= Math.pow(0.88, dt * 10);
        f.repulseY *= Math.pow(0.88, dt * 10);
        f.x = Math.max(f.w * 0.5 + 4, Math.min(fxW - f.w * 0.5 - 4, baseX + f.repulseX * repulseWeight));
        f.y = Math.max(f.h * 0.5 + 2, Math.min(fxH - f.h * 0.5 - 2, baseY + f.repulseY * repulseWeight));
      }

      // Pairwise repulsion so converging numbers stay cleanly separated mid-flight
      for (let i = 0; i < floatingTexts.length; i++) {
        for (let j = i + 1; j < floatingTexts.length; j++) {
          const a = floatingTexts[i];
          const b = floatingTexts[j];
          const minDx = (a.w + b.w) * 0.54;
          const minDy = (a.h + b.h) * 0.92;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
            const overlapX = minDx - Math.abs(dx);
            const overlapY = minDy - Math.abs(dy);
            const dirX = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
            const dirY = dy === 0 ? -1 : Math.sign(dy);
            if (overlapX * 0.6 < overlapY) {
              const pushX = overlapX * 0.45;
              a.repulseX -= dirX * pushX;
              b.repulseX += dirX * pushX;
              a.x = Math.max(a.w * 0.5 + 4, Math.min(fxW - a.w * 0.5 - 4, a.x - dirX * pushX));
              b.x = Math.max(b.w * 0.5 + 4, Math.min(fxW - b.w * 0.5 - 4, b.x + dirX * pushX));
            } else {
              const pushY = overlapY * 0.45;
              a.repulseY -= dirY * pushY;
              b.repulseY += dirY * pushY;
              a.y = Math.max(a.h * 0.5 + 2, Math.min(fxH - a.h * 0.5 - 2, a.y - dirY * pushY));
              b.y = Math.max(b.h * 0.5 + 2, Math.min(fxH - b.h * 0.5 - 2, b.y + dirY * pushY));
            }
          }
        }
      }

      for (let i = 0; i < floatingTexts.length; i++) {
        const f = floatingTexts[i];
        const popInAlpha = f.life < 0.07 ? f.life / 0.07 : 1;
        const fadeOutAlpha =
          f.life <= f.holdDuration
            ? 1
            : Math.max(0, 1 - Math.pow((f.life - f.holdDuration) / FADE_DURATION_SEC, 1.45));
        const alpha = popInAlpha * fadeOutAlpha;
        const popScale =
          f.life < 0.07
            ? 0.84 + (f.life / 0.07) * 0.16
            : f.life <= f.holdDuration
            ? 1
            : 1 - ((f.life - f.holdDuration) / FADE_DURATION_SEC) * 0.44;
        const fontSize = cur.compact ? (f.isBigBurst ? 7.5 : 6.6) : f.isBigBurst ? 9.4 : 7.9;

        fxCtx.save();
        fxCtx.globalAlpha = alpha;
        fxCtx.translate(f.x, f.y);
        fxCtx.scale(popScale, popScale);
        fxCtx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
        fxCtx.textAlign = "center";
        fxCtx.textBaseline = "middle";
        fxCtx.lineWidth = 1.05;
        fxCtx.lineJoin = "round";
        fxCtx.strokeStyle = "rgba(2, 6, 23, 0.92)";
        fxCtx.strokeText(f.text, 0, 0);
        fxCtx.fillStyle = f.isBigBurst ? "#fde047" : f.isCool ? "#bae6fd" : "#fef08a";
        fxCtx.shadowColor = f.isCool ? "rgba(14, 165, 233, 0.65)" : "rgba(251, 191, 36, 0.7)";
        fxCtx.shadowBlur = 5;
        fxCtx.fillText(f.text, 0, 0);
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

      {/* Layer 2: Overflow sparks, plasma electric arcs, shockwaves & converging +XP */}
      <div
        className={`absolute ${
          compact ? "-top-8 -bottom-6 -inset-x-2" : "-top-11 -bottom-9 -inset-x-3"
        } z-25 pointer-events-none`}
      >
        <canvas ref={fxCanvasRef} className="w-full h-full block" />
      </div>
    </div>
  );
};

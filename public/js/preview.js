/**
 * Canvas renderers for:
 *  1. Live camera overlay (ROI box, live diff heatmap, detected LED dots & crosshair)
 *  2. Post-scan tree snapshot overlay
 *  3. Interactive WLED 2D matrix preview (with hover/click hit-testing & 2D wave colors)
 */

export function indexToHsl(idx, total) {
  const safeTotal = Math.max(1, total || 1);
  const hue = Math.round(((idx % safeTotal) / safeTotal) * 300);
  return `hsl(${hue}, 92%, 60%)`;
}

/** Soft white pulse style for the currently selected LED in the web UI (phase 0..1). */
export function selectionPulseStyle(phase = 1) {
  const p = Math.max(0, Math.min(1, Number(phase) || 0));
  const glow = 0.35 + p * 0.65;
  const radiusBoost = 2 + p * 5;
  return {
    fill: `rgba(255, 255, 255, ${0.45 + p * 0.55})`,
    stroke: `rgba(255, 255, 255, ${0.55 + p * 0.45})`,
    halo: `rgba(255, 255, 255, ${0.12 + p * 0.28})`,
    glow,
    radiusBoost,
    phase: p,
  };
}

function drawPulsingWhiteMarker(ctx, px, py, pulse, label) {
  const style = selectionPulseStyle(pulse);
  ctx.beginPath();
  ctx.arc(px, py, 12 + style.radiusBoost, 0, Math.PI * 2);
  ctx.fillStyle = style.halo;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(px, py, 6 + style.radiusBoost * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = style.fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = style.stroke;
  ctx.stroke();

  if (label) {
    ctx.font = '700 12px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.strokeText(label, px + 12, py - 8);
    ctx.fillText(label, px + 12, py - 8);
  }
}

/**
 * Draws the live camera overlay: ROI mask, optional diff heatmap, found LEDs, and active target.
 */
export function renderCameraOverlay(canvas, state) {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.max(1, Math.round(rect.width * dpr));
  const targetH = Math.max(1, Math.round(rect.height * dpr));

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  const w = rect.width;
  const h = rect.height;
  ctx.clearRect(0, 0, w, h);

  // Optional diff heatmap from calibration test (local Float32Array or remote PNG image)
  if (state.heatmap && state.heatmap.image && state.heatmap.image.complete) {
    ctx.drawImage(state.heatmap.image, 0, 0, w, h);
  } else if (state.heatmap && state.heatmap.delta && state.heatmap.width && state.heatmap.height) {
    const hm = state.heatmap;
    const off = document.createElement('canvas');
    off.width = hm.width;
    off.height = hm.height;
    const octx = off.getContext('2d');
    const img = octx.createImageData(hm.width, hm.height);
    const data = img.data;
    const thr = hm.threshold ?? 35;

    for (let i = 0, p = 0; i < hm.delta.length; i += 1, p += 4) {
      const v = hm.delta[i];
      if (v < 8) {
        data[p + 3] = 0;
      } else if (v >= thr) {
        data[p] = 34;
        data[p + 1] = 255;
        data[p + 2] = 136;
        data[p + 3] = Math.min(220, Math.round(80 + v * 0.7));
      } else {
        data[p] = 250;
        data[p + 1] = 160;
        data[p + 2] = 40;
        data[p + 3] = Math.min(150, Math.round(v * 3));
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.drawImage(off, 0, 0, w, h);
  }

  // ROI crop overlay
  if (state.roi) {
    const rx = state.roi.x * w;
    const ry = state.roi.y * h;
    const rw = state.roi.w * w;
    const rh = state.roi.h * h;

    ctx.fillStyle = 'rgba(4, 8, 16, 0.52)';
    ctx.fillRect(0, 0, w, ry);
    ctx.fillRect(0, ry + rh, w, h - (ry + rh));
    ctx.fillRect(0, ry, rx, rh);
    ctx.fillRect(rx + rw, ry, w - (rx + rw), rh);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(14, 165, 233, 0.85)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('SCAN ROI', rx + 8, Math.max(16, ry + 16));
  }

  // Plot all found LEDs
  const foundLeds = state.foundLeds || [];
  const totalLeds = state.totalLeds || foundLeds.length || 1;
  const showLabels = foundLeds.length <= 120;

  // Faint connecting path along consecutive found LEDs to help visualize string wrap
  if (foundLeds.length > 1) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    let prevIdx = -999;
    for (const led of foundLeds) {
      const px = led.x * w;
      const py = led.y * h;
      if (led.physicalIndex === prevIdx + 1) {
        ctx.lineTo(px, py);
      } else {
        ctx.moveTo(px, py);
      }
      prevIdx = led.physicalIndex;
    }
    ctx.stroke();
  }

  const pulsePhase = state.pulsePhase ?? 1;
  for (const led of foundLeds) {
    const px = led.x * w;
    const py = led.y * h;
    const isHighlighted = state.highlightPhysicalIndex === led.physicalIndex;
    const color = indexToHsl(led.relIdx ?? led.physicalIndex, totalLeds);

    if (isHighlighted) {
      drawPulsingWhiteMarker(ctx, px, py, pulsePhase, `#${led.physicalIndex}`);
      continue;
    }

    ctx.beginPath();
    ctx.arc(px, py, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.stroke();

    if (showLabels) {
      ctx.font = '500 9px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 2.5;
      const label = String(led.physicalIndex);
      ctx.strokeText(label, px + 6, py - 5);
      ctx.fillText(label, px + 6, py - 5);
    }
  }

  // Latest active crosshair (during live scan or calibration test)
  if (state.activeMarker && state.activeMarker.x != null && state.activeMarker.y != null) {
    const mx = state.activeMarker.x * w;
    const my = state.activeMarker.y * h;
    const ok = state.activeMarker.found !== false;
    ctx.strokeStyle = ok ? '#22c55e' : '#f43f5e';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(mx, my, 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(mx - 22, my);
    ctx.lineTo(mx - 8, my);
    ctx.moveTo(mx + 8, my);
    ctx.lineTo(mx + 22, my);
    ctx.moveTo(mx, my - 22);
    ctx.lineTo(mx, my - 8);
    ctx.moveTo(mx, my + 8);
    ctx.lineTo(mx, my + 22);
    ctx.stroke();

    if (state.activeMarker.label) {
      ctx.font = '700 12px monospace';
      ctx.fillStyle = ok ? '#bbf7d0' : '#fecdd3';
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(state.activeMarker.label, mx + 18, my - 12);
      ctx.fillText(state.activeMarker.label, mx + 18, my - 12);
    }
  }

  ctx.restore();
}

/**
 * Letterboxed image rect inside the snapshot canvas (CSS pixels).
 */
export function computeSnapshotDrawRect(canvas, snapshotImg) {
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  let drawX = 0;
  let drawY = 0;
  let drawW = w;
  let drawH = h;

  if (snapshotImg && snapshotImg.complete && snapshotImg.naturalWidth > 0) {
    const imgAspect = snapshotImg.naturalWidth / snapshotImg.naturalHeight;
    const boxAspect = w / Math.max(1e-6, h);
    if (imgAspect > boxAspect) {
      drawW = w;
      drawH = w / imgAspect;
      drawY = (h - drawH) / 2;
    } else {
      drawH = h;
      drawW = h * imgAspect;
      drawX = (w - drawW) / 2;
    }
  }

  return { drawX, drawY, drawW, drawH, cssW: w, cssH: h };
}

/**
 * Maps a client click to normalized [0..1] snapshot coordinates, or null if outside the image.
 */
export function clientToNormalizedSnapshot(canvas, clientX, clientY, snapshotImg) {
  const layout = computeSnapshotDrawRect(canvas, snapshotImg);
  if (!layout || layout.drawW <= 0 || layout.drawH <= 0) return null;
  const rect = canvas.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  if (
    px < layout.drawX ||
    py < layout.drawY ||
    px > layout.drawX + layout.drawW ||
    py > layout.drawY + layout.drawH
  ) {
    return null;
  }
  return {
    x: Math.max(0, Math.min(1, (px - layout.drawX) / layout.drawW)),
    y: Math.max(0, Math.min(1, (py - layout.drawY) / layout.drawH)),
  };
}

/**
 * Hit-tests a found LED dot on the review snapshot (CSS pixel radius).
 */
export function hitTestSnapshotLed(canvas, clientX, clientY, snapshotImg, foundLeds, radiusPx = 12) {
  const layout = computeSnapshotDrawRect(canvas, snapshotImg);
  if (!layout) return null;
  const rect = canvas.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  let best = null;
  let bestDist = radiusPx;

  for (const led of foundLeds || []) {
    if (led.x == null || led.y == null) continue;
    const lx = layout.drawX + led.x * layout.drawW;
    const ly = layout.drawY + led.y * layout.drawH;
    const dist = Math.hypot(px - lx, py - ly);
    if (dist <= bestDist) {
      bestDist = dist;
      best = led;
    }
  }
  return best;
}

/**
 * Finds mapped LEDs near a target physical index for place-mode guidance.
 * Always includes nearest lower/upper neighbors when they exist.
 */
export function getSurroundingMappedLeds(foundLeds, placePhysicalIndex, radius = 4) {
  const list = (foundLeds || []).filter((l) => l?.x != null && l?.y != null);
  if (placePhysicalIndex == null || list.length === 0) {
    return { neighbors: [], lower: null, upper: null };
  }

  const sorted = [...list].sort((a, b) => a.physicalIndex - b.physicalIndex);
  let lower = null;
  let upper = null;
  for (const led of sorted) {
    if (led.physicalIndex < placePhysicalIndex) lower = led;
    if (led.physicalIndex > placePhysicalIndex && !upper) upper = led;
  }

  const byDist = sorted
    .map((led) => ({
      led,
      dist: Math.abs(led.physicalIndex - placePhysicalIndex),
      side:
        led.physicalIndex < placePhysicalIndex
          ? 'before'
          : led.physicalIndex > placePhysicalIndex
            ? 'after'
            : 'self',
    }))
    .filter((n) => n.side !== 'self' && n.dist <= radius)
    .sort((a, b) => a.dist - b.dist || a.led.physicalIndex - b.led.physicalIndex);

  // Ensure nearest lower/upper are present even if outside radius window
  const seen = new Set(byDist.map((n) => n.led.physicalIndex));
  if (lower && !seen.has(lower.physicalIndex)) {
    byDist.push({
      led: lower,
      dist: placePhysicalIndex - lower.physicalIndex,
      side: 'before',
    });
  }
  if (upper && !seen.has(upper.physicalIndex)) {
    byDist.push({
      led: upper,
      dist: upper.physicalIndex - placePhysicalIndex,
      side: 'after',
    });
  }

  byDist.sort((a, b) => a.led.physicalIndex - b.led.physicalIndex);
  return { neighbors: byDist, lower, upper };
}

/**
 * Draws the post-scan snapshot background + mapped LED overlay.
 * @param {object} [options]
 * @param {number|null} [options.highlightPhysicalIndex]
 * @param {boolean} [options.placeMode]
 * @param {number|null} [options.placePhysicalIndex]
 * @param {{x:number,y:number}|null} [options.cursorNorm]
 * @param {{x:number,y:number}|null} [options.estimateHint]
 * @param {boolean} [options.showSurrounding=true]
 * @param {number} [options.surroundRadius=4]
 */
export function renderReviewSnapshot(canvas, snapshotImg, foundLeds, totalLeds, highlightPhysicalIndex, options = {}) {
  if (!canvas) return;
  const placeMode = Boolean(options.placeMode);
  const placePhysicalIndex =
    options.placePhysicalIndex != null ? options.placePhysicalIndex : highlightPhysicalIndex;
  const cursorNorm = options.cursorNorm || null;
  const estimateHint = options.estimateHint || null;
  const showSurrounding = options.showSurrounding !== false;
  const surroundRadius = Number(options.surroundRadius) || 4;
  const pulsePhase = options.pulsePhase ?? 1;
  const hiIdx = highlightPhysicalIndex;

  const surround =
    placeMode && showSurrounding && placePhysicalIndex != null
      ? getSurroundingMappedLeds(foundLeds, placePhysicalIndex, surroundRadius)
      : { neighbors: [], lower: null, upper: null };
  const neighborIds = new Set(surround.neighbors.map((n) => n.led.physicalIndex));

  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.max(1, Math.round(rect.width * dpr));
  const targetH = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  const w = rect.width;
  const h = rect.height;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  const layout = computeSnapshotDrawRect(canvas, snapshotImg) || {
    drawX: 0,
    drawY: 0,
    drawW: w,
    drawH: h,
  };
  const { drawX, drawY, drawW, drawH } = layout;

  if (snapshotImg && snapshotImg.complete && snapshotImg.naturalWidth > 0) {
    ctx.globalAlpha = placeMode && showSurrounding ? 0.55 : 0.72;
    ctx.drawImage(snapshotImg, drawX, drawY, drawW, drawH);
    ctx.globalAlpha = 1;
  }

  if (placeMode) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(drawX + 1, drawY + 1, Math.max(0, drawW - 2), Math.max(0, drawH - 2));
    ctx.setLineDash([]);
    ctx.font = '700 12px monospace';
    ctx.fillStyle = 'rgba(250, 204, 21, 0.95)';
    let tip =
      placePhysicalIndex != null
        ? `Tap to place LED #${placePhysicalIndex}`
        : 'Select an LED, then tap to place';
    if (surround.lower || surround.upper) {
      const lo = surround.lower ? `#${surround.lower.physicalIndex}` : '—';
      const hi = surround.upper ? `#${surround.upper.physicalIndex}` : '—';
      tip += `  ·  neighbors ${lo} → ${hi}`;
    }
    ctx.fillText(tip, drawX + 10, drawY + 18);
  }

  // Guide line + estimate ghost between nearest neighbors
  if (placeMode && showSurrounding && placePhysicalIndex != null) {
    const pts = [];
    if (surround.lower) {
      pts.push({
        x: drawX + surround.lower.x * drawW,
        y: drawY + surround.lower.y * drawH,
        label: `#${surround.lower.physicalIndex}`,
      });
    }
    if (estimateHint) {
      pts.push({
        x: drawX + estimateHint.x * drawW,
        y: drawY + estimateHint.y * drawH,
        label: `#${placePhysicalIndex}?`,
        ghost: true,
      });
    }
    if (surround.upper) {
      pts.push({
        x: drawX + surround.upper.x * drawW,
        y: drawY + surround.upper.y * drawH,
        label: `#${surround.upper.physicalIndex}`,
      });
    }

    if (pts.length >= 2) {
      ctx.beginPath();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (estimateHint) {
      const gx = drawX + estimateHint.x * drawW;
      const gy = drawY + estimateHint.y * drawH;
      ctx.beginPath();
      ctx.arc(gx, gy, 10, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#facc15';
      ctx.stroke();
      ctx.font = '700 11px monospace';
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      const gLabel = `est #${placePhysicalIndex}`;
      ctx.strokeText(gLabel, gx + 12, gy - 8);
      ctx.fillText(gLabel, gx + 12, gy - 8);
    }
  }

  // Draw dots (neighbors emphasized while placing; selected LED pulses white)
  let highlightedFound = false;
  for (const led of foundLeds || []) {
    const px = drawX + led.x * drawW;
    const py = drawY + led.y * drawH;
    const isHi = hiIdx === led.physicalIndex;
    const isManual = Boolean(led.manual);
    const isNeighbor = neighborIds.has(led.physicalIndex);
    const isAnchor =
      surround.lower?.physicalIndex === led.physicalIndex ||
      surround.upper?.physicalIndex === led.physicalIndex;
    const dimOthers = placeMode && showSurrounding && neighborIds.size > 0 && !isNeighbor && !isHi;

    if (isHi) {
      highlightedFound = true;
      drawPulsingWhiteMarker(ctx, px, py, pulsePhase, `#${led.physicalIndex}`);
      continue;
    }

    ctx.globalAlpha = dimOthers ? 0.22 : 1;
    ctx.beginPath();
    if (isManual) {
      const s = isAnchor ? 8 : isNeighbor ? 6 : 4.5;
      ctx.moveTo(px, py - s);
      ctx.lineTo(px + s, py);
      ctx.lineTo(px, py + s);
      ctx.lineTo(px - s, py);
      ctx.closePath();
    } else {
      ctx.arc(px, py, isAnchor ? 8 : isNeighbor ? 6 : 4, 0, Math.PI * 2);
    }

    if (isAnchor && surround.lower?.physicalIndex === led.physicalIndex) {
      ctx.fillStyle = '#4ade80';
    } else if (isAnchor && surround.upper?.physicalIndex === led.physicalIndex) {
      ctx.fillStyle = '#38bdf8';
    } else {
      ctx.fillStyle = indexToHsl(led.relIdx ?? led.physicalIndex, totalLeds);
    }
    ctx.fill();
    ctx.lineWidth = isAnchor ? 2.5 : isNeighbor ? 2 : isManual ? 1.6 : 1;
    ctx.strokeStyle = isAnchor ? '#fff' : isManual ? '#facc15' : 'rgba(0,0,0,0.8)';
    ctx.stroke();

    if (isNeighbor) {
      ctx.font = isAnchor ? '700 12px monospace' : '700 11px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      let txt = `#${led.physicalIndex}`;
      if (surround.lower?.physicalIndex === led.physicalIndex) txt += ' ◀ prev';
      if (surround.upper?.physicalIndex === led.physicalIndex) txt += ' next ▶';
      ctx.strokeText(txt, px + 10, py - 6);
      ctx.fillText(txt, px + 10, py - 6);
    }
    ctx.globalAlpha = 1;
  }

  // Unmapped selection: pulse white at estimate / place target so it still shows in the UI
  if (
    !highlightedFound &&
    hiIdx != null &&
    (placeMode || estimateHint) &&
    estimateHint?.x != null &&
    estimateHint?.y != null
  ) {
    const px = drawX + estimateHint.x * drawW;
    const py = drawY + estimateHint.y * drawH;
    drawPulsingWhiteMarker(ctx, px, py, pulsePhase, `#${hiIdx} · select`);
  }

  if (placeMode && cursorNorm) {
    const gx = drawX + cursorNorm.x * drawW;
    const gy = drawY + cursorNorm.y * drawH;
    ctx.beginPath();
    ctx.arc(gx, gy, 8, 0, Math.PI * 2);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx - 12, gy);
    ctx.lineTo(gx + 12, gy);
    ctx.moveTo(gx, gy - 12);
    ctx.lineTo(gx, gy + 12);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Computes layout metrics for the 2D WLED matrix canvas (shared between draw and hit-test).
 */
export function computeMatrixLayout(canvasWidth, canvasHeight, cols, rows) {
  const pad = 14;
  const availW = Math.max(10, canvasWidth - pad * 2);
  const availH = Math.max(10, canvasHeight - pad * 2);
  const cellSize = Math.max(3, Math.floor(Math.min(availW / Math.max(1, cols), availH / Math.max(1, rows))));
  const gridW = cellSize * cols;
  const gridH = cellSize * rows;
  const originX = Math.floor((canvasWidth - gridW) / 2);
  const originY = Math.floor((canvasHeight - gridH) / 2);
  return { originX, originY, cellSize, gridW, gridH };
}

/**
 * Renders the quantized WLED 2D matrix (width x height) with empty (-1) cells,
 * mapped LEDs, collision indicators, hover highlight, and optional live 2D test colors.
 */
export function renderMatrixPreview(canvas, builtMap, options = {}) {
  if (!canvas || !builtMap?.ledmap) return null;
  const { width: cols, height: rows, map } = builtMap.ledmap;
  const placements = builtMap.placements || [];

  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.max(1, Math.round(rect.width * dpr));
  const targetH = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  const w = rect.width;
  const h = rect.height;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  const layout = computeMatrixLayout(w, h, cols, rows);
  const { originX, originY, cellSize } = layout;

  const displacedSet = new Set(placements.filter((p) => p.displaced).map((p) => p.physicalIndex));
  const totalLeds = options.totalLeds || placements.length || 1;
  const highlightIdx = options.highlightPhysicalIndex ?? null;
  const liveColors = options.liveColors || null; // Map<physicalIndex, [r,g,b]>
  const pulsePhase = options.pulsePhase ?? 1;
  const pulse = selectionPulseStyle(pulsePhase);

  const gap = cellSize >= 10 ? 1.5 : cellSize >= 6 ? 1 : 0.4;
  const radius = cellSize >= 12 ? 3 : cellSize >= 6 ? 1.5 : 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const phys = map[r * cols + c];
      const x = originX + c * cellSize + gap / 2;
      const y = originY + r * cellSize + gap / 2;
      const sz = Math.max(1, cellSize - gap);

      if (phys === -1) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.fillRect(x, y, sz, sz);
        continue;
      }

      const isHi = highlightIdx === phys;
      const isDisp = displacedSet.has(phys);

      let fill = indexToHsl(phys, totalLeds);
      if (liveColors && liveColors.has(phys)) {
        const [cr, cg, cb] = liveColors.get(phys);
        fill = `rgb(${cr}, ${cg}, ${cb})`;
      } else if (isHi) {
        fill = pulse.fill;
      }

      ctx.fillStyle = fill;
      if (radius > 0 && ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(x, y, sz, sz, radius);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, sz, sz);
      }

      if (isHi) {
        ctx.strokeStyle = pulse.stroke;
        ctx.lineWidth = 2 + pulsePhase * 1.5;
        ctx.strokeRect(x - 1, y - 1, sz + 2, sz + 2);
        ctx.fillStyle = pulse.halo;
        ctx.fillRect(x - 3, y - 3, sz + 6, sz + 6);
        // redraw cell on top of halo
        ctx.fillStyle = pulse.fill;
        if (radius > 0 && ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(x, y, sz, sz, radius);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, sz, sz);
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, sz + 2, sz + 2);
      } else if (isDisp && options.showCollisions !== false) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(x + 0.5, y + 0.5, sz - 1, sz - 1);
      }

      if (cellSize >= 20) {
        ctx.fillStyle = isHi ? '#000000' : 'rgba(0, 0, 0, 0.85)';
        ctx.font = `700 ${Math.min(11, Math.floor(cellSize * 0.42))}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(phys), x + sz / 2, y + sz / 2 + 0.5);
      }
    }
  }

  ctx.restore();
  return layout;
}

/**
 * Returns the { col, row, physicalIndex } under a pointer event on the 2D matrix canvas.
 */
export function hitTestMatrixCell(canvas, clientX, clientY, builtMap) {
  if (!canvas || !builtMap?.ledmap) return null;
  const { width: cols, height: rows, map } = builtMap.ledmap;
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const layout = computeMatrixLayout(rect.width, rect.height, cols, rows);

  const col = Math.floor((x - layout.originX) / layout.cellSize);
  const row = Math.floor((y - layout.originY) / layout.cellSize);
  if (col < 0 || col >= cols || row < 0 || row >= rows) return null;

  const physicalIndex = map[row * cols + col];
  return { col, row, physicalIndex };
}

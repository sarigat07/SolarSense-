/* ==========================================================
   SolarChart — a small canvas chart engine for SolarSense
   Two kinds of graph: "line" (24-hour time axis) and "bar".
   No outside library needed.

   Usage:
     const chart = new SolarChart(canvas, {
       type: "line",
       data: { labels: ["06:00"], datasets: [{ label, data, color, fill, width }] },
       options: { unit: " kW", min: 0, max: 100, legend: true, decimals: 2 }
     });
     chart.data.labels.push("06:15");  chart.update();
   ========================================================== */

(function () {
  const FONT = "Inter, system-ui, -apple-system, sans-serif";
  const C = {
    muted: "#8b8a86",
    dim: "#5f5e5a",
    grid: "rgba(255, 255, 255, 0.07)",
    base: "rgba(255, 255, 255, 0.18)",
    ink: "#f2f0ec",
    panel: "#0c1512",
    edge: "rgba(255, 255, 255, 0.16)"
  };

  /* ---------- helpers ---------- */

  function rgba(hex, alpha) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  // A tidy step size and top value for an axis
  function niceScale(max, ticks) {
    if (!(max > 0)) return { step: 0.25, max: 1 };
    const raw = max / ticks;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / pow;
    const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
    return { step, max: step * Math.ceil(max / step - 1e-9) };
  }

  const fmtTick = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(/\.0$/, ""));

  function hoursOf(label) {
    const [h, m] = String(label).split(":");
    return (parseInt(h, 10) || 0) + (parseInt(m, 10) || 0) / 60;
  }

  // Smooth curve that never overshoots the data
  function smooth(ctx, pts) {
    const n = pts.length;
    ctx.moveTo(pts[0].x, pts[0].y);
    if (n === 1) return;
    if (n === 2) { ctx.lineTo(pts[1].x, pts[1].y); return; }

    const dx = [], m = [], t = [];
    for (let i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1].x - pts[i].x;
      m[i] = dx[i] === 0 ? 0 : (pts[i + 1].y - pts[i].y) / dx[i];
    }
    t[0] = m[0];
    t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; }
      const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
    }
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      ctx.bezierCurveTo(
        pts[i].x + h, pts[i].y + t[i] * h,
        pts[i + 1].x - h, pts[i + 1].y - t[i + 1] * h,
        pts[i + 1].x, pts[i + 1].y
      );
    }
  }

  function roundTop(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h));
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  }

  function roundBox(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- the chart ---------- */

  class SolarChart {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.type = config.type || "line";
      this.data = config.data;
      this.options = config.options || {};
      this.hover = null;
      this.shown = null;     // values currently on screen (they glide toward the target)
      this.frame = 0;

      canvas.style.touchAction = "pan-y";
      canvas.addEventListener("pointermove", (e) => this.point(e));
      canvas.addEventListener("pointerdown", (e) => this.point(e));
      canvas.addEventListener("pointerleave", () => { this.hover = null; this.draw(); });
      if ("ResizeObserver" in window) new ResizeObserver(() => this.draw()).observe(canvas);

      this.target();
      this.shown = this.goal;
      this.draw();
    }

    /* Called whenever the data changed */
    update() {
      this.target();
      if (!this.shown) this.shown = this.goal;
      cancelAnimationFrame(this.frame);
      const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (calm) { this.shown = this.goal; this.draw(); return; }
      const step = () => {
        const g = this.goal, s = this.shown;
        let moving = false;
        const ease = (a, b) => {
          const d = b - a;
          if (Math.abs(d) < 0.002 * (Math.abs(b) + 1)) return b;
          moving = true;
          return a + d * 0.2;
        };
        this.shown = { max: ease(s.max, g.max), bars: g.bars.map((v, i) => ease(s.bars[i] ?? 0, v)) };
        this.draw();
        if (moving) this.frame = requestAnimationFrame(step);
      };
      step();
    }

    /* Work out where the axis and bars should end up */
    target() {
      const o = this.options;
      const sets = this.data.datasets;
      if (this.type === "bar") {
        const vals = (sets[0].data || []).map((v) => Number(v) || 0);
        const sc = niceScale(Math.max(...vals, 0.0001) * 1.05, 4);
        this.goal = { max: sc.max, step: sc.step, bars: vals };
        return;
      }
      if (o.max !== undefined) {
        this.goal = { max: o.max, step: o.max / 4, bars: [] };
        return;
      }
      let top = 0;
      sets.forEach((d) => (d.data || []).forEach((v) => { if (v > top) top = v; }));
      const sc = niceScale(Math.max(top * 1.08, o.minTop || 1), 4);
      this.goal = { max: sc.max, step: sc.step, bars: [] };
    }

    point(e) {
      const r = this.canvas.getBoundingClientRect();
      this.hover = { x: e.clientX - r.left, y: e.clientY - r.top };
      this.draw();
    }

    draw() {
      const c = this.canvas;
      const w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.clearRect(0, 0, w, h);
      this.W = w;
      this.H = h;
      if (!this.shown) return;
      if (this.type === "bar") this.drawBars();
      else this.drawLines();
    }

    /* Grid lines and left-hand numbers, shared by both graph types */
    grid(pad, yOf, max, step) {
      const ctx = this.ctx;
      ctx.font = `400 11px ${FONT}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let v = 0; v <= max + step * 0.001; v += step) {
        const y = Math.round(yOf(v)) + 0.5;
        ctx.strokeStyle = v === 0 ? C.base : C.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(this.W - pad.r, y);
        ctx.stroke();
        ctx.fillStyle = C.dim;
        ctx.fillText(fmtTick(v), pad.l - 10, y);
      }
    }

    /* ---------- line graph (24-hour axis) ---------- */
    drawLines() {
      const ctx = this.ctx, o = this.options, sets = this.data.datasets;
      const labels = this.data.labels || [];
      const unit = o.unit || "";
      const showLegend = o.legend !== false;
      const pad = { l: 40, r: 16, t: showLegend ? 40 : 28, b: 30 };
      const pw = this.W - pad.l - pad.r, ph = this.H - pad.t - pad.b;
      const yMax = this.shown.max || 1;
      const xOf = (hrs) => pad.l + (hrs / 24) * pw;
      const yOf = (v) => pad.t + ph - (v / yMax) * ph;

      this.grid(pad, yOf, this.goal.max, this.goal.step);

      // Time labels along the bottom
      ctx.font = `400 11px ${FONT}`;
      ctx.textBaseline = "top";
      ctx.fillStyle = C.dim;
      [0, 6, 12, 18, 24].forEach((hr, i, a) => {
        ctx.textAlign = i === 0 ? "left" : i === a.length - 1 ? "right" : "center";
        ctx.fillText(String(hr % 24 === 0 && hr ? 24 : hr).padStart(2, "0") + ":00", xOf(hr), this.H - pad.b + 10);
      });

      // Legend and unit
      ctx.textBaseline = "middle";
      if (showLegend) {
        let lx = pad.l;
        ctx.font = `500 12px ${FONT}`;
        sets.forEach((d) => {
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(lx + 3, 14, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.muted;
          ctx.textAlign = "left";
          ctx.fillText(d.label, lx + 14, 14);
          lx += 14 + ctx.measureText(d.label).width + 22;
        });
      }
      ctx.textAlign = "right";
      ctx.font = `500 11px ${FONT}`;
      ctx.fillStyle = C.dim;
      ctx.fillText(unit.trim(), this.W - pad.r, 14);

      if (!labels.length) {
        ctx.textAlign = "center";
        ctx.font = `400 13px ${FONT}`;
        ctx.fillStyle = C.dim;
        ctx.fillText("Press Play or Step to start the simulation", pad.l + pw / 2, pad.t + ph / 2);
        return;
      }

      const hrs = labels.map(hoursOf);

      // Which reading is closest to the pointer
      let near = -1;
      if (this.hover) {
        let best = 1e9;
        hrs.forEach((hr, i) => {
          const d = Math.abs(xOf(hr) - this.hover.x);
          if (d < best) { best = d; near = i; }
        });
        if (best > 40) near = -1;
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.l - 2, pad.t - 6, pw + 4, ph + 12);
      ctx.clip();

      sets.forEach((d) => {
        const vals = d.data || [];
        // Cut the line where the clock wraps past midnight
        const runs = [];
        let run = [];
        vals.forEach((v, i) => {
          if (v === null || v === undefined || i >= hrs.length) return;
          if (run.length && hrs[i] < hrs[i - 1]) { runs.push(run); run = []; }
          run.push({ x: xOf(hrs[i]), y: yOf(v) });
        });
        if (run.length) runs.push(run);

        runs.forEach((pts) => {
          if (pts.length > 1) {
            if (d.fill) {
              const g = ctx.createLinearGradient(0, pad.t, 0, pad.t + ph);
              g.addColorStop(0, rgba(d.color, 0.3));
              g.addColorStop(1, rgba(d.color, 0));
              ctx.beginPath();
              smooth(ctx, pts);
              ctx.lineTo(pts[pts.length - 1].x, pad.t + ph);
              ctx.lineTo(pts[0].x, pad.t + ph);
              ctx.closePath();
              ctx.fillStyle = g;
              ctx.fill();
            }
            ctx.beginPath();
            smooth(ctx, pts);
            ctx.strokeStyle = d.color;
            ctx.lineWidth = d.width || 2;
            ctx.lineJoin = "round";
            ctx.lineCap = "round";
            ctx.stroke();
          }
        });

        // Marker on the newest reading
        const last = runs.length ? runs[runs.length - 1] : null;
        if (last) {
          const p = last[last.length - 1];
          ctx.beginPath();
          ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
          ctx.fillStyle = rgba(d.color, 0.18);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = C.panel;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = d.color;
          ctx.stroke();
        }
      });
      ctx.restore();

      // Hover: guide line, dots and a small card
      if (near >= 0) {
        const x = xOf(hrs[near]);
        ctx.strokeStyle = C.edge;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, pad.t);
        ctx.lineTo(Math.round(x) + 0.5, pad.t + ph);
        ctx.stroke();
        ctx.setLineDash([]);

        sets.forEach((d) => {
          const v = (d.data || [])[near];
          if (v === undefined || v === null) return;
          ctx.beginPath();
          ctx.arc(x, yOf(v), 4.5, 0, Math.PI * 2);
          ctx.fillStyle = C.panel;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = d.color;
          ctx.stroke();
        });

        const dec = o.decimals ?? 2;
        const rows = sets
          .map((d) => ({ d, v: (d.data || [])[near] }))
          .filter((r) => r.v !== undefined && r.v !== null);
        ctx.font = `400 12px ${FONT}`;
        const nameW = Math.max(...rows.map((r) => ctx.measureText(r.d.label).width));
        ctx.font = `600 12px ${FONT}`;
        const valW = Math.max(...rows.map((r) => ctx.measureText(Number(r.v).toFixed(dec) + unit).width));
        const bw = Math.max(120, 28 + nameW + 18 + valW + 14), bh = 34 + rows.length * 22;
        let bx = x + 14;
        if (bx + bw > this.W - 4) bx = x - bw - 14;
        bx = Math.max(4, Math.min(bx, this.W - bw - 4));
        const by = pad.t + 6;
        ctx.fillStyle = "rgba(12, 21, 18, 0.96)";
        roundBox(ctx, bx, by, bw, bh, 10);
        ctx.fill();
        ctx.strokeStyle = C.edge;
        ctx.stroke();
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.font = `600 12px ${FONT}`;
        ctx.fillStyle = C.ink;
        ctx.fillText(labels[near], bx + 14, by + 18);
        rows.forEach((r, i) => {
          const ry = by + 40 + i * 22;
          ctx.fillStyle = r.d.color;
          ctx.beginPath();
          ctx.arc(bx + 17, ry, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = `400 12px ${FONT}`;
          ctx.fillStyle = C.muted;
          ctx.textAlign = "left";
          ctx.fillText(r.d.label, bx + 28, ry);
          ctx.fillStyle = C.ink;
          ctx.font = `600 12px ${FONT}`;
          ctx.textAlign = "right";
          ctx.fillText(Number(r.v).toFixed(dec) + unit, bx + bw - 14, ry);
        });
      }
    }

    /* ---------- bar graph ---------- */
    drawBars() {
      const ctx = this.ctx, o = this.options, set = this.data.datasets[0];
      const labels = this.data.labels || [];
      const colors = set.colors || [];
      const pad = { l: 40, r: 16, t: 40, b: 34 };
      const pw = this.W - pad.l - pad.r, ph = this.H - pad.t - pad.b;
      const yMax = this.shown.max || 1;
      const yOf = (v) => pad.t + ph - (v / yMax) * ph;
      const slot = pw / Math.max(labels.length, 1);
      const bw = Math.min(64, slot * 0.46);

      this.grid(pad, yOf, this.goal.max, this.goal.step);

      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.font = `500 11px ${FONT}`;
      ctx.fillStyle = C.dim;
      ctx.fillText((o.unit || "").trim(), pad.l, 14);

      let hot = -1;
      if (this.hover) {
        labels.forEach((_, i) => {
          if (Math.abs(this.hover.x - (pad.l + slot * (i + 0.5))) < slot / 2) hot = i;
        });
      }

      labels.forEach((name, i) => {
        const cx = pad.l + slot * (i + 0.5);
        const v = this.shown.bars[i] || 0;
        const real = Number((set.data || [])[i]) || 0;
        const top = yOf(v);
        const bh = Math.max(pad.t + ph - top, 0);
        const col = colors[i % colors.length] || "#c8a96a";
        const dim = hot >= 0 && hot !== i;

        if (bh > 0.5) {
          const g = ctx.createLinearGradient(0, top, 0, pad.t + ph);
          g.addColorStop(0, rgba(col, dim ? 0.35 : 0.95));
          g.addColorStop(1, rgba(col, dim ? 0.08 : 0.28));
          ctx.fillStyle = g;
          roundTop(ctx, cx - bw / 2, top, bw, bh, 8);
          ctx.fill();
        }

        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.font = `600 14px ${FONT}`;
        ctx.fillStyle = dim ? C.dim : C.ink;
        ctx.fillText(real.toFixed(2), cx, Math.min(top, pad.t + ph - 2) - 10);

        ctx.textBaseline = "top";
        ctx.font = `${hot === i ? 600 : 400} 12px ${FONT}`;
        ctx.fillStyle = hot === i ? C.ink : C.muted;
        ctx.fillText(name, cx, this.H - pad.b + 12);
      });
      this.canvas.style.cursor = hot >= 0 ? "pointer" : "default";
    }
  }

  window.SolarChart = SolarChart;
})();

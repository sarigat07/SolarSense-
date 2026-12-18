/* ===== SolarSense visual upgrade: hero + power flow ===== */

/* 1. Power flow lines with moving dots */
(function () {
  const flow = document.querySelector(".live-energy-flow");
  if (!flow) return;

  const NS = "http://www.w3.org/2000/svg";
  const hub = document.createElement("div");
  hub.className = "fx-hub";
  hub.textContent = "INVERTER";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "fx-lines");
  svg.setAttribute("aria-hidden", "true");
  flow.classList.add("fx-flow");
  flow.prepend(svg);
  flow.append(hub);

  const colors = { solar: "#facc15", home: "#fb923c", battery: "#a78bfa", grid: "#60a5fa" };
  const lines = {};

  Object.keys(colors).forEach((name) => {
    const track = document.createElementNS(NS, "path");
    const pulse = document.createElementNS(NS, "path");
    track.setAttribute("class", "fx-track");
    pulse.setAttribute("class", "fx-pulse");
    pulse.style.color = colors[name];
    svg.append(track, pulse);
    lines[name] = { track, pulse, node: flow.querySelector("." + name + "-node") };
  });

  // Each path runs from its node to the inverter.
  // offset* values ignore the scroll-fade and hover transforms.
  const center = (el) => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2];

  function draw() {
    const [hx, hy] = center(hub);
    Object.values(lines).forEach(({ track, pulse, node }) => {
      const [x, y] = center(node);
      const d = `M ${x} ${y} L ${hx} ${hy}`;
      track.setAttribute("d", d);
      pulse.setAttribute("d", d);
    });
  }

  const text = (id) => document.getElementById(id)?.textContent || "";
  const value = (id) => Math.abs(parseFloat(text(id))) || 0;

  function set(name, on, fromHub) {
    lines[name].pulse.classList.toggle("on", on);
    lines[name].pulse.classList.toggle("back", !!fromHub);
  }

  function update() {
    const battery = text("flow-battery-status").trim();
    const grid = text("flow-grid-status").trim();
    set("solar", value("flow-solar") > 0, false);
    set("home", value("flow-load") > 0, true);
    set("battery", battery === "Charging" || battery === "Discharging", battery === "Charging");
    set("grid", grid === "Importing" || grid === "Exporting", grid === "Exporting");
  }

  new MutationObserver(update).observe(flow, { subtree: true, childList: true, characterData: true });
  if ("ResizeObserver" in window) new ResizeObserver(draw).observe(flow);
  window.addEventListener("load", draw);
  draw();
  update();
})();

/* 2. Hero illustration */
(function () {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  hero.classList.add("fx-hero");
  hero.insertAdjacentHTML("beforeend", `
  <svg class="fx-scene" viewBox="0 0 520 420" aria-hidden="true">
    <defs>
      <linearGradient id="fxPanel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#1e3a8a"/>
      </linearGradient>
      <radialGradient id="fxSun">
        <stop offset="0" stop-color="#fde68a"/><stop offset="0.35" stop-color="#facc15"/>
        <stop offset="1" stop-color="#facc15" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle class="fx-sun" cx="420" cy="80" r="80" fill="url(#fxSun)"/>
    <ellipse cx="260" cy="382" rx="240" ry="18" fill="#22c55e" opacity="0.14"/>
    <g class="fx-house">
      <path d="M95 200 H365 V375 H95 Z" fill="#1e293b" stroke="#334155" stroke-width="2"/>
      <path d="M70 205 L150 100 H340 L395 205 Z" fill="#0f172a" stroke="#475569" stroke-width="3"/>
      <g fill="url(#fxPanel)" stroke="#bae6fd" stroke-width="1.5">
        <path d="M160 112 H216 L206 150 H132 Z"/><path d="M224 112 H280 L282 150 H214 Z"/>
        <path d="M288 112 H334 L352 150 H290 Z"/><path d="M126 158 H204 L193 196 H96 Z"/>
        <path d="M212 158 H282 L284 196 H202 Z"/><path d="M290 158 H356 L374 196 H292 Z"/>
      </g>
      <g class="fx-window" fill="#fde68a">
        <rect x="125" y="240" width="58" height="52" rx="6"/><rect x="205" y="240" width="58" height="52" rx="6"/>
      </g>
      <rect x="292" y="270" width="46" height="105" rx="6" fill="#334155"/>
    </g>
    <path class="fx-wire" d="M365 300 H440 V330"/>
    <rect x="412" y="330" width="56" height="46" rx="8" fill="#0f172a" stroke="#a78bfa" stroke-width="3"/>
    <path d="M444 338 L431 355 H440 L436 369 L450 350 H441 Z" fill="#a78bfa"/>
  </svg>`);

  // 3. GSAP entrance. If GSAP does not load, everything simply shows as normal.
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!window.gsap || calm) return;

  gsap.from(".hero-content > *", { y: 34, opacity: 0, duration: 0.8, stagger: 0.12, ease: "power3.out" });
  gsap.from(".fx-scene", { x: 60, opacity: 0, duration: 1.1, delay: 0.25, ease: "power3.out" });
  gsap.to(".fx-sun", { scale: 1.15, transformOrigin: "50% 50%", duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut" });

  // Gentle depth effect that follows the mouse
  if (window.matchMedia("(hover: hover)").matches) {
    hero.addEventListener("mousemove", (e) => {
      const box = hero.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      gsap.to(".fx-house", { x: x * 18, y: y * 12, duration: 0.6 });
      gsap.to(".fx-sun", { x: x * -30, y: y * -20, duration: 0.9 });
    });
  }
})();

/* 4. One matching icon set in place of the emojis */
(function () {
  const paths = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    flow: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    rupee: '<path d="M6 4h12M6 9h12M9 4c7 0 7 10 0 10H6l9 7"/>',
    leaf: '<path d="M20 4C9 4 4 9 4 15c0 3 2 5 5 5 7 0 11-6 11-16zM4 21c3-6 7-9 11-11"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c4 4 4 14 0 18M12 3c-4 4-4 14 0 18"/>',
    car: '<path d="M3 16v-4l2-5h14l2 5v4zM3 12h18M6 16v3M18 16v3"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1M12 12h1M15 12h1M8 16h1M12 16h1M15 16h1"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    reset: '<path d="M4 4v6h6M5 10a8 8 0 1 1-1 5"/>',
    step: '<path d="M5 5l10 7-10 7zM19 5v14"/>',
  };
  const icon = (name) => `<svg class="fx-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;

  // Removes a leading symbol or emoji from the element, then adds the icon
  function add(selector, name) {
    const el = document.querySelector(selector);
    if (!el) return;
    const first = el.firstChild;
    if (first && first.nodeType === 3) {
      first.textContent = first.textContent.replace(/^[^\p{L}\p{N}]+/u, "");
    }
    el.insertAdjacentHTML("afterbegin", icon(name));
  }

  Object.entries({
    "system-overview": "chart", "sim-bar": "sliders", "live-cards": "bolt",
    "energy-flow": "flow", battery: "battery", "daily-summary": "calendar",
    graphs: "trend", controls: "sliders", savings: "rupee",
    environment: "leaf", equations: "calc",
  }).forEach(([id, name]) => add(`#${id} > h2`, name));

  ["sun", "home", "battery", "bolt"].forEach((n, i) =>
    add(`#live-cards .live-card:nth-of-type(${i + 1}) h3`, n));
  ["rupee", "calendar", "trend", "clock"].forEach((n, i) =>
    add(`#savings > div:nth-of-type(${i + 1}) h3`, n));
  [[1, "globe"], [2, "leaf"], [4, "leaf"], [5, "car"]].forEach(([i, n]) =>
    add(`#environment > div:nth-of-type(${i}) h3`, n));

  Object.entries({ solar: "sun", home: "home", battery: "battery", grid: "bolt" }).forEach(([node, name]) => {
    const el = document.querySelector(`.${node}-node > span`);
    if (el) el.innerHTML = icon(name);
  });

  add("h1", "sun");
  add(".hero-tag", "sun");
  ["play", "pause", "reset", "step"].forEach((n) => add(`#btn-${n}`, n));
})();

/* 5. Money values count up smoothly */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ids = ["val-sav-day", "val-sav-month", "val-sav-year"];
  const number = (t) => parseFloat(String(t).replace(/[^0-9.\-]/g, "")) || 0;

  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    let shown = number(el.textContent);
    let target = shown;
    let busy = false;
    let frame = 0;

    const obs = new MutationObserver(() => {
      if (busy) return;
      const next = number(el.textContent);
      if (next === target) return;
      const finalText = el.textContent;
      const from = shown;
      target = next;
      const start = performance.now();
      cancelAnimationFrame(frame);
      const tick = (now) => {
        const t = Math.min((now - start) / 700, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const v = from + (target - from) * eased;
        busy = true;
        el.textContent = t < 1
          ? "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0 })
          : finalText;
        busy = false;
        shown = t < 1 ? v : target;
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    obs.observe(el, { childList: true, characterData: true, subtree: true });
  });
})();

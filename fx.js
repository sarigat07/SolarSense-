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

  const colors = { solar: "#d8b66e", home: "#ece8e0", battery: "#86b8a0", grid: "#8fa8c9" };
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
    <circle class="fx-sun" cx="420" cy="86" r="34" fill="none" stroke="#c8a96a" stroke-width="1.2"/>
    <circle cx="420" cy="86" r="52" fill="none" stroke="#c8a96a" stroke-width="0.6" opacity="0.4"/>
    <line x1="40" y1="376" x2="480" y2="376" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>
    <g class="fx-house" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="1.2" stroke-linejoin="round">
      <path d="M100 376V206H360V376"/>
      <path d="M72 210L150 104H342L392 210Z"/>
      <g stroke="#c8a96a" stroke-width="1">
        <path d="M168 116H222L212 152H140Z"/><path d="M230 116H284L286 152H220Z"/>
        <path d="M292 116H334L350 152H294Z"/><path d="M132 160H210L199 198H104Z"/>
        <path d="M218 160H286L288 198H208Z"/><path d="M294 160H354L372 198H296Z"/>
      </g>
      <rect x="128" y="244" width="58" height="52" rx="2"/>
      <rect x="208" y="244" width="58" height="52" rx="2"/>
      <rect x="296" y="272" width="46" height="104" rx="2"/>
    </g>
    <g class="fx-window" fill="#c8a96a" opacity="0.8">
      <rect x="130" y="246" width="54" height="48" rx="1"/><rect x="210" y="246" width="54" height="48" rx="1"/>
    </g>
    <path class="fx-wire" d="M360 310H440V334"/>
    <rect x="414" y="334" width="52" height="42" rx="6" fill="none" stroke="#86b8a0" stroke-width="1.2"/>
    <path d="M443 342L431 357H439L436 369L449 352H441Z" fill="none" stroke="#86b8a0" stroke-width="1.2" stroke-linejoin="round"/>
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


/* 6. Hero: live demo button and live numbers */
(function () {
  const demo = document.getElementById("hero-demo");
  const hero = document.querySelector(".hero-content");
  if (!demo || !hero) return;

  demo.addEventListener("click", () => {
    const hour = document.getElementById("input-hour");
    const speed = document.getElementById("speed-select");
    const play = document.getElementById("btn-play");
    if (hour) { hour.value = 6; hour.dispatchEvent(new Event("input", { bubbles: true })); }
    if (speed) { speed.value = "250"; speed.dispatchEvent(new Event("change", { bubbles: true })); }
    if (play) play.click();
    document.getElementById("energy-flow")?.scrollIntoView({ behavior: "smooth" });
  });

  // Three live numbers that mirror the dashboard
  const items = [
    ["Solar now", "val-solar"],
    ["Battery", "val-soc"],
    ["Saved per day", "val-sav-day"],
  ];
  const strip = document.createElement("div");
  strip.className = "hero-stats";
  strip.innerHTML = items.map(([label, id]) =>
    `<div><span>${label}</span><strong data-from="${id}">--</strong></div>`).join("");
  hero.querySelector("small")?.before(strip);

  const sync = () => strip.querySelectorAll("[data-from]").forEach((el) => {
    const src = document.getElementById(el.dataset.from);
    if (src) el.textContent = src.textContent;
  });
  items.forEach(([, id]) => {
    const src = document.getElementById(id);
    if (src) new MutationObserver(sync).observe(src, { childList: true, characterData: true, subtree: true });
  });
  sync();
})();

/* 7. One-tap scenarios */
(function () {
  const bar = document.getElementById("sim-bar");
  if (!bar) return;

  const scenarios = [
    { name: "Sunny day", weather: "1", kw: "3" },
    { name: "Cloudy day", weather: "0.45", kw: "3" },
    { name: "Monsoon", weather: "0.2", kw: "3" },
    { name: "Big 5 kW home", weather: "1", kw: "5" },
  ];

  const box = document.createElement("div");
  box.className = "presets";
  box.innerHTML = `<h3>Try a scenario</h3><div class="preset-row">${
    scenarios.map((s, i) => `<button type="button" data-i="${i}">${s.name}</button>`).join("")
  }</div>`;
  bar.insertBefore(box, bar.querySelector(":scope > p"));

  const set = (id, value) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };

  box.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-i]");
    if (!btn) return;
    const s = scenarios[btn.dataset.i];
    set("input-weather", s.weather);
    set("input-solar-capacity", s.kw);
    box.querySelectorAll("button").forEach((b) => b.classList.toggle("is-on", b === btn));
  });
})();

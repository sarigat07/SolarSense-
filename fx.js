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

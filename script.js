/* ==========================================
   SolarSense
   Smart Solar Energy Monitoring Simulator
   JavaScript - Step 1: Core Configuration
   ========================================== */

// Simulation configuration
const SIMULATION = {
  currentHour: 12,
  isPlaying: false,
  interval: null,
  stepMinutes: 15
};

// Solar system configuration
const SOLAR = {
  capacity: 3,           // kW
  performanceRatio: 0.78,
  weatherFactor: 1,
  irradiance: 0           // W/m²
};

// Battery configuration
const BATTERY = {
  capacity: 5,            // kWh
  minSOC: 20,             // %
  startSOC: 50,           // %
  chargeEfficiency: 0.95,
  dischargeEfficiency: 0.95,
  currentEnergy: 2.5      // kWh
};

// Electricity tariff configuration
const TARIFF = {
  importPrice: 6,         // ₹/kWh
  exportPrice: 3,         // ₹/kWh
  installationCost: 300000,
  gridCO2Factor: 0.73     // kg/kWh
};

// Daily simulation totals
const DAILY = {
  solar: 0,
  consumption: 0,
  gridImport: 0,
  gridExport: 0,
  batteryCharged: 0,
  batteryDischarged: 0
};

console.log("SolarSense simulation engine initialized ☀️");/* ==========================================
   STEP 2: SOLAR GENERATION
   ========================================== */

// Calculate sunlight intensity based on simulation hour
function calculateIrradiance(hour) {
  // No sunlight before 6 AM or after 6 PM
  if (hour < 6 || hour >= 18) {
    return 0;
  }

  // Maximum sunlight at noon
  const angle = ((hour - 6) / 12) * Math.PI;

  return Math.max(0, Math.sin(angle) * 1000);
}

// Weather conditions
const WEATHER_FACTORS = {
  clear: 1.0,
  cloudy: 0.65,
  rainy: 0.35,
  stormy: 0.15
};

// Calculate solar power generation in kW
function calculateSolarGeneration(hour) {
  const irradiance = calculateIrradiance(hour);

  SOLAR.irradiance = irradiance;

  const generation =
    SOLAR.capacity *
    (irradiance / 1000) *
    SOLAR.performanceRatio *
    SOLAR.weatherFactor;

  return Math.max(0, generation);
}

console.log("Solar generation calculation ready ☀️");/* ==========================================
   STEP 3: HOUSEHOLD APPLIANCES
   ========================================== */

// Appliance configuration
const APPLIANCES = [
  { key: "fridge", name: "Refrigerator" },
  { key: "fan", name: "Ceiling Fan" },
  { key: "lights", name: "Lights" },
  { key: "tv", name: "Television" },
  { key: "ac", name: "Air Conditioner" },
  { key: "pump", name: "Water Pump" },
  { key: "geyser", name: "Water Heater" },
  { key: "washer", name: "Washing Machine" },
  { key: "mixer", name: "Mixer Grinder" },
  { key: "cooktop", name: "Electric Cooktop" },
  { key: "chargers", name: "Phone & Device Chargers" }
];

// Convert HH:MM into decimal hours
function timeToHours(timeString) {
  const [hours, minutes] = timeString.split(":").map(Number);
  return hours + minutes / 60;
}

// Check whether an appliance is scheduled to run
function isWithinSchedule(currentHour, startTime, endTime) {
  const start = timeToHours(startTime);
  const end = timeToHours(endTime);

  // Schedule crosses midnight
  if (start > end) {
    return currentHour >= start || currentHour < end;
  }

  // Normal schedule
  return currentHour >= start && currentHour < end;
}

// Calculate household power consumption
function calculateApplianceLoad(hour) {
  let totalLoad = 0;
  let enabledCount = 0;
  let runningCount = 0;

  const runningAppliances = [];

  APPLIANCES.forEach(appliance => {
    const key = appliance.key;

    const onInput = document.getElementById(`${key}-on`);
    const wattsInput = document.getElementById(`${key}-watts`);
    const scheduleInput = document.getElementById(`${key}-use-schedule`);
    const startInput = document.getElementById(`${key}-start`);
    const endInput = document.getElementById(`${key}-end`);

    if (!onInput || !wattsInput) return;

    const enabled = onInput.checked;
    const watts = Number(wattsInput.value) || 0;

    if (enabled) {
      enabledCount++;
    }

    let scheduled = true;

    // If schedule is enabled, check the selected time
    if (
      enabled &&
      scheduleInput &&
      scheduleInput.checked &&
      startInput &&
      endInput
    ) {
      scheduled = isWithinSchedule(
        hour,
        startInput.value,
        endInput.value
      );
    }

    const running = enabled && scheduled;

    if (running) {
      totalLoad += watts;
      runningCount++;

      runningAppliances.push({
        name: appliance.name,
        watts: watts
      });
    }

    // Update appliance status
    const summary = document.getElementById(`${key}-summary`);

    if (summary) {
      summary.textContent = running
        ? "Running"
        : enabled
          ? "Scheduled"
          : "Disabled";
    }
  });

  return {
    totalWatts: totalLoad,
    totalKW: totalLoad / 1000,
    enabledCount,
    runningCount,
    runningAppliances
  };
}

console.log("Household appliance calculation ready 🏠");/* ==========================================
   STEP 4: BATTERY MANAGEMENT
   ========================================== */

// Calculate battery charging and discharging
function manageBattery(solarKW, loadKW, durationHours) {
  const surplus = solarKW - loadKW;

  const minEnergy =
    BATTERY.capacity * (BATTERY.minSOC / 100);

  const maxEnergy = BATTERY.capacity;

  let batteryPower = 0;
  let gridImport = 0;
  let gridExport = 0;

  // SOLAR SURPLUS: Charge battery
  if (surplus > 0) {
    const availableEnergy = surplus * durationHours;

    const roomAvailable =
      maxEnergy - BATTERY.currentEnergy;

    const energyStored = Math.min(
      availableEnergy * BATTERY.chargeEfficiency,
      roomAvailable
    );

    BATTERY.currentEnergy += energyStored;

    // Power absorbed by battery
    batteryPower = -energyStored / durationHours;

    // Remaining surplus goes to grid
    const remainingSurplus =
      availableEnergy - energyStored / BATTERY.chargeEfficiency;

    gridExport = remainingSurplus / durationHours;
  }

  // SOLAR DEFICIT: Discharge battery
  else if (surplus < 0) {
    const requiredEnergy =
      Math.abs(surplus) * durationHours;

    const availableBatteryEnergy =
      BATTERY.currentEnergy - minEnergy;

    const energyDelivered = Math.min(
      requiredEnergy,
      availableBatteryEnergy * BATTERY.dischargeEfficiency
    );

    const energyRemoved =
      energyDelivered / BATTERY.dischargeEfficiency;

    BATTERY.currentEnergy -= energyRemoved;

    // Power delivered by battery
    batteryPower = energyDelivered / durationHours;

    // Remaining demand comes from grid
    gridImport =
      (requiredEnergy - energyDelivered) / durationHours;
  }

  // Prevent battery values outside limits
  BATTERY.currentEnergy = Math.max(
    minEnergy,
    Math.min(maxEnergy, BATTERY.currentEnergy)
  );

  // Calculate state of charge
  const soc =
    (BATTERY.currentEnergy / BATTERY.capacity) * 100;

  return {
    batteryPower,
    gridImport,
    gridExport,
    soc,
    energyStored: BATTERY.currentEnergy,
    status:
      batteryPower > 0
        ? "Discharging"
        : batteryPower < 0
          ? "Charging"
          : "Idle"
  };
}

console.log("Battery management system ready 🔋");/* ==========================================
   STEP 5: ENERGY FLOW SIMULATION
   ========================================== */

function simulateEnergyFlow(hour, durationHours) {
  // Calculate solar generation
  const solarKW = calculateSolarGeneration(hour);

  // Calculate household consumption
  const applianceData = calculateApplianceLoad(hour);
  const loadKW = applianceData.totalKW;

  // Manage battery, grid import and export
  const batteryData = manageBattery(
    solarKW,
    loadKW,
    durationHours
  );

  // Energy produced and consumed during this step
  const solarEnergy = solarKW * durationHours;
  const loadEnergy = loadKW * durationHours;
  const importEnergy = batteryData.gridImport * durationHours;
  const exportEnergy = batteryData.gridExport * durationHours;

  // Update daily totals
  DAILY.solar += solarEnergy;
  DAILY.consumption += loadEnergy;
  DAILY.gridImport += importEnergy;
  DAILY.gridExport += exportEnergy;

  if (batteryData.batteryPower < 0) {
    DAILY.batteryCharged +=
      Math.abs(batteryData.batteryPower) * durationHours;
  }

  if (batteryData.batteryPower > 0) {
    DAILY.batteryDischarged +=
      batteryData.batteryPower * durationHours;
  }

  return {
    solarKW,
    loadKW,
    batteryPower: batteryData.batteryPower,
    gridImport: batteryData.gridImport,
    gridExport: batteryData.gridExport,
    soc: batteryData.soc,
    solarEnergy,
    loadEnergy,
    importEnergy,
    exportEnergy,
    batteryStatus: batteryData.status,
    applianceData
  };
}

console.log("Energy flow simulation ready ⚡");/* ==========================================
   STEP 6: FINANCIAL & ENVIRONMENTAL ANALYSIS
   ========================================== */

// Calculate financial and environmental metrics
function calculateMetrics() {
  const dailyConsumption = DAILY.consumption;
  const dailyImport = DAILY.gridImport;
  const dailyExport = DAILY.gridExport;

  // Energy supplied without grid import
  const selfSufficientEnergy = Math.max(
    0,
    dailyConsumption - dailyImport
  );

  // Renewable contribution / self-sufficiency
  const renewableContribution =
    dailyConsumption > 0
      ? (selfSufficientEnergy / dailyConsumption) * 100
      : 0;

  // Electricity savings
  const dailySavings =
    selfSufficientEnergy * TARIFF.importPrice +
    dailyExport * TARIFF.exportPrice;

  const monthlySavings = dailySavings * 30;
  const yearlySavings = dailySavings * 365;

  // Estimated payback period
  const paybackYears =
    yearlySavings > 0
      ? TARIFF.installationCost / yearlySavings
      : 0;

  // Grid energy displaced
  const displacedGridEnergy =
    selfSufficientEnergy + dailyExport;

  // CO2 avoided
  const co2Avoided =
    displacedGridEnergy * TARIFF.gridCO2Factor;

  // Illustrative equivalents
  const equivalentTrees = co2Avoided / 22;
  const equivalentDistance = co2Avoided / 0.12;

  return {
    dailySavings,
    monthlySavings,
    yearlySavings,
    paybackYears,
    renewableContribution,
    co2Avoided,
    equivalentTrees,
    equivalentDistance
  };
}

console.log("Financial & environmental analysis ready 💰🌱")/*
==========================================
   STEP 7: DASHBOARD UPDATE HELPERS
   ========================================== */

// Safely update text inside an HTML element
function updateText(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value;
  }
}

// Safely update input values
function updateValue(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.value = value;
  }
}

// Format power values
function formatKW(value) {
  return `${value.toFixed(2)} kW`;
}

// Format energy values
function formatKWh(value) {
  return `${value.toFixed(2)} kWh`;
}

// Format currency
function formatCurrency(value) {
  const n = Number(value);
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0 });
}

// Format percentage
function formatPercent(value) {
  return `${value.toFixed(1)}%`;
}

// Format simulation time
function formatTime(hour) {
  const hours = Math.floor(hour) % 24;
  const minutes = Math.round((hour % 1) * 60);

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

console.log("Dashboard update helpers ready 🖥️");/* ==========================================
   STEP 8: CONNECT DASHBOARD
   ========================================== */

function updateDashboard(data) {
  // Live energy dashboard
  updateText("val-solar", formatKW(data.solarKW));
  updateText("val-load", formatKW(data.loadKW));
  updateText("val-soc", formatPercent(data.soc));

  // Grid power
  const gridPower =
    data.gridImport > 0
      ? data.gridImport
      : -data.gridExport;

  updateText("val-grid", formatKW(gridPower));

  // Live Energy Flow Display
updateText("flow-solar", formatKW(data.solarKW));
updateText("flow-load", formatKW(data.loadKW));
updateText("flow-battery", formatKW(Math.abs(data.batteryPower)));
  // Battery Charging Status
let batteryFlowStatus = "Idle";

if (data.batteryPower < 0) {
  batteryFlowStatus = "Charging";
} else if (data.batteryPower > 0) {
  batteryFlowStatus = "Discharging";
}

updateText("flow-battery-status", batteryFlowStatus);
  // Live Energy Node Animation
document.querySelector(".solar-node")
  ?.classList.toggle("active", data.solarKW > 0);

document.querySelector(".home-node")
  ?.classList.toggle("active", data.loadKW > 0);

document.querySelector(".battery-node")
  ?.classList.toggle(
    "charging",
    data.batteryPower < 0
  );

document.querySelector(".battery-node")
  ?.classList.toggle(
    "active",
    data.batteryPower > 0
  );

document.querySelector(".grid-node")
  ?.classList.toggle(
    "exporting",
    data.gridExport > 0
  );

document.querySelector(".grid-node")
  ?.classList.toggle(
    "active",
    data.gridImport > 0
  );

const gridFlow = data.gridImport > 0
  ? data.gridImport
  : -data.gridExport;

updateText("flow-grid", formatKW(gridFlow));
  // Grid Import / Export Status
let gridStatus = "Grid Idle";

if (data.gridImport > 0) {
  gridStatus = "Importing";
} else if (data.gridExport > 0) {
  gridStatus = "Exporting";
}

updateText("flow-grid-status", gridStatus);

  // Battery visualization
  const batteryFill = document.getElementById("battery-fill");

  if (batteryFill) {
    batteryFill.style.width = `${data.soc}%`;
  } 
  // Daily Energy Summary
updateText("sum-solar", formatKWh(DAILY.solar));
updateText("sum-load", formatKWh(DAILY.consumption));
updateText("sum-import", formatKWh(DAILY.gridImport));
updateText("sum-export", formatKWh(DAILY.gridExport));
updateText("sum-charge", formatKWh(DAILY.batteryCharged));
  // Overview Battery Daily Statistics
updateText(
  "overview-charged",
  formatKWh(DAILY.batteryCharged)
);

updateText(
  "overview-discharged",
  formatKWh(DAILY.batteryDischarged)
);
updateText("sum-discharge", formatKWh(DAILY.batteryDischarged));
  // Weather Display
const weatherInput = document.getElementById("input-weather");
const weatherDisplay = document.getElementById("val-weather");

if (weatherInput && weatherDisplay) {
  const selectedWeather = weatherInput.options[weatherInput.selectedIndex].text;
  weatherDisplay.textContent = selectedWeather;
}

updateText("val-sun", `${Math.round(SOLAR.irradiance)} W/m²`);
  
  updateText("battery-percent", formatPercent(data.soc));

  // Battery gauge accessibility
  const batteryGauge = document.getElementById("battery-gauge");

  if (batteryGauge) {
    batteryGauge.setAttribute("aria-valuenow", data.soc);
  }

  // Battery status
  updateText("battery-status", data.batteryStatus);

  // Solar irradiance
  updateText("sunlight-value", `${Math.round(SOLAR.irradiance)} W/m²`);

  console.log("Dashboard updated:", data);
  // Financial Analysis Display
const metrics = calculateMetrics();

updateText("val-sav-day", formatCurrency(metrics.dailySavings));
updateText("val-sav-month", formatCurrency(metrics.monthlySavings));
updateText("val-sav-year", formatCurrency(metrics.yearlySavings));

updateText(
  "val-sav-payback",
  metrics.paybackYears > 0
    ? `${metrics.paybackYears.toFixed(1)} years`
    : "-- years"
);
  // Environmental Impact Display
updateText("val-co2-day", `${metrics.co2Avoided.toFixed(2)} kg`);
updateText("val-renewable", formatPercent(metrics.renewableContribution));
updateText("env-trees", metrics.equivalentTrees.toFixed(2));
updateText("env-distance", `${metrics.equivalentDistance.toFixed(1)} km`);

// Renewable Energy Meter
const renewableMeter = document.getElementById("meter-renewable");

if (renewableMeter) {
  renewableMeter.value = metrics.renewableContribution;
}

// System Overview Display
updateText(
  "overview-status",
  SIMULATION.isPlaying ? "Running" : "Paused"
);

updateText("overview-time", formatTime(SIMULATION.currentHour));

const overviewWeather = document.getElementById("val-weather");
updateText(
  "overview-weather",
  overviewWeather ? overviewWeather.textContent : "Clear"
);

updateText("overview-solar", `${SOLAR.capacity} kW`);
updateText("overview-battery", `${BATTERY.capacity} kWh`);
  // Overview Battery Progress
const overviewBatteryFill =
  document.getElementById("overview-battery-fill");

if (overviewBatteryFill) {
  overviewBatteryFill.style.width = `${data.soc}%`;
}
// Dynamic Battery Bar Colours
if (overviewBatteryFill) {
  overviewBatteryFill.classList.toggle(
    "battery-low",
    data.soc <= 20
  );

  overviewBatteryFill.classList.toggle(
    "battery-medium",
    data.soc > 20 && data.soc <= 50
  );
}
updateText(
  "overview-battery-percent",
  formatPercent(data.soc)
);
  // System Health Status
let systemHealth = "Normal";

if (data.soc <= BATTERY.minSOC) {
  systemHealth = "Battery Low";
} else if (data.soc >= 95) {
  systemHealth = "Battery Full";
}

updateText("overview-health", systemHealth);
// System Health Explanation
let healthMessage = "All systems operating normally";

if (systemHealth === "Battery Low") {
  healthMessage = "Battery has reached its minimum charge level";
} else if (systemHealth === "Battery Full") {
  healthMessage = "Battery is at or near full capacity";
}

updateText("overview-health-message", healthMessage);
  
  // Update System Health Colours
const healthElement = document.getElementById("overview-health");

if (healthElement) {
  healthElement.classList.toggle(
    "health-warning",
    systemHealth === "Battery Low"
  );

  healthElement.classList.toggle(
    "health-full",
    systemHealth === "Battery Full"
  );
}
}

console.log("Dashboard connection ready 🖥️");/* ==========================================
   STEP 9: SIMULATION ENGINE
   ========================================== */

// Find the simulation hour slider
function getHourSlider() {
  return document.querySelector('input[type="range"]');
}

// Reset daily totals
function resetDailyTotals() {
  DAILY.solar = 0;
  DAILY.consumption = 0;
  DAILY.gridImport = 0;
  DAILY.gridExport = 0;
  DAILY.batteryCharged = 0;
  DAILY.batteryDischarged = 0;
}

// Run one simulation step
function runSimulationStep() {
  const durationHours = SIMULATION.stepMinutes / 60;

  const data = simulateEnergyFlow(
    SIMULATION.currentHour,
    durationHours
  );

  updateDashboard(data);
  updatePowerChart(data);
  updateSOCChart(data);
  updateEnergyChart();

  // Update simulation time display
  const time = formatTime(SIMULATION.currentHour);

  updateText("sim-time", `Simulation time: ${time}`);
  updateText("out-hour", time);

  return data;
}

// Start simulation
function playSimulation() {
  if (SIMULATION.isPlaying) return;

  SIMULATION.isPlaying = true;

  SIMULATION.interval = setInterval(() => {
    runSimulationStep();

    SIMULATION.currentHour +=
      SIMULATION.stepMinutes / 60;

    // Stop after 24 hours
    if (SIMULATION.currentHour >= 24) {
      SIMULATION.currentHour = 0;
      resetDailyTotals();

      BATTERY.currentEnergy =
        BATTERY.capacity * (BATTERY.startSOC / 100);
    }

    // Update slider
    const slider = getHourSlider();

    if (slider) {
      slider.value = SIMULATION.currentHour;
    }

    }, SIMULATION.speedMs || 1000);
}

// Pause simulation
function pauseSimulation() {
  SIMULATION.isPlaying = false;

  if (SIMULATION.interval) {
    clearInterval(SIMULATION.interval);
    SIMULATION.interval = null;
  }
}

// Reset simulation
function resetSimulation() {
  pauseSimulation();

  SIMULATION.currentHour = 12;

  BATTERY.currentEnergy =
    BATTERY.capacity * (BATTERY.startSOC / 100);

  resetDailyTotals();

  const slider = getHourSlider();

  if (slider) {
    slider.value = 12;
  }

  runSimulationStep();

  console.log("Simulation reset ↺");
}

console.log("Simulation engine ready ▶️");/* ==========================================
   STEP 10: SIMULATION CONTROLS
   ========================================== */

function initializeControls() {
  const buttons = document.querySelectorAll("button");

  buttons.forEach(button => {
    const text = button.textContent.trim().toLowerCase();

    if (text.includes("play")) {
      button.addEventListener("click", playSimulation);
    }

    if (text.includes("pause")) {
      button.addEventListener("click", pauseSimulation);
    }

    if (text.includes("reset")) {
      button.addEventListener("click", resetSimulation);
    }
  });

  // Weather Control
  const weatherInput = document.getElementById("input-weather");

  if (weatherInput) {
    weatherInput.addEventListener("change", function () {
      SOLAR.weatherFactor = Number(weatherInput.value);
      runSimulationStep();
    });
  }

  // Time slider
  const slider = getHourSlider();

  if (slider) {
    slider.addEventListener("input", () => {
      pauseSimulation();

      SIMULATION.currentHour = Number(slider.value);

      // Reset daily calculations for manual time selection
      resetDailyTotals();

      BATTERY.currentEnergy =
        BATTERY.capacity * (BATTERY.startSOC / 100);

      runSimulationStep();
    });
  }

  console.log("Simulation controls connected 🎮");
}

// Initialize controls
initializeControls();

// GRAPH THEME
// One place for the look of every graph: quiet greys, hairline grid,
// no axis borders, soft gradient under the lines.

const CHART_COLORS = {
  solar:   "#d8b66e",
  load:    "#ece8e0",
  battery: "#86b8a0",
  grid:    "#8fa8c9",
  text:    "#8b8a86",
  line:    "rgba(255, 255, 255, 0.06)"
};

function chartGradient(rgb) {
  return (context) => {
    const area = context.chart.chartArea;
    if (!area) return "transparent";
    const g = context.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    g.addColorStop(0, `rgba(${rgb}, 0.26)`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    return g;
  };
}

if (typeof Chart !== "undefined") {
  Chart.defaults.font.family = "Inter, system-ui, sans-serif";
  Chart.defaults.font.size = window.innerWidth < 600 ? 11 : 12;
  Chart.defaults.color = CHART_COLORS.text;
  Chart.defaults.borderColor = CHART_COLORS.line;
  Chart.defaults.animation.duration = 500;
  Chart.defaults.animation.easing = "easeOutQuart";
  Chart.defaults.interaction = { mode: "index", intersect: false };
  Chart.defaults.plugins.legend.align = "start";
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.pointStyle = "circle";
  Chart.defaults.plugins.legend.labels.boxWidth = 6;
  Chart.defaults.plugins.legend.labels.boxHeight = 6;
  Chart.defaults.plugins.legend.labels.padding = 18;
  Chart.defaults.plugins.tooltip.backgroundColor = "#17171a";
  Chart.defaults.plugins.tooltip.borderColor = "rgba(255, 255, 255, 0.14)";
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.titleColor = "#f2f0ec";
  Chart.defaults.plugins.tooltip.bodyColor = "#cfccc5";
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.padding = 12;
  Chart.defaults.plugins.tooltip.boxPadding = 6;
}

// Shared options for the two line graphs
function lineChartOptions(unit, yExtra) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { top: 4, right: 4 } },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: window.innerWidth < 600 ? 5 : 8 }
      },
      y: Object.assign({
        grid: { color: CHART_COLORS.line },
        border: { display: false },
        ticks: { maxTicksLimit: 5, callback: (v) => v + unit }
      }, yExtra)
    },
    plugins: { legend: { position: "top" } }
  };
}

const lineLook = {
  borderWidth: 2,
  pointRadius: 0,
  pointHoverRadius: 4,
  pointHoverBorderWidth: 2,
  pointHoverBackgroundColor: "#0a0a0b",
  tension: 0.4
};

// Writes each bar's value above it
const barValueLabels = {
  id: "barValueLabels",
  afterDatasetsDraw(chart) {
    const ctx = chart.ctx;
    ctx.save();
    ctx.font = "500 12px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#f2f0ec";
    ctx.textAlign = "center";
    chart.getDatasetMeta(0).data.forEach((bar, i) => {
      const value = Number(chart.data.datasets[0].data[i]) || 0;
      ctx.fillText(value.toFixed(2), bar.x, bar.y - 8);
    });
    ctx.restore();
  }
};

// POWER THROUGHOUT THE DAY GRAPH

let powerChart = null;

function initializePowerChart() {
  const canvas = document.getElementById("chart-power");

  if (!canvas || typeof Chart === "undefined") {
    console.log("Chart.js or power canvas not found");
    return;
  }

  powerChart = new Chart(canvas, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        Object.assign({
          label: "Solar generation",
          data: [],
          borderColor: CHART_COLORS.solar,
          backgroundColor: chartGradient("216, 182, 110"),
          fill: true
        }, lineLook),
        Object.assign({
          label: "Household load",
          data: [],
          borderColor: CHART_COLORS.load,
          borderWidth: 1.5,
          fill: false
        }, lineLook, { borderWidth: 1.5 })
      ]
    },
    options: Object.assign(lineChartOptions(" kW", { beginAtZero: true }), {
      plugins: {
        legend: { position: "top" },
        tooltip: { callbacks: { label: (c) => " " + c.dataset.label + "  " + c.parsed.y.toFixed(2) + " kW" } }
      }
    })
  });
}

initializePowerChart();

// Power chart data
const powerLabels = [];
const solarPowerData = [];
const loadPowerData = [];

function updatePowerChart(data) {
  if (!powerChart) return;

  powerLabels.push(formatTime(SIMULATION.currentHour));
  solarPowerData.push(data.solarKW);
  loadPowerData.push(data.loadKW);

  // Keep the latest 96 readings (24 hours)
  if (powerLabels.length > 96) {
    powerLabels.shift();
    solarPowerData.shift();
    loadPowerData.shift();
  }

  powerChart.data.labels = powerLabels;
  powerChart.data.datasets[0].data = solarPowerData;
  powerChart.data.datasets[1].data = loadPowerData;

  powerChart.update();
}
// BATTERY STATE OF CHARGE GRAPH

let socChart = null;

function initializeSOCChart() {
  const canvas = document.getElementById("chart-soc");

  if (!canvas || typeof Chart === "undefined") return;

  socChart = new Chart(canvas, {
    type: "line",
    data: {
      labels: [],
      datasets: [Object.assign({
        label: "Battery charge",
        data: [],
        borderColor: CHART_COLORS.battery,
        backgroundColor: chartGradient("134, 184, 160"),
        fill: true
      }, lineLook)]
    },
    options: Object.assign(lineChartOptions("%", { min: 0, max: 100 }), {
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => " " + c.parsed.y.toFixed(1) + "%" } }
      }
    })
  });
}

initializeSOCChart();
// Update Battery SoC Graph
function updateSOCChart(data) {
  if (!socChart) return;

  socChart.data.labels.push(formatTime(SIMULATION.currentHour));
  socChart.data.datasets[0].data.push(data.soc);

  if (socChart.data.labels.length > 96) {
    socChart.data.labels.shift();
    socChart.data.datasets[0].data.shift();
  }

  socChart.update();
}
// DAILY ENERGY GRAPH

let energyChart = null;

function initializeEnergyChart() {
  const canvas = document.getElementById("chart-energy");

  if (!canvas || typeof Chart === "undefined") return;

  energyChart = new Chart(canvas, {
    type: "bar",
    data: {
      labels: ["Solar", "Consumption", "Grid import", "Grid export"],
      datasets: [{
        label: "Energy (kWh)",
        data: [0, 0, 0, 0],
        backgroundColor: [
          CHART_COLORS.solar,
          CHART_COLORS.load,
          CHART_COLORS.grid,
          CHART_COLORS.battery
        ],
        borderRadius: 6,
        borderSkipped: false,
        maxBarThickness: 48
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 26 } },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: {
          beginAtZero: true,
          grid: { color: CHART_COLORS.line },
          border: { display: false },
          ticks: { maxTicksLimit: 5, callback: (v) => v + " kWh" }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => " " + c.parsed.y.toFixed(2) + " kWh" } }
      }
    },
    plugins: [barValueLabels]
  });
}

initializeEnergyChart();

// Update Daily Energy Graph
function updateEnergyChart() {
  if (!energyChart) return;

  energyChart.data.datasets[0].data = [
    DAILY.solar,
    DAILY.consumption,
    DAILY.gridImport,
    DAILY.gridExport
  ];

  energyChart.update();
}
/* ==========================================
   STEP 11: CONNECT SETTINGS
   ========================================== */

// Read a number safely, with a fallback and limits
function readNumber(id, fallback, min, max) {
  const el = document.getElementById(id);
  let v = el ? parseFloat(el.value) : NaN;
  if (!Number.isFinite(v)) v = fallback;
  if (min !== undefined) v = Math.max(min, v);
  if (max !== undefined) v = Math.min(max, v);
  return v;
}

// Copy Settings inputs into the simulation objects
function applySettings() {
  SOLAR.capacity = readNumber("input-solar-capacity", 3, 0.1);
  SOLAR.performanceRatio = readNumber("input-pr", 0.78, 0, 1);

  BATTERY.capacity = readNumber("input-battery-capacity", 5, 0.1);
  BATTERY.minSOC = readNumber("input-min-soc", 20, 0, 100);
  // Start charge can't be below the minimum
  BATTERY.startSOC = Math.max(
    BATTERY.minSOC,
    readNumber("input-start-soc", 50, 0, 100)
  );
  BATTERY.chargeEfficiency =
    readNumber("input-charge-efficiency", 95, 1, 100) / 100;
  BATTERY.dischargeEfficiency =
    readNumber("input-discharge-efficiency", 95, 1, 100) / 100;

  TARIFF.importPrice = readNumber("input-import-tariff", 6, 0);
  TARIFF.exportPrice = readNumber("input-export-tariff", 3, 0);
  TARIFF.installationCost = readNumber("input-install-cost", 300000, 0);
  TARIFF.gridCO2Factor = readNumber("input-grid-factor", 0.73, 0);
}

// Apply settings once when the page loads
applySettings();

// When a setting is changed, apply it and restart the day's totals
const settingsSection = document.getElementById("controls");

if (settingsSection) {
  settingsSection.addEventListener("change", (event) => {
    const id = event.target.id;

    // Only react to the settings inputs (weather has its own handler)
    if (!id.startsWith("input-") || id === "input-weather") return;

    applySettings();

    BATTERY.currentEnergy =
      BATTERY.capacity * (BATTERY.startSOC / 100);
    resetDailyTotals();
    runSimulationStep();
  });
}

console.log("Settings connected ⚙️");
/* ==========================================
   STEP 12: FILL THE EMPTY FIELDS
   ========================================== */

function updateExtras(data) {
  // Fix doubled "Simulation time" text
  updateText("sim-time", formatTime(SIMULATION.currentHour));

  // Energy balance: sources minus uses (what is left = battery charging losses)
  const balance =
    DAILY.solar + DAILY.gridImport + DAILY.batteryDischarged -
    DAILY.consumption - DAILY.gridExport - DAILY.batteryCharged;
  updateText("sum-balance", formatKWh(balance));

  // Battery section
  updateText("battery-capacity-display", `${BATTERY.capacity} kWh`);
  updateText("battery-energy", formatKWh(BATTERY.currentEnergy));
  updateText("battery-power", formatKW(data.batteryPower));

  // Appliance counts and loads
  let enabledWatts = 0;
  APPLIANCES.forEach((a) => {
    const on = document.getElementById(`${a.key}-on`);
    const w = document.getElementById(`${a.key}-watts`);
    if (on && w && on.checked) enabledWatts += Number(w.value) || 0;
  });

  updateText("count-enabled", data.applianceData.enabledCount);
  updateText("count-running", data.applianceData.runningCount);
  updateText("load-enabled", `${Math.round(enabledWatts)} W`);
  updateText("load-operating", `${Math.round(data.applianceData.totalWatts)} W`);

  // Grid status panel
  let gridText = "Grid status: Standby";
  if (data.gridImport > 0) {
    gridText = `Grid status: Importing ${formatKW(data.gridImport)}`;
  } else if (data.gridExport > 0) {
    gridText = `Grid status: Exporting ${formatKW(data.gridExport)}`;
  }
  updateText("grid-status", gridText);
}

// Wrap the existing step function so extras update every time
const originalRunSimulationStep = runSimulationStep;

runSimulationStep = function () {
  const data = originalRunSimulationStep();
  updateExtras(data);
  return data;
};

// Refresh the screen once now
runSimulationStep();

console.log("Extra fields connected ✅");
/* ==========================================
   STEP 13: CLEAR GRAPHS ON RESTART
   ========================================== */

// Empty the graph data (arrays are cleared in place)
function clearCharts() {
  powerLabels.length = 0;
  solarPowerData.length = 0;
  loadPowerData.length = 0;

  if (socChart) {
    socChart.data.labels.length = 0;
    socChart.data.datasets[0].data.length = 0;
  }
}

// Capture phase = these run BEFORE the simulation's own handlers,
// so the graphs are cleared first and the new point is added after.

// Reset button
document.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("#btn-reset")) clearCharts();
  },
  true
);

// Time slider moved by hand
document.addEventListener(
  "input",
  (e) => {
    if (e.target.id === "input-hour") clearCharts();
  },
  true
);

// Settings changed (weather is excluded, it doesn't restart the day)
document.addEventListener(
  "change",
  (e) => {
    const id = e.target.id;
    if (
      id &&
      id.startsWith("input-") &&
      id !== "input-weather" &&
      id !== "input-hour"
    ) {
      clearCharts();
    }
  },
  true
);

console.log("Graph clearing connected 📈");
/* ==========================================
   STEP 14: FULL-DAY SAVINGS ESTIMATE
   ========================================== */

// Run a quiet 24-hour preview, then put everything back as it was
function estimateFullDay() {
  const savedDaily = { ...DAILY };
  const savedEnergy = BATTERY.currentEnergy;
  const savedIrradiance = SOLAR.irradiance;

  resetDailyTotals();
  BATTERY.currentEnergy = BATTERY.capacity * (BATTERY.startSOC / 100);

  const step = SIMULATION.stepMinutes / 60;
  for (let h = 0; h < 24; h += step) {
    simulateEnergyFlow(h, step);
  }

  // Your existing calculation, now fed with full-day totals
  const result = calculateMetrics();

  // Restore the live simulation
  Object.assign(DAILY, savedDaily);
  BATTERY.currentEnergy = savedEnergy;
  SOLAR.irradiance = savedIrradiance;
  calculateApplianceLoad(SIMULATION.currentHour);

  return result;
}

function showFullDaySavings() {
  const m = estimateFullDay();

  updateText("val-sav-day", formatCurrency(m.dailySavings));
  updateText("val-sav-month", formatCurrency(m.monthlySavings));
  updateText("val-sav-year", formatCurrency(m.yearlySavings));
  updateText(
    "val-sav-payback",
    m.paybackYears > 0 ? `${m.paybackYears.toFixed(1)} years` : "-- years"
  );

  // Add a small note under the savings cards (once)
  const section = document.getElementById("savings");
  if (section && !document.getElementById("savings-note")) {
    const note = document.createElement("small");
    note.id = "savings-note";
    note.style.gridColumn = "1 / -1";
    note.textContent =
      "Estimated for a full 24-hour day using current settings and weather. Simulated values, not real measurements.";
    section.appendChild(note);
  }
}

// Wrap the step function again so savings refresh every step
const stepBeforeSavings = runSimulationStep;

runSimulationStep = function () {
  const data = stepBeforeSavings();
  showFullDaySavings();
  return data;
};

// Show the estimate once now
showFullDaySavings();

console.log("Full-day savings connected 💰");
/* ==========================================
   STEP 15: STEP BUTTON AND SPEED CONTROL
   ========================================== */

SIMULATION.speedMs = 1000;

// Move the simulation forward by one step
function stepOnce() {
  pauseSimulation();

  runSimulationStep();

  SIMULATION.currentHour += SIMULATION.stepMinutes / 60;

  // New day after 24 hours
  if (SIMULATION.currentHour >= 24) {
    SIMULATION.currentHour = 0;
    resetDailyTotals();
    BATTERY.currentEnergy =
      BATTERY.capacity * (BATTERY.startSOC / 100);
  }

  const slider = getHourSlider();
  if (slider) slider.value = SIMULATION.currentHour;
}

const stepButton = document.getElementById("btn-step");
if (stepButton) stepButton.addEventListener("click", stepOnce);

// Speed control
const speedSelect = document.getElementById("speed-select");

if (speedSelect) {
  speedSelect.addEventListener("change", () => {
    SIMULATION.speedMs = Number(speedSelect.value) || 1000;

    // If playing, restart the timer at the new speed
    if (SIMULATION.isPlaying) {
      pauseSimulation();
      playSimulation();
    }
  });
}

console.log("Step and speed controls connected ⏭");
/* ==========================================
   STEP 16: FULL-DAY ENVIRONMENT ESTIMATE
   ========================================== */

// Remember the latest full-day result from Step 14
let lastFullDay = null;
const baseEstimateFullDay = estimateFullDay;

estimateFullDay = function () {
  lastFullDay = baseEstimateFullDay();
  return lastFullDay;
};

// Show the full-day environment values
function showFullDayEnvironment(m) {
  updateText("val-co2-day", `${m.co2Avoided.toFixed(2)} kg`);
  updateText("val-renewable", formatPercent(m.renewableContribution));
  updateText("env-trees", m.equivalentTrees.toFixed(2));
  updateText("env-distance", `${m.equivalentDistance.toFixed(1)} km`);

  const meter = document.getElementById("meter-renewable");
  if (meter) meter.value = m.renewableContribution;

  // Small note under the cards (once)
  const section = document.getElementById("environment");
  if (section && !document.getElementById("environment-note")) {
    const note = document.createElement("small");
    note.id = "environment-note";
    note.style.gridColumn = "1 / -1";
    note.textContent =
      "Estimated for a full 24-hour day. Trees and distance are illustrative equivalents. Simulated values.";
    section.appendChild(note);
  }
}

// Refresh after every step (runs after the savings wrapper)
const stepBeforeEnvironment = runSimulationStep;

runSimulationStep = function () {
  const data = stepBeforeEnvironment();
  if (lastFullDay) showFullDayEnvironment(lastFullDay);
  return data;
};

// Show the estimate once now
lastFullDay = baseEstimateFullDay();
showFullDayEnvironment(lastFullDay);

console.log("Full-day environment connected 🌱");
/* ==========================================
   STEP 19: PAUSE STATUS + APPLIANCE REFRESH
   ========================================== */

// Show Running / Paused straight away
function showStatus() {
  updateText(
    "overview-status",
    SIMULATION.isPlaying ? "Running" : "Paused"
  );
}

// Added after the original Play/Pause handlers, so they run last
["btn-play", "btn-pause"].forEach((id) => {
  const b = document.getElementById(id);
  if (b) b.addEventListener("click", showStatus);
});

// Appliance changes restart the day, like the other settings
const appliancePanel = document.getElementById("group-appliances");

if (appliancePanel) {
  appliancePanel.addEventListener("change", () => {
    clearCharts();
    BATTERY.currentEnergy =
      BATTERY.capacity * (BATTERY.startSOC / 100);
    resetDailyTotals();
    runSimulationStep();
  });
}

console.log("Status and appliance refresh connected 🔌");
/* ==========================================
   STEP 26: SCROLL EFFECTS
   ========================================== */

(function () {
  // Older browsers just get the normal page
  if (!("IntersectionObserver" in window)) return;

  // 1. Fade each section in as it scrolls into view
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0, rootMargin: "0px 0px -60px 0px" }
  );

  document.querySelectorAll(".app > section:not(.hero)").forEach((s) => {
    s.classList.add("reveal");
    revealObserver.observe(s);
  });

  // 2. Highlight the nav button for the section being read
  const nav = document.querySelector(".app-nav");
  const links = nav ? Array.from(nav.querySelectorAll("a[href^='#']")) : [];
  const linkFor = {};
  links.forEach((a) => {
    linkFor[a.getAttribute("href").slice(1)] = a;
  });

  // Sections without a nav button belong to the nearest one
  const navGroup = {
    "home": "home",
    "system-overview": "system-overview",
    "sim-bar": "system-overview",
    "live-cards": "system-overview",
    "energy-flow": "energy-flow",
    "battery": "energy-flow",
    "daily-summary": "energy-flow",
    "graphs": "graphs",
    "controls": "controls",
    "savings": "savings",
    "environment": "savings",
    "equations": "savings"
  };

  let currentKey = null;

  function setActive(key) {
    if (key === currentKey || !linkFor[key]) return;
    currentKey = key;

    links.forEach((a) => a.classList.toggle("is-active", a === linkFor[key]));

    // Keep the active button in view in the swipeable nav
    const n = nav.getBoundingClientRect();
    const l = linkFor[key].getBoundingClientRect();
    nav.scrollTo({
      left: nav.scrollLeft + (l.left - n.left) - (n.width - l.width) / 2,
      behavior: "smooth"
    });
  }

  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActive(navGroup[entry.target.id]);
        }
      });
    },
    { threshold: 0, rootMargin: "-45% 0px -50% 0px" }
  );

  document.querySelectorAll(".app > section").forEach((s) => spy.observe(s));

  setActive("home");
})();

console.log("Scroll effects connected 🧭");
/* ==========================================
   STEP 27: CIRCULAR BATTERY GAUGE
   ========================================== */

(function () {
  const box = document.querySelector("#battery .battery-container");
  if (!box || document.getElementById("battery-ring")) return;

  // Build the ring (no HTML edit needed)
  const ring = document.createElement("div");
  ring.id = "battery-ring";
  ring.className = "battery-ring";
  ring.setAttribute("role", "img");
  ring.innerHTML =
    '<div class="battery-ring-inner">' +
    '<strong id="ring-percent">50%</strong>' +
    '<span id="ring-status">Ready</span>' +
    "<small>Simulated charge</small>" +
    "</div>";
  box.insertBefore(ring, box.firstChild);

  function updateRing(data) {
    const soc = Math.max(0, Math.min(100, data.soc));

    ring.style.setProperty("--pct", soc.toFixed(1));
    ring.classList.toggle("ring-low", soc <= 20);
    ring.classList.toggle("ring-mid", soc > 20 && soc <= 50);
    ring.classList.toggle("ring-charging", data.batteryPower < 0);

    updateText("ring-percent", formatPercent(soc));
    updateText("ring-status", data.batteryStatus);

    ring.setAttribute(
      "aria-label",
      `Battery ${soc.toFixed(0)} percent, ${data.batteryStatus}`
    );
  }

  // Wrap the step function once more so the ring follows every step
  const stepBeforeRing = runSimulationStep;

  runSimulationStep = function () {
    const data = stepBeforeRing();
    updateRing(data);
    return data;
  };

  // Show the current charge now, without running an extra step
  updateRing({
    soc: (BATTERY.currentEnergy / BATTERY.capacity) * 100,
    batteryPower: 0,
    batteryStatus: "Ready"
  });
})();

console.log("Battery ring connected 🔋");

/* ==========================================
   STEP 28: FIX THE FIRST STEP / PLAY PRESS
   ========================================== */

(function () {
  // The page already showed 12:00 when it loaded
  SIMULATION.lastRunHour = SIMULATION.currentHour;

  // Remember which time was last shown on screen
  const stepBeforeMemory = runSimulationStep;

  runSimulationStep = function () {
    SIMULATION.lastRunHour = SIMULATION.currentHour;
    return stepBeforeMemory();
  };

  // If this time is already on screen, move on to the next one
  function advanceIfShown() {
    if (SIMULATION.lastRunHour !== SIMULATION.currentHour) return;

    SIMULATION.currentHour += SIMULATION.stepMinutes / 60;

    // New day after 24 hours
    if (SIMULATION.currentHour >= 24) {
      SIMULATION.currentHour = 0;
      resetDailyTotals();
      BATTERY.currentEnergy =
        BATTERY.capacity * (BATTERY.startSOC / 100);
    }

    const slider = getHourSlider();
    if (slider) slider.value = SIMULATION.currentHour;
  }

  // Capture phase: runs just before the Step and Play handlers
  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("#btn-step, #btn-play")) advanceIfShown();
    },
    true
  );
})();

console.log("First-press fix connected ⏭");


    

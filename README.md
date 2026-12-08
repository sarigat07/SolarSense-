# ☀ SolarSense

**Smart Solar Energy Monitoring & Management Simulator**

🔗 **Live demo:** https://sarigat07.github.io/SolarSense-/

SolarSense is a browser-based simulator of a grid-connected home solar system with battery storage. It shows how solar panels, household appliances, a battery and the electricity grid work together over a 24-hour day.

> ⚠️ This is a software simulation. All values are simulated or estimated, not measured from real hardware.

## Features

- Solar generation from irradiance, weather and performance ratio
- Appliance schedules with 11 household loads
- Battery charging and discharging with efficiency and minimum-charge limits
- Grid import and export
- Live power-flow diagram and circular battery gauge
- Three analytics graphs (power, battery state of charge, daily energy)
- Estimated daily, monthly and yearly savings in ₹, plus payback period
- Estimated CO₂ avoided
- Play, Pause, Step and Reset controls with adjustable speed
- Mobile-first, responsive design

## Engineering equations

- Solar power: P = P_rated × (G / 1000) × PR × weather factor
- Energy: E = P × t
- Energy balance: Solar + Grid import + Battery discharge = Load + Grid export + Battery charge
- CO₂ avoided = displaced grid energy × grid emission factor

## Default assumptions

| Item | Value |
|---|---|
| Solar capacity | 3 kW |
| Performance ratio | 0.78 |
| Battery | 5 kWh, 20% minimum, 50% start |
| Charge / discharge efficiency | 95% |
| Import / export tariff | ₹6 / ₹3 per kWh |
| Installation cost | ₹3,00,000 |
| Grid CO₂ factor | 0.73 kg/kWh |

## Limitations

- The full-day savings estimate starts each day at the starting battery charge.
- Energy Balance shows only the battery's charging losses.
- Weather is a fixed factor for the whole day.

## Built with

HTML, CSS, JavaScript and Chart.js.

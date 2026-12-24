// weather.js — the valley clock: a full day in six minutes, golden dawn and
// dusk, lamp-lit nights, and rain showers that roll in and pass.

export const DAY_LENGTH = 360; // seconds per full day

export const sky = {
  time: 0.36,        // 0 = midnight, 0.25 = dawn, 0.5 = noon, 0.75 = dusk
  raining: false,
  rainAmount: 0,     // eases 0..1
  nextChange: 55,    // seconds until the weather may turn
  frozen: false,     // screenshot presets pin the sky
};

export function updateSky(dt, rnd = Math.random) {
  if (sky.frozen) return;
  sky.time = (sky.time + dt / DAY_LENGTH) % 1;
  sky.nextChange -= dt;
  if (sky.nextChange <= 0) {
    sky.raining = !sky.raining && rnd() < 0.75;
    sky.nextChange = sky.raining ? 35 + rnd() * 40 : 60 + rnd() * 90;
  }
  const target = sky.raining ? 1 : 0;
  sky.rainAmount += Math.sign(target - sky.rainAmount) * Math.min(dt * 0.25, Math.abs(target - sky.rainAmount));
}

// Sun height -1..1 and a warm tint factor for dawn/dusk.
export function sunState() {
  const ang = (sky.time - 0.25) * Math.PI * 2; // sunrise at 0.25
  const height = Math.sin(ang);
  const warmth = Math.max(0, 1 - Math.abs(height) * 2.6);
  return { height, warmth, daylight: Math.max(0, Math.min(1, height * 2.2 + 0.45)) };
}

export function clockLabel() {
  const mins = Math.floor(sky.time * 24 * 60);
  const h = Math.floor(mins / 60), m = mins % 60;
  const icon = sky.rainAmount > 0.4 ? '🌧' : (h >= 6 && h < 19 ? '☀' : '☾');
  return `${icon} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Darkness overlay colour for the current hour (drawn over the world, under HUD).
export function nightTint() {
  const { height, warmth } = sunState();
  const dark = Math.max(0, Math.min(0.62, (0.12 - height) * 0.95));
  return { dark, warmth: warmth * 0.16 };
}

const drops = Array.from({ length: 260 }, (_, i) => ({
  x: (i * 173) % 1400, y: (i * 291) % 800, v: 620 + (i % 7) * 60,
}));

export function drawRain(g, w, h, dt) {
  if (sky.rainAmount <= 0.02) return;
  g.save();
  g.strokeStyle = `rgba(190,215,240,${0.5 * sky.rainAmount})`;
  g.lineWidth = 1.4;
  g.beginPath();
  for (const d of drops) {
    d.y += d.v * dt; d.x += d.v * 0.22 * dt;
    if (d.y > h + 20) { d.y = -20; d.x = Math.random() * (w + 200) - 100; }
    if (d.x > w + 20) d.x -= w + 40;
    g.moveTo(d.x, d.y); g.lineTo(d.x - 4, d.y + 15);
  }
  g.stroke();
  g.fillStyle = `rgba(70,90,115,${0.13 * sky.rainAmount})`;
  g.fillRect(0, 0, w, h);
  g.restore();
}

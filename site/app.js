"use strict";

const MORSE = { C: "-.-.", Q: "--.-", D: "-..", E: ".", W: ".--", 4: "....-", S: "...", P: ".--." };

// Turn text into on/off keying, one entry per Morse unit.
function keying(text) {
  const units = [];
  for (const word of text.split(" ")) {
    for (const ch of word) {
      for (const el of MORSE[ch]) {
        units.push(1);
        if (el === "-") units.push(1, 1);
        units.push(0);
      }
      units.push(0, 0);
    }
    units.push(0, 0, 0, 0);
  }
  return units;
}

// UTC clock
const utc = document.getElementById("utc");
const tick = () => { utc.textContent = new Date().toISOString().slice(11, 19); };
tick();
setInterval(tick, 1000);

// Decorative waterfall: noise, a few wandering signals, and one station sending CW.
(() => {
  const canvas = document.getElementById("waterfall");
  const ctx = canvas.getContext("2d");
  const W = 480, H = 240;
  canvas.width = W;
  canvas.height = H;

  const cq = keying("CQ CQ DE W4SPD W4SPD");
  const signals = [
    { x: 0.58, width: 2, level: 0.55, on: () => true },
    { x: 0.66, width: 7, level: 0.45, on: n => Math.sin(n / 9) + Math.sin(n / 4) > -0.3 },
    { x: 0.79, width: 1.2, level: 0.95, on: n => cq[Math.floor(n / 3) % cq.length] === 1 },
    { x: 0.91, width: 10, level: 0.4, on: n => Math.sin(n / 23) > 0 },
  ];

  function color(v) {
    // black -> blue -> cyan -> yellow
    const r = v > 0.7 ? (v - 0.7) * 850 : 0;
    const g = v > 0.35 ? (v - 0.35) * 460 : 0;
    const b = v < 0.7 ? v * 300 : 210 - (v - 0.7) * 600;
    return [r, g, b];
  }

  const row = ctx.createImageData(W, 1);
  let n = 0;
  function line() {
    ctx.drawImage(canvas, 0, 1);
    for (let x = 0; x < W; x++) {
      let v = 0.08 + Math.random() * 0.14;
      for (const s of signals) {
        const d = (x - s.x * W) / s.width;
        if (Math.abs(d) < 3 && s.on(n)) v += s.level * Math.exp(-d * d) * (0.8 + Math.random() * 0.3);
      }
      const [r, g, b] = color(Math.min(v, 1));
      row.data.set([r, g, b, 255], x * 4);
    }
    ctx.putImageData(row, 0, 0);
    n++;
  }

  for (let i = 0; i < H; i++) line();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => { if (!document.hidden) line(); }, 60);
  }
})();

// Leave the video paused for visitors who ask for less motion.
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('video[autoplay]').forEach(function (v) {
    v.removeAttribute('autoplay');
    v.pause();
  });
}

// Contact form: send it to the small mail service and say how it went.
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('contact-status');
  var button = form.querySelector('button');
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    button.disabled = true;
    status.textContent = 'Sending\u2026';
    var code = 0;
    try {
      var response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      code = response.status;
    } catch (e) { /* offline: handled below */ }
    button.disabled = false;
    if (code === 200) {
      form.reset();
      status.textContent = 'Message sent.';
    } else if (code === 429) {
      status.textContent = 'Too many messages just now. Please try again later.';
    } else {
      status.textContent = 'That didn\u2019t send. Please try again later, or reach me through QRZ.';
    }
  });
})();

// Home weather station. The section stays hidden unless there are fresh readings.
(function () {
  var section = document.getElementById('weather');
  if (!section) return;
  var list = document.getElementById('readings');
  function has(v) { return typeof v === 'number'; }
  async function load() {
    var w = null;
    try {
      var response = await fetch('/api/weather');
      if (response.status === 200) w = await response.json();
    } catch (e) { /* offline or no service: leave it hidden */ }
    if (!w) { section.hidden = true; return; }
    var rows = [];
    if (has(w.tempF)) rows.push(['Temperature', Math.round(w.tempF) + '\u00b0F']);
    if (has(w.humidity)) rows.push(['Humidity', Math.round(w.humidity) + '%']);
    if (has(w.dewpointF)) rows.push(['Dew point', Math.round(w.dewpointF) + '\u00b0F']);
    if (has(w.windSpeedMPH)) {
      var wind = w.windSpeedMPH < 1 ? 'Calm' : (w.windDir || '') + ' ' + Math.round(w.windSpeedMPH) + ' mph';
      if (has(w.windGustMPH) && w.windGustMPH > w.windSpeedMPH + 2) wind += ', gusts ' + Math.round(w.windGustMPH);
      rows.push(['Wind', wind.trim()]);
    }
    if (has(w.pressureIN)) rows.push(['Pressure', w.pressureIN.toFixed(2) + ' inHg']);
    list.replaceChildren(...rows.map(function (row) {
      var item = document.createElement('div');
      item.appendChild(document.createElement('dt')).textContent = row[0];
      item.appendChild(document.createElement('dd')).textContent = row[1];
      return item;
    }));
    document.getElementById('weather-time').textContent = 'As of ' +
      new Date(w.timestamp * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) + '.';
    section.hidden = !rows.length;
  }
  load();
  setInterval(function () { if (!document.hidden) load(); }, 600000);
})();

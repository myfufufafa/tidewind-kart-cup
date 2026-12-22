// Canvas painting for Tidewind Kart Cup: sky, karts, props, HUD pieces.
export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function drawSky(c, W, H, horizon, scroll) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, "#2b2a6e"); g.addColorStop(0.45, "#8e4a8f");
  g.addColorStop(0.78, "#ff7e5f"); g.addColorStop(1, "#feb47b");
  c.fillStyle = g; c.fillRect(0, 0, W, horizon + 2);
  // sun with tide stripes
  const sx = W * 0.72 - scroll * 0.12, sy = horizon - H * 0.17, sr = H * 0.105;
  const sg = c.createRadialGradient(sx, sy, 4, sx, sy, sr * 2.4);
  sg.addColorStop(0, "rgba(255,236,170,.95)"); sg.addColorStop(0.35, "rgba(255,170,90,.55)");
  sg.addColorStop(1, "rgba(255,140,90,0)");
  c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, sr * 2.4, 0, 7); c.fill();
  c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
  c.fillStyle = "rgba(255,126,95,.85)";
  for (let i = 0; i < 3; i++) c.fillRect(sx - sr, sy + sr * (0.25 + i * 0.28), sr * 2, sr * 0.09);
  // clouds
  c.fillStyle = "rgba(255,205,190,.75)";
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - scroll * (0.25 + i * 0.05)) % (W + 320) + W + 320) % (W + 320) - 160;
    const cy = 34 + (i % 3) * 44, cw = 90 + (i % 4) * 34;
    c.beginPath();
    c.ellipse(cx, cy, cw, 13, 0, 0, 7);
    c.ellipse(cx + cw * 0.45, cy + 7, cw * 0.62, 10, 0, 0, 7);
    c.fill();
  }
  // sea band + headlands + lighthouse
  c.fillStyle = "#2e7fa8"; c.fillRect(0, horizon - 16, W, 18);
  c.fillStyle = "rgba(255,220,160,.8)";
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 173 - scroll * 0.7) % W + W) % W;
    c.fillRect(wx, horizon - 12 + (i % 3) * 5, 26, 2);
  }
  c.fillStyle = "#4a3a72";
  c.beginPath(); c.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 80) c.lineTo(x, horizon - 26 - 34 * Math.abs(Math.sin((x + scroll * 0.35) * 0.004)));
  c.lineTo(W, horizon); c.closePath(); c.fill();
  const lx = W * 0.13 - (scroll * 0.3 % 60), ly = horizon - 8;
  c.fillStyle = "#f4ead8"; c.beginPath();
  c.moveTo(lx - 13, ly); c.lineTo(lx - 8, ly - 92); c.lineTo(lx + 8, ly - 92); c.lineTo(lx + 13, ly); c.closePath(); c.fill();
  c.fillStyle = "#e94f64";
  c.fillRect(lx - 11, ly - 66, 22, 15); c.fillRect(lx - 9.5, ly - 34, 19, 14);
  c.fillStyle = "#26324a"; c.fillRect(lx - 10, ly - 108, 20, 16);
  c.fillStyle = "#ffe27a"; c.beginPath(); c.arc(lx, ly - 100, 6, 0, 7); c.fill();
  const beam = c.createLinearGradient(lx, ly - 100, lx + 230, ly - 128);
  beam.addColorStop(0, "rgba(255,226,122,.5)"); beam.addColorStop(1, "rgba(255,226,122,0)");
  c.fillStyle = beam; c.beginPath();
  c.moveTo(lx + 6, ly - 104); c.lineTo(lx + 240, ly - 140); c.lineTo(lx + 240, ly - 82); c.closePath(); c.fill();
}

export function drawKart(c, x, y, w, racer, opts) {
  const o = opts || {};
  const h = w * 0.72, lean = (o.lean || 0) * w * 0.06;
  c.save(); c.translate(x, y);
  // shadow
  c.fillStyle = "rgba(20,16,40,.35)";
  c.beginPath(); c.ellipse(0, 0, w * 0.52, h * 0.13, 0, 0, 7); c.fill();
  if (o.boost) {
    for (const s of [-1, 1]) {
      const fg = c.createLinearGradient(s * w * 0.2, -h * 0.18, s * w * 0.2, h * 0.42);
      fg.addColorStop(0, "rgba(140,220,255,.95)"); fg.addColorStop(0.5, "rgba(255,160,60,.9)");
      fg.addColorStop(1, "rgba(255,80,40,0)");
      c.fillStyle = fg; c.beginPath();
      c.moveTo(s * w * 0.13, -h * 0.2); c.lineTo(s * w * 0.27, -h * 0.2);
      c.lineTo(s * w * 0.2, h * (0.34 + 0.1 * Math.sin(o.time * 31 + s))); c.closePath(); c.fill();
    }
  }
  c.translate(lean, 0); c.rotate((o.lean || 0) * 0.05 + (o.spin ? Math.sin(o.time * 22) * 0.5 : 0));
  // rear wheels
  for (const s of [-1, 1]) {
    c.fillStyle = "#1c1e26"; rr(c, s * w * 0.5 - w * 0.11, -h * 0.42, w * 0.22, h * 0.42, w * 0.07); c.fill();
    c.fillStyle = "#39404f"; rr(c, s * w * 0.5 - w * 0.055, -h * 0.34, w * 0.11, h * 0.26, w * 0.04); c.fill();
    c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(s * w * 0.5, -h * 0.21, w * 0.035, 0, 7); c.fill();
  }
  // side pods + body
  for (const s of [-1, 1]) {
    c.fillStyle = shade(racer.color, -30);
    rr(c, s * w * 0.34 - w * 0.13, -h * 0.34, w * 0.26, h * 0.3, w * 0.09); c.fill();
  }
  const bg = c.createLinearGradient(0, -h * 0.72, 0, 0);
  bg.addColorStop(0, racer.color); bg.addColorStop(1, shade(racer.color, -38));
  c.fillStyle = bg; c.beginPath();
  c.moveTo(-w * 0.44, -h * 0.04); c.lineTo(-w * 0.38, -h * 0.42);
  c.quadraticCurveTo(-w * 0.2, -h * 0.6, 0, -h * 0.6);
  c.quadraticCurveTo(w * 0.2, -h * 0.6, w * 0.38, -h * 0.42);
  c.lineTo(w * 0.44, -h * 0.04); c.quadraticCurveTo(0, h * 0.06, -w * 0.44, -h * 0.04);
  c.closePath(); c.fill();
  c.strokeStyle = "rgba(20,20,40,.45)"; c.lineWidth = Math.max(1, w * 0.012); c.stroke();
  // seat back + rear wing on struts + stripe + number roundel
  c.fillStyle = "#26324a"; rr(c, -w * 0.24, -h * 0.72, w * 0.48, h * 0.3, w * 0.1); c.fill();
  for (const s of [-1, 1]) {
    c.fillStyle = "#26324a"; c.fillRect(s * w * 0.3 - w * 0.025, -h * 0.82, w * 0.05, h * 0.2);
  }
  c.fillStyle = "#26324a"; rr(c, -w * 0.42, -h * 0.9, w * 0.84, h * 0.11, w * 0.04); c.fill();
  c.fillStyle = racer.color; rr(c, -w * 0.42, -h * 0.9, w * 0.84, h * 0.04, w * 0.02); c.fill();
  c.fillStyle = "rgba(255,255,255,.9)"; rr(c, -w * 0.07, -h * 0.52, w * 0.14, h * 0.44, w * 0.05); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(0, -h * 0.3, w * 0.115, 0, 7); c.fill();
  c.fillStyle = "#26324a"; c.font = `900 ${w * 0.15}px system-ui,sans-serif`;
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(String((o.number || 1)), 0, -h * 0.29);
  // exhausts
  for (const s of [-1, 1]) {
    c.fillStyle = "#9aa5b5"; c.beginPath(); c.arc(s * w * 0.2, -h * 0.12, w * 0.055, 0, 7); c.fill();
    c.fillStyle = "#23262f"; c.beginPath(); c.arc(s * w * 0.2, -h * 0.12, w * 0.032, 0, 7); c.fill();
  }
  // driver: suit, arms, helmet with visor stripe
  c.fillStyle = racer.suit; rr(c, -w * 0.19, -h * 0.78, w * 0.38, h * 0.34, w * 0.12); c.fill();
  for (const s of [-1, 1]) {
    c.strokeStyle = racer.suit; c.lineWidth = w * 0.09; c.lineCap = "round";
    c.beginPath(); c.moveTo(s * w * 0.16, -h * 0.66); c.lineTo(s * w * 0.3, -h * 0.46); c.stroke();
  }
  const hg = c.createRadialGradient(-w * 0.07, -h * 1.02, 2, 0, -h * 0.92, w * 0.24);
  hg.addColorStop(0, "#ffffff"); hg.addColorStop(0.35, racer.color); hg.addColorStop(1, shade(racer.color, -45));
  c.fillStyle = hg; c.beginPath(); c.arc(0, -h * 0.92, w * 0.21, 0, 7); c.fill();
  c.fillStyle = "#26324a"; rr(c, -w * 0.21, -h * 0.98, w * 0.42, h * 0.11, w * 0.05); c.fill();
  c.fillStyle = "rgba(255,255,255,.85)"; rr(c, -w * 0.045, -h * 1.13, w * 0.09, h * 0.3, w * 0.04); c.fill();
  if (o.shield) {
    c.strokeStyle = "rgba(110,220,255,.9)"; c.lineWidth = Math.max(2, w * 0.025);
    c.fillStyle = "rgba(110,220,255,.16)";
    c.beginPath(); c.ellipse(0, -h * 0.5, w * 0.62, h * 0.72, 0, 0, 7); c.fill(); c.stroke();
  }
  if (o.star) {
    c.fillStyle = "rgba(255,225,90,.95)";
    for (let i = 0; i < 5; i++) {
      const a = o.time * 4 + i * 1.256;
      star(c, Math.cos(a) * w * 0.55, -h * 0.55 + Math.sin(a) * h * 0.5, w * 0.07);
    }
  }
  c.restore();
}

function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const cl = (v) => Math.max(0, Math.min(255, v + amt));
  return `rgb(${cl(n >> 16)},${cl((n >> 8) & 255)},${cl(n & 255)})`;
}

export function drawProp(c, x, y, s, kind, time, side) {
  c.save(); c.translate(x, y);
  if (kind === "lantern") {
    c.strokeStyle = "#3a2c4e"; c.lineWidth = Math.max(2, s * 0.05);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 1.5); c.lineTo(-side * s * 0.42, -s * 1.5); c.stroke();
    const glow = c.createRadialGradient(-side * s * 0.42, -s * 1.28, 2, -side * s * 0.42, -s * 1.28, s * 0.55);
    glow.addColorStop(0, "rgba(255,214,110,.95)"); glow.addColorStop(1, "rgba(255,160,60,0)");
    c.fillStyle = glow; c.beginPath(); c.arc(-side * s * 0.42, -s * 1.28, s * 0.55, 0, 7); c.fill();
    c.fillStyle = "#ffcf6e"; rr(c, -side * s * 0.42 - s * 0.14, -s * 1.46, s * 0.28, s * 0.36, s * 0.1); c.fill();
    c.strokeStyle = "#b3541e"; c.lineWidth = Math.max(1, s * 0.02); c.stroke();
  } else if (kind === "palm") {
    c.strokeStyle = "#6b4a2f"; c.lineWidth = Math.max(2, s * 0.09); c.lineCap = "round";
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(side * s * 0.22, -s * 0.8, side * s * 0.42, -s * 1.35); c.stroke();
    c.strokeStyle = "#1f9d63"; c.lineWidth = Math.max(2, s * 0.06);
    for (let i = 0; i < 6; i++) {
      const a = -0.4 - i * 0.5;
      c.beginPath(); c.moveTo(side * s * 0.42, -s * 1.35);
      c.quadraticCurveTo(side * s * 0.42 + Math.cos(a) * s * 0.55, -s * 1.35 + Math.sin(a) * s * 0.4 - s * 0.18,
        side * s * 0.42 + Math.cos(a) * s * 0.85, -s * 1.35 + Math.sin(a) * s * 0.55 + s * 0.22);
      c.stroke();
    }
  } else if (kind === "sign") {
    c.fillStyle = "#26324a"; c.fillRect(-s * 0.04, -s * 0.95, s * 0.08, s * 0.95);
    c.fillStyle = "#1466c3"; rr(c, -s * 0.52, -s * 1.42, s * 1.04, s * 0.52, s * 0.08); c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = Math.max(1, s * 0.03); c.stroke();
    c.fillStyle = "#fff"; c.font = `900 ${s * 0.3}px system-ui,sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(side > 0 ? ">>>" : "<<<", 0, -s * 1.15);
  } else if (kind === "rock") {
    c.fillStyle = "#6e6486"; c.beginPath();
    c.moveTo(-s * 0.5, 0); c.lineTo(-s * 0.28, -s * 0.62); c.lineTo(s * 0.08, -s * 0.9);
    c.lineTo(s * 0.46, -s * 0.4); c.lineTo(s * 0.55, 0); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,.28)"; c.beginPath();
    c.moveTo(-s * 0.28, -s * 0.62); c.lineTo(s * 0.08, -s * 0.9); c.lineTo(s * 0.2, -s * 0.42); c.lineTo(-s * 0.05, -s * 0.4);
    c.closePath(); c.fill();
  } else { // tide pool flag buoy
    c.fillStyle = "#e94f64"; c.beginPath(); c.arc(0, -s * 0.18, s * 0.24, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.fillRect(-s * 0.24, -s * 0.26, s * 0.48, s * 0.14);
    c.strokeStyle = "#26324a"; c.lineWidth = Math.max(1.5, s * 0.035);
    c.beginPath(); c.moveTo(0, -s * 0.4); c.lineTo(0, -s * 0.95); c.stroke();
    c.fillStyle = "#ffd23f"; c.beginPath();
    c.moveTo(0, -s * 0.95); c.lineTo(s * 0.42, -s * 0.82 + Math.sin(time * 5) * s * 0.03); c.lineTo(0, -s * 0.68);
    c.closePath(); c.fill();
  }
  c.restore();
}

export function drawItemBox(c, x, y, s, time) {
  const bob = Math.sin(time * 3.2 + x * 0.01) * s * 0.1;
  c.save(); c.translate(x, y + bob); c.rotate(Math.sin(time * 2.2) * 0.14);
  const g = c.createRadialGradient(0, 0, 2, 0, 0, s * 1.15);
  g.addColorStop(0, "rgba(255,240,170,.9)"); g.addColorStop(1, "rgba(255,180,60,0)");
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 1.15, 0, 7); c.fill();
  const bg = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  bg.addColorStop(0, "#7be0ff"); bg.addColorStop(0.5, "#4f7bff"); bg.addColorStop(1, "#b45cff");
  c.fillStyle = bg; rr(c, -s / 2, -s / 2, s, s, s * 0.18); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = Math.max(2, s * 0.06); c.stroke();
  c.fillStyle = "#fff"; c.font = `900 ${s * 0.72}px system-ui,sans-serif`;
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("?", 0, s * 0.04);
  c.restore();
}

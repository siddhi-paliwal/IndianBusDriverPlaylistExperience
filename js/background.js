/* Talkies Express — endless pseudo-3D bus-driver road scene.
   Canvas-drawn, no images: shaded/gradient shapes for a Road-Rash-tier
   "dimensional but retro" look, populated Bus-Masters-India-style. */
(function () {
  "use strict";

  var canvas = document.getElementById("scene");
  var ctx = canvas.getContext("2d");

  var W = 0, H = 0, DPR = 1;
  var horizonY = 0, roadCenterX = 0, roadTopHalfWidth = 0, roadBottomHalfWidth = 0, dashboardHeight = 0;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function hash(i) {
    var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    horizonY = H * 0.44;
    roadCenterX = W * 0.5;
    roadTopHalfWidth = Math.max(5, W * 0.006);
    roadBottomHalfWidth = W * 0.66;
    dashboardHeight = H * 0.27;
  }
  window.addEventListener("resize", resize);

  // ---------------- perspective helpers ----------------
  function roadHalfWidthAt(t) { return lerp(roadTopHalfWidth, roadBottomHalfWidth, Math.pow(t, 1.7)); }
  function roadYAt(t) { return lerp(horizonY, H + 40, t); }
  function scaleAt(t) { return lerp(0.035, 1, Math.pow(t, 1.35)); }

  // ================= SKY =================
  function drawSky() {
    var grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, "#4f9fe0");
    grad.addColorStop(0.5, "#9fd2ef");
    grad.addColorStop(1, "#e9f4dd");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, horizonY + 1);
  }

  // ================= CLOUDS =================
  var clouds = [];
  (function initClouds() {
    for (var i = 0; i < 6; i++) {
      clouds.push({
        x: -0.3 + Math.random() * 1.6,
        y: 0.08 + Math.random() * 0.55,
        s: 0.5 + Math.random() * 0.8,
        speed: 0.01 + Math.random() * 0.012
      });
    }
  })();

  function drawCloudAt(cx, cy, s) {
    ctx.save();
    for (var i = 0; i < 4; i++) {
      var ox = (i - 1.5) * s * 0.55;
      var oy = Math.sin(i * 1.7) * s * 0.1;
      var r = s * (0.55 + (i % 2) * 0.18);
      var grad = ctx.createRadialGradient(cx + ox, cy + oy - r * 0.25, r * 0.15, cx + ox, cy + oy, r);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function updateAndDrawClouds(dt, animate) {
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      if (animate) {
        c.x += c.speed * dt * 0.05;
        if (c.x > 1.35) c.x = -0.35;
      }
      drawCloudAt(c.x * W, c.y * horizonY, c.s * W * 0.075);
    }
  }

  // ================= HILLS (tiled parallax) =================
  var hillScrollX = 0;
  function drawHillTile(baseX, index) {
    var tileW = W * 0.62;
    var h1 = hash(index);
    var h2 = hash(index + 100);
    var baseY = horizonY;
    var peak = 26 + h1 * 46;
    var grad = ctx.createLinearGradient(0, baseY - peak - 30, 0, baseY + 6);
    grad.addColorStop(0, "#8fb99a");
    grad.addColorStop(1, "#5f8f6e");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(baseX - tileW * 0.1, baseY + 6);
    ctx.quadraticCurveTo(
      baseX + tileW * 0.28, baseY - peak,
      baseX + tileW * 0.55, baseY - peak * (0.5 + h2 * 0.4)
    );
    ctx.quadraticCurveTo(
      baseX + tileW * 0.82, baseY - peak * 0.85,
      baseX + tileW * 1.1, baseY + 6
    );
    ctx.lineTo(baseX + tileW * 1.1, baseY + 6);
    ctx.closePath();
    ctx.fill();
  }
  function drawHills() {
    var tileW = W * 0.62;
    var start = Math.floor(-hillScrollX / tileW) - 1;
    var end = Math.ceil((W - hillScrollX) / tileW) + 1;
    for (var i = start; i <= end; i++) {
      drawHillTile(hillScrollX + i * tileW, i);
    }
  }

  // ================= WIND TURBINES & PYLONS (tiled parallax) =================
  var pylonScrollX = 0;
  var turbineAngle = 0;

  function drawTurbine(x, baseY, scale) {
    var hubY = baseY - 78 * scale;
    ctx.save();
    // tower
    var towerGrad = ctx.createLinearGradient(x - 3 * scale, hubY, x + 3 * scale, hubY);
    towerGrad.addColorStop(0, "#d8dde2");
    towerGrad.addColorStop(0.5, "#eef2f5");
    towerGrad.addColorStop(1, "#aeb6bd");
    ctx.fillStyle = towerGrad;
    ctx.beginPath();
    ctx.moveTo(x - 2.4 * scale, baseY);
    ctx.lineTo(x + 2.4 * scale, baseY);
    ctx.lineTo(x + 1 * scale, hubY);
    ctx.lineTo(x - 1 * scale, hubY);
    ctx.closePath();
    ctx.fill();
    // hub
    ctx.fillStyle = "#dfe4e8";
    ctx.beginPath();
    ctx.arc(x, hubY, 2.6 * scale, 0, Math.PI * 2);
    ctx.fill();
    // blades
    ctx.translate(x, hubY);
    ctx.rotate(turbineAngle);
    for (var i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      var bladeGrad = ctx.createLinearGradient(0, 0, 0, 34 * scale);
      bladeGrad.addColorStop(0, "#f4f7f9");
      bladeGrad.addColorStop(1, "#c3cad0");
      ctx.fillStyle = bladeGrad;
      ctx.beginPath();
      ctx.moveTo(-1.6 * scale, 0);
      ctx.quadraticCurveTo(-3.4 * scale, 20 * scale, 0, 34 * scale);
      ctx.quadraticCurveTo(3.4 * scale, 20 * scale, 1.6 * scale, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPylon(x, baseY, scale) {
    var topY = baseY - 56 * scale;
    ctx.save();
    ctx.strokeStyle = "rgba(90,100,110,0.85)";
    ctx.lineWidth = Math.max(1, 1.3 * scale);
    ctx.beginPath();
    ctx.moveTo(x - 10 * scale, baseY);
    ctx.lineTo(x - 3 * scale, topY);
    ctx.lineTo(x + 3 * scale, topY);
    ctx.lineTo(x + 10 * scale, baseY);
    ctx.moveTo(x - 6 * scale, baseY - 20 * scale);
    ctx.lineTo(x + 6 * scale, baseY - 20 * scale);
    ctx.moveTo(x - 4 * scale, baseY - 38 * scale);
    ctx.lineTo(x + 4 * scale, baseY - 38 * scale);
    ctx.moveTo(x - 6.5 * scale, topY);
    ctx.lineTo(x + 6.5 * scale, topY);
    ctx.stroke();
    ctx.restore();
  }

  function drawPylonTile(baseX, index) {
    var tileW = W * 0.34;
    var isTurbine = hash(index) > 0.45;
    var scale = (0.55 + hash(index + 50) * 0.4) * (W / 1440);
    var x = baseX + tileW * 0.5;
    var baseY = horizonY - 2;
    if (isTurbine) drawTurbine(x, baseY, scale);
    else drawPylon(x, baseY, scale);
  }
  function drawPylons() {
    var tileW = W * 0.34;
    var start = Math.floor(-pylonScrollX / tileW) - 1;
    var end = Math.ceil((W - pylonScrollX) / tileW) + 1;
    for (var i = start; i <= end; i++) {
      drawPylonTile(pylonScrollX + i * tileW, i);
    }
  }

  // ================= ROAD =================
  var dashPhase = 0;
  var ROAD_STEPS = 46;

  function drawRoad() {
    var i, t, y, hw;
    var leftPts = [], rightPts = [];
    for (i = 0; i <= ROAD_STEPS; i++) {
      t = i / ROAD_STEPS;
      y = roadYAt(t);
      hw = roadHalfWidthAt(t);
      leftPts.push({ x: roadCenterX - hw, y: y });
      rightPts.push({ x: roadCenterX + hw, y: y });
    }

    // asphalt fill
    var grad = ctx.createLinearGradient(0, horizonY, 0, H);
    grad.addColorStop(0, "#4a4c52");
    grad.addColorStop(1, "#6a6d74");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
    for (i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
    ctx.closePath();
    ctx.fill();

    // subtle perspective banding for surface texture
    ctx.save();
    ctx.clip();
    for (i = 0; i < ROAD_STEPS; i += 3) {
      t = i / ROAD_STEPS;
      var y0 = roadYAt(t), y1 = roadYAt((i + 1.4) / ROAD_STEPS);
      ctx.fillStyle = i % 6 === 0 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.035)";
      ctx.fillRect(0, y0, W, Math.max(1, y1 - y0));
    }
    ctx.restore();

    // edge lines
    ctx.lineJoin = "round";
    drawEdgeLine(leftPts);
    drawEdgeLine(rightPts);

    // dashed center line
    var dashCount = 26;
    for (i = 0; i < dashCount; i++) {
      t = ((i / dashCount) + dashPhase) % 1;
      if (t < 0.02) continue;
      var cy = roadYAt(t);
      var wDash = lerp(1, 9, Math.pow(t, 1.4));
      var hDash = lerp(2, 22, Math.pow(t, 1.3));
      ctx.fillStyle = "rgba(255,238,190," + (0.25 + t * 0.65) + ")";
      ctx.fillRect(roadCenterX - wDash / 2, cy - hDash / 2, wDash, hDash);
    }
  }

  function drawEdgeLine(pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = "rgba(255,250,235,0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ================= ROADSIDE OBJECTS (trees / billboards) =================
  var roadsideObjects = [];
  var NUM_ROADSIDE = 14;
  var billboardLabels = ["TALKIES\nEXPRESS", "ROUTE 106", "CHAI STOP\nAHEAD", "HAPPY\nJOURNEY"];

  function spawnRoadside(obj, initial) {
    obj.z = initial ? Math.random() : 0;
    obj.side = Math.random() < 0.5 ? -1 : 1;
    obj.lane = 1.15 + Math.random() * 0.9;
    obj.jitter = (Math.random() - 0.5) * 0.25;
    var r = Math.random();
    obj.type = r < 0.62 ? "leafy" : r < 0.85 ? "palm" : "billboard";
    obj.seed = Math.random();
    obj.label = billboardLabels[Math.floor(Math.random() * billboardLabels.length)];
  }
  (function initRoadside() {
    for (var i = 0; i < NUM_ROADSIDE; i++) {
      var o = {};
      spawnRoadside(o, true);
      roadsideObjects.push(o);
    }
  })();

  function roadsideX(obj, t) {
    var hw = roadHalfWidthAt(t);
    return roadCenterX + obj.side * hw * (obj.lane + obj.jitter * t);
  }

  function drawLeafyTree(x, y, s, seed) {
    ctx.save();
    var trunkH = 34 * s, trunkW = 5 * s;
    var trunkGrad = ctx.createLinearGradient(x - trunkW, y, x + trunkW, y);
    trunkGrad.addColorStop(0, "#5a3a22");
    trunkGrad.addColorStop(0.5, "#8a5a34");
    trunkGrad.addColorStop(1, "#3d2716");
    ctx.fillStyle = trunkGrad;
    ctx.fillRect(x - trunkW / 2, y - trunkH, trunkW, trunkH);

    var blobs = [
      { dx: 0, dy: -trunkH - 14 * s, r: 20 * s },
      { dx: -12 * s, dy: -trunkH - 4 * s, r: 14 * s },
      { dx: 12 * s, dy: -trunkH - 6 * s, r: 15 * s }
    ];
    blobs.forEach(function (b) {
      var g = ctx.createRadialGradient(
        x + b.dx - b.r * 0.35, y + b.dy - b.r * 0.35, b.r * 0.15,
        x + b.dx, y + b.dy, b.r
      );
      var hue = 92 + seed * 20;
      g.addColorStop(0, "hsl(" + hue + ",55%," + (48 + seed * 10) + "%)");
      g.addColorStop(1, "hsl(" + (hue - 8) + ",50%,24%)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + b.dx, y + b.dy, b.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawPalm(x, y, s, seed) {
    ctx.save();
    var trunkH = 46 * s;
    ctx.strokeStyle = "#7a5a34";
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    var lean = (seed - 0.5) * 10 * s;
    var topX = x + lean * 1.6, topY = y - trunkH;
    ctx.quadraticCurveTo(x + lean, y - trunkH * 0.6, topX, topY);
    ctx.stroke();
    for (var i = 0; i < 6; i++) {
      var ang = (i / 6) * Math.PI * 2;
      var fx = topX + Math.cos(ang) * 22 * s;
      var fy = topY + Math.sin(ang) * 10 * s - 6 * s;
      var midX = (topX + fx) / 2;
      var midY = topY - 8 * s;
      var g = ctx.createLinearGradient(topX, topY, fx, fy);
      g.addColorStop(0, "#3f7a3a");
      g.addColorStop(1, "#7fbf5a");
      ctx.strokeStyle = g;
      ctx.lineWidth = 3.5 * s;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(midX, midY, fx, fy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBillboard(x, y, s, seed, label) {
    ctx.save();
    var postH = 40 * s;
    ctx.fillStyle = "#555";
    ctx.fillRect(x - 2 * s, y - postH, 4 * s, postH);
    var signW = 46 * s, signH = 26 * s;
    var sx = x - signW / 2, sy = y - postH - signH;
    var hue = 10 + seed * 300;
    var g = ctx.createLinearGradient(sx, sy, sx, sy + signH);
    g.addColorStop(0, "hsl(" + hue + ",70%,55%)");
    g.addColorStop(1, "hsl(" + hue + ",65%,35%)");
    ctx.fillStyle = g;
    ctx.fillRect(sx, sy, signW, signH);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.strokeRect(sx, sy, signW, signH);
    if (s > 0.28) {
      ctx.fillStyle = "#fff8e6";
      ctx.font = "bold " + Math.max(6, 7 * s) + "px 'Courier New', monospace";
      ctx.textAlign = "center";
      var lines = label.split("\n");
      lines.forEach(function (line, i) {
        ctx.fillText(line, x, sy + signH * 0.42 + i * 8 * s);
      });
    }
    ctx.restore();
  }

  function drawRoadsideObjects(dt, animate, speedMul) {
    for (var i = 0; i < roadsideObjects.length; i++) {
      var o = roadsideObjects[i];
      if (animate) {
        o.z += dt * 0.10 * speedMul * (0.9 + hash(i) * 0.3);
        if (o.z >= 1) spawnRoadside(o, false);
      }
      var t = clamp01(o.z);
      if (t < 0.015) continue;
      var x = roadsideX(o, t);
      var y = roadYAt(t);
      var s = scaleAt(t);
      if (y > H - 4) continue;
      if (o.type === "leafy") drawLeafyTree(x, y, s * 1.6, o.seed);
      else if (o.type === "palm") drawPalm(x, y, s * 1.7, o.seed);
      else drawBillboard(x, y, s * 1.9, o.seed, o.label);
    }
  }

  // ================= TRAFFIC =================
  var trafficObjects = [];
  var NUM_TRAFFIC = 3;
  function spawnTraffic(o, initial) {
    o.z = initial ? Math.random() * 0.6 : 0.02;
    o.lane = Math.random() < 0.5 ? -0.42 : 0.42;
    var r = Math.random();
    o.type = r < 0.45 ? "bus" : r < 0.8 ? "truck" : "car";
    o.hue = Math.random();
  }
  (function initTraffic() {
    for (var i = 0; i < NUM_TRAFFIC; i++) {
      var o = {};
      spawnTraffic(o, true);
      trafficObjects.push(o);
    }
  })();

  function drawVehicle(x, y, s, type, hue) {
    ctx.save();
    var w, h, bodyHue;
    if (type === "bus") { w = 34 * s; h = 30 * s; bodyHue = 200 + hue * 40; }
    else if (type === "truck") { w = 30 * s; h = 26 * s; bodyHue = 20 + hue * 20; }
    else { w = 24 * s; h = 16 * s; bodyHue = hue * 360; }

    // wheels
    ctx.fillStyle = "#1a1a1a";
    ctx.beginPath();
    ctx.arc(x - w * 0.28, y - 2 * s, Math.max(1.5, w * 0.09), 0, Math.PI * 2);
    ctx.arc(x + w * 0.28, y - 2 * s, Math.max(1.5, w * 0.09), 0, Math.PI * 2);
    ctx.fill();

    // body
    var g = ctx.createLinearGradient(x, y - h, x, y);
    g.addColorStop(0, "hsl(" + bodyHue + ",65%,68%)");
    g.addColorStop(1, "hsl(" + bodyHue + ",55%,38%)");
    ctx.fillStyle = g;
    var bx = x - w / 2, by = y - h;
    roundRectPath(bx, by, w, h, Math.min(6 * s, h * 0.25));
    ctx.fill();

    // windows
    ctx.fillStyle = "rgba(20,30,40,0.55)";
    ctx.fillRect(bx + w * 0.12, by + h * 0.12, w * 0.76, h * (type === "car" ? 0.35 : 0.3));

    ctx.restore();
  }

  function roundRectPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTraffic(dt, animate, speedMul) {
    trafficObjects.sort(function (a, b) { return a.z - b.z; });
    for (var i = 0; i < trafficObjects.length; i++) {
      var o = trafficObjects[i];
      if (animate) {
        o.z += dt * 0.085 * speedMul;
        if (o.z >= 0.97) spawnTraffic(o, false);
      }
      var t = clamp01(o.z);
      if (t < 0.02) continue;
      var y = roadYAt(t);
      if (y > H - 6) continue;
      var x = roadCenterX + o.lane * roadHalfWidthAt(t);
      var s = scaleAt(t) * 1.5;
      drawVehicle(x, y, s, o.type, o.hue);
    }
  }

  // ================= DASHBOARD (static overlay) =================
  var needleAngle1 = -0.6, needleAngle2 = -0.6;
  var speedHint = 0;

  function drawDashboard() {
    var topY = H - dashboardHeight;
    ctx.save();

    ctx.beginPath();
    ctx.moveTo(0, topY + dashboardHeight * 0.18);
    ctx.bezierCurveTo(
      W * 0.28, topY - dashboardHeight * 0.1,
      W * 0.72, topY - dashboardHeight * 0.1,
      W, topY + dashboardHeight * 0.18
    );
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();

    var g = ctx.createLinearGradient(0, topY, 0, H);
    g.addColorStop(0, "#3a3a3c");
    g.addColorStop(0.4, "#232325");
    g.addColorStop(1, "#0c0c0d");
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    var gaugeR = dashboardHeight * 0.34;
    drawGauge(W * 0.20, H - dashboardHeight * 0.42, gaugeR, needleAngle1, "SPEED");
    drawGauge(W * 0.80, H - dashboardHeight * 0.42, gaugeR, needleAngle2, "RPM");
    drawWheel(W * 0.5, H + dashboardHeight * 0.75, dashboardHeight * 1.35);
  }

  function drawGauge(cx, cy, r, angle, label) {
    ctx.save();
    var g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, "#26282b");
    g.addColorStop(1, "#0a0b0c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(210,215,220,0.8)";
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1;
    for (var i = 0; i <= 10; i++) {
      var a = lerp(Math.PI * 0.75, Math.PI * 2.25, i / 10);
      var x1 = cx + Math.cos(a) * r * 0.72, y1 = cy + Math.sin(a) * r * 0.72;
      var x2 = cx + Math.cos(a) * r * 0.84, y2 = cy + Math.sin(a) * r * 0.84;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    var na = lerp(Math.PI * 0.75, Math.PI * 2.25, clamp01((angle + 1) / 2));
    ctx.strokeStyle = "#ff5a3c";
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(na) * r * 0.68, cy + Math.sin(na) * r * 0.68);
    ctx.stroke();
    ctx.fillStyle = "#ddd";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(220,220,220,0.5)";
    ctx.font = "bold " + Math.max(7, r * 0.16) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, cx, cy + r * 0.5);
    ctx.restore();
  }

  function drawWheel(cx, cy, r) {
    ctx.save();
    var grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, "#3a3a3c");
    grad.addColorStop(0.5, "#1a1a1b");
    grad.addColorStop(1, "#0a0a0a");
    ctx.strokeStyle = grad;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - r * 0.16 * 0.6, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.restore();
  }

  // ================= MAIN LOOP =================
  var lastTs = null;
  var running = false;
  var speedMultiplier = 1;
  var reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function frame(dt, animate) {
    ctx.clearRect(0, 0, W, H);
    drawSky();
    drawHills();
    drawPylons();
    updateAndDrawClouds(dt, animate);
    drawRoad();
    drawRoadsideObjects(dt, animate, speedMultiplier);
    drawTraffic(dt, animate, speedMultiplier);
    drawDashboard();
  }

  function tick(ts) {
    if (!running) return;
    if (lastTs === null) lastTs = ts;
    var dt = Math.min((ts - lastTs) / 1000, 0.1);
    lastTs = ts;

    hillScrollX -= dt * W * 0.012;
    pylonScrollX -= dt * W * 0.028;
    turbineAngle += dt * 1.4;
    dashPhase = (dashPhase + dt * 0.5) % 1;

    speedHint += (window.__talkiesSpeedHint || 0.5 - speedHint) * 0.02;
    needleAngle1 = -0.75 + Math.sin(ts * 0.0007) * 0.15 + (window.__talkiesSpeedHint || 0.5) * 0.9;
    needleAngle2 = -0.7 + Math.sin(ts * 0.0011 + 1) * 0.22;

    frame(dt, true);
    requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    lastTs = null;
    requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
  }

  function handleMotionPref() {
    if (reducedMotionQuery && reducedMotionQuery.matches) {
      stop();
      frame(0, false);
    } else {
      start();
    }
  }

  resize();
  handleMotionPref();
  if (reducedMotionQuery) {
    if (reducedMotionQuery.addEventListener) reducedMotionQuery.addEventListener("change", handleMotionPref);
    else if (reducedMotionQuery.addListener) reducedMotionQuery.addListener(handleMotionPref);
  }
  window.addEventListener("resize", function () {
    if (!running) frame(0, false);
  });

  window.TalkiesBackground = {
    setSpeedMultiplier: function (v) { speedMultiplier = v; },
    setSpeedHint: function (v01) { window.__talkiesSpeedHint = v01; }
  };
})();

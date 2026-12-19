(function () {
  'use strict';

  var PALETTES = {
    neon:     ['#0b0221', '#24064f', '#ff2e88', '#7b2fff', '#00e5ff'],
    sunset:   ['#1b0b3a', '#4b155e', '#ff5e5b', '#ffb347', '#ffe29a'],
    ocean:    ['#031b3a', '#0b3f70', '#1272a8', '#1fa2c9', '#8ce9ef'],
    forest:   ['#06170f', '#0c2f21', '#1f7a4d', '#63c47f', '#e3ffd9'],
    fire:     ['#160404', '#3f0c0c', '#c22c14', '#ff7a1c', '#ffe08a'],
    ice:      ['#061221', '#11304d', '#2f7fb5', '#7fd0f2', '#e8fbff'],
    cosmos:   ['#04030c', '#170f3d', '#4a2bb5', '#a45cff', '#ffd6ff'],
    gold:     ['#0b0805', '#2a1a06', '#8f5e17', '#e0a63c', '#fff0c2'],
    violet:   ['#07040f', '#1d0f44', '#5a2fe0', '#9d7cff', '#f0e6ff'],
    emerald:  ['#03120e', '#072e25', '#0d7a60', '#2bd6a4', '#d9fff3'],
    candy:    ['#16041f', '#3c0a4e', '#ff4fa3', '#ff9e5e', '#ffe66d'],
    mono:     ['#08090c', '#1c1e26', '#565b6e', '#a9aec0', '#f2f4fb']
  };

  var COLOR_WORDS = [
    [/красн|алый|алую|красные|red/i, '#ff4d5e'],
    [/оранж|апельсин|orange/i, '#ff9a3d'],
    [/желт|жёлт|золот|янтар|yellow|gold/i, '#ffd166'],
    [/зелен|зелён|изумруд|green/i, '#3ddc84'],
    [/бирюз|аквамарин|teal|turquoise/i, '#2ee6c5'],
    [/голуб|cyan|лазур/i, '#59d8ff'],
    [/син|blue|индиго/i, '#4f7dff'],
    [/фиолет|сирен|лаванд|violet|purple/i, '#9b6bff'],
    [/розов|малин|пурпур|pink|magenta/i, '#ff5fa2'],
    [/бел|white|снежн/i, '#f4f7ff'],
    [/ч[её]рн|black|темн/i, '#1a1c24'],
    [/сер|серебр|gray|grey/i, '#9aa0b4'],
    [/коричнев|беж|терракот|brown/i, '#a9714b']
  ];

  var SCENES = [
    [/неон|кибер|синтвейв|ретро.?волн|город.*ноч|neon|cyber/i, 'neon', 'neon'],
    [/космос|звезд|звёзд|галакт|планет|туманност|лун[аы]|space|cosmos|galaxy/i, 'cosmos', 'cosmos'],
    [/закат|рассвет|солнц.*сад|заря|sunset|sunrise/i, 'sunset', 'sunset'],
    [/океан|море|волн|пляж|берег|ocean|sea|wave/i, 'waves', 'ocean'],
    [/лес|джунгл|природ|дерев|гор.*зелен|forest|jungle/i, 'forest', 'forest'],
    [/огон|пламя|лав|пожар|fire|flame/i, 'fire', 'fire'],
    [/л[её]д|снег|зим|мороз|ice|snow|winter/i, 'ice', 'ice'],
    [/аврор|сияни|полярн|aurora/i, 'aurora', 'emerald'],
    [/закат.*золот|золот|янтар|gold/i, 'sunset', 'gold'],
    [/абстракт|поток|живопис|цветн.*пятн|abstract|flow/i, 'abstract', 'violet'],
    [/минимал|простой|спокойн|нежн|minimal/i, 'minimal', 'violet'],
    [/геометр|баухаус|постер|орнамент|паттерн|узбек|geometry|poster/i, 'geometry', 'candy'],
    [/фиолет|лаванд|сирен|violet/i, 'aurora', 'violet'],
    [/пустын|песок|терракот|desert/i, 'sunset', 'gold'],
    [/кристалл|стекл|glass/i, 'abstract', 'emerald']
  ];

  var STYLE_LIST = [
    { id: 'auto', name: 'Авто', swatch: 'conic-gradient(from 210deg,#8d7bff,#4cd9ff,#ff5fa2,#ffb347,#8d7bff)' },
    { id: 'aurora', name: 'Аврора', swatch: 'linear-gradient(135deg,#0b1030,#2ee6c5 45%,#9b6bff 75%,#ff5fa2)' },
    { id: 'neon', name: 'Неон', swatch: 'linear-gradient(180deg,#160433 40%,#ff2e88 50%,#00e5ff)' },
    { id: 'sunset', name: 'Закат', swatch: 'linear-gradient(180deg,#2b1055,#ff5e5b 60%,#ffb347 85%,#1b0b3a)' },
    { id: 'waves', name: 'Волны', swatch: 'linear-gradient(180deg,#0b3f70 20%,#1fa2c9 55%,#031b3a)' },
    { id: 'cosmos', name: 'Космос', swatch: 'radial-gradient(circle at 65% 35%,#ffd6ff 0 12%,#7b4dff 13% 30%,#04030c 70%)' },
    { id: 'geometry', name: 'Геометрия', swatch: 'conic-gradient(from 90deg at 60% 40%,#ff4f5e 0 25%,#f4efe6 0 50%,#2d5bff 0 75%,#ffd166 0)' },
    { id: 'abstract', name: 'Абстракт', swatch: 'linear-gradient(120deg,#1d0f44,#ff4fa3 40%,#4f7dff 70%,#2ee6c5)' },
    { id: 'minimal', name: 'Минимал', swatch: 'linear-gradient(160deg,#0c0a1e,#3a2a7a 45%,#ffb98a 90%)' }
  ];

  function hash(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function sumColors(hex) {
    var c = hexToRgb(hex);
    return 'rgb(' + Math.min(255, c[0] + 120) + ',' + Math.min(255, c[1] + 120) + ',' + Math.min(255, c[2] + 120) + ')';
  }

  function parsePrompt(prompt) {
    var text = String(prompt || '');
    var colors = [];
    for (var i = 0; i < COLOR_WORDS.length; i++) {
      if (COLOR_WORDS[i][0].test(text)) {
        var hex = COLOR_WORDS[i][1];
        if (colors.indexOf(hex) === -1) colors.push(hex);
      }
    }
    var styleHint = null, scenePalette = null;
    for (var j = 0; j < SCENES.length; j++) {
      if (SCENES[j][0].test(text)) {
        if (!styleHint) styleHint = SCENES[j][1];
        if (!scenePalette) scenePalette = SCENES[j][2];
        break;
      }
    }
    var paletteName, palette;
    if (colors.length >= 2) {
      var cA = hexToRgb(colors[0]), cB = hexToRgb(colors[1]);
      var dark1 = 'rgb(' + Math.round(cA[0] * 0.13 + 4) + ',' + Math.round(cA[1] * 0.10 + 3) + ',' + Math.round(cA[2] * 0.18 + 10) + ')';
      var dark2 = 'rgb(' + Math.round(cB[0] * 0.10 + 6) + ',' + Math.round(cB[1] * 0.08 + 8) + ',' + Math.round(cB[2] * 0.16 + 16) + ')';
      var accents = colors.slice(0, 3);
      if (accents.length < 3) accents.push(sumColors(colors[0]));
      palette = [dark1, dark2, accents[0], accents[1], accents[2]];
      paletteName = 'по промпту';
    } else if (colors.length === 1) {
      var first = colors[0];
      var c = hexToRgb(first);
      var darkA = 'rgb(' + Math.round(c[0] * 0.14 + 4) + ',' + Math.round(c[1] * 0.10 + 3) + ',' + Math.round(c[2] * 0.20 + 12) + ')';
      var darkB = 'rgb(' + Math.round(c[0] * 0.22 + 6) + ',' + Math.round(c[1] * 0.16 + 6) + ',' + Math.round(c[2] * 0.30 + 18) + ')';
      palette = [darkA, darkB, first, sumColors(first), '#f4f7ff'];
      paletteName = 'по промпту';
    } else if (scenePalette) {
      paletteName = scenePalette;
      palette = PALETTES[scenePalette].slice();
    } else {
      paletteName = 'авто';
      palette = null;
    }
    // explicit style overrides keyword scene palette unless colors given
    var explicitStyle = detectStyleWord(text);
    return { colors: colors, palette: palette, paletteName: paletteName, styleHint: styleHint, explicitStyle: explicitStyle };
  }

  function detectStyleWord(text) {
    var map = [
      [/аврор|сияни|полярн|aurora/i, 'aurora'],
      [/неон|кибер|синтвейв|сетк|synth|neon/i, 'neon'],
      [/закат|рассвет|горы|заря|sunset/i, 'sunset'],
      [/волн|море|океан|wave|sea/i, 'waves'],
      [/космос|звезд|звёзд|планет|галакт|туманност|cosmos|space/i, 'cosmos'],
      [/геометр|баухаус|постер|орнамент|паттерн|geometry/i, 'geometry'],
      [/абстракт|поток|живопис|abstract/i, 'abstract'],
      [/минимал|нежн|спокойн|minimal/i, 'minimal']
    ];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(text)) return map[i][1];
    return null;
  }

  function ratioSize(ratio) {
    switch (ratio) {
      case '16:9': return [1024, 576];
      case '9:16': return [576, 1024];
      case '4:3': return [1024, 768];
      case '3:4': return [768, 1024];
      default: return [1024, 1024];
    }
  }

  function styleName(id) {
    for (var i = 0; i < STYLE_LIST.length; i++) if (STYLE_LIST[i].id === id) return STYLE_LIST[i].name;
    return id;
  }

  // ---------- drawing helpers ----------

  function pick(arr, r) { return arr[Math.floor(r() * arr.length) % arr.length]; }

  function linearBg(ctx, w, h, stops, horizontal) {
    var g = horizontal ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function glow(ctx, x, y, r, color, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.55, rgba(color, alpha * 0.45));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  var noiseCanvas = null;
  function getNoise() {
    if (noiseCanvas) return noiseCanvas;
    noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = 160;
    noiseCanvas.height = 160;
    var nctx = noiseCanvas.getContext('2d');
    var img = nctx.createImageData(160, 160);
    var r = rng(1337);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.floor(r() * 255);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 26;
    }
    nctx.putImageData(img, 0, 0);
    return noiseCanvas;
  }

  function addGrain(ctx, w, h, strength) {
    var noise = getNoise();
    ctx.save();
    ctx.globalAlpha = strength == null ? 0.5 : strength;
    ctx.globalCompositeOperation = 'overlay';
    var pat = ctx.createPattern(noise, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function addVignette(ctx, w, h, strength) {
    var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,' + (strength == null ? 0.45 : strength) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function stars(ctx, w, h, r, count, maxY, alphaMax) {
    for (var i = 0; i < count; i++) {
      var x = r() * w, y = r() * (maxY || h), rad = Math.pow(r(), 3) * 1.9 + 0.3;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + r() * (alphaMax || 0.7)) + ')';
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- styles ----------

  function drawAurora(ctx, w, h, pal, r) {
    linearBg(ctx, w, h, [[0, pal[0]], [0.55, '#070a1c'], [1, pal[1]]]);
    stars(ctx, w, h, r, 140, h * 0.75, 0.5);
    // glow fields
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var g = 0; g < 4; g++) {
      glow(ctx, w * (0.1 + r() * 0.8), h * (0.15 + r() * 0.5), w * (0.3 + r() * 0.3), pick(pal.slice(2), r), 0.34);
    }
    // ribbons
    for (var i = 0; i < 7; i++) {
      var y0 = h * (0.12 + r() * 0.62);
      var amp = h * (0.07 + r() * 0.16);
      var col = pal[2 + (i % 3)];
      var lw = Math.max(6, w * (0.022 + r() * 0.06));
      var phase = r() * Math.PI * 2;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.lineCap = 'round';
      var drawRibbon = function () {
        ctx.beginPath();
        ctx.moveTo(-w * 0.1, y0);
        ctx.bezierCurveTo(w * 0.28, y0 + Math.sin(phase) * amp * 1.8, w * 0.42, y0 - Math.cos(phase) * amp * 2, w * 0.62, y0 + amp * 0.4);
        ctx.bezierCurveTo(w * 0.82, y0 + amp * 2.2, w * 0.95, y0 - amp, w * 1.1, y0 + amp * 0.2);
        ctx.stroke();
      };
      ctx.filter = 'blur(' + Math.round(w * (0.012 + r() * 0.018)) + 'px)';
      ctx.strokeStyle = rgba(col, 0.5 + r() * 0.3);
      ctx.lineWidth = lw;
      drawRibbon();
      ctx.filter = 'blur(' + Math.round(w * 0.003) + 'px)';
      ctx.strokeStyle = rgba(sumColors(col), 0.55 + r() * 0.3);
      ctx.lineWidth = lw * 0.28;
      drawRibbon();
      ctx.restore();
    }
    // crisp accent ribbons
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var k = 0; k < 3; k++) {
      var yy = h * (0.2 + r() * 0.5), aa = h * (0.05 + r() * 0.1);
      ctx.strokeStyle = rgba(pal[4], 0.34);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.bezierCurveTo(w * 0.3, yy - aa, w * 0.6, yy + aa, w, yy - aa * 0.4);
      ctx.stroke();
    }
    ctx.restore();
    addGrain(ctx, w, h, 0.5);
    addVignette(ctx, w, h, 0.5);
  }

  function drawNeon(ctx, w, h, pal, r) {
    var horizon = h * 0.63;
    var c1 = pal[2], c2 = pal[4], c3 = pal[3];
    linearBg(ctx, w, h, [[0, '#08021a'], [0.4, pal[1]], [0.63, pal[0]], [1, '#05010f']]);
    // sky glow
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, w * 0.5, horizon, w * 0.7, c1, 0.35);
    ctx.restore();
    stars(ctx, w, h, r, 110, horizon * 0.85, 0.6);

    var sunX = w * (0.42 + r() * 0.16);
    var sunY = horizon - h * 0.14;
    var sunR = Math.min(w, h) * 0.21;
    // sun glow
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, sunX, sunY, sunR * 2.1, c1, 0.5);
    ctx.restore();
    // sun body with stripes
    ctx.save();
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.clip();
    var sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sg.addColorStop(0, '#fff2b0');
    sg.addColorStop(0.45, c2);
    sg.addColorStop(0.75, c1);
    sg.addColorStop(1, pal[2]);
    ctx.fillStyle = sg;
    ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
    ctx.fillStyle = 'rgba(5,1,15,0.92)';
    for (var s = 0; s < 7; s++) {
      var sy = sunY + sunR * (0.08 + s * 0.145);
      var sh = sunR * (0.02 + s * 0.018);
      ctx.fillRect(sunX - sunR, sy, sunR * 2, sh);
    }
    ctx.restore();

    // mountains
    function ridge(baseY, amp, color, edge) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      var steps = 14;
      var ys = [];
      for (var i = 0; i <= steps; i++) {
        var px = (w / steps) * i;
        var py = baseY - Math.abs(Math.sin(i * 1.7 + r() * 2)) * amp - (i % 2 === 0 ? amp * 0.35 : 0);
        ys.push([px, py]);
      }
      ctx.lineTo(0, ys[0][1]);
      for (var j = 0; j < ys.length; j++) ctx.lineTo(ys[j][0], ys[j][1]);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      if (edge) {
        ctx.save();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = edge;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(ys[0][0], ys[0][1]);
        for (var k = 1; k < ys.length; k++) ctx.lineTo(ys[k][0], ys[k][1]);
        ctx.stroke();
        ctx.restore();
      }
    }
    ridge(horizon - h * 0.02, h * 0.11, 'rgba(20,8,48,0.96)', rgba(c2, 0.75));
    ridge(horizon + h * 0.005, h * 0.07, 'rgba(8,3,22,0.98)', rgba(c1, 0.7));

    // floor
    var fg = ctx.createLinearGradient(0, horizon, 0, h);
    fg.addColorStop(0, 'rgba(26,8,58,0.96)');
    fg.addColorStop(1, '#04010c');
    ctx.fillStyle = fg;
    ctx.fillRect(0, horizon, w, h - horizon);

    // perspective grid
    ctx.save();
    ctx.strokeStyle = rgba(c2, 0.75);
    ctx.lineWidth = 1.6;
    ctx.shadowColor = c2;
    ctx.shadowBlur = 10;
    // horizontal lines
    for (var i2 = 0; i2 < 15; i2++) {
      var t = i2 / 14;
      var y = horizon + (h - horizon) * Math.pow(t, 2.05) + 1;
      ctx.globalAlpha = 0.25 + t * 0.65;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // vertical converging lines
    ctx.strokeStyle = rgba(c1, 0.7);
    ctx.shadowColor = c1;
    var vx = w * 0.5;
    for (var v = -14; v <= 14; v++) {
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(vx + v * (w * 0.006), horizon);
      ctx.lineTo(vx + v * (w * 0.16), h);
      ctx.stroke();
    }
    ctx.restore();
    // horizon glow line
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    var hg = ctx.createLinearGradient(0, 0, w, 0);
    hg.addColorStop(0, 'rgba(0,0,0,0)');
    hg.addColorStop(0.5, rgba(c2, 0.9));
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, horizon - 2, w, 4);
    ctx.restore();
    addGrain(ctx, w, h, 0.42);
    addVignette(ctx, w, h, 0.5);
  }

  function drawCosmos(ctx, w, h, pal, r) {
    linearBg(ctx, w, h, [[0, '#03020a'], [0.5, pal[1]], [1, '#020108']]);
    // nebula
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var i = 0; i < 22; i++) {
      glow(ctx, w * (r()), h * (r()), w * (0.12 + r() * 0.35), pick([pal[2], pal[3], pal[4], '#4f7dff', '#ff5fa2'], r), 0.16 + r() * 0.18);
    }
    ctx.restore();
    stars(ctx, w, h, r, 420, h, 0.9);
    // bright stars
    for (var s = 0; s < 10; s++) {
      var x = r() * w, y = r() * h, rad = 1.4 + r() * 1.8;
      glow(ctx, x, y, rad * 9, '#dbe8ff', 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    // planet
    var px = w * (0.58 + r() * 0.12), py = h * (0.42 + r() * 0.1);
    var pr = Math.min(w, h) * (0.17 + r() * 0.05);
    // ring back
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.38);
    ctx.strokeStyle = rgba(pal[4], 0.55);
    ctx.lineWidth = pr * 0.07;
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.75, pr * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // planet body
    var pg = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.45, pr * 0.1, px, py, pr * 1.05);
    pg.addColorStop(0, pal[4]);
    pg.addColorStop(0.45, pal[3]);
    pg.addColorStop(0.8, pal[2]);
    pg.addColorStop(1, '#08051a');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    // bands
    ctx.save();
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.clip();
    for (var b = 0; b < 5; b++) {
      ctx.fillStyle = rgba(b % 2 ? '#0a0620' : '#ffffff', 0.07 + r() * 0.06);
      ctx.beginPath();
      ctx.ellipse(px, py - pr * 0.6 + b * pr * 0.3 + r() * pr * 0.08, pr * 1.2, pr * (0.06 + r() * 0.07), -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // ring front
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.38);
    ctx.strokeStyle = rgba(pal[4], 0.8);
    ctx.lineWidth = pr * 0.07;
    ctx.shadowColor = pal[4];
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.75, pr * 0.42, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
    // small moon
    var mx = w * (0.2 + r() * 0.15), my = h * (0.25 + r() * 0.2), mr = pr * 0.22;
    var mg = ctx.createRadialGradient(mx - mr * 0.4, my - mr * 0.4, 1, mx, my, mr);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(1, pal[2]);
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    addGrain(ctx, w, h, 0.4);
    addVignette(ctx, w, h, 0.55);
  }

  function drawWaves(ctx, w, h, pal, r) {
    linearBg(ctx, w, h, [[0, pal[0]], [0.45, pal[1]], [0.72, pal[2]], [1, '#050a18']]);
    // sun
    var sx = w * (0.35 + r() * 0.3), sy = h * 0.3, sr = Math.min(w, h) * 0.13;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, sx, sy, sr * 3.2, pal[4], 0.55);
    ctx.restore();
    var sg = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(1, pal[4]);
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();

    var layers = 7;
    for (var l = 0; l < layers; l++) {
      var t = l / (layers - 1);
      var baseY = h * (0.34 + t * 0.6);
      var amp = h * (0.035 + t * 0.05) * (0.6 + r() * 0.8);
      var phase = r() * Math.PI * 2;
      var freq = 1.2 + r() * 1.6;
      var colA = pal[4 - Math.min(4, Math.floor(t * 4))];
      var colB = pal[0];
      var grad = ctx.createLinearGradient(0, baseY - amp * 2, 0, baseY + h * 0.3);
      grad.addColorStop(0, rgba(colA, 0.85 - t * 0.3));
      grad.addColorStop(1, rgba(colB, 0.98));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w; x += w / 48) {
        var y = baseY + Math.sin((x / w) * Math.PI * 2 * freq + phase) * amp + Math.sin((x / w) * Math.PI * 6 + l) * amp * 0.3;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      // crest highlight
      ctx.save();
      ctx.strokeStyle = rgba(pal[4], 0.35 + (1 - t) * 0.3);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var x2 = 0; x2 <= w; x2 += w / 48) {
        var y2 = baseY + Math.sin((x2 / w) * Math.PI * 2 * freq + phase) * amp + Math.sin((x2 / w) * Math.PI * 6 + l) * amp * 0.3;
        if (x2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    }
    // sun reflection strokes
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var i = 0; i < 26; i++) {
      var yy = h * (0.46 + r() * 0.5);
      var ww = w * (0.03 + r() * 0.12) * (1 - Math.abs(yy / h - 0.5));
      var xx = sx + (r() - 0.5) * w * 0.3;
      ctx.fillStyle = rgba(pal[4], 0.15 + r() * 0.4);
      ctx.fillRect(xx - ww / 2, yy, Math.max(8, ww), 2 + r() * 3);
    }
    ctx.restore();
    addGrain(ctx, w, h, 0.45);
    addVignette(ctx, w, h, 0.45);
  }

  function drawSunset(ctx, w, h, pal, r) {
    var horizon = h * 0.64;
    linearBg(ctx, w, h, [[0, pal[0]], [0.3, pal[1]], [0.52, pal[2]], [0.64, pal[3]], [0.66, pal[1]], [1, '#06040f']]);
    // sun
    var sx = w * (0.4 + r() * 0.2), sy = horizon - h * 0.06, sr = Math.min(w, h) * 0.19;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, sx, sy, sr * 3.4, pal[3], 0.6);
    ctx.restore();
    var sg = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
    sg.addColorStop(0, '#fff7d6');
    sg.addColorStop(0.5, pal[4]);
    sg.addColorStop(1, pal[2]);
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();

    // clouds
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var c = 0; c < 7; c++) {
      var cx = r() * w, cy = h * (0.18 + r() * 0.34), cw = w * (0.14 + r() * 0.3), ch = h * (0.008 + r() * 0.02);
      ctx.filter = 'blur(12px)';
      ctx.fillStyle = rgba(c % 2 ? pal[3] : pal[4], 0.2 + r() * 0.2);
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // mountains (3 ridges)
    function ridge(baseY, maxAmp, color, snow) {
      var pts = [];
      var n = 9 + Math.floor(r() * 5);
      for (var i = 0; i <= n; i++) {
        var x = (w / n) * i + (r() - 0.5) * (w / n) * 0.5;
        var peak = Math.pow(Math.sin((i / n) * Math.PI), 0.5);
        var y = baseY - (0.25 + r() * 0.75) * maxAmp * peak - r() * maxAmp * 0.2;
        pts.push([x, y]);
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, horizon + 4);
      for (var j = 0; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
      ctx.lineTo(w, horizon + 4);
      ctx.closePath();
      ctx.fill();
      if (snow) {
        ctx.save();
        ctx.strokeStyle = rgba(pal[4], 0.3);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (var k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();
        ctx.restore();
      }
    }
    ridge(horizon, h * 0.2, 'rgba(52,26,80,0.55)', true);
    ridge(horizon + 2, h * 0.15, 'rgba(26,14,52,0.8)', true);
    ridge(horizon + 6, h * 0.1, 'rgba(9,6,24,0.96)', false);

    // water
    var wg = ctx.createLinearGradient(0, horizon, 0, h);
    wg.addColorStop(0, 'rgba(40,18,70,0.95)');
    wg.addColorStop(1, '#070512');
    ctx.fillStyle = wg;
    ctx.fillRect(0, horizon, w, h - horizon);
    // sun reflection
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    var rg = ctx.createLinearGradient(0, horizon, 0, h);
    rg.addColorStop(0, rgba(pal[4], 0.55));
    rg.addColorStop(0.6, rgba(pal[2], 0.22));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(sx - sr * 0.5, horizon);
    ctx.lineTo(sx + sr * 0.5, horizon);
    ctx.lineTo(sx + sr * 1.6, h);
    ctx.lineTo(sx - sr * 1.6, h);
    ctx.closePath();
    ctx.fill();
    // ripples
    for (var i2 = 0; i2 < 70; i2++) {
      var t = r();
      var yy = horizon + 4 + t * (h - horizon);
      var len = (0.02 + r() * 0.1) * w * (0.4 + t);
      var xx = sx + (r() - 0.5) * w * (0.12 + t * 0.5);
      ctx.fillStyle = rgba(pal[4], 0.1 + r() * 0.45 * (1 - t * 0.5));
      ctx.fillRect(xx - len / 2, yy, len, 1.4 + r() * 2.2);
    }
    ctx.restore();
    // birds
    ctx.strokeStyle = 'rgba(10,6,22,0.75)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (var b = 0; b < 6; b++) {
      var bx = w * (0.1 + r() * 0.7), by = h * (0.12 + r() * 0.25), bs = 5 + r() * 9;
      ctx.beginPath();
      ctx.moveTo(bx - bs, by);
      ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.6, bx, by);
      ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.6, bx + bs, by);
      ctx.stroke();
    }
    addGrain(ctx, w, h, 0.45);
    addVignette(ctx, w, h, 0.42);
  }

  function drawGeometry(ctx, w, h, pal, r) {
    var paper = '#f2eee4';
    var ink = '#121116';
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);
    // faint grid marks
    ctx.strokeStyle = 'rgba(18,17,22,0.08)';
    ctx.lineWidth = 1;
    var cols = 6, rows = 6;
    for (var i = 1; i < cols; i++) { ctx.beginPath(); ctx.moveTo(w / cols * i, 0); ctx.lineTo(w / cols * i, h); ctx.stroke(); }
    for (var j = 1; j < rows; j++) { ctx.beginPath(); ctx.moveTo(0, h / rows * j); ctx.lineTo(w, h / rows * j); ctx.stroke(); }

    var colors = [pal[2], pal[3], pal[4], ink, pal[1]].filter(function (c) { return c; });
    var defs = [
      function circle() { return { t: 'circle', x: r(), y: r(), s: 0.16 + r() * 0.2 }; },
      function rect() { return { t: 'rect', x: r(), y: r(), s: 0.12 + r() * 0.22, k: 0.5 + r() * 1.2 }; },
      function half() { return { t: 'half', x: r(), y: r(), s: 0.16 + r() * 0.2, a: Math.floor(r() * 4) * Math.PI / 2 }; },
      function ring() { return { t: 'ring', x: r(), y: r(), s: 0.12 + r() * 0.14 }; },
      function bar() { return { t: 'bar', x: r(), y: r(), s: 0.1 + r() * 0.2 }; },
      function tri() { return { t: 'tri', x: r(), y: r(), s: 0.14 + r() * 0.18, a: r() * Math.PI * 2 }; },
      function dots() { return { t: 'dots', x: r(), y: r(), s: 0.16 + r() * 0.14 }; },
      function arc() { return { t: 'arc', x: r(), y: r(), s: 0.16 + r() * 0.2, a: r() * Math.PI * 2 }; }
    ];
    var count = 6 + Math.floor(r() * 4);
    for (var k = 0; k < count; k++) {
      var shape = pick(defs, r)();
      shape.c = pick(colors, r);
      shape.c2 = pick(colors, r);
      shape.x = w * (0.12 + shape.x * 0.72);
      shape.y = h * (0.12 + shape.y * 0.72);
      var size = Math.min(w, h) * shape.s;
      ctx.save();
      if (shape.t === 'circle') {
        ctx.fillStyle = shape.c;
        ctx.beginPath(); ctx.arc(shape.x, shape.y, size, 0, Math.PI * 2); ctx.fill();
        if (r() > 0.45) {
          ctx.fillStyle = shape.c2;
          ctx.beginPath(); ctx.arc(shape.x, shape.y, size * (0.25 + r() * 0.3), 0, Math.PI * 2); ctx.fill();
        }
      } else if (shape.t === 'rect') {
        ctx.translate(shape.x, shape.y);
        ctx.rotate((r() - 0.5) * 0.9);
        ctx.fillStyle = shape.c;
        ctx.fillRect(-size / 2, -size * shape.k / 2, size, size * shape.k);
      } else if (shape.t === 'half') {
        ctx.translate(shape.x, shape.y);
        ctx.rotate(shape.a);
        ctx.fillStyle = shape.c;
        ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI, false); ctx.closePath(); ctx.fill();
      } else if (shape.t === 'ring') {
        ctx.strokeStyle = shape.c;
        ctx.lineWidth = Math.max(6, size * 0.22);
        ctx.beginPath(); ctx.arc(shape.x, shape.y, size, 0, Math.PI * 2); ctx.stroke();
      } else if (shape.t === 'bar') {
        ctx.translate(shape.x, shape.y);
        ctx.rotate((r() - 0.5) * 2.4);
        ctx.fillStyle = shape.c;
        ctx.fillRect(-size * 1.6, -size * 0.14, size * 3.2, size * 0.28);
      } else if (shape.t === 'tri') {
        ctx.translate(shape.x, shape.y);
        ctx.rotate(shape.a);
        ctx.fillStyle = shape.c;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.9, size * 0.7);
        ctx.lineTo(-size * 0.9, size * 0.7);
        ctx.closePath(); ctx.fill();
      } else if (shape.t === 'dots') {
        ctx.fillStyle = shape.c;
        var dn = 4, gap = size / 3.2;
        for (var dx = 0; dx < dn; dx++) for (var dy = 0; dy < dn; dy++) {
          if (r() > 0.25) { ctx.beginPath(); ctx.arc(shape.x + (dx - 1.5) * gap, shape.y + (dy - 1.5) * gap, gap * 0.22, 0, Math.PI * 2); ctx.fill(); }
        }
      } else if (shape.t === 'arc') {
        ctx.strokeStyle = shape.c;
        ctx.lineWidth = Math.max(5, size * 0.16);
        ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.arc(shape.x, shape.y, size, shape.a, shape.a + Math.PI * (0.4 + r() * 0.6)); ctx.stroke();
      }
      ctx.restore();
    }
    // crosses / marks
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    for (var m = 0; m < 4; m++) {
      var mx = m < 2 ? w * 0.04 : w * 0.96, my = m % 2 === 0 ? h * 0.04 : h * 0.96;
      ctx.beginPath(); ctx.moveTo(mx - 10, my); ctx.lineTo(mx + 10, my); ctx.moveTo(mx, my - 10); ctx.lineTo(mx, my + 10); ctx.stroke();
    }
    // thin frame
    ctx.strokeStyle = 'rgba(18,17,22,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.045, h * 0.045, w * 0.91, h * 0.91);
    addGrain(ctx, w, h, 0.55);
  }

  function drawAbstract(ctx, w, h, pal, r) {
    linearBg(ctx, w, h, [[0, pal[0]], [1, '#06040f']]);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var i = 0; i < 5; i++) {
      glow(ctx, w * r(), h * r(), w * (0.3 + r() * 0.3), pick([pal[2], pal[3], pal[4]], r), 0.4);
    }
    ctx.restore();
    // flow field
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    var particles = 300;
    var fx = 0.0035 + r() * 0.003, fy = 0.003 + r() * 0.003;
    var s1 = r() * 10, s2 = r() * 10;
    for (var p = 0; p < particles; p++) {
      var x = r() * w, y = r() * h;
      var color = pick([pal[2], pal[3], pal[4], '#ffffff'], r);
      ctx.strokeStyle = rgba(color, 0.1 + r() * 0.35);
      ctx.lineWidth = 0.8 + r() * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      var steps = 18 + Math.floor(r() * 34);
      for (var s = 0; s < steps; s++) {
        var ang = Math.sin(x * fx + s1) * Math.cos(y * fy + s2) * Math.PI * 1.6 + Math.sin((x + y) * 0.002 + s1) * 1.4;
        x += Math.cos(ang) * 7;
        y += Math.sin(ang) * 7;
        ctx.lineTo(x, y);
        if (x < -20 || y < -20 || x > w + 20 || y > h + 20) break;
      }
      ctx.stroke();
    }
    ctx.restore();
    // glass rings
    for (var c = 0; c < 3; c++) {
      var cx = w * (0.2 + r() * 0.6), cy = h * (0.2 + r() * 0.6), cr = Math.min(w, h) * (0.08 + r() * 0.14);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fill();
      ctx.restore();
    }
    addGrain(ctx, w, h, 0.5);
    addVignette(ctx, w, h, 0.5);
  }

  function drawMinimal(ctx, w, h, pal, r) {
    linearBg(ctx, w, h, [[0, '#0b0a1c'], [0.55, pal[1]], [1, '#070612']]);
    var cx = w * (0.46 + r() * 0.08);
    var archW = Math.min(w, h) * 0.44;
    var archH = h * 0.62;
    var baseY = h * 0.86;
    var topY = baseY - archH;
    // soft floor light
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, cx, baseY, w * 0.55, pal[3], 0.35);
    ctx.restore();

    function archPath(x, yTop, aw, ah) {
      ctx.beginPath();
      ctx.moveTo(x - aw / 2, yTop + ah);
      ctx.lineTo(x - aw / 2, yTop + aw / 2);
      ctx.arc(x, yTop + aw / 2, aw / 2, Math.PI, 0, false);
      ctx.lineTo(x + aw / 2, yTop + ah);
      ctx.closePath();
    }
    // outline echo
    ctx.save();
    ctx.strokeStyle = rgba(pal[4], 0.35);
    ctx.lineWidth = 2;
    archPath(cx + w * 0.045, topY - h * 0.035, archW, archH);
    ctx.stroke();
    ctx.restore();
    // main arch
    archPath(cx, topY, archW, archH);
    var ag = ctx.createLinearGradient(0, topY, 0, baseY);
    ag.addColorStop(0, pal[4]);
    ag.addColorStop(0.45, pal[3]);
    ag.addColorStop(1, pal[2]);
    ctx.fillStyle = ag;
    ctx.fill();
    // inner sun
    ctx.save();
    archPath(cx, topY, archW, archH);
    ctx.clip();
    var sunR = archW * 0.24;
    var sunY = topY + archH * 0.6;
    var sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(1, rgba(pal[4], 0.85));
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(cx, sunY, sunR, 0, Math.PI * 2); ctx.fill();
    // shadow on arch bottom
    var sh = ctx.createLinearGradient(0, baseY - archH * 0.35, 0, baseY);
    sh.addColorStop(0, 'rgba(5,4,14,0)');
    sh.addColorStop(1, 'rgba(5,4,14,0.55)');
    ctx.fillStyle = sh;
    ctx.fillRect(cx - archW, baseY - archH * 0.35, archW * 2, archH * 0.35);
    ctx.restore();
    // horizon line
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(w * 0.08, baseY + 2); ctx.lineTo(w * 0.92, baseY + 2); ctx.stroke();
    // floating dot
    var dx = cx + archW * (0.75 + r() * 0.3), dy = topY + archH * (0.1 + r() * 0.2), dr = Math.min(w, h) * 0.024;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, dx, dy, dr * 4, pal[4], 0.55);
    ctx.restore();
    ctx.fillStyle = '#fff4e0';
    ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
    addGrain(ctx, w, h, 0.42);
    addVignette(ctx, w, h, 0.5);
  }

  var DRAWERS = {
    aurora: drawAurora, neon: drawNeon, cosmos: drawCosmos, waves: drawWaves,
    sunset: drawSunset, geometry: drawGeometry, abstract: drawAbstract, minimal: drawMinimal
  };
  var AUTO_STYLES = ['aurora', 'abstract', 'waves', 'sunset', 'minimal', 'cosmos'];

  function generate(prompt, opts) {
    opts = opts || {};
    var text = String(prompt || '').trim() || 'абстрактная композиция';
    var parsed = parsePrompt(text);
    var seedBase = hash(text);
    var variation = opts.variation || 0;
    var seed = (seedBase + variation * 7919 + 17) >>> 0;
    var r = rng(seed);
    var style = opts.style && opts.style !== 'auto' ? opts.style : (parsed.explicitStyle || parsed.styleHint);
    if (!style || !DRAWERS[style]) {
      style = AUTO_STYLES[Math.floor(rng(seedBase)() * AUTO_STYLES.length)];
    }
    var pal = parsed.palette ? parsed.palette.slice() : PALETTES[pick(Object.keys(PALETTES), rng(seedBase + 3))].slice();
    if (!parsed.palette) {
      // pick a palette that suits the style
      var pref = {
        neon: ['neon', 'candy', 'violet'], cosmos: ['cosmos', 'violet', 'neon'],
        sunset: ['sunset', 'gold', 'fire'], waves: ['ocean', 'ice', 'emerald'],
        aurora: ['emerald', 'cosmos', 'violet'], geometry: ['candy', 'gold', 'ocean'],
        abstract: ['violet', 'neon', 'candy', 'emerald'], minimal: ['violet', 'gold', 'ice', 'sunset']
      }[style] || ['violet'];
      var key = pref[Math.floor(rng(seedBase + 5)() * pref.length)];
      pal = PALETTES[key].slice();
      parsed.paletteName = parsed.paletteName === 'авто' ? key : parsed.paletteName;
    }
    var size = opts.width && opts.height ? [opts.width, opts.height] : ratioSize(opts.ratio || '1:1');
    var w = size[0], h = size[1];
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    DRAWERS[style](ctx, w, h, pal, r);
    return {
      canvas: canvas,
      width: w,
      height: h,
      style: style,
      styleName: styleName(style),
      seed: seed,
      variation: variation,
      palette: pal,
      paletteName: parsed.paletteName === 'авто' ? 'авто' : parsed.paletteName,
      prompt: text
    };
  }

  window.LuminaArt = {
    generate: generate,
    parsePrompt: parsePrompt,
    hash: hash,
    styles: STYLE_LIST,
    styleName: styleName,
    ratioSize: ratioSize,
    palettes: PALETTES
  };
})();

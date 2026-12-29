import * as THREE from 'three';
import { SeededRandom } from './SeededRandom.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, { srgb = true, repeatX = 1, repeatY = 1, clamp = false, anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createGlassTowerSet(seed, palette, anisotropy) {
  const w = 256;
  const h = 512;
  const cMap = makeCanvas(w, h);
  const cEm = makeCanvas(w, h);
  const cRough = makeCanvas(w, h);
  const ctx = cMap.getContext('2d');
  const eCtx = cEm.getContext('2d');
  const rCtx = cRough.getContext('2d');
  const rng = new SeededRandom(seed);

  // Base mullion / frame
  ctx.fillStyle = palette.frame;
  ctx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#b4b4b4'; // frame is rougher
  rCtx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 16;
  const cw = w / cols;
  const rh = h / rows;

  for (let r = 0; r < rows; r++) {
    const floorLitBias = rng.range(0.18, 0.72);
    const floorIsMech = r === 7 || r === 15;
    if (floorIsMech) {
      // Louvered mechanical band
      ctx.fillStyle = palette.spandrel;
      ctx.fillRect(0, r * rh, w, rh);
      for (let ly = 4; ly < rh; ly += 5) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, r * rh + ly, w, 2);
      }
      rCtx.fillStyle = '#c8c8c8';
      rCtx.fillRect(0, r * rh, w, rh);
      continue;
    }

    // Spandrel horizontal band
    ctx.fillStyle = palette.spandrel;
    ctx.fillRect(0, r * rh, w, rh * 0.24);
    rCtx.fillStyle = '#999999';
    rCtx.fillRect(0, r * rh, w, rh * 0.24);

    for (let c = 0; c < cols; c++) {
      const gx = c * cw + 2;
      const gy = r * rh + rh * 0.24 + 1;
      const gw = cw - 4;
      const gh = rh * 0.72;

      const grad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
      const toneShift = rng.range(-10, 14);
      grad.addColorStop(0, palette.glassTop);
      grad.addColorStop(0.55, palette.glassMid);
      grad.addColorStop(1, palette.glassBot);
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, gw, gh);

      // Subtle interior curtain / shade hint
      if (rng.chance(0.45)) {
        ctx.fillStyle = `rgba(255,255,255,${0.04 + Math.max(0, toneShift) * 0.002})`;
        ctx.fillRect(gx, gy, gw, gh * rng.range(0.25, 0.6));
      }

      // Smooth reflective glass in roughness map
      const rVal = Math.floor(rng.range(18, 44));
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx, gy, gw, gh);

      // Nighttime lit office window
      if (rng.chance(floorLitBias)) {
        const warm = rng.chance(0.62);
        const lum = rng.range(0.55, 1.0);
        const color = warm
          ? `rgba(${Math.floor(255 * lum)},${Math.floor(218 * lum)},${Math.floor(155 * lum)},1)`
          : `rgba(${Math.floor(175 * lum)},${Math.floor(228 * lum)},${Math.floor(255 * lum)},1)`;
        eCtx.fillStyle = color;
        eCtx.fillRect(gx + 1, gy + 1, gw - 2, gh - 2);

        // Ceiling strip or desk shadow inside lit office
        eCtx.fillStyle = 'rgba(0,0,0,0.28)';
        eCtx.fillRect(gx + 1, gy + gh * 0.65, gw - 2, gh * 0.3);
      }
    }
  }

  return {
    map: finalizeTexture(cMap, { srgb: true, anisotropy }),
    emissiveMap: finalizeTexture(cEm, { srgb: true, anisotropy }),
    roughnessMap: finalizeTexture(cRough, { srgb: false, anisotropy })
  };
}

function createApartmentSet(seed, wallColor, trimColor, anisotropy) {
  const w = 256;
  const h = 256;
  const cMap = makeCanvas(w, h);
  const cEm = makeCanvas(w, h);
  const ctx = cMap.getContext('2d');
  const eCtx = cEm.getContext('2d');
  const rng = new SeededRandom(seed);

  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Subtle concrete panel lines & weathering
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < h; y += 32) {
    ctx.fillRect(0, y, w, 2);
  }
  for (let x = 0; x < w; x += 64) {
    ctx.fillRect(x, 0, 1, h);
  }
  for (let i = 0; i < 650; i++) {
    const px = rng.range(0, w);
    const py = rng.range(0, h);
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(px, py, 3, 3);
  }

  const cols = 4;
  const rows = 4;
  const cw = w / cols;
  const rh = h / rows;

  for (let r = 0; r < rows; r++) {
    // Slab ledge
    ctx.fillStyle = trimColor;
    ctx.fillRect(0, r * rh + rh - 10, w, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, r * rh + rh - 12, w, 2);

    for (let c = 0; c < cols; c++) {
      const wx = c * cw + 12;
      const wy = r * rh + 14;
      const ww = cw - 24;
      const wh = rh - 28;

      // Recessed window frame
      ctx.fillStyle = '#333b46';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      ctx.fillStyle = '#243547';
      ctx.fillRect(wx, wy, ww, wh);
      // Mullion
      ctx.fillStyle = '#4f5866';
      ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      // Slight sky sheen
      ctx.fillStyle = 'rgba(180,220,255,0.16)';
      ctx.fillRect(wx + 2, wy + 2, ww * 0.35, wh - 4);

      if (rng.chance(0.42)) {
        const warm = rng.chance(0.8);
        eCtx.fillStyle = warm ? '#ffc980' : '#a8dcff';
        eCtx.fillRect(wx + 1, wy + 1, ww * 0.45, wh - 2);
        if (rng.chance(0.6)) {
          eCtx.fillRect(wx + ww * 0.52, wy + 1, ww * 0.44, wh - 2);
        }
      }
    }
  }

  return {
    map: finalizeTexture(cMap, { srgb: true, anisotropy }),
    emissiveMap: finalizeTexture(cEm, { srgb: true, anisotropy })
  };
}

function createShophouseSet(seed, baseHex, woodHex, anisotropy) {
  const w = 256;
  const h = 256;
  const cMap = makeCanvas(w, h);
  const cEm = makeCanvas(w, h);
  const ctx = cMap.getContext('2d');
  const eCtx = cEm.getContext('2d');
  const rng = new SeededRandom(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Plaster speckles
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(60,40,20,0.04)' : 'rgba(255,248,230,0.04)';
    ctx.fillRect(rng.range(0, w), rng.range(0, h), 4, 2);
  }

  // Timber beams
  ctx.fillStyle = woodHex;
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, 124, w, 10);
  for (let x = 0; x < w; x += 64) {
    ctx.fillRect(x, 0, 8, h);
  }

  // Upper wooden lattice windows
  for (let c = 0; c < 4; c++) {
    const wx = c * 64 + 16;
    const wy = 34;
    ctx.fillStyle = '#2d1e17';
    ctx.fillRect(wx, wy, 36, 62);
    if (rng.chance(0.75)) {
      eCtx.fillStyle = rng.chance(0.7) ? '#ffb45c' : '#ff8c42';
      eCtx.fillRect(wx + 2, wy + 2, 32, 58);
      // Shoji lattice lines
      eCtx.fillStyle = '#2d1e17';
      eCtx.fillRect(wx + 17, wy, 2, 62);
      eCtx.fillRect(wx, wy + 20, 36, 2);
      eCtx.fillRect(wx, wy + 40, 36, 2);
    }
    ctx.strokeStyle = woodHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(wx, wy, 36, 62);
    ctx.fillRect(wx + 17, wy, 2, 62);
    ctx.fillRect(wx, wy + 20, 36, 2);
    ctx.fillRect(wx, wy + 40, 36, 2);
  }

  // Lower warm storefront windows
  ctx.fillStyle = '#241812';
  ctx.fillRect(14, 152, 228, 88);
  eCtx.fillStyle = '#ffbf70';
  eCtx.fillRect(18, 156, 220, 80);
  eCtx.fillStyle = '#241812';
  for (let x = 18; x < 238; x += 44) {
    eCtx.fillRect(x, 156, 4, 80);
  }
  ctx.fillStyle = 'rgba(255,215,150,0.42)';
  ctx.fillRect(18, 156, 220, 80);
  ctx.fillStyle = woodHex;
  for (let x = 18; x < 238; x += 44) {
    ctx.fillRect(x, 156, 4, 80);
  }

  return {
    map: finalizeTexture(cMap, { srgb: true, anisotropy }),
    emissiveMap: finalizeTexture(cEm, { srgb: true, anisotropy })
  };
}

function createAsphaltSet(anisotropy) {
  const size = 256;
  const cMap = makeCanvas(size, size);
  const cRough = makeCanvas(size, size);
  const ctx = cMap.getContext('2d');
  const rCtx = cRough.getContext('2d');
  const rng = new SeededRandom(99441);

  ctx.fillStyle = '#2a2e35';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#cfcfcf';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = rng.range(0, size);
    const y = rng.range(0, size);
    const v = Math.floor(rng.range(30, 62));
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle wheel wear bands
  ctx.fillStyle = 'rgba(18,20,24,0.28)';
  ctx.fillRect(46, 0, 34, size);
  ctx.fillRect(176, 0, 34, size);
  rCtx.fillStyle = 'rgba(130,130,130,0.35)';
  rCtx.fillRect(46, 0, 34, size);
  rCtx.fillRect(176, 0, 34, size);

  return {
    map: finalizeTexture(cMap, { srgb: true, repeatX: 2, repeatY: 2, anisotropy }),
    roughnessMap: finalizeTexture(cRough, { srgb: false, repeatX: 2, repeatY: 2, anisotropy })
  };
}

function createSidewalkTexture(anisotropy) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = new SeededRandom(44118);

  ctx.fillStyle = '#9aa1ab';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const shade = Math.floor(rng.range(-10, 10));
      ctx.fillStyle = `rgb(${154 + shade},${159 + shade},${166 + shade})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  // Subtle mortar joints
  ctx.strokeStyle = 'rgba(70,76,86,0.45)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
  }
  return finalizeTexture(c, { srgb: true, repeatX: 2, repeatY: 2, anisotropy });
}

function createTactileTexture(anisotropy) {
  const size = 64;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eab322';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#cf9608';
  for (let y = 8; y < size; y += 16) {
    for (let x = 8; x < size; x += 16) {
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(90,65,5,0.35)';
  ctx.strokeRect(1, 1, size - 2, size - 2);
  return finalizeTexture(c, { srgb: true, anisotropy });
}

function createWaterBumpTexture(anisotropy) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const h =
        Math.sin(u * 4 + Math.cos(v * 3) * 0.8) * 0.35 +
        Math.cos(v * 6 + u * 2) * 0.25 +
        Math.sin(u * 9 - v * 7) * 0.2 +
        Math.cos((u + v) * 5) * 0.2;
      const g = Math.floor((h * 0.5 + 0.5) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = g;
      data[idx + 1] = g;
      data[idx + 2] = g;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(c, { srgb: false, repeatX: 6, repeatY: 42, anisotropy });
}

function createConcreteTexture(anisotropy) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = new SeededRandom(77312);
  ctx.fillStyle = '#8b929b';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i++) {
    const shade = Math.floor(rng.range(116, 160));
    ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 6})`;
    ctx.fillRect(rng.range(0, size), rng.range(0, size), rng.range(2, 5), rng.range(2, 4));
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < size; y += 64) ctx.fillRect(0, y, size, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let x = 0; x < size; x += 64) ctx.fillRect(x, 0, 2, size);
  return finalizeTexture(c, { srgb: true, repeatX: 1, repeatY: 1, anisotropy });
}

function createAwningTexture(colorA, colorB, anisotropy) {
  const c = makeCanvas(128, 64);
  const ctx = c.getContext('2d');
  for (let x = 0; x < 128; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? colorA : colorB;
    ctx.fillRect(x, 0, 16, 64);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 56, 128, 8);
  return finalizeTexture(c, { srgb: true, anisotropy });
}

function createNeonSignTexture(text, subText, bg, fg, accent, vertical = false, anisotropy = 4) {
  const w = vertical ? 96 : 256;
  const h = vertical ? 288 : 96;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Outer glowing border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (vertical) {
    ctx.fillStyle = fg;
    ctx.font = '800 32px system-ui, "Noto Sans Thai", sans-serif';
    const chars = Array.from(text);
    const step = (h - 56) / Math.max(chars.length, 1);
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, w / 2, 34 + idx * step + step * 0.4);
    });
  } else {
    ctx.fillStyle = fg;
    ctx.font = '850 32px system-ui, "Noto Sans Thai", sans-serif';
    ctx.fillText(text, w / 2, subText ? h * 0.4 : h * 0.52);
    if (subText) {
      ctx.fillStyle = accent;
      ctx.font = '700 18px system-ui, "Noto Sans Thai", sans-serif';
      ctx.fillText(subText, w / 2, h * 0.72);
    }
  }
  return finalizeTexture(c, { srgb: true, clamp: true, anisotropy });
}

function createBillboardTexture(title, subtitle, c1, c2, accent, anisotropy) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Geometric skyline accent
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(410, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(28, 198, 220, 8);
  ctx.fillRect(360, 44, 118, 14);

  // Subtle scanlines for LED vibe
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 512, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px system-ui, "Noto Sans Thai", sans-serif';
  ctx.fillText(title, 28, 108);

  ctx.fillStyle = accent;
  ctx.font = '700 26px system-ui, "Noto Sans Thai", sans-serif';
  ctx.fillText(subtitle, 30, 168);

  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 248);

  return finalizeTexture(c, { srgb: true, clamp: true, anisotropy });
}

function createGlowSpriteTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.25, 'rgba(255,244,210,0.52)');
  g.addColorStop(0.55, 'rgba(255,220,170,0.16)');
  g.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(c, { srgb: true, clamp: true, anisotropy: 1 });
}

function createDrainGrateTexture(anisotropy) {
  const size = 64;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#111419';
  for (let y = 6; y < size - 6; y += 9) {
    ctx.fillRect(6, y, size - 12, 5);
  }
  ctx.strokeStyle = '#484f59';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  return finalizeTexture(c, { srgb: true, clamp: true, anisotropy });
}

export function createProceduralTextures(maxAnisotropy = 4) {
  const aniso = Math.min(4, Math.max(1, maxAnisotropy));

  const glassTowers = [
    createGlassTowerSet(101, {
      frame: '#263849',
      spandrel: '#1f3142',
      glassTop: '#6da5c9',
      glassMid: '#3a668a',
      glassBot: '#213d57'
    }, aniso),
    createGlassTowerSet(202, {
      frame: '#2a2f38',
      spandrel: '#363d49',
      glassTop: '#7ea2b8',
      glassMid: '#4c6578',
      glassBot: '#2e3f4e'
    }, aniso),
    createGlassTowerSet(303, {
      frame: '#3d332c',
      spandrel: '#4f4136',
      glassTop: '#b09a82',
      glassMid: '#6e5e4e',
      glassBot: '#3d352e'
    }, aniso)
  ];

  const apartments = [
    createApartmentSet(401, '#cfd4da', '#a8b0ba', aniso),
    createApartmentSet(402, '#dfd5c7', '#bbaea0', aniso),
    createApartmentSet(403, '#bdc8d2', '#94a2af', aniso),
    createApartmentSet(404, '#d3c2b8', '#ad9a8f', aniso)
  ];

  const shophouses = [
    createShophouseSet(501, '#e8dbc4', '#5b3a24', aniso),
    createShophouseSet(502, '#d8c5b4', '#4d3326', aniso),
    createShophouseSet(503, '#c7d1cc', '#3b2e26', aniso)
  ];

  const neonVertical = [
    createNeonSignTexture('ラーメン', '', '#1b0714', '#ffe5f4', '#ff3b9a', true, aniso),
    createNeonSignTexture('NOVA', '', '#071b24', '#c9fffb', '#2ff2df', true, aniso),
    createNeonSignTexture('커피숍', '', '#1d1206', '#ffefcf', '#ffa733', true, aniso),
    createNeonSignTexture('ตลาด', '', '#240808', '#ffe4b8', '#ff4d4d', true, aniso),
    createNeonSignTexture('GAME', '', '#0d0928', '#e6d8ff', '#a259ff', true, aniso)
  ];

  const neonHorizontal = [
    createNeonSignTexture('NOVA RAMEN', 'OPEN 24H', '#1d0815', '#ffffff', '#ff4298', false, aniso),
    createNeonSignTexture('SKY CAFE', 'COFFEE & BAKERY', '#091f24', '#e8fffc', '#3be8d8', false, aniso),
    createNeonSignTexture('SEOUL MART', 'FRESH DAILY', '#0b1830', '#ffffff', '#4ba3ff', false, aniso),
    createNeonSignTexture('NIGHT MARKET', 'STREET FOOD', '#261108', '#fff0d1', '#ffb653', false, aniso),
    createNeonSignTexture('ARCADE 24H', 'FUN ZONE', '#160a2c', '#f3e8ff', '#bc6bff', false, aniso),
    createNeonSignTexture('METRO MART', 'CITY EXPRESS', '#072219', '#e3fff4', '#39e58c', false, aniso)
  ];

  const billboards = [
    createBillboardTexture('NOVA CITY', 'TOMORROW LIVES HERE · 2026', '#0a1f45', '#136079', '#3be8d8', aniso),
    createBillboardTexture('SKYLINE', 'METRO EXPRESS NORTH–SOUTH', '#2c0b3a', '#8c1d5a', '#ffb653', aniso),
    createBillboardTexture('NIGHT BREEZE', 'RIVERSIDE PROMENADE', '#082924', '#164d75', '#ff6fa5', aniso)
  ];

  const awnings = [
    createAwningTexture('#c93d35', '#f5ede0', aniso),
    createAwningTexture('#246a9c', '#eff4f7', aniso),
    createAwningTexture('#2c7a5b', '#f2ece1', aniso),
    createAwningTexture('#d98624', '#f7f1e3', aniso)
  ];

  return {
    glassTowers,
    apartments,
    shophouses,
    asphalt: createAsphaltSet(aniso),
    sidewalk: createSidewalkTexture(aniso),
    tactile: createTactileTexture(aniso),
    waterBump: createWaterBumpTexture(aniso),
    concrete: createConcreteTexture(aniso),
    neonVertical,
    neonHorizontal,
    billboards,
    awnings,
    glowSprite: createGlowSpriteTexture(),
    drainGrate: createDrainGrateTexture(aniso)
  };
}

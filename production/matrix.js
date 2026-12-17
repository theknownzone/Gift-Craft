var NeoMatrix = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../src/lib/crato.ts
  var crato_exports = {};
  __export(crato_exports, {
    CRATO_H: () => CRATO_H,
    CRATO_W: () => CRATO_W,
    cratoFrame: () => cratoFrame,
    cratoLabel: () => cratoLabel,
    cratoTone: () => cratoTone,
    litDots: () => litDots
  });
  var CRATO_W = 48;
  var CRATO_H = 24;
  var LIT = 255;
  var SOFT = 170;
  var EYE_L = 16;
  var EYE_R = 32;
  var EYE_Y = 11;
  var MOUTH_Y = 18;
  function put(buf, x, y, value = LIT) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= CRATO_W || py >= CRATO_H) return;
    const index = py * CRATO_W + px;
    if (value > buf[index]) buf[index] = value;
  }
  function cut(buf, x, y) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= CRATO_W || py >= CRATO_H) return;
    buf[py * CRATO_W + px] = 0;
  }
  function disc(buf, cx, cy, rx, ry, value = LIT) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        const nx = (x - cx) / Math.max(0.5, rx);
        const ny = (y - cy) / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1.04) put(buf, x, y, value);
      }
    }
  }
  function hole(buf, cx, cy, rx, ry) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        const nx = (x - cx) / Math.max(0.5, rx);
        const ny = (y - cy) / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1.04) cut(buf, x, y);
      }
    }
  }
  function line(buf, x0, y0, x1, y1, value = LIT) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let step = 0; step <= steps; step += 1) {
      const t = steps === 0 ? 0 : step / steps;
      put(buf, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, value);
    }
  }
  function heart(buf, cx, cy, value = LIT) {
    const rows = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
    const left = Math.round(cx - 3);
    const top = Math.round(cy - 3);
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) {
        if (row[x] === "1") put(buf, left + x, top + y, value);
      }
    });
  }
  var GLYPH = {
    "0": ["111", "101", "101", "101", "111"],
    "1": ["010", "110", "010", "010", "111"],
    "2": ["111", "001", "111", "100", "111"],
    "3": ["111", "001", "111", "001", "111"],
    "4": ["101", "101", "111", "001", "001"],
    "5": ["111", "100", "111", "001", "111"],
    "6": ["111", "100", "111", "101", "111"],
    "7": ["111", "001", "010", "010", "010"],
    "8": ["111", "101", "111", "101", "111"],
    "9": ["111", "101", "111", "001", "111"],
    "?": ["111", "001", "011", "000", "010"],
    "!": ["010", "010", "010", "000", "010"],
    "+": ["000", "010", "111", "010", "000"],
    z: ["111", "001", "010", "100", "111"]
  };
  function glyph(buf, char, x, y, value = LIT) {
    const rows = GLYPH[char];
    if (!rows) return;
    rows.forEach((row, rowIndex) => {
      for (let col = 0; col < row.length; col += 1) {
        if (row[col] === "1") put(buf, x + col, y + rowIndex, value);
      }
    });
  }
  function drawEye(buf, cx, cy, kind, pose, shut) {
    if (shut) {
      for (let x = -3; x <= 3; x += 1) {
        const lift = 1 - x * x / 12;
        put(buf, cx + x, cy - lift, SOFT);
        if (Math.abs(x) < 2) put(buf, cx + x, cy + 1, SOFT);
      }
      line(buf, cx - 3, cy - 1, cx - 4, cy + 1, 110);
      line(buf, cx + 3, cy - 1, cx + 4, cy + 1, 110);
      return;
    }
    const px = cx + Math.round(pose.gaze * 1.7);
    const py = cy + Math.round(pose.gazeY * 1.2);
    switch (kind) {
      case "round":
        disc(buf, cx, cy, 3.4, 2.8);
        hole(buf, px, py, 1.5, 1.5);
        break;
      case "wide":
        disc(buf, cx, cy, 4, 3.4);
        hole(buf, px, py, 1.7, 1.7);
        break;
      case "narrow":
        disc(buf, cx, cy, 3.7, 1.2);
        hole(buf, cx + Math.round(pose.gaze * 1.2), cy, 1.1, 1);
        break;
      case "happy":
        for (let x = -3; x <= 3; x += 1) {
          const lift = 2 * (1 - x * x / 12);
          put(buf, cx + x, cy + 1 - lift);
          put(buf, cx + x, cy + 2 - lift);
        }
        break;
      case "cross":
        line(buf, cx - 3, cy - 2, cx + 3, cy + 2);
        line(buf, cx - 3, cy + 2, cx + 3, cy - 2);
        break;
      case "heart":
        heart(buf, cx, cy, LIT);
        break;
      case "sleepy":
        for (let x = -3; x <= 3; x += 1) {
          const drop = 1 - x * x / 12;
          put(buf, cx + x, cy + drop, SOFT);
        }
        break;
      case "droop":
        disc(buf, cx, cy, 3.3, 2.7);
        hole(buf, px, py + 1, 1.4, 1.4);
        for (let x = -4; x <= 4; x += 1) cut(buf, cx + x, cy - 2);
        break;
      case "squint":
        disc(buf, cx, cy, 3.6, 1.9);
        hole(buf, px, cy, 1.2, 1);
        break;
      default:
        break;
    }
  }
  function drawBrow(buf, cx, kind, mirror) {
    const flip = mirror ? -1 : 1;
    switch (kind) {
      case "flat":
        line(buf, cx - 2, 6, cx + 2, 6, SOFT);
        break;
      case "up":
        line(buf, cx - 3, 5, cx + 2, 5, SOFT);
        break;
      case "raised":
        if (!mirror) line(buf, cx - 3, 4, cx + 2, 5, SOFT);
        else line(buf, cx - 2, 6, cx + 3, 6, SOFT);
        break;
      case "worried":
        line(buf, cx - 3 * flip, 7, cx + 2 * flip, 5, SOFT);
        break;
      case "focus":
        line(buf, cx - 3 * flip, 4, cx + 2 * flip, 7, SOFT);
        break;
      default:
        break;
    }
  }
  function drawMouth(buf, kind) {
    const cx = 24;
    switch (kind) {
      case "smile":
        for (let x = -4; x <= 4; x += 1) put(buf, cx + x, MOUTH_Y - Math.round(1.4 * (1 - Math.abs(x) / 5)));
        break;
      case "grin":
        for (let x = -5; x <= 5; x += 1) {
          const depth = Math.round(1.9 * (1 - Math.abs(x) / 6));
          put(buf, cx + x, MOUTH_Y - depth);
          put(buf, cx + x, MOUTH_Y - depth + 1);
        }
        for (let y = MOUTH_Y - 1; y <= MOUTH_Y; y += 1) {
          for (let x = -3; x <= 3; x += 1) put(buf, cx + x, y, SOFT);
        }
        break;
      case "o":
        disc(buf, cx, MOUTH_Y - 1, 1.8, 1.5);
        hole(buf, cx, MOUTH_Y - 1, 0.9, 0.7);
        break;
      case "flat":
        line(buf, cx - 3, MOUTH_Y, cx + 3, MOUTH_Y, SOFT);
        break;
      case "frown":
        for (let x = -4; x <= 4; x += 1) put(buf, cx + x, MOUTH_Y + Math.round(1.4 * (1 - Math.abs(x) / 5)));
        break;
      case "wavy":
        for (let x = -4; x <= 4; x += 1) put(buf, cx + x, MOUTH_Y + (x % 2 === 0 ? 0 : 1));
        break;
      case "smirk":
        for (let x = -2; x <= 4; x += 1) put(buf, cx + x, MOUTH_Y - Math.round((x + 2) / 4));
        break;
      case "sleep":
        disc(buf, cx, MOUTH_Y - 1, 1.4, 1.4);
        break;
      default:
        break;
    }
  }
  function drawExtra(buf, kind, time, count) {
    const t = time / 1e3;
    switch (kind) {
      case "zzz": {
        const drift = Math.round(t * 4 % 5);
        glyph(buf, "z", 40 - drift, 8 - Math.round(drift * 0.7), 210);
        glyph(buf, "z", 43 - Math.round(drift * 0.5), 4 - Math.round(drift * 0.5), 150);
        glyph(buf, "z", 44, 1, 90);
        break;
      }
      case "heart": {
        const pulse = 0.72 + 0.28 * Math.sin(t * 3.4);
        heart(buf, 41, 6, Math.round(LIT * pulse));
        break;
      }
      case "question":
        glyph(buf, "?", 41, 3, SOFT);
        break;
      case "exclaim":
        glyph(buf, "!", 41, 3, LIT);
        break;
      case "sweat":
        disc(buf, 40, 5, 1.2, 1.8, SOFT);
        put(buf, 40, 3, LIT);
        break;
      case "sparkle": {
        const twinkle = (Math.sin(t * 6) + 1) / 2;
        glyph(buf, "+", 6, 3, Math.round(140 + 100 * twinkle));
        glyph(buf, "+", 40, 4, Math.round(120 + 120 * (1 - twinkle)));
        put(buf, 28, 3, Math.round(90 + 90 * twinkle));
        put(buf, 21, 4, SOFT);
        break;
      }
      case "scan": {
        const row = 2 + Math.round(t * 9 % 1 * 17);
        for (let x = 3; x <= 44; x += 1) put(buf, x, row, 190);
        for (let x = 5; x <= 42; x += 1) {
          put(buf, x, row - 1, 70);
          put(buf, x, row + 1, 70);
        }
        break;
      }
      case "confetti": {
        const spots = [7, 12, 19, 27, 36, 41, 44];
        spots.forEach((x, index) => {
          const y = 2 + Math.round((Math.sin(t * 2 + index * 1.7) + 1) / 2 * 4);
          put(buf, x, y, index % 2 === 0 ? LIT : SOFT);
        });
        break;
      }
      default:
        break;
    }
    if (count && count > 0) {
      const text = String(Math.min(99, Math.round(count)));
      const x = 47 - text.length * 4;
      text.split("").forEach((char, index) => glyph(buf, char, x + index * 4, 19, SOFT));
    }
  }
  function poseFor(expression, opts) {
    const time = opts.time ?? 0;
    const gaze = opts.gaze ?? 0;
    const pose = {
      eye: "round",
      brow: "flat",
      mouth: "smile",
      extra: "none",
      gaze,
      gazeY: opts.gazeY ?? 0,
      open: 1,
      intensity: 1,
      count: opts.count
    };
    switch (expression) {
      case "sleeping":
        return { ...pose, eye: "sleepy", mouth: "sleep", extra: "zzz", intensity: 0.62 };
      case "idle":
        return pose;
      case "curious":
        return { ...pose, eye: "wide", brow: "raised", mouth: "o", gaze: opts.gaze ?? 0.55, gazeY: -0.2 };
      case "scanning":
        return {
          ...pose,
          eye: "narrow",
          brow: "focus",
          mouth: "flat",
          extra: "scan",
          gaze: Math.sin(time / 420) * 0.9
        };
      case "excited":
        return { ...pose, eye: "wide", brow: "up", mouth: "grin", extra: "sparkle" };
      case "saved":
        return { ...pose, eye: "happy", brow: "up", mouth: "smile", extra: "sparkle" };
      case "duplicate":
        return { ...pose, eye: "round", brow: "raised", mouth: "wavy", extra: "exclaim", gaze: 0.6 };
      case "expiring":
        return { ...pose, eye: "droop", brow: "worried", mouth: "wavy", extra: "sweat", gazeY: 0.4 };
      case "celebrate":
        return { ...pose, eye: "happy", brow: "up", mouth: "grin", extra: "confetti" };
      case "empty":
        return { ...pose, eye: "droop", brow: "worried", mouth: "frown", intensity: 0.78 };
      case "failed":
        return { ...pose, eye: "cross", brow: "worried", mouth: "frown", extra: "exclaim", intensity: 0.9 };
      case "love":
        return { ...pose, eye: "heart", brow: "up", mouth: "smile", extra: "heart" };
      case "question":
        return { ...pose, eye: "round", eyeR: "squint", brow: "raised", mouth: "flat", extra: "question" };
      case "wink":
        return { ...pose, eye: "happy", eyeR: "round", brow: "raised", mouth: "smirk", gaze: 0.4 };
      default:
        return pose;
    }
  }
  function cratoFrame(expression, opts = {}) {
    const buf = new Uint8Array(CRATO_W * CRATO_H);
    const pose = poseFor(expression, opts);
    const blink = opts.blink ?? 0;
    const shut = blink > 0.55 && pose.eye !== "cross" && pose.eye !== "heart";
    const dim = pose.intensity;
    drawBrow(buf, EYE_L, pose.brow, false);
    drawBrow(buf, EYE_R, pose.brow, pose.brow === "raised" ? true : false);
    drawEye(buf, EYE_L, EYE_Y, pose.eye, pose, shut);
    drawEye(buf, EYE_R, EYE_Y, pose.eyeR ?? pose.eye, pose, shut);
    drawMouth(buf, pose.mouth);
    drawExtra(buf, pose.extra, opts.time ?? 0, pose.count);
    if (dim < 1) {
      for (let index = 0; index < buf.length; index += 1) buf[index] = Math.round(buf[index] * dim);
    }
    return buf;
  }
  var TONES = {
    sleeping: "brand",
    idle: "good",
    curious: "scan",
    scanning: "scan",
    excited: "celebrate",
    saved: "good",
    duplicate: "warn",
    expiring: "warn",
    celebrate: "celebrate",
    empty: "warn",
    failed: "bad",
    love: "brand",
    question: "scan",
    wink: "brand"
  };
  function cratoTone(expression) {
    return TONES[expression];
  }
  var LABELS = {
    sleeping: "Neo is asleep",
    idle: "Neo is content",
    curious: "Neo is curious",
    scanning: "Neo is scanning",
    excited: "Neo found vouchers",
    saved: "Neo saved your vouchers",
    duplicate: "Neo spotted a duplicate",
    expiring: "Neo is worried about an expiry",
    celebrate: "Neo is celebrating",
    empty: "Neo is waiting for a first voucher",
    failed: "Neo could not read that",
    love: "Neo likes that",
    question: "Neo is not sure about a field",
    wink: "Neo winked"
  };
  function cratoLabel(expression) {
    return LABELS[expression];
  }
  function litDots(frame) {
    let lit = 0;
    for (let index = 0; index < frame.length; index += 1) if (frame[index] > 0) lit += 1;
    return lit;
  }
  return __toCommonJS(crato_exports);
})();

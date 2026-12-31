// The camera side of Scan a barcode (2.161.0). Safari has no barcode reader of its own, so pictures go to vendor/barcode.js,
// loaded only when a scan starts. Nothing leaves the device here. The camera is on only while the sheet is open and in view,
// and stops by itself after a minute (battery).
import { normalizeBarcode, makeReadGate, steady } from "./barcode.js";

const EVERY_MS = 130, MAX_ON_MS = 60000, NO_PICTURE_MS = 5000;
const loadDecoder = () => import("../vendor/barcode.js");

function toGray(canvas, source, sw, sh, longSide) {
  const k = Math.min(1, longSide / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k));
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data, gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = (px[j] * 77 + px[j + 1] * 150 + px[j + 2] * 29) >> 8;
  return { gray, w, h };
}
// A quarter turn, for a pack held sideways.
function turned({ gray, w, h }) {
  const out = new Uint8ClampedArray(gray.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[x * h + (h - 1 - y)] = gray[y * w + x];
  return { gray: out, w: h, h: w };
}

/** Reads barcodes from the back camera into onCode (once). onStop(reason): "denied" | "none" | "failed" | "no-picture" | "idle". Returns stop(). */
export function startScan(video, { onCode, onStop }) {
  let stream = null, timer = null, done = false;
  const stop = () => {
    done = true; clearTimeout(timer);
    document.removeEventListener("visibilitychange", onHide);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; video.srcObject = null;
  };
  const end = reason => { if (!done) { stop(); onStop(reason); } };
  const onHide = () => { if (document.hidden) end("idle"); };
  document.addEventListener("visibilitychange", onHide);
  (async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return end("none");
    let decodeGray;
    try {
      const [mod, s] = await Promise.all([loadDecoder(), navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } })
        .then(got => { stream = got; return got; })]);
      if (done) { s.getTracks().forEach(t => t.stop()); return; }   // closed while iOS was asking
      decodeGray = mod.decodeGray;
      video.srcObject = s;
      await video.play();
    } catch (e) { return end(e && e.name === "NotAllowedError" ? "denied" : e && e.name === "NotFoundError" ? "none" : "failed"); }
    const canvas = document.createElement("canvas"), gate = makeReadGate(), t0 = Date.now();
    let n = 0, seen = false;
    const tick = () => {
      if (done) return;
      if (!video.isConnected) return stop();   // the sheet went away some other way
      const now = Date.now();
      if (now - t0 > MAX_ON_MS) return end("idle");
      if (video.videoWidth && video.readyState >= 2) {
        seen = true;
        const pic = toGray(canvas, video, video.videoWidth, video.videoHeight, 1000);
        // Pictures take turns: upright or sideways, as it is or with the grain smoothed, a quick look or a careful one.
        let p = n & 1 ? turned(pic) : pic;
        if (n & 2) p = steady(p);
        const code = gate(normalizeBarcode(decodeGray(p.gray, p.w, p.h, !!(n & 4))), now);
        n++;
        if (code) { stop(); onCode(code); return; }
      } else if (!seen && now - t0 > NO_PICTURE_MS) return end("no-picture");
      timer = setTimeout(tick, EVERY_MS);
    };
    tick();
  })();
  return stop;
}

/** The barcode in a photo, or null. */
export async function readPhoto(file) {
  const { decodeGray } = await loadDecoder();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    for (const size of [1000, 1800, 600]) {
      const pic = toGray(canvas, img, img.naturalWidth, img.naturalHeight, size);
      for (const p of [pic, turned(pic)].flatMap(x => [x, steady(x)])) { const code = normalizeBarcode(decodeGray(p.gray, p.w, p.h, true)); if (code) return code; }
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}

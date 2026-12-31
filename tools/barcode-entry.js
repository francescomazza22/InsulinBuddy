// Source of vendor/barcode.js. To rebuild, in a folder outside the repo: npm i @zxing/library@0.23.0 esbuild, copy this file there, then
// npx esbuild barcode-entry.js --bundle --minify --format=esm --target=safari15 --legal-comments=none --outfile=out.js
// The barcode reader's decoder: EAN-13, EAN-8 and UPC-A only, from @zxing/library (Apache-2.0).
import BinaryBitmap from "@zxing/library/esm/core/BinaryBitmap.js";
import RGBLuminanceSource from "@zxing/library/esm/core/RGBLuminanceSource.js";
import HybridBinarizer from "@zxing/library/esm/core/common/HybridBinarizer.js";
import GlobalHistogramBinarizer from "@zxing/library/esm/core/common/GlobalHistogramBinarizer.js";
import EAN13Reader from "@zxing/library/esm/core/oned/EAN13Reader.js";
import EAN8Reader from "@zxing/library/esm/core/oned/EAN8Reader.js";
import DecodeHintType from "@zxing/library/esm/core/DecodeHintType.js";
const readers = [new EAN13Reader(), new EAN8Reader()];
/** gray: Uint8ClampedArray (one byte a pixel), w, h. The digits as read, or null. UPC-A comes back as its EAN-13 (leading 0). */
export function decodeGray(gray, w, h, hard = false) {
  const hints = hard ? new Map([[DecodeHintType.TRY_HARDER, true]]) : null;
  for (const Bin of hard ? [HybridBinarizer, GlobalHistogramBinarizer] : [GlobalHistogramBinarizer]) for (const r of readers) {
    try { return r.decode(new BinaryBitmap(new Bin(new RGBLuminanceSource(gray, w, h))), hints).getText(); } catch (e) { /* nothing readable in this picture */ }
  }
  return null;
}

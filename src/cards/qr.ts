import qrcode from 'qrcode-generator';

/** A real, scannable QR code as an SVG path drawn in a size × size box. */
export function qrPath(text: string, x: number, y: number, size: number, color: string) {
  // level Q (25% recovery): the Wasla mark in the middle hides some modules, and printed cards get scuffed
  const qr = qrcode(0, 'Q');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
  const s = size / n;
  return `<path transform="translate(${x} ${y}) scale(${s})" fill="${color}" shape-rendering="crispEdges" d="${d}"/>`;
}

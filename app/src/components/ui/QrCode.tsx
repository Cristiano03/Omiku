import qrcode from "qrcode-generator";
import styles from "./QrCode.module.css";

/** The dark squares of a QR code as one SVG path (unit squares), plus its size. */
export function qrPath(text: string) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { d, size: n };
}

/** QR Code: dark modules on a light tile with the standard quiet zone. */
export function QrCode({ value, label }: { value: string; label: string }) {
  const { d, size } = qrPath(value);
  const q = 4; // quiet zone, in modules
  return (
    <svg className={styles.qr} viewBox={`${-q} ${-q} ${size + 2 * q} ${size + 2 * q}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x={-q} y={-q} width={size + 2 * q} height={size + 2 * q} className={styles.light} />
      <path d={d} className={styles.dark} />
    </svg>
  );
}

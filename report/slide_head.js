const pptxgen = require("pptxgenjs");
const FIG = (f) => require("path").join(__dirname, "..", "figures", f);
const NAVY = "12263F", TEAL = "0F7C80", AMBER = "F2A93B", MINT = "DCEFEF", LINE = "D9E2E8", INK = "1F2D3D",
  BG = "F4F7F9", MUTE = "8796A5", SOFT = "6FBFC1", GLYPH = "2E9A9D", WHITE = "FFFFFF", RED = "C0392B";
const SERIF = "Cambria", SANS = "Calibri", MONO = "Consolas";
const FOOT = "NEAREST NEIGHBOR GREEDY vs HELD–KARP DP  ·  LỘ TRÌNH THAM QUAN ĐÀ LẠT  ·  NHÓM 5 · CTK34";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "Nearest Neighbor Greedy và Held–Karp DP – Lộ trình tham quan Đà Lạt";
pres.author = "Nhóm 5 – CTK34";

pres.defineSlideMaster({ title: "CONTENT", background: { color: BG },
  objects: [{ text: { text: FOOT, options: { x: 0.6, y: 7.0, w: 9.0, h: 0.3, fontFace: SANS, fontSize: 10, color: MUTE, charSpacing: 1, margin: 0, valign: "middle" } } }],
  slideNumber: { x: 12.23, y: 7.0, w: 0.5, h: 0.3, fontFace: SANS, fontSize: 10, color: TEAL, bold: true, align: "right" } });
pres.defineSlideMaster({ title: "DARK", background: { color: NAVY } });

const shadow = () => ({ type: "outer", color: NAVY, opacity: 0.12, blur: 10, offset: 2, angle: 90 });
const T = (s, text, o) => s.addText(text, { margin: 0, fontFace: SANS, color: INK, valign: "top", ...o });
const card = (s, x, y, w, h, name, fill = WHITE) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08,
  fill: { color: fill }, line: { color: fill === WHITE ? LINE : fill, width: 0.75 }, shadow: fill === WHITE ? shadow() : undefined, objectName: name });
const mint = (s, x, y, w, h, name) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.07, fill: { color: MINT }, line: { color: MINT }, objectName: name });
const badge = (s, x, y, d, n, amber, name, fs) => {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: amber ? AMBER : TEAL }, line: { color: amber ? AMBER : TEAL }, objectName: name + "c" });
  T(s, String(n), { x, y, w: d, h: d, fontFace: SERIF, fontSize: fs || (d > 0.9 ? 30 : 20), bold: true, color: amber ? NAVY : WHITE, align: "center", valign: "middle", objectName: name + "t" });
};
const R = (t, o = {}) => ({ text: t, options: o });
const B = (t, c = TEAL) => ({ text: t, options: { bold: true, color: c } });

function content(kicker, title) {
  const s = pres.addSlide({ masterName: "CONTENT" });
  s.addShape(pres.shapes.OVAL, { x: 12.05, y: -0.95, w: 2.2, h: 2.2, fill: { color: TEAL }, line: { color: TEAL }, objectName: "!!orb" });
  s.addShape(pres.shapes.OVAL, { x: 11.55, y: 0.95, w: 0.62, h: 0.62, fill: { type: "none" }, line: { color: AMBER, width: 2.5 }, objectName: "!!ring" });
  s.addShape(pres.shapes.OVAL, { x: 11.40, y: 0.50, w: 0.20, h: 0.20, fill: { color: NAVY }, line: { color: NAVY }, objectName: "!!dot" });
  T(s, kicker, { x: 0.6, y: 0.42, w: 10.6, h: 0.3, fontSize: 12, bold: true, color: TEAL, charSpacing: 2, objectName: "!!kicker" });
  T(s, title, { x: 0.6, y: 0.74, w: 10.7, h: 0.66, fontFace: SERIF, fontSize: 28, bold: true, color: NAVY, objectName: "!!title" });
  return s;
}
// bảng theo bảng màu mẫu
function table(s, head, rows, o, emph = {}) {
  const fs = o.fontSize || 13;
  const H = head.map((h) => ({ text: h, options: { bold: true, color: WHITE, fill: { color: NAVY }, fontFace: SANS, fontSize: fs, align: "center", valign: "middle" } }));
  const Rw = rows.map((r, i) => r.map((c, j) => ({ text: c, options: { fontFace: SANS, fontSize: fs, valign: "middle", align: j ? "center" : "left",
    color: emph[j] || INK, bold: !!emph[j], fill: { color: i % 2 ? "F8FAFB" : WHITE } } })));
  s.addTable([H, ...Rw], { border: { type: "solid", pt: 0.75, color: LINE }, margin: [3, 6, 3, 6], ...o });
}
// khung mã: thẻ navy, chữ đơn cách
function code(s, x, y, w, h, label, lines, fs = 13, name = "code") {
  card(s, x, y, w, h, name, NAVY);
  T(s, label.toUpperCase(), { x: x + 0.3, y: y + 0.22, w: w - 0.6, h: 0.3, fontSize: 11, bold: true, color: AMBER, charSpacing: 2 });
  const runs = lines.map((ln, i) => {
    const o = typeof ln === "string" ? { t: ln } : ln;
    const color = { amber: AMBER, teal: "7FD3D5", pink: "F7A8A0", muted: "8FA3B8" }[o.hl] || "E9EEF3";
    return { text: o.t.length ? o.t : " ", options: { color, bold: !!o.hl && o.hl !== "muted", breakLine: i < lines.length - 1 } };
  });
  T(s, runs, { x: x + 0.3, y: y + 0.62, w: w - 0.55, h: h - 0.8, fontFace: MONO, fontSize: fs, lineSpacingMultiple: 1.05 });
}
const img = (s, f, x, y, w, h, name) => { card(s, x - 0.08, y - 0.08, w + 0.16, h + 0.16, name + "bg"); s.addImage({ path: FIG(f), x, y, w, h, objectName: name }); };

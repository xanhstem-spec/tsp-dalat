const fs = require("fs");
const path = require("path"); const ROOT = path.join(__dirname, "..");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  AlignmentType, HeadingLevel, ShadingType, BorderStyle, LevelFormat, PageBreak,
  Footer, PageNumber, TabStopType, TableOfContents, VerticalAlign, ImageRun,
} = require("docx");

const FONT = "Times New Roman";
const CODE = "Consolas";
const W = 9071; // A4 width 11906 - left 1701 - right 1134

// ---------- helpers ----------
function runs(parts) {
  if (typeof parts === "string") parts = [parts];
  return parts.map((x) => {
    if (typeof x === "string") return new TextRun({ text: x });
    return new TextRun({ text: x.t, bold: x.b, italics: x.i, font: x.c ? CODE : undefined, size: x.c ? 24 : undefined });
  });
}
const P = (parts, opt = {}) =>
  new Paragraph({ children: runs(parts), alignment: opt.align || AlignmentType.JUSTIFIED, spacing: { after: 120, line: 312 }, indent: opt.noIndent ? undefined : { firstLine: 567 }, ...opt.extra });
const B = (parts, level = 0) =>
  new Paragraph({ children: runs(parts), numbering: { reference: "bullets", level }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 300 } });
const N = (parts, ref) =>
  new Paragraph({ children: runs(parts), numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 300 } });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)], pageBreakBefore: true });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const caption = (t) => new Paragraph({ children: [new TextRun({ text: t, italics: true, size: 24 })], alignment: AlignmentType.CENTER, spacing: { before: 60, after: 200 } });

function code(text) {
  const lines = text.replace(/\n$/, "").split("\n");
  return lines.map((ln, i) =>
    new Paragraph({
      children: [new TextRun({ text: ln.length ? ln : " ", font: CODE, size: 19 })],
      shading: { type: ShadingType.CLEAR, color: "auto", fill: "F3F4F6" },
      spacing: { before: i === 0 ? 120 : 0, after: i === lines.length - 1 ? 160 : 0, line: 252 },
      indent: { left: 284, right: 0 },
      border: {
        left: { style: BorderStyle.SINGLE, size: 12, color: "2E5A88", space: 6 },
      },
      keepLines: true,
    })
  );
}

const border = { style: BorderStyle.SINGLE, size: 4, color: "8C8C8C" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(headers, rows, widths) {
  const sum = widths.reduce((a, b) => a + b, 0);
  const cell = (txt, w, head) =>
    new TableCell({
      borders,
      width: { size: w, type: WidthType.DXA },
      verticalAlign: VerticalAlign.CENTER,
      shading: head ? { type: ShadingType.CLEAR, color: "auto", fill: "DCE6F1" } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: String(txt).split("\n").map((ln) =>
        new Paragraph({ children: runs(head ? [{ t: ln, b: true }] : (Array.isArray(txt) ? txt : [ln])), alignment: head ? AlignmentType.CENTER : AlignmentType.LEFT, spacing: { after: 0, line: 264 } })
      ),
    });
  return new Table({
    width: { size: sum, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], true)) }),
      ...rows.map((r) => new TableRow({ children: r.map((c, i) => cell(c, widths[i], false)) })),
    ],
  });
}
const gap = () => new Paragraph({ children: [], spacing: { after: 60 } });

const center = (t, size, bold, after = 120) =>
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after }, children: [new TextRun({ text: t, size, bold })] });

// ===== BÁO CÁO: Lộ trình xe điện tham quan Đà Lạt – Greedy Algorithm vs Return-Aware Greedy =====
const F = (t) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 140 }, children: [new TextRun({ text: t, bold: true })] });
const NOTE = (t) => new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: t, italics: true, size: 22 })] });
const IMG = (file, w, h) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, children: [new ImageRun({ type: "png", data: fs.readFileSync(ROOT + "/figures/" + file), transformation: { width: w, height: h } })] });
const SRC = (p) => fs.readFileSync(ROOT + "/" + p, "utf8");
const noB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const PB = () => new Paragraph({ children: [new PageBreak()] });

// Dựng báo cáo Word từ kết quả thực nghiệm (results/*.json, *.csv). Chạy: node report/build_report.js
const R = JSON.parse(fs.readFileSync(ROOT + "/results/results.json", "utf8"));
const csv = (f) => { const [h, ...ls] = fs.readFileSync(ROOT + "/results/" + f, "utf8").trim().split(/\r?\n/); const k = h.split(","); return ls.map((l) => Object.fromEntries(l.split(",").map((v, i) => [k[i], v]))); };
const vn = (x, d = 1) => Number(x).toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a, b, d = 1) => vn((b / a - 1) * 100, d) + "%";
const sci = (p) => { if (p >= 0.001) return vn(p, 3); const e = Math.floor(Math.log10(p)); return vn(p / 10 ** e, 1) + "·10" + String(e).replace("-", "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]); };
const ALL = R.main, NT = R.n_test;
const WX = (m) => R.wilcoxon.find((d) => d.metric.startsWith(m));
const SC = R.scaling, FL = R.flat, CS = R.case, AL = R.all, WH = R.when, PR = R.practical, SE = R.sens, LEC = R.lecture, VDR = R.vd;
const NAME = Object.fromEntries(fs.readFileSync(ROOT + "/data/places.csv", "utf8").trim().split("\n").slice(1).map((l) => { const c = l.split(","); return [c[1], c[2]]; }));
const tourTxt = (t) => t.map((i) => fs.readFileSync(ROOT + "/data/places.csv", "utf8").trim().split("\n")[i + 1].split(",")[1]).join(" → ");
const gainAll = (1 - ALL.kwh_g2 / ALL.kwh_g1) * 100;
const PCODE = Object.fromEntries(fs.readFileSync(ROOT + "/data/places.csv", "utf8").trim().split("\n").slice(1).map((l) => { const c = l.split(","); return [c[0], c[1]]; }));


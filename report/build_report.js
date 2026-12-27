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

// ===== NỘI DUNG BÁO CÁO TIỂU LUẬN (4 chương) – ghép sau head_report.js =====
const GIT = "https://github.com/<tài-khoản>/tsp-dalat";
const g = (a, b) => vn((1 - b / a) * 100);
const MEM = [["Lương Đình Dũng", "2601069", "40%"], ["Phạm Tuấn Anh", "2601063", "30%"], ["Trần Việt Nhân", "2601080", "30%"]];
const H4 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const H1n = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)], pageBreakBefore: true });

// ---------------- MỤC LỤC TĨNH (2 lượt: lượt 1 dựng, đọc số trang từ PDF vào toc_pages.json, lượt 2 dựng lại) ----------------
const HEADS = [...fs.readFileSync(__filename, "utf8").matchAll(/\bH(1|2|1n)\("([^"]+)"\)/g)].map((m) => [m[1] === "2" ? 2 : 1, m[2]]);
const TOCP = fs.existsSync(__dirname + "/toc_pages.json") ? JSON.parse(fs.readFileSync(__dirname + "/toc_pages.json", "utf8")) : {};
const CAPS = [...fs.readFileSync(__filename, "utf8").matchAll(/caption\((?:"([^"]+)"|`([^`]+)`)\)/g)].map((m) => (m[1] || m[2])).filter((t) => /^(Bảng|Hình) \d/.test(t)).map((t) => { t = t.split("${")[0].trim(); if (/[=(:]$/.test(t)) { const k = Math.max(t.lastIndexOf(" ("), t.lastIndexOf(":")); if (k > 0) t = t.slice(0, k); } return t.replace(/[\s,(:=]+$/, "").trim(); });
fs.writeFileSync(__dirname + "/toc_heads.json", JSON.stringify([...HEADS, ...CAPS.map((t) => [3, t])]));
const capLines = (kind) => CAPS.filter((t) => t.startsWith(kind)).map((t) => new Paragraph({ spacing: { after: 20 }, tabStops: [{ type: TabStopType.RIGHT, position: W, leader: "dot" }],
  children: [new TextRun({ text: (t.length > 92 ? t.slice(0, 90) + "…" : t), size: 23 }), new TextRun({ text: "\t" + (TOCP[t] || "00"), size: 23 })] }));
const tocLines = () => HEADS.map(([lv, t]) => new Paragraph({ spacing: { after: lv === 1 ? 60 : 20, before: lv === 1 ? 100 : 0 }, indent: { left: lv === 1 ? 0 : 400 },
  tabStops: [{ type: TabStopType.RIGHT, position: W, leader: "dot" }], children: [new TextRun({ text: t, bold: lv === 1, size: lv === 1 ? 25 : 24 }), new TextRun({ text: "\t" + (TOCP[t] || "00"), bold: lv === 1, size: lv === 1 ? 25 : 24 })] }));

const tableS = (headers, rows, widths, left = [0]) => new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, rows: [headers, ...rows].map((r, ri) =>
  new TableRow({ tableHeader: ri === 0, children: r.map((c, i) => new TableCell({ borders, width: { size: widths[i], type: WidthType.DXA }, shading: ri === 0 ? { type: ShadingType.CLEAR, color: "auto", fill: "DCE6F1" } : undefined,
    margins: { top: 10, bottom: 10, left: 40, right: 40 }, children: [new Paragraph({ alignment: left.includes(i) ? AlignmentType.LEFT : AlignmentType.RIGHT, spacing: { after: 0, line: 220 }, children: [new TextRun({ text: String(c), size: 18, bold: ri === 0 })] })] })) })) });

// ---------------- BÌA ----------------
const cell0 = (t, w, o = {}) => new TableCell({ borders: { top: noB, bottom: noB, left: noB, right: noB }, width: { size: w, type: WidthType.DXA }, children: [new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: t, ...o })] })] });
const cover = [
  center("BỘ GIÁO DỤC VÀ ĐÀO TẠO", 26, true, 40),
  center("TRƯỜNG ĐẠI HỌC ĐÀ LẠT", 28, true, 40),
  center("KHOA CÔNG NGHỆ THÔNG TIN", 26, true, 60),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("———————————")], spacing: { after: 700 } }),
  center("TIỂU LUẬN KẾT THÚC HỌC PHẦN", 34, true, 140),
  center("PHÂN TÍCH VÀ ĐÁNH GIÁ THUẬT TOÁN NÂNG CAO", 28, true, 520),
  center("ĐỀ TÀI", 24, false, 80),
  center("NEAREST NEIGHBOR GREEDY VÀ HELD–KARP DP", 30, true, 80),
  center("CHO BÀI TOÁN LẬP LỘ TRÌNH XE ĐIỆN THAM QUAN ĐÀ LẠT", 30, true, 520),
  new Table({ width: { size: 7600, type: WidthType.DXA }, columnWidths: [2600, 5000], alignment: AlignmentType.CENTER, rows: [
    ["Giảng viên hướng dẫn:", "TS Nguyễn Thị Lương"], ["Nhóm thực hiện:", "Nhóm 5 – Lớp CTK34CHA_U"],
    ["Thành viên:", MEM.map((m) => `${m[0]} – ${m[1]}`).join("\n")], ["Kho mã nguồn (Git):", GIT], ["Tái tạo kết quả:", "python run_all.py"],
  ].map((r) => new TableRow({ children: [cell0(r[0], 2600, { bold: true }), new TableCell({ borders: { top: noB, bottom: noB, left: noB, right: noB }, width: { size: 5000, type: WidthType.DXA },
      children: r[1].split("\n").map((t) => new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: t, font: r[0].startsWith("Kho") || r[0].startsWith("Tái") ? CODE : undefined, size: r[0].startsWith("Kho") || r[0].startsWith("Tái") ? 22 : undefined })] })) })] })) }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 900 }, children: [new TextRun({ text: "Lâm Đồng, tháng 12 năm 2026", italics: true })] }),
];

// ---------------- PHÂN CÔNG ----------------
const assign = [
  new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: "BẢNG PHÂN CÔNG VÀ TỈ LỆ ĐÓNG GÓP", bold: true, size: 30 })] }),
  table(["STT", "Họ và tên", "MSHV", "Phần việc phụ trách", "Tỉ lệ"], [
    ["1", MEM[0][0] + " (nhóm trưởng)", MEM[0][1], "Điều phối nhóm; mô hình hóa bài toán và thu thập dữ liệu thật (OSRM, Copernicus DEM); cài đặt src/model.py và hai thuật toán (src/algorithms.py); ví dụ bài giảng và ví dụ chạy tay; viết Chương 2, tổng hợp và biên tập báo cáo", MEM[0][2]],
    ["2", MEM[1][0], MEM[1][1], "Tìm hiểu cơ sở lý thuyết TSP, tham lam, quy hoạch động, kiểm định thống kê (Chương 1); bộ kiểm thử đơn vị; phân tích độ phức tạp, tính đúng và dự đoán H1–H5 (Chương 3); thiết kế slide báo cáo", MEM[1][2]],
    ["3", MEM[2][0], MEM[2][1], "Thiết kế và chạy thực nghiệm (src/experiments.py): Wilcoxon, Pratt, kiểm định dấu, Holm, kiểm tra 17.550 bộ, độ nhạy hệ số, ý nghĩa thực tế, đo thời gian; vẽ hình (src/plots.py); bản đồ tương tác, demo.py, README và kho Git; viết Chương 4", MEM[2][2]],
  ], [650, 2250, 1300, 4021, 850]),
  caption("Bảng phân công công việc (tổng tỉ lệ đóng góp 100%)"),
  P("Cả nhóm cùng thống nhất đề tài, thảo luận kết quả thực nghiệm, rà soát báo cáo và tập dượt phần trình bày, demo.", { noIndent: true }),
];

const toc = [
  new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: "LỜI CẢM ƠN", bold: true, size: 30 })] }),
  P("Nhóm 5 xin chân thành cảm ơn TS Nguyễn Thị Lương đã tận tình giảng dạy học phần Phân tích và đánh giá thuật toán nâng cao, định hướng cách phân tích, dự đoán và kiểm chứng thuật toán bằng thực nghiệm có kiểm định thống kê – nền tảng để nhóm thực hiện tiểu luận này."),
  P("Nhóm cũng cảm ơn Khoa Công nghệ Thông tin, Trường Đại học Đà Lạt đã tạo điều kiện học tập, và cộng đồng OpenStreetMap, OSRM, Open-Meteo cùng chương trình Copernicus đã cung cấp dữ liệu mở được sử dụng trong tiểu luận."),
  P("Dù đã cố gắng, tiểu luận khó tránh khỏi thiếu sót. Nhóm rất mong nhận được góp ý của cô để hoàn thiện hơn."),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 300 }, children: [new TextRun({ text: "Lâm Đồng, ngày 24 tháng 12 năm 2026", italics: true })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Nhóm 5 – CTK34CHA_U", bold: true })] }),
  new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: "MỤC LỤC", bold: true, size: 30 })] }),
  ...tocLines(),
  new Paragraph({ pageBreakBefore: true, spacing: { after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "DANH MỤC BẢNG", bold: true, size: 28 })] }),
  ...capLines("Bảng"),
  new Paragraph({ spacing: { before: 300, after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "DANH MỤC HÌNH", bold: true, size: 28 })] }),
  ...capLines("Hình"),
  new Paragraph({ pageBreakBefore: true, spacing: { after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "DANH MỤC KÝ HIỆU VÀ TỪ VIẾT TẮT", bold: true, size: 28 })] }),
  table(["Ký hiệu", "Ý nghĩa"], [
    ["GA", "Ga Đà Lạt: điểm xuất phát và quay về của mọi lộ trình (điểm 0)"], ["V, n", "Tập điểm tham quan phải đi qua; n = |V|"],
    ["km(i, j)", "Quãng đường ô tô từ i đến j (OSRM, có hướng)"], ["leo(i, j)", "Tổng số mét phải leo dọc đường từ i đến j (Copernicus DEM, lấy mẫu mỗi 200 m)"],
    ["E(i, j)", "Điện năng chặng i → j: E = 0,14·km + 0,0083·leo (kWh)"], ["d(i, S), J(i, S)", "Hàm quy hoạch động: chi phí nhỏ nhất đi từ i về Ga qua mỗi điểm của S đúng một lần; J lưu điểm đạt min"],
    ["G1, NN Greedy", "Nearest Neighbor Greedy – thuật toán tham lam láng giềng gần nhất theo điện năng"], ["G2, Held–Karp DP", "Held–Karp Dynamic Programming – quy hoạch động trên tập con, lời giải tối ưu"],
    ["C(27, 4)", "17.550 – số bộ 4 điểm khác nhau chọn từ 27 điểm"], ["TSP / ATSP", "Bài toán người du lịch / bài toán người du lịch có hướng (bất đối xứng)"],
    ["DEM", "Mô hình số độ cao (Digital Elevation Model)"], ["OSRM", "Open Source Routing Machine – bộ định tuyến trên dữ liệu OpenStreetMap"],
    ["W, Z, r", "Thống kê Wilcoxon, giá trị chuẩn hóa và cỡ hiệu ứng r = Z/√N'"], ["N'", "Số cặp khác 0 (loại cặp hòa)"], ["ρ", "Hệ số tương quan hạng Spearman"],
  ], [2000, 7071]),
  new Paragraph({ spacing: { before: 360, after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "TÓM TẮT", bold: true, size: 28 })] }),
  P(`Tiểu luận nghiên cứu bài toán lập lộ trình cho xe điện du lịch xuất phát và quay về Ga Đà Lạt, đi qua 4 điểm tham quan khách chọn sao cho tốn ít điện năng nhất. Bài toán được mô hình hóa thành bài toán người du lịch có hướng trên dữ liệu thật của 27 điểm tham quan: quãng đường ô tô từ OSRM, độ cao phải leo dọc đường từ mô hình số độ cao Copernicus, chi phí là điện năng theo địa hình với hai hệ số. Hai thuật toán thuộc hai phương pháp thiết kế của học phần được cài đặt trên cùng ma trận chi phí: G1 – Nearest Neighbor Greedy (NN Greedy, tham lam láng giềng gần nhất), Θ(n²), và G2 – Held–Karp DP (quy hoạch động trên tập con với hàm d(i, S) như bài giảng), Θ(n²·2ⁿ), luôn tối ưu. Trên ${NT} tour 4 điểm, G1 tốn hơn tối ưu trung bình ${vn(ALL.gap, 1)}% và chỉ đạt tối ưu ở ${R.opt_g1} bộ; G2 tốt hơn có ý nghĩa thống kê theo kiểm định Wilcoxon ở mức α = 0,05 (p = ${sci(WX("điện").p_2phia)}, r ≈ ${vn(WX("điện").r, 2)}), vững với Wilcoxon kiểu Pratt, kiểm định dấu, hiệu chỉnh Holm, kiểm tra trên toàn bộ ${AL.N.toLocaleString("vi-VN")} bộ 4 điểm và khi hai hệ số điện năng sai ±30%. NN Greedy kém nhiều nhất ở tour bằng phẳng; dự đoán ban đầu rằng NN Greedy kém khi chặng cuối về Ga đắt không được xác nhận. Với 4 điểm, Held–Karp DP chỉ mất khoảng ${vn(ALL.us_g2, 0)} µs; NN Greedy chỉ cần thiết khi số điểm vượt khoảng 15–20. Toàn bộ kết quả tái tạo được bằng một lệnh python run_all.py.`),
  P([{ t: "Từ khóa: ", b: true }, "bài toán người du lịch, Nearest Neighbor Greedy, Held–Karp DP, thuật toán tham lam, quy hoạch động, xe điện, địa hình, kiểm định Wilcoxon, Đà Lạt."]),
];

// ================= CHƯƠNG 1 =================
const ch1 = [
  H1("CHƯƠNG 1. TỔNG QUAN VÀ CƠ SỞ LÝ THUYẾT"),
  H2("1.1. Đặt vấn đề"),
  P("Đà Lạt có hàng chục điểm tham quan nằm rải rác quanh trung tâm: hồ Xuân Hương, chợ Đà Lạt, Dinh III, Thiền viện Trúc Lâm, thác Datanla, thác Prenn, Thung lũng Tình yêu, khu du lịch Langbiang… Các nhà xe du lịch thường đưa khách đi bằng xe điện 14 chỗ, xuất phát từ khu Ga Đà Lạt và quay về cùng điểm. Mỗi ngày người điều phối phải trả lời một câu hỏi rất cụ thể: với danh sách điểm khách đã chọn, nên đi theo thứ tự nào để ít tốn điện, ít tốn thời gian nhất?"),
  P(["Về mặt thuật toán đây là ", { t: "bài toán người du lịch (TSP)", b: true }, " – một trong những bài toán tối ưu tổ hợp được nghiên cứu nhiều nhất [1]. Điểm đặc thù của Đà Lạt là địa hình: các điểm nằm ở độ cao từ 1.123 m (thác Prenn) tới 1.619 m (đồi chè Cầu Đất), nên cùng một quãng đường nhưng xe leo dốc tốn điện hơn nhiều, và chi phí đi i → j khác chi phí đi j → i. Vì vậy tiểu luận đo chi phí bằng ", { t: "điện năng theo địa hình", b: true }, " thay vì chỉ đếm km."]),
  P("Trong thực tế điều phối, danh sách điểm thay đổi theo từng đoàn khách và cần lộ trình ngay trên điện thoại của tài xế. Thuật toán nhanh và đơn giản nhất là chiến lược tham lam Nearest Neighbor Greedy (đi tới điểm gần nhất); thuật toán luôn tối ưu là quy hoạch động Held–Karp DP. Câu hỏi nghiên cứu của tiểu luận là: với tour thực tế 4 điểm, Nearest Neighbor Greedy tốn hơn lời giải tối ưu của Held–Karp DP bao nhiêu điện năng, kém nhiều khi nào, và tới cỡ bài toán nào thì phải chấp nhận dùng Nearest Neighbor Greedy?"),
  H2("1.2. Mục tiêu, phạm vi và yêu cầu"),
  P("Tiểu luận thực hiện đủ các yêu cầu của học phần trên một bài toán thực tế:", { noIndent: true }),
  table(["#", "Yêu cầu", "Nội dung trong tiểu luận"], [
    ["1", "Tìm hiểu, phân tích thuật toán; cơ sở lý thuyết", "Chương 1: TSP, các nhóm phương pháp giải, chiến lược tham lam, quy hoạch động, phương pháp đánh giá thực nghiệm"],
    ["2", "Mô hình hóa bài toán thực tế; ≥ 2 thuật toán có mã giả, giải thích lựa chọn", "Chương 2: 28 điểm thật, mô hình điện năng 2 hệ số; G1 – Nearest Neighbor Greedy và G2 – Held–Karp DP (theo bài giảng Chương 2), ví dụ bài giảng và ví dụ Đà Lạt"],
    ["3", "Độ phức tạp; dự đoán trước thực nghiệm; mô tả chương trình", "Chương 3: Θ(n²) và Θ(n²·2ⁿ); thuật toán nào tốt hơn, khi nào; 5 giả thuyết H1–H5; kho Git, tái tạo bằng 1 lệnh"],
    ["4", "Thực nghiệm: dữ liệu, tham số, kiểm định Wilcoxon (α = 0,05) cho 2 thuật toán, thời gian chạy, cấu hình máy", `Chương 4: ${NT} cặp tour 4 điểm; Wilcoxon, Pratt, kiểm định dấu, Holm; toàn bộ ${AL.N.toLocaleString("vi-VN")} bộ; độ nhạy hệ số; ý nghĩa thực tế; thời gian n = 4 … 15`],
  ], [500, 3500, 5071]),
  P("Phạm vi: một xe, một điểm xuất phát; mỗi tour gồm 4 điểm tham quan do khách chọn – cỡ một buổi tham quan điển hình của các nhà xe Đà Lạt. Chưa xét giờ mở cửa, thời gian lưu lại tại điểm và giới hạn pin. Các mở rộng này được bàn ở mục 4.13."),
  H2("1.3. Bài toán người du lịch"),
  H4("1.3.1. Định nghĩa"),
  P("Cho đồ thị đầy đủ G = (N, A) với tập đỉnh N = {0, 1, …, n} và chi phí c(i, j) ≥ 0 trên mỗi cung (i, j). Một chu trình Hamilton đi qua mỗi đỉnh đúng một lần rồi trở về đỉnh xuất phát. Bài toán người du lịch tìm chu trình Hamilton có tổng chi phí nhỏ nhất [1], [2]. Nếu c(i, j) = c(j, i) với mọi cặp, ta có TSP đối xứng; ngược lại là TSP có hướng (ATSP). Nếu chi phí thỏa bất đẳng thức tam giác c(i, k) ≤ c(i, j) + c(j, k), bài toán gọi là TSP metric."),
  P("Bài toán của tiểu luận là ATSP: đỉnh 0 là Ga Đà Lạt, các đỉnh còn lại là điểm tham quan, chi phí là điện năng E(i, j). Ma trận không đối xứng vì hai lý do: đường một chiều làm km(i, j) ≠ km(j, i), và đi xuống dốc ít tốn điện hơn đi lên."),
  H4("1.3.2. Độ khó"),
  P("Phiên bản quyết định của TSP (“có chu trình Hamilton chi phí ≤ K không?”) thuộc danh sách 21 bài toán NP-đầy đủ của Karp [3]; phiên bản tối ưu là NP-khó [4]. Không gian tìm kiếm có n! thứ tự cho n điểm tham quan khi điểm xuất phát cố định: n = 10 cho khoảng 3,6 triệu, n = 12 cho 479 triệu, n = 20 cho 2,4·10¹⁸ thứ tự. Với TSP tổng quát (không metric), thậm chí không tồn tại thuật toán xấp xỉ đa thức với tỉ số hằng nếu P ≠ NP [4]."),
  H4("1.3.3. Mô hình quy hoạch nguyên"),
  P("Một cách phát biểu chính xác là quy hoạch nguyên Miller–Tucker–Zemlin [5]: biến x_ij ∈ {0, 1} bằng 1 nếu đi trực tiếp từ i tới j; biến phụ u_i thể hiện thứ tự ghé đỉnh i. Mục tiêu min Σ c(i, j)·x_ij với ràng buộc mỗi đỉnh có đúng một cung vào và một cung ra, cùng ràng buộc loại chu trình con u_i − u_j + n·x_ij ≤ n − 1 cho mọi i ≠ j ∈ {1..n}. Mô hình này cần bộ giải quy hoạch nguyên để chạy hiệu quả; tiểu luận dùng Held–Karp DP (mục 1.6) để tìm lời giải tối ưu."),
  H4("1.3.4. Các biến thể liên quan tới đề tài"),
  B(["Bài toán thiết kế chuyến đi du lịch (Tourist Trip Design Problem) chọn tập điểm và thứ tự đi với điểm hấp dẫn, giờ mở cửa và quỹ thời gian [6], [7]. Tiểu luận xét trường hợp đơn giản nhất: tập điểm đã được khách chọn, chỉ cần thứ tự."]),
  B(["Bài toán định tuyến xe điện (Electric Vehicle Routing Problem) thêm ràng buộc pin và trạm sạc [8]; đặc điểm chung với đề tài là chi phí đo bằng điện năng, phụ thuộc độ dốc và tải trọng."]),
  B(["Bài toán định tuyến xe (VRP) tổng quát hóa TSP cho nhiều xe từ một kho; thuật toán tiết kiệm Clarke–Wright [9] là heuristic xây dựng kinh điển của VRP."]),
  H2("1.4. Các nhóm phương pháp giải TSP"),
  table(["Nhóm", "Đại diện", "Độ phức tạp", "Chất lượng"], [
    ["Chính xác", "Vét cạn; quy hoạch động Held–Karp [10], [11]; nhánh cận; quy hoạch nguyên [5]", "O(n!); O(n²·2ⁿ); hàm mũ trong trường hợp xấu", "Tối ưu"],
    ["Xấp xỉ có bảo đảm (TSP metric đối xứng)", "Cây khung nhỏ nhất (tỉ số 2) [12]; Christofides (tỉ số 1,5) [13]", "O(n² log n); O(n³)", "≤ 2·OPT; ≤ 1,5·OPT"],
    ["Heuristic xây dựng", "Láng giềng gần nhất, chèn gần nhất/rẻ nhất [12]; tiết kiệm Clarke–Wright [9]", "O(n²) – O(n² log n)", "Thường vượt tối ưu 10–25%"],
    ["Cải thiện cục bộ", "2-opt [14], Or-opt, Lin–Kernighan [15]", "O(n²) mỗi vòng, số vòng tùy dữ liệu", "Thường vượt tối ưu 2–5%"],
    ["Siêu heuristic", "Mô phỏng luyện kim, tìm kiếm tabu, thuật toán di truyền, đàn kiến [16]", "Tùy tham số, thời gian chạy dài", "Gần tối ưu"],
  ], [1700, 3200, 2300, 1871]),
  caption("Bảng 1.1. Các nhóm phương pháp giải TSP (số liệu chất lượng tham khảo [12], [16])"),
  P("Tiểu luận tập trung vào nhóm heuristic xây dựng vì đây là lớp thuật toán nhanh nhất, phù hợp ứng dụng thời gian thực trên điện thoại, và là nền để các phương pháp cải thiện cục bộ dùng làm lời giải khởi đầu. Các phương pháp xấp xỉ có bảo đảm cần đối xứng và bất đẳng thức tam giác – bài toán của tiểu luận không thỏa – nên không được dùng."),
  H2("1.5. Chiến lược tham lam"),
  H4("1.5.1. Nguyên lý"),
  P("Thuật toán tham lam xây dựng lời giải từng bước; ở mỗi bước chọn phương án tốt nhất theo một tiêu chí cục bộ và không bao giờ xem lại lựa chọn đã làm [2], [17]. Mỗi lựa chọn phải khả thi (không vi phạm ràng buộc), tối ưu cục bộ (tốt nhất theo tiêu chí tại thời điểm đó) và không thể hủy bỏ."),
  H4("1.5.2. Khi nào tham lam cho lời giải tối ưu"),
  P("Tham lam cho lời giải tối ưu khi bài toán có hai tính chất [2]: (1) tính chất lựa chọn tham lam – tồn tại lời giải tối ưu chứa lựa chọn tham lam đầu tiên; (2) cấu trúc con tối ưu – sau lựa chọn đó, phần còn lại là một bài toán con cùng dạng và lời giải tối ưu của bài toán lớn chứa lời giải tối ưu của bài toán con. Các ví dụ quen thuộc: chọn hoạt động, mã Huffman, cây khung nhỏ nhất Kruskal và Prim, đường đi ngắn nhất Dijkstra."),
  H4("1.5.3. Tham lam cho TSP"),
  P(["TSP ", { t: "không có", b: true }, " tính chất lựa chọn tham lam: cung rẻ nhất xuất phát từ Ga chưa chắc nằm trong chu trình tối ưu. Vì vậy mọi thuật toán tham lam cho TSP chỉ là heuristic. Rosenkrantz, Stearns và Lewis [12] chứng minh láng giềng gần nhất trên TSP metric có tỉ số xấu nhất không quá ½⌈log₂ n⌉ + ½ và tồn tại các bộ dữ liệu làm tỉ số tăng theo log n. Nguyên nhân cốt lõi là tính ", { t: "cận thị", b: true }, ": thuật toán bỏ lại các điểm xa, để rồi cuối lộ trình phải đi các chặng rất dài, trong đó có chặng quay về điểm xuất phát. Held–Karp DP (mục 1.6) không mắc lỗi này vì nó không bao giờ cố định một lựa chọn trước khi so sánh mọi cách hoàn thành lộ trình."]),
  H4("1.5.4. Ví dụ láng giềng gần nhất cho lời giải kém"),
  P("Xét kho tại tọa độ 0 trên một đường thẳng và ba điểm tại −1, 2 và −4, chi phí là khoảng cách. Láng giềng gần nhất đi 0 → −1 (1) → 2 (3) → −4 (6) → 0 (4), tổng 14. Lộ trình tối ưu đi hết một phía rồi mới sang phía kia: 0 → 2 → −1 → −4 → 0 hoặc 0 → −1 → −4 → 2 → 0, tổng 12. Láng giềng gần nhất thua 16,7% chỉ vì ở bước 2 nó chọn điểm 2 (gần hơn) thay vì điểm −4 (cùng phía), để rồi phải quay lại phía âm với một chặng dài 6. Held–Karp DP tránh được lỗi này vì nó không cố định lựa chọn ở bước 2 mà so sánh mọi cách hoàn thành lộ trình (mục 1.6)."),
  table(["Thuật toán", "Thứ tự", "Các chặng", "Tổng"], [["Láng giềng gần nhất", "0 → −1 → 2 → −4 → 0", "1 + 3 + 6 + 4", "14"], ["Tối ưu", "0 → −1 → −4 → 2 → 0", "1 + 3 + 6 + 2", "12"], ["Held–Karp DP", "0 → −1 → −4 → 2 → 0", "xét mọi tập con, không cố định bước 2", "12"]], [2300, 2600, 2700, 1471]),
  caption("Bảng 1.2. Ví dụ một chiều: láng giềng gần nhất thua tối ưu 16,7%"),
  H2("1.6. Quy hoạch động Held–Karp (Held–Karp DP) cho bài toán người du lịch"),
  H4("1.6.1. Nguyên lý"),
  P("Quy hoạch động giải bài toán bằng cách chia thành các bài toán con chồng lặp, giải mỗi bài toán con một lần và lưu vào bảng để dùng lại [2], [18]. Ba bước như bài giảng: (1) lập hàm quy hoạch động (phương trình truy hồi), (2) lập bảng lưu giá trị, (3) truy xuất lời giải bằng cách đọc ngược bảng. Điều kiện áp dụng là nguyên lý tối ưu (cấu trúc con tối ưu) của Bellman [11]."),
  H4("1.6.2. Hàm quy hoạch động cho TSP"),
  P("Bellman [11] và Held–Karp [10] đưa ra cùng một công thức. Theo ký hiệu của bài giảng [18] (đỉnh xuất phát là 1): gọi d(i, S) là độ dài đường đi ngắn nhất từ i về 1, đi qua mỗi đỉnh của S đúng một lần (S ⊆ V ∖ {1}, i ∉ S)."),
  F("d(i, ∅) = c(i, 1);     d(i, S) = min_{k ∈ S} { c(i, k) + d(k, S ∖ {k}) };     đáp số d(1, V ∖ {1})"),
  P("Chu trình tối ưu 1 → k → … → 1 gồm cung (1, k) và một đường đi từ k về 1 qua các đỉnh còn lại; theo nguyên lý tối ưu, đoạn đó cũng phải ngắn nhất – đây là lý do công thức đúng. Bảng d được tính theo |S| tăng dần; bảng J(i, S) lưu đỉnh k đạt min để truy vết. Công thức không dùng tính đối xứng nên đúng cho TSP có hướng."),
  H4("1.6.3. Độ phức tạp so với vét cạn"),
  P("Có 2ⁿ tập con S và n đỉnh i, mỗi trạng thái xét tối đa n đỉnh k: thời gian O(n²·2ⁿ), bộ nhớ O(n·2ⁿ). Vét cạn (quay lui liệt kê hoán vị) cần (n − 1)! chu trình. Với n = 10: 10²·2¹⁰ ≈ 10⁵ so với 9! ≈ 3,6·10⁵; với n = 15: ≈ 7,4·10⁶ so với 14! ≈ 8,7·10¹⁰. Held–Karp DP nhanh hơn vét cạn rất nhiều nhưng vẫn tăng theo hàm mũ, nên chỉ dùng được với số điểm nhỏ."),
  H2("1.7. Phân tích độ phức tạp thuật toán"),
  P("Độ phức tạp thời gian được đo bằng số phép toán cơ bản theo kích thước đầu vào n, biểu diễn bằng ký hiệu tiệm cận: f(n) = O(g(n)) nếu tồn tại c > 0 và n₀ sao cho f(n) ≤ c·g(n) với mọi n ≥ n₀ [2], [17]. Với thuật toán có vòng lặp lồng nhau, số phép toán thường được tính bằng tổng; ví dụ Σ_{k=1..n} (n − k + 1) = n(n + 1)/2 = O(n²)."),
  P("Phân tích lý thuyết cho bậc tăng trưởng nhưng bỏ qua hằng số; vì vậy tiểu luận kiểm chứng thêm bằng thực nghiệm: nếu T(n) ≈ c·n^k thì log T = log c + k·log n, nên hệ số góc của đường thẳng hồi quy trên thang log–log ước lượng bậc k. Kỳ vọng k ≈ 2 cho thuật toán O(n²)."),
  H2("1.8. Phương pháp đánh giá thực nghiệm"),
  H4("1.8.1. Thiết kế cặp đôi"),
  P("Hai thuật toán chạy trên cùng N bộ dữ liệu cho N cặp kết quả (x_i, y_i). So sánh cặp loại bỏ khác biệt giữa các bộ dữ liệu (bộ nhiều điểm luôn tốn điện hơn bộ ít điểm) và chỉ giữ khác biệt do thuật toán. Kết quả của thuật toán heuristic thường không phân phối chuẩn, nên dùng kiểm định phi tham số dựa trên hạng [19]."),
  H4("1.8.2. Kiểm định Wilcoxon dấu-hạng"),
  P("Với hiệu d_i = x_i − y_i, bỏ các cặp d_i = 0, xếp hạng |d_i| tăng dần (hạng trung bình nếu trùng) và tính W⁺ = tổng hạng của các d_i > 0, W⁻ = tổng hạng của các d_i < 0 [20]. Giả thuyết H0: phân phối của d đối xứng quanh 0 (hai thuật toán như nhau). Với N' cặp khác 0 đủ lớn, thống kê chuẩn hóa"),
  F("Z = ( W − N'(N'+1)/4 ) / √( N'(N'+1)(2N'+1)/24 )"),
  P("xấp xỉ phân phối chuẩn tắc. Bác bỏ H0 khi p < α = 0,05. Cỡ hiệu ứng r = |Z|/√N' cho biết mức độ khác biệt: khoảng 0,1 là nhỏ, 0,3 trung bình, từ 0,5 trở lên là lớn. Tiểu luận dùng hàm scipy.stats.wilcoxon [21]."),
  H4("1.8.3. Cặp hòa: kiểu Pratt và kiểm định dấu"),
  P("Khi NN Greedy tình cờ đạt tối ưu, hai thuật toán cho cùng kết quả (hiệu d_i = 0). Cách gốc của Wilcoxon (zero_method = “wilcox”) loại các cặp hòa trước khi xếp hạng, nên kiểm định chỉ dựa trên N' cặp khác 0. Cách của Pratt giữ các cặp hòa khi xếp hạng rồi mới bỏ hạng của chúng khỏi W, thường thận trọng hơn khi có nhiều cặp hòa [20], [21]. Kiểm định dấu chỉ đếm số cặp d_i > 0 và d_i < 0 rồi so với phân phối nhị thức B(N', 1/2) – không giả định gì về độ lớn của hiệu. Tiểu luận báo cáo cả ba để kết luận không phụ thuộc cách xử lý cặp hòa. Kiểm định hai phía trả lời “hai thuật toán có khác nhau không”; kiểm định một phía với H1: G1 > G2 trả lời “G2 có tốn ít điện hơn không”."),
  H4("1.8.4. Nhiều chỉ tiêu và hiệu chỉnh Holm"),
  P("Khi kiểm định nhiều chỉ tiêu (điện năng, km, mét leo, thời gian chạy xe, thời gian tính) cùng lúc, xác suất có ít nhất một kết luận sai tăng lên. Hiệu chỉnh Holm [22] sắp p-value tăng dần p₍₁₎ ≤ … ≤ p₍ₘ₎, nhân p₍ᵢ₎ với (m − i + 1) và giữ tính đơn điệu; cách này kiểm soát sai lầm loại I của cả họ phép thử ở mức α [19]. Kiểm định Friedman [23] chỉ cần khi so từ ba thuật toán trở lên; tiểu luận so đúng hai thuật toán nên dùng Wilcoxon cặp đôi."),
  H2("1.9. Cấu trúc tiểu luận"),
  P("Chương 2 mô hình hóa bài toán và trình bày các thuật toán; Chương 3 phân tích độ phức tạp, nêu dự đoán và mô tả chương trình; Chương 4 trình bày thực nghiệm, kiểm định và kết luận. Phụ lục in kết quả chạy, mã nguồn chính, hướng dẫn tạo kho Git và kết quả từng bộ dữ liệu."),
];

// ================= CHƯƠNG 2 =================
const P28 = csv("../data/places.csv");
const HH = JSON.parse(fs.readFileSync(ROOT + "/data/legs.json", "utf8")).elev, TT = JSON.parse(fs.readFileSync(ROOT + "/data/osrm_table.json", "utf8")).d;
const ch2 = [
  H1("CHƯƠNG 2. MÔ HÌNH HÓA VÀ THUẬT TOÁN"),
  H2("2.1. Dữ liệu thật"),
  P("Mô hình gồm Ga Đà Lạt (điểm 0) và 27 điểm tham quan phổ biến. Tọa độ được tra bằng dịch vụ Nominatim của OpenStreetMap [24]. Ma trận quãng đường và thời gian đường ô tô giữa mọi cặp điểm lấy từ bộ định tuyến OSRM [25] – ma trận có hướng vì có đường một chiều; mọi điểm được gắn vào đường gần nhất trong phạm vi dưới 135 m. Với mỗi cặp điểm, hình dạng tuyến đường OSRM được lấy mẫu mỗi 200 m, tra độ cao trên mô hình số độ cao Copernicus GLO-90 qua Open-Meteo [26], làm trơn bằng trung bình trượt 3 điểm rồi cộng dồn phần tăng (mét phải leo) và phần giảm (mét được xuống). Dữ liệu truy xuất ngày 23/12/2026 và lưu sẵn trong thư mục data/ của kho Git nên chạy lại không cần mạng."),
  table(["Mã", "Điểm", "Độ cao (m)", "km từ GA", "Mã", "Điểm", "Độ cao (m)", "km từ GA"],
    Array.from({ length: 14 }, (_, k) => [P28[k], P28[k + 14]]).map(([a, b]) => { const ia = +a.id, ib = +b.id;
      return [a.ma, a.ten, vn(HH[ia], 0), ia ? vn(TT[0][ia] / 1000, 2) : "–", b.ma, b.ten, vn(HH[ib], 0), vn(TT[0][ib] / 1000, 2)]; }),
    [820, 1830, 800, 800, 820, 1801, 800, 800]),
  caption("Bảng 2.1. Ga Đà Lạt và 27 điểm tham quan: độ cao (Copernicus DEM) và quãng đường ô tô từ Ga (OSRM)"),
  IMG("ban_do.png", 470, 423),
  caption("Hình 2.1. Vị trí các điểm, tô màu theo độ cao (★ là Ga Đà Lạt)"),
  IMG("do_cao.png", 600, 240),
  caption("Hình 2.2. Độ cao các điểm, sắp tăng dần; đường đứt nét là độ cao Ga Đà Lạt"),
  P(["Phần lớn điểm nằm trong khoảng 1.470–1.550 m quanh Ga (1.504 m), nhưng các điểm phía nam đèo Prenn thấp hơn hẳn: Thiền viện Trúc Lâm 1.426 m, thác Datanla 1.360 m, đường hầm điêu khắc 1.394 m và ", { t: "thác Prenn chỉ 1.123 m", b: true }, " – từ đây về Ga phải leo khoảng 456 m. Ngoài chênh cao hai đầu, đường đèo còn lên xuống dọc đường: trung vị mỗi km đường bộ phải leo thêm khoảng " + vn(SC.beta, 1) + " m. Quãng đường đường bộ dài hơn khoảng cách chim bay trung bình " + vn(SC.detour, 2) + " lần."]),
  table(["Đại lượng (756 cặp có hướng)", "Nhỏ nhất", "Trung vị", "Trung bình", "Lớn nhất"], [["Quãng đường (km)", "0,43", "7,44", "9,47", "36,80"], ["Thời gian chạy xe (phút)", "0,97", "8,96", "10,80", "35,50"], ["Mét phải leo (m)", "0", "85,1", "138,8", "860,7"], ["Điện năng (kWh)", "0,07", "1,77", "2,48", "11,84"]], [3300, 1400, 1400, 1500, 1471]),
  caption("Bảng 2.2. Thống kê ma trận dữ liệu giữa 28 điểm"),
  P("Ma trận có hai đặc điểm quan trọng cho việc chọn thuật toán. Thứ nhất, tính bất đối xứng: 21,7% cặp có km(i, j) và km(j, i) lệch nhau trên 5% (do đường một chiều), còn theo điện năng tới 74,1% cặp lệch trên 10% (trung vị 16,9%) vì chiều lên dốc tốn điện hơn. Thứ hai, ma trận điện năng vi phạm bất đẳng thức tam giác ở 4,6% bộ ba (i, j, k): đi vòng qua một điểm trung gian thấp hơn có thể tốn ít điện hơn đi thẳng qua đèo. Do đó các thuật toán xấp xỉ có bảo đảm cho TSP metric đối xứng (mục 1.4) không áp dụng được. Phần điện năng dành cho leo dốc chiếm 46,5% tổng điện năng của mọi chặng."),
  H2("2.2. Mô hình chi phí điện năng"),
  P("Để bài toán đơn giản, chi phí một chặng chỉ dùng hai hệ số cho xe điện du lịch 14 chỗ có tải (khoảng 2,6 tấn):"),
  F("E(i, j) = a·km(i, j) + b·leo(i, j)      (kWh)"),
  table(["Hệ số", "Giá trị", "Ý nghĩa"], [
    ["a", "0,14 kWh/km", "Điện năng chạy trên đường bằng: lực cản lăn, gió, điều hòa, đèn"],
    ["b", "0,0083 kWh/m", "Điện năng nâng xe 2,6 t lên 1 m: m·g/3,6·10⁶ = 0,0071 kWh, chia hiệu suất kéo 0,85"],
  ], [1200, 2000, 5871]),
  caption("Bảng 2.3. Hai hệ số của mô hình (giả định để minh họa, chỉnh được trong src/model.py)"),
  P(["Cách đọc trực quan: ", { t: "100 m leo ≈ 0,83 kWh ≈ 6 km đường bằng", b: true }, ". Mô hình không tính điện thu hồi khi xuống dốc (giả định thận trọng; xe du lịch cỡ nhỏ thu hồi rất ít). Vì leo(i, j) ≠ leo(j, i), ma trận E không đối xứng: chẳng hạn GA → thác Prenn tốn " + vn(0.14 * 13.729 + 0.0083 * 86.7, 2) + " kWh nhưng chiều về tốn " + vn(0.14 * 12.293 + 0.0083 * 456.2, 2) + " kWh."]),
  P("Ngoài điện năng, chương trình còn tính tổng km, tổng mét leo và thời gian chạy xe (theo OSRM) của mỗi lộ trình để đối chiếu."),
  H2("2.3. Phát biểu bài toán"),
  P(["Cho tập V gồm n điểm tham quan. Tìm hoán vị π = (π₁, …, πₙ) của V sao cho tổng điện năng của lộ trình đóng"]),
  F("C(π) = E(GA, π₁) + Σ_{k=1..n−1} E(πₖ, πₖ₊₁) + E(πₙ, GA)"),
  P(["nhỏ nhất. Đây là ", { t: "TSP có hướng", b: true }, " với n + 1 đỉnh. Đầu vào: n, ma trận km (n+1)×(n+1), ma trận leo (n+1)×(n+1). Đầu ra: thứ tự ghé thăm. Ràng buộc: mỗi điểm thăm đúng một lần, bắt đầu và kết thúc tại GA."]),
  H2("2.4. Lý do chọn thuật toán"),
  P("Theo mục 1.3–1.6, bài toán NP-khó, không đối xứng và không thỏa bất đẳng thức tam giác theo điện năng, nên các thuật toán xấp xỉ có bảo đảm không áp dụng được. Chương 2 của học phần giới thiệu ba hướng cho bài toán người du lịch: tham lam (chưa chắc tối ưu), nhánh cận và quy hoạch động (tối ưu). Tiểu luận chọn hai hướng đại diện cho hai đầu của sự đánh đổi chất lượng – thời gian:"),
  B([{ t: "G1 – Nearest Neighbor Greedy (NN Greedy, tham lam láng giềng gần nhất): ", b: true }, "nhanh nhất, đơn giản nhất, là cách một tài xế tự nhiên làm; độ phức tạp đa thức O(n²) nhưng không bảo đảm tối ưu."]),
  B([{ t: "G2 – Held–Karp DP (Held–Karp Dynamic Programming, quy hoạch động trên tập con): ", b: true }, "luôn cho lời giải tối ưu, dùng đúng hàm d(i, S) của bài giảng; đổi lại thời gian O(n²·2ⁿ) và bộ nhớ O(n·2ⁿ) tăng theo hàm mũ."]),
  P("Nhánh cận không được chọn vì cần thiết kế hàm cận dưới riêng cho ma trận có hướng, và trong trường hợp xấu vẫn có thời gian hàm mũ như Held–Karp DP; quay lui (liệt kê mọi hoán vị) thực chất là vét cạn O(n!), chậm hơn Held–Karp DP. So sánh NN Greedy với Held–Karp DP trả lời trực tiếp câu hỏi của tiểu luận: với tour thực tế 4 điểm, NN Greedy mất bao nhiêu điện năng so với tối ưu, khi nào mất nhiều, và tới cỡ bài toán nào thì phải chấp nhận dùng NN Greedy."),
  P("Hai thuật toán dùng chung một ma trận chi phí c(i, j) = E(i, j) (kWh), giống ví dụ trong bài giảng, nên khác biệt giữa kết quả chỉ do chiến lược thiết kế."),
  H2("2.5. G1 – Nearest Neighbor Greedy (thuật toán tham lam láng giềng gần nhất)"),
  ...code(`G1(V, c):
    tour ← [GA];  cur ← GA;  left ← V
    while left ≠ ∅:
        j* ← argmin_{j ∈ left}  c(cur, j)            # điểm chưa thăm rẻ nhất từ vị trí hiện tại
        tour.append(j*);  left ← left \\ {j*};  cur ← j*
    tour.append(GA)                                 # quay về Ga
    return tour`),
  P(["Giải thích lựa chọn. Láng giềng gần nhất là heuristic xây dựng kinh điển cho TSP [12]: mỗi bước làm điều tốt nhất trước mắt và không bao giờ xem lại. Khi hai điểm cùng chi phí, chọn điểm có chỉ số nhỏ hơn để kết quả xác định. Điểm yếu đã biết là tính ", { t: "cận thị", b: true }, " (mục 1.5.3): chặng cuối quay về Ga bị “ép” và có thể rất đắt."]),
  H2("2.6. G2 – Held–Karp DP (thuật toán quy hoạch động)"),
  P("G2 dùng đúng hàm quy hoạch động của bài giảng (Chương 2, mục 2.3.2), với Ga Đà Lạt đóng vai trò đỉnh 1:"),
  B("d(i, S) là chi phí nhỏ nhất để đi từ điểm i về Ga, đi qua mỗi điểm của tập S đúng một lần (i ∉ S)."),
  F("d(i, ∅) = c(i, GA);        d(i, S) = min_{k ∈ S} { c(i, k) + d(k, S ∖ {k}) }"),
  F("Đáp số:  d(GA, V),   với J(i, S) = điểm k đạt min để truy vết lộ trình"),
  P("Nguyên lý tối ưu: nếu chu trình tối ưu đi GA → k → …, thì đoạn từ k về Ga qua các điểm còn lại cũng phải tối ưu. Bảng d được tính theo |S| tăng dần nên mọi giá trị cần dùng đã có sẵn."),
  ...code(`G2(V, c):                                            # V = (v_0 .. v_{n-1}); S mã hóa bằng mặt nạ bit
    for i:  d[∅][i] ← c(v_i, GA)
    for S theo thứ tự mặt nạ tăng dần (|S| tăng dần):
        for i ∉ S:
            d[S][i] ← min_{k ∈ S} c(v_i, v_k) + d[S∖{k}][k];   J[S][i] ← k đạt min
    best ← min_k c(GA, v_k) + d[V∖{k}][k];   k ← k đạt min    # d(GA, V)
    tour ← [GA];  S ← V
    while k ≠ −1:  tour.append(v_k);  S ← S∖{k};  k ← J[S][k]   # truy vết bằng J
    return tour + [GA], best`),
  P("Giải thích lựa chọn. Held–Karp DP khai thác cấu trúc con tối ưu mà NN Greedy bỏ qua: thay vì cố định ngay điểm kế tiếp, nó ghi nhớ lời giải tối ưu của mọi bài toán con (i, S) rồi mới chọn. Với n = 4, bảng chỉ có 4·2⁴ = 64 ô nên chạy tức thì. Cài đặt bằng mặt nạ bit (src/algorithms.py, hàm dp_tsp) được kiểm tra bằng vét cạn mọi hoán vị với n ≤ 7 (mục 3.8)."),
  H2("2.7. Ví dụ của bài giảng"),
  P("Ma trận chi phí 4 thành phố, có hướng, trong bài giảng: c(1,2) = 10, c(1,3) = 15, c(1,4) = 20; c(2,1) = 5, c(2,3) = 9, c(2,4) = 10; c(3,1) = 6, c(3,2) = 13, c(3,4) = 12; c(4,1) = 8, c(4,2) = 8, c(4,3) = 9. Chương trình in lại đúng bảng d(i, S) của bài giảng:"),
  table(["|S|", "Các giá trị d(i, S) (J = điểm đạt min)"], LEC.rows.map(([sz, it]) => [String(sz), it.map((x) => x.replace(/\.00/g, "")).join("; ")]), [700, 8371]),
  caption("Bảng 2.4. Bảng d(i, S) cho ví dụ của bài giảng (in từ run_all.py)"),
  P(`Held–Karp DP cho 1 → 2 → 4 → 3 → 1 = ${LEC.dp_cost}, khớp đáp số trong bài giảng. NN Greedy đi 1 → 2 (10) → 3 (9) → 4 (12) → 1 (8) = ${LEC.g_cost}, vượt tối ưu ${vn((LEC.g_cost / LEC.dp_cost - 1) * 100)}%: ở bước 2 nó chọn c(2, 3) = 9 rẻ hơn c(2, 4) = 10, nhưng sau đó phải trả c(3, 4) + c(4, 1) = 20 thay vì c(4, 3) + c(3, 1) = 15.`),
  H2("2.8. Ví dụ chạy tay trên dữ liệu Đà Lạt"),
  P("Bốn điểm: Chợ Đà Lạt (CHO), Dinh III (D3), Thiền viện Trúc Lâm (TVTL) và Ga cáp treo Robin (CT). Ga cáp treo và Thiền viện là hai đầu của tuyến cáp treo; Thiền viện nằm thấp (1.426 m) nên về Ga phải leo đèo Prenn."),
  table(["Bước", "G1 – Nearest Neighbor Greedy: c(cur, j) (kWh), sắp tăng dần"], VDR.g1.trace.map(([c, b, sc], i) => [i === 0 ? "Tại GA" : `Tại ${PCODE[c]}`, Object.entries(sc).sort((x, y) => x[1] - y[1]).map(([j, v]) => `${PCODE[j]} ${vn(v, 2)}`).join(" · ") + ` → ${PCODE[b]}`]), [1300, 7771]),
  caption("Bảng 2.5. Vết chạy G1 trên ví dụ 4 điểm (in từ run_all.py)"),
  P(`G1 đi ${tourTxt(VDR.g1.tour)}: ${vn(VDR.g1.km, 1)} km, leo ${vn(VDR.g1.leo, 0)} m, ${vn(VDR.g1.kwh, 2)} kWh. Ở bước 4, từ Trúc Lâm chỉ còn ga cáp treo nên phải trả chặng đắt nhất TVTL → CT (2,15 kWh, leo dốc).`),
  table(["|S|", "Một số giá trị d(i, S) của G2 (kWh)"], VDR.rows.map(([sz, it]) => [String(sz), (it.length > 4 ? it.slice(0, 4).join("; ") + " … (" + it.length + " giá trị)" : it.join("; ")).replace(/\./g, ",")]), [700, 8371]),
  caption("Bảng 2.6. Bảng d(i, S) của G2 trên ví dụ 4 điểm (tổng 33 giá trị; in từ run_all.py)"),
  P(`Ở dòng cuối, G2 so bốn khả năng xuất phát: đi CHO trước tốn 0,45 + 4,74 = 5,19; D3 trước 5,44; TVTL trước 6,25; CT trước 0,96 + 3,95 = ${vn(VDR.g2.kwh, 2)} kWh – nhỏ nhất. Truy vết J cho ${tourTxt(VDR.g2.tour)}: ${vn(VDR.g2.km, 1)} km, leo ${vn(VDR.g2.leo, 0)} m. Đáng chú ý, bước đầu tiên của G2 không phải lựa chọn rẻ nhất trước mắt (GA → CHO chỉ 0,45 kWh) – điều NN Greedy không bao giờ làm.`),
  IMG("vi_du.png", 600, 284),
  caption("Hình 2.3. Lộ trình G1 (trái, nét liền) và G2 (phải, nét đứt) trên đường bộ thật; số là thứ tự ghé"),
  P(["G1 tốn hơn tối ưu ", { t: `${vn((VDR.g1.kwh / VDR.g2.kwh - 1) * 100)}%`, b: true }, ` (${vn(VDR.g1.kwh - VDR.g2.kwh, 2)} kWh) trên tour này. Mọi con số trong mục 2.7–2.8 được in tự động bởi run_all.py (Phụ lục A).`]),
];

// ================= CHƯƠNG 3 =================
const ch3 = [
  H1("CHƯƠNG 3. PHÂN TÍCH VÀ CÀI ĐẶT"),
  H2("3.1. Độ phức tạp thời gian của G1"),
  B("Khởi tạo tour, left: O(n)."),
  B("Vòng while chạy n lần; lần thứ k quét n − k + 1 điểm còn lại để tìm min, mỗi phép so sánh O(1)."),
  B("Xóa điểm khỏi danh sách left: O(n − k + 1) với mảng Python (có thể O(1) nếu dùng mảng đánh dấu)."),
  F("T_G1(n) = O(n) + Σ_{k=1..n} 2·O(n − k + 1) = O(n(n + 1)) = Θ(n²)"),
  P("Mọi đầu vào cùng kích thước đều cần đúng n(n + 1)/2 lần xét ứng viên, nên không có trường hợp tốt hay xấu khác nhau. Với n = 4: 4 + 3 + 2 + 1 = 10 lần xét."),
  H2("3.2. Độ phức tạp thời gian của G2"),
  B("Số trạng thái (S, i) với i ∉ S: Σ_S (n − |S|) = n·2ⁿ⁻¹."),
  B("Mỗi trạng thái xét |S| điểm k ∈ S: tổng số phép cộng Σ_S |S|·(n − |S|) = n(n − 1)·2ⁿ⁻²."),
  B("Bước cuối d(GA, V) xét n khả năng; truy vết J: O(n)."),
  F("T_G2(n) = Θ(n²·2ⁿ)      (chính xác: n(n − 1)·2ⁿ⁻² + n phép cộng – so sánh)"),
  P("Với n = 4: 4·3·2² + 4 = 52 phép cộng, khoảng 5 lần G1. Tỉ số T(n + 1)/T(n) ≈ 2·((n + 1)/n)² → 2: mỗi điểm thêm vào làm thời gian tăng hơn gấp đôi. So với vét cạn (n! thứ tự, (n − 1)! nếu cố định đỉnh đầu như bài giảng): n = 10 cần khoảng 23 nghìn phép cộng thay vì 3,6 triệu thứ tự."),
  H2("3.3. Độ phức tạp bộ nhớ"),
  table(["Thuật toán", "Thời gian", "Bộ nhớ phụ", "Với n = 4", "Với n = 15"], [
    ["G1 NN Greedy", "Θ(n²)", "O(n)", "10 lần xét", "120 lần xét"],
    ["G2 Held–Karp DP", "Θ(n²·2ⁿ)", "Θ(n·2ⁿ): bảng d và J", "64 ô d", "491.520 ô d"],
  ], [2300, 1500, 2300, 1400, 1571]),
  caption("Bảng 3.1. Tóm tắt độ phức tạp (chưa tính ma trận chi phí (n+1)² dùng chung)"),
  H2("3.4. Tính đúng và tính tối ưu"),
  P(["G1 – bất biến vòng lặp: sau k vòng, tour gồm GA và đúng k điểm phân biệt của V, left gồm n − k điểm còn lại. Mỗi vòng chuyển đúng một điểm từ left sang tour nên khi dừng mọi điểm có mặt đúng một lần; thêm GA ở cuối cho chu trình hợp lệ. ", { t: "G1 không bảo đảm tối ưu", b: true }, ": ví dụ bài giảng cho 39 so với tối ưu 35."]),
  P(["G2 – tính đúng suy ra từ nguyên lý tối ưu: đường đi tối ưu từ i về GA qua S phải bắt đầu bằng một cung (i, k) với k ∈ S, rồi là đường đi tối ưu từ k về GA qua S ∖ {k}; công thức truy hồi xét mọi k nên đạt cực tiểu. Quy nạp theo |S| cho d(i, S) đúng với mọi S, và d(GA, V) là chi phí của chu trình tối ưu. ", { t: "G2 luôn tối ưu", b: true }, ". Hàm is_valid_tour kiểm tra lại lộ trình của cả hai thuật toán trên mọi bộ dữ liệu (0 vi phạm)."]),
  H2("3.5. Thuật toán nào tốt hơn, khi nào"),
  B(["Về chất lượng, ", { t: "G2 luôn tốt bằng hoặc hơn G1", b: true }, " – đây là kết luận lý thuyết, không cần thực nghiệm. Câu hỏi thực nghiệm là G1 kém bao nhiêu và kém nhiều khi nào."]),
  B("G1 có thể đạt đúng tối ưu khi các điểm xếp gần như theo một vòng quanh Ga và mỗi lựa chọn rẻ nhất trước mắt cũng là lựa chọn của lộ trình tối ưu."),
  B("G1 dễ kém nhiều khi chặng cuối về Ga bị ép đắt: điểm ghé cuối nằm xa hoặc thấp hơn Ga nhiều (phải leo dốc về), đúng tính cận thị ở mục 1.5.3."),
  B("Về thời gian, G1 luôn nhanh hơn. Với n = 4 cả hai chỉ vài micro-giây, nên G2 là lựa chọn đúng cho tour thực tế; khi n lớn (nhà xe ghép nhiều đoàn khách, n ≥ 15–20), thời gian và bộ nhớ hàm mũ của G2 vượt mức chấp nhận được trên điện thoại và NN Greedy trở thành lựa chọn duy nhất trong hai thuật toán."),
  H2("3.6. Dự đoán trước thực nghiệm"),
  P("Từ phân tích trên, nhóm nêu các giả thuyết trước khi chạy thực nghiệm, kèm điều kiện dự đoán đúng hoặc không đúng:", { noIndent: true }),
  table(["#", "Dự đoán", "Lý do", "Điều kiện"], [
    ["H1", "G2 tốn ít điện năng hơn G1 có ý nghĩa thống kê; G1 vượt tối ưu khoảng 5–10% như láng giềng gần nhất thường gặp", "G2 tối ưu; G1 cận thị (Bảng 1.1)", "Tour 4 điểm ngẫu nhiên; nhiều bộ có thể hòa nếu G1 tình cờ tối ưu"],
    ["H2", "G1 kém nhiều khi chặng cuối về Ga của G1 tốn nhiều điện", "Chặng cuối bị ép, không được chọn", "Tương quan dương giữa điện năng chặng cuối và mức G1 vượt tối ưu"],
    ["H3", "G1 Θ(n²); G2 Θ(n²·2ⁿ): thời gian G2 tăng khoảng 2,2–2,5 lần mỗi khi thêm 1 điểm", "Mục 3.1–3.2", "Đo n = 4 … 15 trên dữ liệu thật; G1 tới n = 1.600"],
    ["H4", "Với n = 4, G2 vẫn dưới 0,1 ms; G2 vượt 100 ms khi n khoảng 13–15", "Ngoại suy từ số phép cộng n(n − 1)·2ⁿ⁻² trên Python", "Máy thực nghiệm 2 vCPU"],
    ["H5", "Bỏ qua độ leo thì ước tính điện năng thấp hơn thực tế nhiều; kết luận H1 không đổi khi hệ số a, b sai ±30%", "100 m leo ≈ 6 km; G2 tối ưu với mọi hệ số", "Lộ trình có điểm khác độ cao Ga"],
  ], [600, 3300, 2400, 2771]),
  caption("Bảng 3.2. Các giả thuyết dự đoán (được kiểm chứng ở mục 4.12)"),
  H2("3.7. Mô tả chương trình"),
  H4("3.7.1. Kho Git và cấu trúc mã nguồn"),
  P(`Toàn bộ mã nguồn, dữ liệu thật đã tải sẵn, kết quả và hình được quản lý trong kho Git tsp-dalat (${GIT}). Ngôn ngữ Python 3, chỉ dùng numpy, scipy (kiểm định thống kê) và matplotlib (vẽ hình).`),
  ...code(`tsp-dalat/
├── README.md            mô tả, cách chạy, lưu ý dữ liệu
├── requirements.txt     numpy, scipy, matplotlib
├── Makefile             make all | quick | test | demo | clean
├── run_all.py           TÁI TẠO TOÀN BỘ: kiểm thử → thực nghiệm → hình
├── demo.py              demo tại chỗ (vài giây)
├── data/                places.csv, osrm_table.json, legs.json, geom.json (dữ liệu thật)
├── src/model.py         đọc dữ liệu, mô hình điện năng 2 hệ số
├── src/algorithms.py    G1 NN Greedy, G2 Held–Karp DP, kiểm tra lộ trình
├── src/instances.py     sinh bộ 4 điểm từ điểm thật; bộ tổng hợp cỡ lớn
├── src/experiments.py   9 thí nghiệm, kiểm định Wilcoxon/Pratt/dấu, Holm
├── src/plots.py         hình cho báo cáo (in đen trắng được) và slide
├── map/                 bản đồ tương tác (make_html.py → lo_trinh_tham_quan_da_lat.html)
├── report/              mã dựng báo cáo Word và slide từ kết quả
├── tests/test_algorithms.py   kiểm thử đơn vị
├── results/             summary.txt, test.csv, wilcoxon.csv, scaling*.csv, results.json
└── figures/             *.png`),
  H4("3.7.2. Tái tạo bằng một lệnh"),
  ...code(`git clone ${GIT}
cd tsp-dalat
pip install -r requirements.txt
python run_all.py          # ≈ 10 giây; thêm --quick để chạy nhanh khi demo
python map/make_html.py    # tạo bản đồ tương tác`),
  P("run_all.py chạy kiểm thử đơn vị trước; nếu có kiểm thử thất bại thì dừng. Sau đó chạy 9 thí nghiệm (Bảng 3.5) và vẽ toàn bộ hình. Mọi bộ dữ liệu sinh từ seed cố định nên các con số chất lượng (km, kWh, p-value) được tái tạo chính xác; chỉ thời gian tính thay đổi theo máy. Bảng, số liệu trong báo cáo này được sinh tự động từ results/ bằng report/build_report.js nên luôn khớp với kết quả chạy."),
  H4("3.7.3. Các mô-đun"),
  table(["Tệp", "Chức năng chính", "Hàm/lớp"], [
    ["src/model.py", "Đọc 4 tệp dữ liệu, tạo ma trận D (km), T (phút), UP/DOWN (m), E (kWh)", "Network, leg_energy, tour_metrics"],
    ["src/algorithms.py", "G1 NN Greedy, G2 Held–Karp DP; vét cạn chỉ dùng trong kiểm thử", "greedy_nn, dp_tsp, brute_force, is_valid_tour"],
    ["src/instances.py", "Sinh bộ 4 điểm ngẫu nhiên từ 27 điểm thật (lọc trùng); bộ tổng hợp cỡ lớn", "make_instance, distinct_instances, make_synthetic"],
    ["src/experiments.py", "9 thí nghiệm, kiểm định, ghi kết quả", "run, wilcoxon_report, holm, dp_levels, timed"],
    ["src/plots.py", "Vẽ 8 hình, mỗi hình hai bản sáng/tối", "make_all"],
  ], [2100, 4600, 2371]),
  caption("Bảng 3.3. Các mô-đun của chương trình"),
  H4("3.7.4. Mã nguồn hai thuật toán"),
  ...code(SRC("src/algorithms.py").split("def tour_cost")[0].split("from itertools import permutations")[1].trim()),
  P("Hàm dp_tsp có tham số table (tùy chọn) trả về bảng d và J để in vết như Bảng 2.4–2.6; greedy_nn có tham số trace ghi chi phí của mọi ứng viên ở mỗi bước. Bản đồ tương tác dùng cùng hai thuật toán viết lại bằng JavaScript."),
  H4("3.7.5. Kiểm thử"),
  table(["Kiểm thử", "Nội dung"], [
    ["test_physics", "Leo dốc tốn điện hơn đường bằng; E(1 km, 0 m) = a; E(0 km, 100 m) = 100·b"],
    ["test_data", "km > 0, mét leo ≥ 0 với mọi cặp; mét leo chiều đi bằng mét xuống chiều về"],
    ["test_lecture_example", "Ví dụ bài giảng: G2 cho 1 → 2 → 4 → 3 → 1 = 35; G1 cho 39"],
    ["test_valid_tours", "G1, G2 cho lộ trình hợp lệ trên 200 bộ 4 điểm"],
    ["test_dp_equals_bruteforce", "G2 bằng vét cạn mọi hoán vị trên 60 bộ ngẫu nhiên 1–7 điểm"],
    ["test_greedy_not_better_than_dp", "G1 không bao giờ tốt hơn G2 trên 200 bộ 4 điểm"],
  ], [3300, 5771]),
  caption("Bảng 3.4. Kiểm thử đơn vị (tests/test_algorithms.py; 6/6 đạt)"),
  H4("3.7.6. Demo tại chỗ và bản đồ tương tác"),
  P("Lệnh python demo.py in vết chạy ví dụ bài giảng và ví dụ Đà Lạt 4 điểm, rồi so sánh G1, G2 trên một bộ 4 điểm ngẫu nhiên; python demo.py 7 dùng seed 7. Bản đồ tương tác map/lo_trinh_tham_quan_da_lat.html (mở bằng trình duyệt, không cần mạng) cho phép chọn 4 điểm, chạy từng bước G1, xem bảng d(i, S) của G2 và so điện năng hai lộ trình."),
  H4("3.7.7. Quy trình của run_all.py"),
  table(["Bước", "Việc thực hiện", "Đầu ra"], [
    ["0", "Chạy 6 kiểm thử đơn vị; dừng nếu có kiểm thử thất bại", "báo cáo kiểm thử"],
    ["1–2", "Cấu hình máy, tham số; ví dụ bài giảng và ví dụ Đà Lạt (bảng d(i, S))", "results/summary.txt"],
    ["3", `So sánh G1 – G2 trên ${NT} bộ 4 điểm; Wilcoxon, Pratt, kiểm định dấu, Holm cho 5 chỉ tiêu`, "results/test.csv, wilcoxon.csv"],
    ["3b", "Mức G1 vượt tối ưu trên toàn bộ 17.550 bộ 4 điểm", "results/results.json"],
    ["4", "Khi nào NN Greedy kém nhiều: tương quan Spearman, chia nhóm", "results/results.json"],
    ["5", "Ý nghĩa thực tế: kWh, km, phút, tiền điện mỗi tour và mỗi năm", "results/results.json"],
    ["6", "Độ nhạy theo hai hệ số a, b (×0,7 / ×1 / ×1,3)", "results/results.json"],
    ["7", "Vai trò địa hình: tối ưu theo km so với tối ưu theo kWh", "results/results.json"],
    ["8", "Thời gian tính G1, G2 với n = 4 … 15; G1 tới n = 1.600", "results/scaling*.csv"],
    ["9", "Case study tour phổ biến; vẽ 8 hình × 2 bản", "figures/*.png"],
  ], [800, 5500, 2771]),
  caption("Bảng 3.5. Các bước của run_all.py (tổng thời gian khoảng 10 giây)"),
];

// ================= CHƯƠNG 4 =================
const WE = WX("điện"), WK = WX("quãng"), WL = WX("độ cao"), WP = WX("thời gian chạy xe"), WT = WX("thời gian tính");
const nn = (x) => Number(x).toLocaleString("vi-VN");
const GRL = WH.groups[WH.groups.length - 1], GR0 = WH.groups[0];
const DPR = SC.dp, DP4 = DPR[0];
const ch4 = [
  H1("CHƯƠNG 4. THỰC NGHIỆM VÀ KẾT LUẬN"),
  H2("4.1. Cấu hình máy và dữ liệu"),
  table(["Thành phần", "Cấu hình"], [
    ["CPU", "Intel Xeon @ 2,30 GHz, 2 vCPU (máy ảo đám mây)"], ["RAM", "7,8 GB"], ["Hệ điều hành", "Linux 6.18 x86_64 (glibc 2.39)"],
    ["Phần mềm", "Python 3.13.18; numpy 2.5.3; scipy 1.18.1; matplotlib"],
    ["Đo thời gian", "time.perf_counter, đơn luồng; n = 4: trung vị 5 lần đo, mỗi lần 200 lượt chạy; n lớn: trung vị 1–5 lần"],
  ], [2200, 6871]),
  caption("Bảng 4.1. Cấu hình máy thực nghiệm (run_all.py tự ghi vào results/summary.txt)"),
  table(["Tập dữ liệu", "Số bộ", "Mỗi bộ", "Seed", "Dùng cho"], [
    ["Kiểm định chính", String(NT), "Ga + 4 điểm ngẫu nhiên, không trùng nhau", "2000+", "So sánh, kiểm định, ý nghĩa thực tế, độ nhạy, địa hình"],
    ["Toàn bộ", nn(AL.N), "mọi cách chọn 4 trong 27 điểm", "–", "Kiểm tra độ vững của kết luận"],
    ["Đo thời gian (thật)", String(DPR.length), "n = 4 … 15 điểm thật", "500 + n", "Thời gian G1, G2 theo n"],
    ["Đo thời gian (tổng hợp)", String(SC.rows.length), `n = ${SC.rows.map((r) => nn(r.n)).join("; ")}`, "7", "Thời gian G1 tới n lớn"],
    ["Ví dụ, case study", "3", "ma trận bài giảng; 2 tour Đà Lạt cố định", "–", "Minh họa, demo"],
  ], [2000, 800, 2700, 900, 2671]),
  caption("Bảng 4.2. Các tập dữ liệu thực nghiệm (mọi khoảng cách, độ cao là số đo thật, trừ bộ tổng hợp)"),
  P(`Mỗi bộ dữ liệu là một tour: xuất phát từ Ga Đà Lạt, ghé 4 điểm tham quan rồi quay về Ga. Bốn điểm được chọn ngẫu nhiên đều trong 27 điểm của Bảng 2.1 bằng seed cố định; các bộ trùng nhau bị loại. Tour tối ưu trung bình dài khoảng ${vn(ALL.km_g2, 0)} km, phải leo khoảng ${vn(ALL.leo_g2, 0)} m và chạy xe khoảng ${vn(ALL.phut_g2, 0)} phút – cỡ một buổi tham quan.`),
  P("Tham số: hai thuật toán không có tham số cần tinh chỉnh (G1 chỉ có quy tắc hòa “chọn chỉ số nhỏ hơn”, G2 tối ưu). Tham số của thực nghiệm là hai hệ số điện năng a = 0,14 kWh/km và b = 0,0083 kWh/m; vì đây là giả định, mục 4.8 kiểm tra độ nhạy của kết luận khi a, b sai ±30%."),
  H2("4.2. Thiết kế thực nghiệm"),
  B(`Thiết kế cặp đôi: trên mỗi bộ, G1 và G2 chạy cùng 4 điểm và cùng ma trận E nên kết quả tạo thành ${NT} cặp.`),
  B("Chỉ tiêu: điện năng (kWh, chỉ tiêu chính – cũng là hàm mục tiêu của cả hai), quãng đường (km), tổng mét leo, thời gian chạy xe theo OSRM (phút) và thời gian tính (µs)."),
  B("Kiểm định chính: Wilcoxon dấu-hạng cặp đôi, α = 0,05, hai phía và một phía (H1: G1 > G2), cỡ hiệu ứng r = Z/√N'."),
  B("Kiểm định bổ sung: Wilcoxon kiểu Pratt (giữ cặp hòa khi xếp hạng) và kiểm định dấu (chỉ đếm số bộ thắng/thua), để kết luận không phụ thuộc cách xử lý cặp hòa; hiệu chỉnh Holm cho 5 chỉ tiêu."),
  H2("4.3. Kết quả chính"),
  table(["Chỉ tiêu (trung bình mỗi tour)", "G1 NN Greedy", "G2 Held–Karp DP", "Chênh lệch"], [
    ["Điện năng (kWh)", vn(ALL.kwh_g1, 2), vn(ALL.kwh_g2, 2), "−" + vn(gainAll) + "%"],
    ["Quãng đường (km)", vn(ALL.km_g1, 1), vn(ALL.km_g2, 1), pct(ALL.km_g1, ALL.km_g2)],
    ["Mét phải leo (m)", vn(ALL.leo_g1, 0), vn(ALL.leo_g2, 0), pct(ALL.leo_g1, ALL.leo_g2)],
    ["Thời gian chạy xe theo OSRM (phút)", vn(ALL.phut_g1, 1), vn(ALL.phut_g2, 1), pct(ALL.phut_g1, ALL.phut_g2)],
    ["Chặng cuối về Ga (km)", vn(WH.ve_g1, 2), vn(WH.ve_g2, 2), pct(WH.ve_g1, WH.ve_g2)],
    ["Thời gian tính (µs)", vn(ALL.us_g1, 2), vn(ALL.us_g2, 2), "× " + vn(ALL.us_g2 / ALL.us_g1, 1)],
  ], [3800, 1700, 2000, 1571]),
  caption(`Bảng 4.3. Trung bình trên ${NT} bộ 4 điểm kiểm định`),
  P(`G1 vượt tối ưu trung bình ${vn(ALL.gap, 1)}% (trung vị ${vn(R.gap_med, 1)}%, tối đa ${vn(R.gap_max, 1)}%) và chỉ đạt đúng tối ưu ở ${R.opt_g1}/${NT} bộ. Mức này nằm trong khoảng thường gặp của láng giềng gần nhất (Bảng 1.1). Lộ trình tối ưu cũng ngắn hơn ${vn(ALL.km_g1 - ALL.km_g2, 1)} km và ít leo hơn ${vn(ALL.leo_g1 - ALL.leo_g2, 0)} m. Chặng cuối về Ga của G1 dài gấp ${vn(WH.ve_g1 / WH.ve_g2, 1)} lần của G2 – dấu hiệu của tính cận thị: G1 để điểm xa tới cuối. Đổi lại G2 chậm hơn khoảng ${vn(ALL.us_g2 / ALL.us_g1, 0)} lần, nhưng vẫn chỉ khoảng ${vn(ALL.us_g2, 0)} µs.`),
  IMG("ket_qua.png", 600, 218),
  caption("Hình 4.1. Trái: điện năng của G1 so với G2 trên từng bộ (điểm trên đường chéo là G1 đạt tối ưu); phải: mức G1 vượt tối ưu theo chênh lệch độ cao trong tour"),
  H2("4.4. Kiểm định thống kê (α = 0,05)"),
  tableS(["Chỉ tiêu", "G2 tốt hơn / hòa / kém", "N'", "p Wilcoxon (2 phía)", "p Pratt", "p kiểm định dấu", "p Holm", "r"],
    R.wilcoxon.map((d) => [d.metric.replace(/ \(.*\)/, ""), `${d.thang} / ${d.hoa} / ${d.thua}`, String(d.n_khac0), sci(d.p_2phia), sci(d.p_pratt), sci(d.p_dau), sci(d.p_holm), vn(d.r, 2)]),
    [1900, 1300, 500, 1250, 1100, 1150, 1100, 771], [0, 1]),
  caption(`Bảng 4.4. Kiểm định cặp đôi trên ${NT} cặp (trích results/wilcoxon.csv; N' = số cặp khác 0; Holm hiệu chỉnh cho 5 chỉ tiêu)`),
  P(`Với chỉ tiêu chính là điện năng: G2 tốt hơn ở ${WE.thang} bộ, hòa ${WE.hoa} bộ (G1 tình cờ tối ưu), kém 0 bộ. Kiểm định Wilcoxon trên N' = ${WE.n_khac0} cặp cho W = ${vn(WE.W, 0)}, p hai phía = ${sci(WE.p_2phia)}, p một phía = ${sci(WE.p_1phia)} < 0,05: bác bỏ H0, G2 tốn ít điện hơn có ý nghĩa thống kê, cỡ hiệu ứng r ≈ ${vn(WE.r, 2)} (lớn). Kết luận không đổi khi giữ cặp hòa (Pratt, p = ${sci(WE.p_pratt)}), khi chỉ đếm thắng/thua (kiểm định dấu, p = ${sci(WE.p_dau)}) và sau hiệu chỉnh Holm.`),
  P(`Quãng đường, mét leo và thời gian chạy xe cũng giảm có ý nghĩa, dù G2 không tối ưu trực tiếp các chỉ tiêu này: có ${WK.thua} bộ lộ trình tối ưu điện năng lại dài hơn lộ trình NN Greedy (đi đường xa hơn để tránh leo dốc), và ${WP.thua} bộ chạy xe lâu hơn. Với thời gian tính, kiểm định có ý nghĩa theo chiều ngược lại: G1 nhanh hơn ở cả ${WT.thua}/${NT} bộ.`),
  H2("4.5. Kiểm tra trên toàn bộ 17.550 bộ"),
  P(`Để chắc kết luận không phụ thuộc vào ${NT} bộ đã rút, nhóm chạy cả hai thuật toán trên mọi cách chọn 4 trong 27 điểm:`),
  table(["Chỉ số", "Giá trị"], [
    ["Số bộ G1 đạt đúng tối ưu", `${nn(AL.opt)} / ${nn(AL.N)} (${vn(AL.opt / AL.N * 100, 1)}%)`],
    ["G1 vượt tối ưu trung bình", vn(AL.mean, 2) + "%"],
    ["Trung vị / phân vị 90 / phân vị 99", `${vn(AL.q["50"], 2)}% / ${vn(AL.q["90"], 2)}% / ${vn(AL.q["99"], 2)}%`],
    ["Tối đa", vn(AL.max, 1) + "%"],
    ["Tỉ lệ bộ G1 vượt tối ưu > 1% / > 5% / > 10% / > 20%", ["1", "5", "10", "20"].map((k) => vn(AL.over[k] * 100, 1) + "%").join(" / ")],
  ], [5200, 3871]),
  caption(`Bảng 4.5. Mức G1 vượt tối ưu trên toàn bộ ${nn(AL.N)} tour 4 điểm`),
  IMG("sai_lech.png", 520, 234),
  caption(`Hình 4.2. Phân phối mức điện năng G1 vượt tối ưu trên ${nn(AL.N)} bộ (G2 luôn 0%)`),
  P(`Kết quả toàn bộ (trung bình ${vn(AL.mean, 1)}%) gần với mẫu ${NT} bộ (${vn(ALL.gap, 1)}%). Phân phối lệch phải: phần lớn tour G1 chỉ kém vài phần trăm, nhưng khoảng ${vn(AL.over["10"] * 100, 0)}% số tour kém hơn 10% và có tour kém tới ${vn(AL.max, 0)}%. Với tour 4 điểm, dùng G1 thay cho G2 không có lợi gì đáng kể về thời gian nhưng có rủi ro mất nhiều điện năng.`),
  H2("4.6. Khi nào NN Greedy kém nhiều?"),
  P(`Dự đoán H2 (mục 3.6) cho rằng G1 kém nhiều khi chặng cuối về Ga của G1 tốn nhiều điện. Thực nghiệm không xác nhận: hệ số tương quan hạng Spearman giữa điện năng chặng cuối của G1 và mức G1 vượt tối ưu là ρ = ${vn(WH.rho_last, 2)} (p = ${sci(WH.p_last)}), yếu và còn ngược dấu dự đoán. Lý do: chặng cuối đắt thường là chặng leo dốc từ điểm thấp (thác Prenn, Datanla) về Ga – lộ trình tối ưu cũng phải leo đoạn đó ở một lúc nào đó, nên chặng cuối đắt không đồng nghĩa với lựa chọn sai.`),
  P("Phân tích khám phá (không phải dự đoán trước) cho thấy yếu tố liên quan rõ hơn là chênh lệch độ cao giữa các điểm trong tour (kể cả Ga):"),
  table(["Chênh lệch độ cao trong tour", "Số bộ", "G1 vượt tối ưu TB", "Tối đa", "G1 đạt tối ưu", "Phần điện để leo dốc"], WH.groups.map((x) => [x.nhom, String(x.so_bo), vn(x.vuot, 1) + "%", vn(x.vuot_max, 1) + "%", String(x.toi_uu), vn(x.leo_share, 0) + "%"]), [2600, 900, 1600, 1100, 1300, 1571]),
  caption("Bảng 4.6. Mức G1 vượt tối ưu theo chênh lệch độ cao trong tour"),
  P(`Spearman ρ = ${vn(WH.rho, 2)} (p = ${sci(WH.p)}): tour càng bằng phẳng, NN Greedy càng kém. Giải thích: khi các điểm cùng độ cao (trong nội thành), chi phí gần như tỉ lệ với km và lỗi cận thị của NN Greedy thể hiện đầy đủ (G1 vượt tối ưu ${vn(GR0.vuot, 1)}%); khi tour có chênh cao lớn, khoảng một nửa điện năng là để leo dốc, mà tổng độ leo của lộ trình khép kín gần như không phụ thuộc thứ tự (mục 4.9), nên mọi thứ tự đều tốn gần như nhau và mức vượt tối ưu chỉ còn ${vn(GRL.vuot, 1)}%. Kết luận này là quan sát sau thực nghiệm, cần kiểm chứng lại trên dữ liệu mới.`),
  H2("4.7. Ý nghĩa thực tế"),
  P(`Ý nghĩa thống kê không đồng nghĩa với ý nghĩa thực tế, nên nhóm quy đổi mức chênh lệch ra đơn vị vận hành. Giá bán lẻ điện bình quân của EVN từ ngày 1/11/2026 là ${vn(R.price, 1)} đồng/kWh (chưa VAT) [27]; giả định mỗi xe chạy 2 tour mỗi ngày, 365 ngày mỗi năm.`),
  table(["Đại lượng", "Mỗi tour", `Mỗi năm, 1 xe (${nn(R.tours_year)} tour)`], [
    ["Điện năng tiết kiệm (kWh)", vn(PR.dkwh, 2) + ` (${vn(gainAll)}%)`, vn(PR.kwh_year, 0)],
    ["Tiền điện tiết kiệm (đồng)", nn(Math.round(PR.vnd_tour)), nn(Math.round(PR.vnd_year / 1000) * 1000)],
    ["Quãng đường ngắn hơn (km)", vn(PR.dkm, 1), nn(Math.round(PR.dkm * R.tours_year))],
    ["Thời gian chạy xe ít hơn (phút)", vn(PR.dphut, 1), nn(Math.round(PR.dphut * R.tours_year / 60)) + " giờ"],
  ], [3500, 2500, 3071]),
  caption("Bảng 4.7. Quy đổi mức G2 tiết kiệm so với G1 ra đơn vị vận hành"),
  P(`Tiền điện tiết kiệm mỗi tour chỉ khoảng ${nn(Math.round(PR.vnd_tour))} đồng – nhỏ so với giá vé. Lợi ích thực tế đáng kể hơn nằm ở quãng đường và thời gian: khoảng ${nn(Math.round(PR.dkm * R.tours_year))} km và ${nn(Math.round(PR.dphut * R.tours_year / 60))} giờ chạy xe mỗi năm mỗi xe, kéo theo hao mòn lốp, phanh, pin và công tài xế. Ngoài ra rủi ro nằm ở đuôi phân phối: với tour ${PR.worst.diem.replace(/-/g, ", ")}, G1 tốn ${vn(PR.worst.kwh_g1, 2)} kWh so với tối ưu ${vn(PR.worst.kwh_g2, 2)} kWh (vượt ${vn(PR.worst.gap, 0)}%) và dài hơn ${vn(PR.worst.km_g1 - PR.worst.km_g2, 1)} km – mức chênh có thể quyết định xe có phải sạc giữa chừng hay không. Vì G2 chạy chưa tới 0,1 ms, không có lý do để dùng G1 cho tour 4 điểm.`),
  H2("4.8. Độ nhạy theo hai hệ số điện năng"),
  P("Hai hệ số a, b là giả định (mục 2.2). Nhóm nhân từng hệ số với 0,7; 1 và 1,3 (9 tổ hợp), tính lại ma trận E và chạy lại cả hai thuật toán trên cùng 120 bộ:"),
  table(["Tổ hợp", "G1 vượt tối ưu TB", "G1 đạt tối ưu", "Lộ trình tối ưu đổi so với gốc", "p Wilcoxon"], SE.map((x) => [`a × ${vn(x.fa)}, b × ${vn(x.fb)}`, vn(x.gap, 2) + "%", `${x.opt}/${NT}`, `${x.doi_thu_tu}/${NT}`, sci(x.p)]), [2300, 1800, 1500, 2100, 1371]),
  caption("Bảng 4.8. Độ nhạy của kết quả theo hai hệ số điện năng"),
  IMG("do_nhay.png", 330, 248),
  caption("Hình 4.3. Mức G1 vượt tối ưu trung bình theo 9 tổ hợp hệ số"),
  P(`Mức G1 vượt tối ưu chỉ dao động trong khoảng ${vn(Math.min(...SE.map((x) => x.gap)), 1)}–${vn(Math.max(...SE.map((x) => x.gap)), 1)}%, và ở mọi tổ hợp p < 0,05: kết luận chính không phụ thuộc vào giá trị chính xác của hai hệ số. Khi a và b cùng nhân một hệ số, kết quả không đổi (chi phí chỉ nhân một hằng số). Lộ trình tối ưu đổi ở tối đa ${Math.max(...SE.map((x) => x.doi_thu_tu))}/${NT} bộ (khi tăng a, giảm b): tỉ lệ giữa hai hệ số có ảnh hưởng tới thứ tự đi, nên để dùng thực tế cần đo hai hệ số trên xe thật.`),
  H2("4.9. Vai trò của địa hình"),
  B(["Nếu ước tính điện năng chỉ theo km (a·km, bỏ qua độ leo), con số ước tính ", { t: `thấp hơn thực tế trung bình ${vn(FL.under)}%`, b: true }, " – gần một nửa điện năng là để leo dốc."]),
  B([`Tuy vậy, lộ trình ngắn nhất theo km (Held–Karp DP trên ma trận km) chỉ tốn điện hơn lộ trình tối ưu theo kWh trung bình ${vn(FL.excess, 2)}% (tối đa ${vn(FL.excess_max)}%), dù thứ tự khác nhau ở ${FL.differ}/${FL.N} bộ. Lộ trình khép kín về Ga nên tổng độ leo gần như cố định – xuống bao nhiêu thì phải leo lại bấy nhiêu.`]),
  P("Kết luận thực tế: địa hình phải có trong mô hình để ước tính đúng điện năng (và quyết định sạc), còn để chọn thứ tự đi thì quãng đường là thước đo gần đủ tốt. Điều quan trọng hơn là dùng thuật toán tối ưu thay vì NN Greedy."),
  H2("4.10. Thời gian tính theo n"),
  table(["n", "G1 NN Greedy (µs)", "G2 Held–Karp DP (ms)", "Số ô bảng d = n·2ⁿ", "n", "G1 NN Greedy (µs)", "G2 Held–Karp DP (ms)", "Số ô bảng d = n·2ⁿ"],
    DPR.slice(0, DPR.length / 2).map((r, i) => { const q = DPR[i + DPR.length / 2]; const f = (x) => [String(x.n), vn(x.ms_g1 * 1000, 1), x.ms_g2 < 1 ? vn(x.ms_g2, 3) : vn(x.ms_g2, 1), nn(x.o_dp)]; return [...f(r), ...f(q)]; }),
    [500, 1100, 1350, 1585, 500, 1100, 1350, 1586]),
  caption("Bảng 4.9. Thời gian tính trên dữ liệu thật, n = 4 … 15 điểm tham quan"),
  IMG("thoi_gian.png", 600, 218),
  caption("Hình 4.4. Trái: G1 và G2 với n = 4 … 15 (thang log); phải: G1 tới n = 1.600 trên bộ tổng hợp (thang log–log)"),
  P(`Thời gian G2 tăng ${vn(Math.min(...SC.ratio), 1)}–${vn(Math.max(...SC.ratio), 1)} lần mỗi khi thêm một điểm, khớp tỉ số lý thuyết 2·((n + 1)/n)² ≈ 2,3–2,6 (mục 3.2); hồi quy log(T/n²) theo n cho hệ số ${vn(SC.base2, 2)}·log 2, tức đúng bậc 2ⁿ. G2 vượt 100 ms từ n = ${SC.n100}; ngoại suy theo n²·2ⁿ, n = 20 cần khoảng ${vn(SC.ext["20"], 0)} giây và n = 25 khoảng ${vn(SC.ext["25"] / 60, 0)} phút. G1 có hệ số góc log–log ${vn(SC.slope_g1, 2)} (bậc hai) và chỉ mất ${vn(SC.rows[SC.rows.length - 1].ms_g1, 0)} ms với 1.600 điểm. Ranh giới thực tế: với tour tới khoảng 12–13 điểm nên dùng G2 (dưới 100 ms); từ khoảng 20 điểm trở lên chỉ G1 còn dùng được trong thời gian thực.`),
  H2("4.11. Case study: tour phổ biến 4 điểm"),
  P("Tour gồm Hồ Xuân Hương (trung tâm), thác Datanla và thác Prenn (phía nam, đèo Prenn) và khu du lịch Langbiang (phía bắc, cách Ga 14,5 km) – bốn điểm thường có trong các tour một ngày. Tour được chọn trước theo mức phổ biến, không theo kết quả."),
  table(["Thuật toán", "Lộ trình", "km", "Phút", "Leo (m)", "kWh"], ["G1", "G2"].map((k) => [k === "G1" ? "G1 NN Greedy" : "G2 Held–Karp DP", tourTxt(CS[k].tour), vn(CS[k].km, 1), vn(CS[k].phut, 0), vn(CS[k].leo, 0), vn(CS[k].kwh, 2)]), [2000, 3171, 900, 900, 1000, 1100]),
  caption("Bảng 4.10. Hai lộ trình của tour Hồ Xuân Hương – Datanla – Prenn – Langbiang"),
  IMG("case_study.png", 470, 338),
  caption("Hình 4.5. Lộ trình G1 (nét liền) và G2 (nét đứt) trên đường bộ thật; số là thứ tự ghé"),
  P(`G1 đi các điểm rẻ trước (Hồ Xuân Hương, Datanla, Prenn), rồi từ thác Prenn ở phía nam phải đi xuyên thành phố lên Langbiang và quay về: ${vn(CS.G1.km, 1)} km, ${vn(CS.G1.kwh, 2)} kWh. G2 đi xuống thác Prenn trước, lên Datanla, sang Langbiang rồi về qua Hồ Xuân Hương: ngắn hơn ${vn(CS.G1.km - CS.G2.km, 1)} km, leo ít hơn ${vn(CS.G1.leo - CS.G2.leo, 0)} m và tiết kiệm ${g(CS.G1.kwh, CS.G2.kwh)}% điện năng.`),
  H2("4.12. Đối chiếu dự đoán"),
  table(["#", "Dự đoán", "Kết quả thực nghiệm", "Đánh giá"], [
    ["H1", "G2 tốn ít điện hơn có ý nghĩa; G1 vượt tối ưu khoảng 5–10%", `G1 vượt tối ưu ${vn(ALL.gap, 1)}% (toàn bộ: ${vn(AL.mean, 1)}%); p = ${sci(WE.p_2phia)}`, "Đúng"],
    ["H2", "G1 kém nhiều khi chặng cuối về Ga tốn nhiều điện", `ρ = ${vn(WH.rho_last, 2)}: yếu, ngược dấu; yếu tố rõ hơn là chênh cao (ρ = ${vn(WH.rho, 2)})`, "Sai"],
    ["H3", "G1 Θ(n²); G2 tăng 2,2–2,5 lần mỗi điểm", `Hệ số góc G1 ${vn(SC.slope_g1, 2)}; tỉ số G2 ${vn(Math.min(...SC.ratio), 1)}–${vn(Math.max(...SC.ratio), 1)}`, "Đúng"],
    ["H4", "n = 4: G2 < 0,1 ms; vượt 100 ms khi n ≈ 13–15", `n = 4: ${vn(DP4.ms_g2, 3)} ms; vượt 100 ms từ n = ${SC.n100}`, "Đúng"],
    ["H5", "Bỏ qua độ leo ước tính thấp nhiều; kết luận vững khi a, b ±30%", `Thấp hơn ${vn(FL.under)}%; 9/9 tổ hợp p < 0,05`, "Đúng"],
  ], [600, 3000, 3871, 1600]),
  caption("Bảng 4.11. Đối chiếu dự đoán (Bảng 3.2) với kết quả"),
  P("Bốn trên năm dự đoán đúng. Dự đoán H2 sai cho thấy trực giác “cận thị ⇒ chặng cuối đắt” chưa đủ khi chi phí có thành phần leo dốc: chặng leo dốc là chi phí bắt buộc chứ không phải lỗi của NN Greedy. Đây là phát hiện có giá trị nhất của phần thực nghiệm và là lý do cần kiểm chứng dự đoán bằng dữ liệu thật."),
  H2("4.13. Hạn chế và mối đe dọa tính hợp lệ"),
  B("Hai hệ số điện năng là giả định; con số kWh tuyệt đối chỉ mang tính minh họa. Mục 4.8 cho thấy kết luận so sánh vững, nhưng thứ tự đi tối ưu có thể đổi ở một phần bộ khi tỉ lệ a : b đổi."),
  B("Độ leo lấy từ DEM 90 m dọc tuyến OSRM nên mỗi chặng có thể sai vài chục mét; ma trận leo dùng cùng hình dạng tuyến cho hai chiều."),
  B("Thực nghiệm chính chỉ xét tour 4 điểm theo yêu cầu đề tài; phân tích thời gian n = 4 … 15 cho biết phạm vi dùng được của G2 nhưng chưa so chất lượng ở các cỡ đó."),
  B("Kết luận về chênh lệch độ cao (mục 4.6) là phân tích khám phá sau khi có dữ liệu, chưa phải giả thuyết được kiểm chứng độc lập."),
  B("Chưa xét giờ mở cửa, thời gian tham quan tại điểm, kẹt xe theo giờ và giới hạn pin; mô hình là TSP thuần. Thời gian đo bằng Python trên máy ảo 2 vCPU nên chỉ tỉ lệ và bậc tăng là có ý nghĩa."),
  H2("4.14. Kết luận"),
  P("Tiểu luận đã mô hình hóa bài toán lập lộ trình xe điện tham quan Đà Lạt thành TSP có hướng trên dữ liệu thật: 27 điểm tham quan và Ga Đà Lạt, quãng đường ô tô OSRM, độ cao phải leo dọc đường từ Copernicus DEM, chi phí là điện năng theo địa hình với hai hệ số. Hai thuật toán thuộc hai phương pháp thiết kế của học phần được cài đặt trên cùng ma trận chi phí: G1 – Nearest Neighbor Greedy (tham lam láng giềng gần nhất), Θ(n²); G2 – Held–Karp DP với hàm d(i, S) như bài giảng, Θ(n²·2ⁿ), luôn tối ưu."),
  P(`Trên ${NT} tour 4 điểm, G1 tốn hơn tối ưu trung bình ${vn(ALL.gap, 1)}%, chỉ đạt tối ưu ở ${R.opt_g1} bộ; G2 tốt hơn ở ${WE.thang} bộ và không kém ở bộ nào, có ý nghĩa thống kê theo Wilcoxon (p = ${sci(WE.p_2phia)}, r ≈ ${vn(WE.r, 2)}), vững với kiểu Pratt, kiểm định dấu, hiệu chỉnh Holm, kiểm tra trên toàn bộ ${nn(AL.N)} bộ và khi hai hệ số sai ±30%. Về thực tế, mỗi năm một xe đi ngắn hơn khoảng ${nn(Math.round(PR.dkm * R.tours_year))} km. NN Greedy kém nhiều nhất ở tour bằng phẳng trong nội thành. Với tour 4 điểm, G2 chỉ mất khoảng ${vn(ALL.us_g2, 0)} µs nên là lựa chọn đúng; NN Greedy chỉ cần thiết khi số điểm vượt khoảng 15–20, khi thời gian Held–Karp DP tăng theo hàm mũ.`),
  P("Về mặt học thuật, tiểu luận minh họa quy trình phân tích và đánh giá thuật toán: phân tích lý thuyết, nêu dự đoán trước, kiểm chứng bằng thực nghiệm có kiểm định thống kê, và ghi nhận trung thực cả dự đoán sai (H2)."),
  H2("4.15. Hướng phát triển"),
  B("So sánh chất lượng ở các cỡ n = 5 … 15 và thêm nhánh cận để so với Held–Karp DP về thời gian."),
  B("Thêm giờ mở cửa và thời gian tham quan tại điểm (TSP với cửa sổ thời gian, bài toán thiết kế chuyến đi du lịch [7])."),
  B("Ràng buộc dung lượng pin và điểm sạc (bài toán định tuyến xe điện [8]); đo hai hệ số điện năng trên xe thật."),
  B("Cải tiến lời giải NN Greedy bằng tìm kiếm cục bộ 2-opt [14] cho tour nhiều điểm, nhiều xe (VRP) với thuật toán tiết kiệm Clarke–Wright [9]."),
];

const refs = [
  "D. L. Applegate, R. E. Bixby, V. Chvátal, and W. J. Cook, The Traveling Salesman Problem: A Computational Study. Princeton, NJ, USA: Princeton Univ. Press, 2006.",
  "T. H. Cormen, C. E. Leiserson, R. L. Rivest, and C. Stein, Introduction to Algorithms, 4th ed. Cambridge, MA, USA: MIT Press, 2022.",
  "R. M. Karp, “Reducibility among combinatorial problems,” in Complexity of Computer Computations, R. E. Miller and J. W. Thatcher, Eds. New York, NY, USA: Plenum, 1972, pp. 85–103.",
  "M. R. Garey and D. S. Johnson, Computers and Intractability: A Guide to the Theory of NP-Completeness. San Francisco, CA, USA: W. H. Freeman, 1979.",
  "C. E. Miller, A. W. Tucker, and R. A. Zemlin, “Integer programming formulation of traveling salesman problems,” J. ACM, vol. 7, no. 4, pp. 326–329, 1960.",
  "P. Vansteenwegen and D. Van Oudheusden, “The mobile tourist guide: An OR opportunity,” OR Insight, vol. 20, no. 3, pp. 21–27, 2007.",
  "D. Gavalas, C. Konstantopoulos, K. Mastakas, and G. Pantziou, “A survey on algorithmic approaches for solving tourist trip design problems,” J. Heuristics, vol. 20, no. 3, pp. 291–328, 2014.",
  "M. Schneider, A. Stenger, and D. Goeke, “The electric vehicle-routing problem with time windows and recharging stations,” Transp. Sci., vol. 48, no. 4, pp. 500–520, 2014.",
  "G. Clarke and J. W. Wright, “Scheduling of vehicles from a central depot to a number of delivery points,” Oper. Res., vol. 12, no. 4, pp. 568–581, 1964.",
  "M. Held and R. M. Karp, “A dynamic programming approach to sequencing problems,” J. Soc. Ind. Appl. Math., vol. 10, no. 1, pp. 196–210, 1962.",
  "R. Bellman, “Dynamic programming treatment of the travelling salesman problem,” J. ACM, vol. 9, no. 1, pp. 61–63, 1962.",
  "D. J. Rosenkrantz, R. E. Stearns, and P. M. Lewis II, “An analysis of several heuristics for the traveling salesman problem,” SIAM J. Comput., vol. 6, no. 3, pp. 563–581, 1977.",
  "N. Christofides, “Worst-case analysis of a new heuristic for the travelling salesman problem,” Graduate School of Industrial Administration, Carnegie Mellon Univ., Pittsburgh, PA, USA, Rep. 388, 1976.",
  "G. A. Croes, “A method for solving traveling-salesman problems,” Oper. Res., vol. 6, no. 6, pp. 791–812, 1958.",
  "S. Lin and B. W. Kernighan, “An effective heuristic algorithm for the traveling-salesman problem,” Oper. Res., vol. 21, no. 2, pp. 498–516, 1973.",
  "D. S. Johnson and L. A. McGeoch, “The traveling salesman problem: A case study in local optimization,” in Local Search in Combinatorial Optimization, E. Aarts and J. K. Lenstra, Eds. Chichester, U.K.: Wiley, 1997, pp. 215–310.",
  "A. Levitin, Introduction to the Design and Analysis of Algorithms, 3rd ed. Boston, MA, USA: Pearson, 2012.",
  "Khoa Công nghệ Thông tin, Trường Đại học Đà Lạt, “Chương 2: Một số phương pháp thiết kế thuật giải – 2.3 Quy hoạch động, bài toán người du lịch,” bài giảng học phần Phân tích và đánh giá thuật toán nâng cao, 2026.",
  "J. Demšar, “Statistical comparisons of classifiers over multiple data sets,” J. Mach. Learn. Res., vol. 7, pp. 1–30, 2006.",
  "F. Wilcoxon, “Individual comparisons by ranking methods,” Biometrics Bull., vol. 1, no. 6, pp. 80–83, 1945.",
  "P. Virtanen et al., “SciPy 1.0: Fundamental algorithms for scientific computing in Python,” Nat. Methods, vol. 17, pp. 261–272, 2020.",
  "S. Holm, “A simple sequentially rejective multiple test procedure,” Scand. J. Statist., vol. 6, no. 2, pp. 65–70, 1979.",
  "M. Friedman, “The use of ranks to avoid the assumption of normality implicit in the analysis of variance,” J. Amer. Statist. Assoc., vol. 32, no. 200, pp. 675–701, 1937.",
  "OpenStreetMap contributors, “Nominatim: Open-source geocoding with OpenStreetMap data.” [Online]. Available: https://nominatim.openstreetmap.org (accessed Dec. 23, 2026).",
  "D. Luxen and C. Vetter, “Real-time routing with OpenStreetMap data,” in Proc. 19th ACM SIGSPATIAL Int. Conf. Adv. Geogr. Inf. Syst., Chicago, IL, USA, 2011, pp. 513–516.",
  "European Space Agency, “Copernicus DEM GLO-90,” 2021; accessed via Open-Meteo Elevation API. [Online]. Available: https://open-meteo.com/en/docs/elevation-api (accessed Dec. 23, 2026).",
  "Vietnam+, “EVN điều chỉnh giá điện giảm 2%, còn 2.159,9 đồng/kWh từ ngày mai, 1/11,” Oct. 31, 2026. [Online]. Available: https://www.vietnamplus.vn/evn-dieu-chinh-gia-dien-giam-2-con-21599-dongkwh-tu-ngay-mai-111-post1145418.vnp (accessed Dec. 24, 2026).",
];
const tltk = [
  H1n("TÀI LIỆU THAM KHẢO"),
  ...refs.map((t, i) => new Paragraph({ spacing: { after: 100, line: 290 }, indent: { left: 567, hanging: 567 }, alignment: AlignmentType.LEFT, tabStops: [{ type: "left", position: 567 }], children: [new TextRun({ text: `[${i + 1}]\t` }), new TextRun(t)] })),
  NOTE("Trình bày theo chuẩn IEEE, đánh số theo thứ tự xuất hiện trong bài. [24]–[26] và [27] là nguồn dữ liệu được truy xuất trực tiếp khi làm tiểu luận (dữ liệu lưu trong data/ của kho Git). "),
];
const githow = `# 1. Tạo repo rỗng tên tsp-dalat trên https://github.com/new (Public, KHÔNG tạo README)
# 2. Giải nén tsp-dalat_ma_nguon.zip, mở terminal trong thư mục tsp-dalat (đã có sẵn lịch sử Git):
git remote add origin https://github.com/<tài-khoản>/tsp-dalat.git
git branch -M main
git push -u origin main
# 3. Kiểm tra trên máy khác:
git clone https://github.com/<tài-khoản>/tsp-dalat.git && cd tsp-dalat
pip install -r requirements.txt && python run_all.py
# 4. Thay <tài-khoản> trong README.md, trang bìa báo cáo và slide bìa bằng link thật.`;
const phuluc = [
  H1n("PHỤ LỤC"),
  H2("Phụ lục A. Kết quả chạy run_all.py"), P("Nguyên văn tệp results/summary.txt sinh ra bởi lệnh python run_all.py trên máy thực nghiệm:"), ...code(SRC("results/summary.txt")),
  H2("Phụ lục B. Mô hình dữ liệu và điện năng (src/model.py)"), ...code(SRC("src/model.py")),
  H2("Phụ lục C. Mã nguồn thuật toán (src/algorithms.py)"), ...code(SRC("src/algorithms.py")),
  H2("Phụ lục D. Hướng dẫn đưa mã nguồn lên GitHub"), ...code(githow),
  H2("Phụ lục E. Kết quả từng bộ dữ liệu kiểm định"),
  P("Trích results/test.csv: bốn điểm của mỗi bộ, điện năng (kWh) của G1 NN Greedy và G2 Held–Karp DP; cột Δ% là phần trăm G1 vượt tối ưu (0 là G1 đạt tối ưu).", { noIndent: true }),
  tableS(["Seed", "Bốn điểm", "G1", "G2", "Δ%", "Seed", "Bốn điểm", "G1", "G2", "Δ%"],
    (() => { const T = csv("test.csv"); const h = T.length / 2; const f = (r) => [r.seed, r.diem, vn(+r.kwh_g1, 2), vn(+r.kwh_g2, 2), vn(+r.gap, 1)];
      return T.slice(0, h).map((r, i) => [...f(r), ...f(T[h + i])]); })(),
    [560, 1950, 680, 680, 665, 560, 1950, 680, 680, 666], [1, 6]),
  caption("Bảng E.1. Kết quả 120 bộ 4 điểm kiểm định (kWh)"),
];

const doc = new Document({
  creator: "Nhóm 5 – CTK34", title: "Nearest Neighbor Greedy và Held–Karp DP – lộ trình tham quan Đà Lạt",
  styles: {
    default: { document: { run: { font: FONT, size: 26 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 30, bold: true, font: FONT, color: "1F3864" }, paragraph: { spacing: { before: 120, after: 280 }, alignment: AlignmentType.CENTER, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 28, bold: true, font: FONT, color: "1F3864" }, paragraph: { spacing: { before: 280, after: 140 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 26, bold: true, italics: true, font: FONT }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 851, hanging: 284 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1701, right: 1134 } }, titlePage: true },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 22 })] })] }), first: new Footer({ children: [] }) },
    children: [...cover, ...assign, ...toc, ...ch1, ...ch2, ...ch3, ...ch4, ...tltk, ...phuluc],
  }],
});
const OUT = ROOT + "/report/Tieu_luan_Lo_trinh_tham_quan_Da_Lat_Nhom5.docx";
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log("OK", OUT); });

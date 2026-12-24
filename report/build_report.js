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
const LAM = R.lam_star, LK = R.lam_kwh;
const M = Object.fromEntries(R.main.map((s) => [s.size, s])), ALL = M["Tất cả"];
const WX = (co, m) => R.wilcoxon.find((d) => d.co === co && d.metric.startsWith(m));
const SC = R.scaling, OP = R.optimal, FL = R.flat, CS = R.case, FR = R.friedman;
const NAME = Object.fromEntries(fs.readFileSync(ROOT + "/data/places.csv", "utf8").trim().split("\n").slice(1).map((l) => { const c = l.split(","); return [c[1], c[2]]; }));
const tourTxt = (t) => t.map((i) => fs.readFileSync(ROOT + "/data/places.csv", "utf8").trim().split("\n")[i + 1].split(",")[1]).join(" → ");
const gainAll = (1 - ALL.kwh_g2 / ALL.kwh_g1) * 100;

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

const tableS = (headers, rows, widths) => new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, rows: [headers, ...rows].map((r, ri) =>
  new TableRow({ tableHeader: ri === 0, children: r.map((c, i) => new TableCell({ borders, width: { size: widths[i], type: WidthType.DXA }, shading: ri === 0 ? { type: ShadingType.CLEAR, color: "auto", fill: "DCE6F1" } : undefined,
    margins: { top: 10, bottom: 10, left: 40, right: 40 }, children: [new Paragraph({ alignment: i === 0 || i === 7 ? AlignmentType.LEFT : AlignmentType.RIGHT, spacing: { after: 0, line: 220 }, children: [new TextRun({ text: String(c), size: 18, bold: ri === 0 })] })] })) })) });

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
  center("GREEDY ALGORITHM VÀ RETURN-AWARE GREEDY", 30, true, 80),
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
    ["1", MEM[0][0] + " (nhóm trưởng)", MEM[0][1], "Điều phối nhóm; mô hình hóa bài toán và thu thập dữ liệu thật (OSRM, Copernicus DEM); đề xuất thuật toán G2 Return-Aware Greedy; cài đặt src/model.py, src/algorithms.py; tinh chỉnh λ; viết Chương 2 và tổng hợp, biên tập báo cáo", MEM[0][2]],
    ["2", MEM[1][0], MEM[1][1], "Tìm hiểu cơ sở lý thuyết TSP, chiến lược tham lam, quy hoạch động (Chương 1); cài đặt Held–Karp và bộ kiểm thử đơn vị; phân tích độ phức tạp, tính đúng và dự đoán H1–H5 (Chương 3); thiết kế slide báo cáo", MEM[1][2]],
    ["3", MEM[2][0], MEM[2][1], "Thiết kế và chạy thực nghiệm (src/experiments.py): Wilcoxon, Friedman, đo thời gian, so với tối ưu; vẽ hình (src/plots.py); bản đồ tương tác, demo.py, README và kho Git; viết Chương 4", MEM[2][2]],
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
    ["E(i, j)", "Điện năng chặng i → j: E = 0,14·km + 0,0083·leo (kWh)"], ["λ", "Tham số của G2: trọng số của quãng đường từ điểm ứng viên về Ga"],
    ["G1", "Greedy Algorithm – láng giềng gần nhất theo km"], ["G2", "Return-Aware Greedy – chọn điểm có km(hiện tại → j) − λ·km(j → GA) nhỏ nhất"],
    ["HK", "Held–Karp – quy hoạch động cho lời giải tối ưu (đối chứng)"], ["TSP / ATSP", "Bài toán người du lịch / bài toán người du lịch có hướng (bất đối xứng)"],
    ["DEM", "Mô hình số độ cao (Digital Elevation Model)"], ["OSRM", "Open Source Routing Machine – bộ định tuyến trên dữ liệu OpenStreetMap"],
    ["W, Z, r", "Thống kê Wilcoxon, giá trị chuẩn hóa và cỡ hiệu ứng r = Z/√N"], ["χ²_F", "Thống kê Friedman"],
  ], [2000, 7071]),
  new Paragraph({ spacing: { before: 360, after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "TÓM TẮT", bold: true, size: 28 })] }),
  P(`Tiểu luận nghiên cứu bài toán lập lộ trình cho xe điện du lịch xuất phát và quay về Ga Đà Lạt, đi qua các điểm tham quan khách chọn sao cho tốn ít điện năng nhất. Bài toán được mô hình hóa thành bài toán người du lịch có hướng trên dữ liệu thật của 27 điểm tham quan: quãng đường ô tô từ OSRM, độ cao phải leo dọc đường từ mô hình số độ cao Copernicus, chi phí là điện năng theo địa hình với hai hệ số. Hai thuật toán tham lam cùng độ phức tạp O(n²) được cài đặt và so sánh: G1 – Greedy Algorithm (láng giềng gần nhất) và G2 – Return-Aware Greedy do nhóm đề xuất, thêm thành phần “nhìn trước đường về Ga” với một tham số λ. Quy hoạch động Held–Karp O(n²·2ⁿ) được dùng làm lời giải tối ưu đối chứng. Trên 120 cặp bộ dữ liệu, G2 giảm ${vn(gainAll)}% điện năng và ${g(ALL.km_g1, ALL.km_g2)}% quãng đường so với G1, có ý nghĩa thống kê theo kiểm định Wilcoxon ở mức α = 0,05 (p = ${sci(WX("Tất cả", "điện").p_2phia)}, r ≈ ${vn(WX("Tất cả", "điện").r, 2)}); khoảng cách tới tối ưu giảm từ ${vn(OP.gap_g1)}% xuống ${vn(OP.gap_g2)}%. Kiểm định Friedman cho bốn cấu hình cho thấy cải thiện đến từ việc khắc phục tính cận thị của tham lam, còn địa hình tuy chiếm khoảng ${vn(FL.under, 0)}% điện năng nhưng ít làm thay đổi thứ tự đi tốt nhất. Toàn bộ kết quả tái tạo được bằng một lệnh python run_all.py.`),
  P([{ t: "Từ khóa: ", b: true }, "bài toán người du lịch, thuật toán tham lam, láng giềng gần nhất, quy hoạch động Held–Karp, xe điện, địa hình, kiểm định Wilcoxon, Đà Lạt."]),
];

// ================= CHƯƠNG 1 =================
const ch1 = [
  H1("CHƯƠNG 1. TỔNG QUAN VÀ CƠ SỞ LÝ THUYẾT"),
  H2("1.1. Đặt vấn đề"),
  P("Đà Lạt có hàng chục điểm tham quan nằm rải rác quanh trung tâm: hồ Xuân Hương, chợ Đà Lạt, Dinh III, Thiền viện Trúc Lâm, thác Datanla, thác Prenn, Thung lũng Tình yêu, khu du lịch Langbiang… Các nhà xe du lịch thường đưa khách đi bằng xe điện 14 chỗ, xuất phát từ khu Ga Đà Lạt và quay về cùng điểm. Mỗi ngày người điều phối phải trả lời một câu hỏi rất cụ thể: với danh sách điểm khách đã chọn, nên đi theo thứ tự nào để ít tốn điện, ít tốn thời gian nhất?"),
  P(["Về mặt thuật toán đây là ", { t: "bài toán người du lịch (TSP)", b: true }, " – một trong những bài toán tối ưu tổ hợp được nghiên cứu nhiều nhất [1]. Điểm đặc thù của Đà Lạt là địa hình: các điểm nằm ở độ cao từ 1.123 m (thác Prenn) tới 1.619 m (đồi chè Cầu Đất), nên cùng một quãng đường nhưng xe leo dốc tốn điện hơn nhiều, và chi phí đi i → j khác chi phí đi j → i. Vì vậy tiểu luận đo chi phí bằng ", { t: "điện năng theo địa hình", b: true }, " thay vì chỉ đếm km."]),
  P("Trong thực tế điều phối, danh sách điểm thay đổi theo từng đoàn khách và cần lộ trình ngay trên điện thoại của tài xế. Điều đó đòi hỏi một thuật toán nhanh, đơn giản, dễ giải thích – đúng đặc điểm của chiến lược tham lam – nhưng vẫn cho lộ trình đủ tốt. Câu hỏi nghiên cứu của tiểu luận là: có thể cải tiến thuật toán tham lam láng giềng gần nhất bằng một thay đổi nhỏ, giữ nguyên độ phức tạp, mà tiết kiệm điện năng một cách có ý nghĩa thống kê hay không?"),
  H2("1.2. Mục tiêu, phạm vi và yêu cầu"),
  P("Tiểu luận thực hiện đủ các yêu cầu của học phần trên một bài toán thực tế:", { noIndent: true }),
  table(["#", "Yêu cầu", "Nội dung trong tiểu luận"], [
    ["1", "Tìm hiểu, phân tích thuật toán; cơ sở lý thuyết", "Chương 1: TSP, các nhóm phương pháp giải, chiến lược tham lam, quy hoạch động, phương pháp đánh giá thực nghiệm"],
    ["2", "Mô hình hóa bài toán thực tế; ≥ 2 thuật toán có mã giả, giải thích lựa chọn", "Chương 2: 28 điểm thật, mô hình điện năng 2 hệ số; G1 – Greedy Algorithm, G2 – Return-Aware Greedy; Held–Karp đối chứng"],
    ["3", "Độ phức tạp; dự đoán trước thực nghiệm; mô tả chương trình", "Chương 3: O(n²), O(n²·2ⁿ); 5 giả thuyết H1–H5 và điều kiện; kho Git, tái tạo bằng 1 lệnh"],
    ["4", "Thực nghiệm: dữ liệu, tham số, Wilcoxon (α = 0,05), Friedman (≥ 3 cấu hình), thời gian chạy, cấu hình máy", `Chương 4: tinh chỉnh λ, 120 cặp bộ dữ liệu, Friedman 4 cấu hình + Holm, đo đến n = ${SC.rows[SC.rows.length - 1].n.toLocaleString("vi-VN")}`],
  ], [500, 3500, 5071]),
  P("Phạm vi: một xe, một điểm xuất phát; chưa xét giờ mở cửa, thời gian lưu lại tại điểm và giới hạn pin. Các mở rộng này được bàn ở mục 4.12."),
  H2("1.3. Bài toán người du lịch"),
  H4("1.3.1. Định nghĩa"),
  P("Cho đồ thị đầy đủ G = (N, A) với tập đỉnh N = {0, 1, …, n} và chi phí c(i, j) ≥ 0 trên mỗi cung (i, j). Một chu trình Hamilton đi qua mỗi đỉnh đúng một lần rồi trở về đỉnh xuất phát. Bài toán người du lịch tìm chu trình Hamilton có tổng chi phí nhỏ nhất [1], [4]. Nếu c(i, j) = c(j, i) với mọi cặp, ta có TSP đối xứng; ngược lại là TSP có hướng (ATSP). Nếu chi phí thỏa bất đẳng thức tam giác c(i, k) ≤ c(i, j) + c(j, k), bài toán gọi là TSP metric."),
  P("Bài toán của tiểu luận là ATSP: đỉnh 0 là Ga Đà Lạt, các đỉnh còn lại là điểm tham quan, chi phí là điện năng E(i, j). Ma trận không đối xứng vì hai lý do: đường một chiều làm km(i, j) ≠ km(j, i), và đi xuống dốc ít tốn điện hơn đi lên."),
  H4("1.3.2. Độ khó"),
  P("Phiên bản quyết định của TSP (“có chu trình Hamilton chi phí ≤ K không?”) thuộc danh sách 21 bài toán NP-đầy đủ của Karp [3]; phiên bản tối ưu là NP-khó [2]. Không gian tìm kiếm có n! thứ tự cho n điểm tham quan khi điểm xuất phát cố định: n = 10 cho khoảng 3,6 triệu, n = 12 cho 479 triệu, n = 20 cho 2,4·10¹⁸ thứ tự. Với TSP tổng quát (không metric), thậm chí không tồn tại thuật toán xấp xỉ đa thức với tỉ số hằng nếu P ≠ NP [2]."),
  H4("1.3.3. Mô hình quy hoạch nguyên"),
  P("Một cách phát biểu chính xác là quy hoạch nguyên Miller–Tucker–Zemlin [13]: biến x_ij ∈ {0, 1} bằng 1 nếu đi trực tiếp từ i tới j; biến phụ u_i thể hiện thứ tự ghé đỉnh i. Mục tiêu min Σ c(i, j)·x_ij với ràng buộc mỗi đỉnh có đúng một cung vào và một cung ra, cùng ràng buộc loại chu trình con u_i − u_j + n·x_ij ≤ n − 1 cho mọi i ≠ j ∈ {1..n}. Mô hình này cần bộ giải quy hoạch nguyên thương mại để chạy hiệu quả, nên tiểu luận dùng quy hoạch động Held–Karp làm lời giải tối ưu đối chứng."),
  H4("1.3.4. Các biến thể liên quan tới đề tài"),
  B(["Bài toán thiết kế chuyến đi du lịch (Tourist Trip Design Problem) chọn tập điểm và thứ tự đi với điểm hấp dẫn, giờ mở cửa và quỹ thời gian [15], [16]. Tiểu luận xét trường hợp đơn giản nhất: tập điểm đã được khách chọn, chỉ cần thứ tự."]),
  B(["Bài toán định tuyến xe điện (Electric Vehicle Routing Problem) thêm ràng buộc pin và trạm sạc [17]; đặc điểm chung với đề tài là chi phí đo bằng điện năng, phụ thuộc độ dốc và tải trọng."]),
  B(["Bài toán định tuyến xe (VRP) tổng quát hóa TSP cho nhiều xe từ một kho; thuật toán tiết kiệm Clarke–Wright [12] là heuristic xây dựng kinh điển của VRP."]),
  H2("1.4. Các nhóm phương pháp giải TSP"),
  table(["Nhóm", "Đại diện", "Độ phức tạp", "Chất lượng"], [
    ["Chính xác", "Vét cạn; quy hoạch động Held–Karp [6], [7]; nhánh cận; quy hoạch nguyên [13]", "O(n!); O(n²·2ⁿ); hàm mũ trong trường hợp xấu", "Tối ưu"],
    ["Xấp xỉ có bảo đảm (TSP metric đối xứng)", "Cây khung nhỏ nhất (tỉ số 2) [8]; Christofides (tỉ số 1,5) [9]", "O(n² log n); O(n³)", "≤ 2·OPT; ≤ 1,5·OPT"],
    ["Heuristic xây dựng", "Láng giềng gần nhất, chèn gần nhất/rẻ nhất [8]; tiết kiệm Clarke–Wright [12]", "O(n²) – O(n² log n)", "Thường vượt tối ưu 10–25%"],
    ["Cải thiện cục bộ", "2-opt [10], Or-opt, Lin–Kernighan [11]", "O(n²) mỗi vòng, số vòng tùy dữ liệu", "Thường vượt tối ưu 2–5%"],
    ["Siêu heuristic", "Mô phỏng luyện kim, tìm kiếm tabu, thuật toán di truyền, đàn kiến [14]", "Tùy tham số, thời gian chạy dài", "Gần tối ưu"],
  ], [1700, 3200, 2300, 1871]),
  caption("Bảng 1.1. Các nhóm phương pháp giải TSP (số liệu chất lượng tham khảo [8], [14])"),
  P("Tiểu luận tập trung vào nhóm heuristic xây dựng vì đây là lớp thuật toán nhanh nhất, phù hợp ứng dụng thời gian thực trên điện thoại, và là nền để các phương pháp cải thiện cục bộ dùng làm lời giải khởi đầu. Các phương pháp xấp xỉ có bảo đảm cần đối xứng và bất đẳng thức tam giác – bài toán của tiểu luận không thỏa – nên không được dùng."),
  H2("1.5. Chiến lược tham lam"),
  H4("1.5.1. Nguyên lý"),
  P("Thuật toán tham lam xây dựng lời giải từng bước; ở mỗi bước chọn phương án tốt nhất theo một tiêu chí cục bộ và không bao giờ xem lại lựa chọn đã làm [4], [5]. Mỗi lựa chọn phải khả thi (không vi phạm ràng buộc), tối ưu cục bộ (tốt nhất theo tiêu chí tại thời điểm đó) và không thể hủy bỏ."),
  H4("1.5.2. Khi nào tham lam cho lời giải tối ưu"),
  P("Tham lam cho lời giải tối ưu khi bài toán có hai tính chất [4]: (1) tính chất lựa chọn tham lam – tồn tại lời giải tối ưu chứa lựa chọn tham lam đầu tiên; (2) cấu trúc con tối ưu – sau lựa chọn đó, phần còn lại là một bài toán con cùng dạng và lời giải tối ưu của bài toán lớn chứa lời giải tối ưu của bài toán con. Các ví dụ quen thuộc: chọn hoạt động, mã Huffman, cây khung nhỏ nhất Kruskal và Prim, đường đi ngắn nhất Dijkstra."),
  H4("1.5.3. Tham lam cho TSP"),
  P(["TSP ", { t: "không có", b: true }, " tính chất lựa chọn tham lam: cung rẻ nhất xuất phát từ Ga chưa chắc nằm trong chu trình tối ưu. Vì vậy mọi thuật toán tham lam cho TSP chỉ là heuristic. Rosenkrantz, Stearns và Lewis [8] chứng minh láng giềng gần nhất trên TSP metric có tỉ số xấu nhất không quá ½⌈log₂ n⌉ + ½ và tồn tại các bộ dữ liệu làm tỉ số tăng theo log n. Nguyên nhân cốt lõi là tính ", { t: "cận thị", b: true }, ": thuật toán bỏ lại các điểm xa, để rồi cuối lộ trình phải đi các chặng rất dài, trong đó có chặng quay về điểm xuất phát. Đây chính là điểm yếu mà thuật toán G2 của tiểu luận nhắm tới."]),
  H4("1.5.4. Ví dụ láng giềng gần nhất cho lời giải kém"),
  P("Xét kho tại tọa độ 0 trên một đường thẳng và ba điểm tại −1, 2 và −4, chi phí là khoảng cách. Láng giềng gần nhất đi 0 → −1 (1) → 2 (3) → −4 (6) → 0 (4), tổng 14. Lộ trình tối ưu đi hết một phía rồi mới sang phía kia: 0 → 2 → −1 → −4 → 0 hoặc 0 → −1 → −4 → 2 → 0, tổng 12. Láng giềng gần nhất thua 16,7% chỉ vì ở bước 2 nó chọn điểm 2 (gần hơn) thay vì điểm −4 (cùng phía), để rồi phải quay lại phía âm với một chặng dài 6. Nếu tính trước khoảng cách về kho – điểm −4 cách kho 4, điểm 2 cách kho 2 – ta sẽ ưu tiên đi tới điểm xa kho khi đang ở cùng phía với nó; đó là trực giác của G2."),
  table(["Thuật toán", "Thứ tự", "Các chặng", "Tổng"], [["Láng giềng gần nhất", "0 → −1 → 2 → −4 → 0", "1 + 3 + 6 + 4", "14"], ["Tối ưu", "0 → −1 → −4 → 2 → 0", "1 + 3 + 6 + 2", "12"], ["G2 (λ = 0,9)", "0 → −1 → −4 → 2 → 0", "điểm(−4) = 3 − 3,6 < điểm(2) = 3 − 1,8", "12"]], [2300, 2600, 2700, 1471]),
  caption("Bảng 1.2. Ví dụ một chiều: láng giềng gần nhất thua tối ưu 16,7%, G2 đạt tối ưu"),
  H2("1.6. Quy hoạch động Held–Karp"),
  P("Quy hoạch động giải bài toán bằng cách chia thành các bài toán con chồng lặp, lưu lời giải để dùng lại [4]. Held và Karp [6] (và độc lập Bellman [7]) áp dụng cho TSP như sau: gọi dp[S][k] là chi phí nhỏ nhất của đường đi xuất phát từ đỉnh 0, đi qua đúng tập S ⊆ V và kết thúc tại k ∈ S."),
  F("dp[{k}][k] = c(0, k);     dp[S ∪ {j}][j] = min_{k ∈ S} ( dp[S][k] + c(k, j) ),  j ∉ S"),
  F("OPT = min_{k ∈ V} ( dp[V][k] + c(k, 0) )"),
  P("Có 2ⁿ tập con và n đỉnh kết thúc, mỗi trạng thái xét n đỉnh tiếp theo, nên thời gian là O(n²·2ⁿ) và bộ nhớ O(n·2ⁿ). So với vét cạn O(n!), Held–Karp nhanh hơn rất nhiều (n = 12: khoảng 590 nghìn phép toán so với 479 triệu thứ tự) nhưng vẫn tăng theo hàm mũ. Truy vết bảng cha cho lại thứ tự đi tối ưu. Held–Karp đúng cho cả ATSP vì không cần tính đối xứng."),
  H2("1.7. Phân tích độ phức tạp thuật toán"),
  P("Độ phức tạp thời gian được đo bằng số phép toán cơ bản theo kích thước đầu vào n, biểu diễn bằng ký hiệu tiệm cận: f(n) = O(g(n)) nếu tồn tại c > 0 và n₀ sao cho f(n) ≤ c·g(n) với mọi n ≥ n₀ [4], [5]. Với thuật toán có vòng lặp lồng nhau, số phép toán thường được tính bằng tổng; ví dụ Σ_{k=1..n} (n − k + 1) = n(n + 1)/2 = O(n²)."),
  P("Phân tích lý thuyết cho bậc tăng trưởng nhưng bỏ qua hằng số; vì vậy tiểu luận kiểm chứng thêm bằng thực nghiệm: nếu T(n) ≈ c·n^k thì log T = log c + k·log n, nên hệ số góc của đường thẳng hồi quy trên thang log–log ước lượng bậc k. Kỳ vọng k ≈ 2 cho thuật toán O(n²)."),
  H2("1.8. Phương pháp đánh giá thực nghiệm"),
  H4("1.8.1. Thiết kế cặp đôi"),
  P("Hai thuật toán chạy trên cùng N bộ dữ liệu cho N cặp kết quả (x_i, y_i). So sánh cặp loại bỏ khác biệt giữa các bộ dữ liệu (bộ nhiều điểm luôn tốn điện hơn bộ ít điểm) và chỉ giữ khác biệt do thuật toán. Kết quả của thuật toán heuristic thường không phân phối chuẩn, nên dùng kiểm định phi tham số dựa trên hạng [21]."),
  H4("1.8.2. Kiểm định Wilcoxon dấu-hạng"),
  P("Với hiệu d_i = x_i − y_i, bỏ các cặp d_i = 0, xếp hạng |d_i| tăng dần (hạng trung bình nếu trùng) và tính W⁺ = tổng hạng của các d_i > 0, W⁻ = tổng hạng của các d_i < 0 [18]. Giả thuyết H0: phân phối của d đối xứng quanh 0 (hai thuật toán như nhau). Với N' cặp khác 0 đủ lớn, thống kê chuẩn hóa"),
  F("Z = ( W − N'(N'+1)/4 ) / √( N'(N'+1)(2N'+1)/24 )"),
  P("xấp xỉ phân phối chuẩn tắc. Bác bỏ H0 khi p < α = 0,05. Cỡ hiệu ứng r = |Z|/√N' cho biết mức độ khác biệt: khoảng 0,1 là nhỏ, 0,3 trung bình, từ 0,5 trở lên là lớn. Tiểu luận dùng hàm scipy.stats.wilcoxon [22]."),
  H4("1.8.3. Kiểm định Friedman và hậu kiểm Holm"),
  P("Khi so sánh k ≥ 3 cấu hình trên cùng N bộ dữ liệu, trên mỗi bộ xếp hạng các cấu hình từ 1 (tốt nhất) tới k, gọi R_j là hạng trung bình của cấu hình j. Thống kê Friedman [19]"),
  F("χ²_F = 12N / (k(k+1)) · [ Σ_j R_j² − k(k+1)²/4 ]"),
  P("xấp xỉ phân phối χ² với k − 1 bậc tự do. Nếu bác bỏ H0 (mọi cấu hình như nhau), so sánh từng cặp bằng Wilcoxon và hiệu chỉnh nhiều phép so sánh theo Holm [20]: sắp p-value tăng dần p₍₁₎ ≤ … ≤ p₍ₘ₎, nhân p₍ᵢ₎ với (m − i + 1) và giữ tính đơn điệu; cách này kiểm soát xác suất sai lầm loại I của cả họ phép thử ở mức α [21]."),
  H4("1.8.4. Tránh rò rỉ khi tinh chỉnh tham số"),
  P("Tham số λ của G2 được chọn trên một tập dữ liệu tinh chỉnh riêng, khác hoàn toàn tập dữ liệu dùng để kiểm định. Nếu chọn λ trên chính dữ liệu kiểm định, kết quả sẽ lạc quan quá mức."),
  H2("1.9. Cấu trúc tiểu luận"),
  P("Chương 2 mô hình hóa bài toán và trình bày các thuật toán; Chương 3 phân tích độ phức tạp, nêu dự đoán và mô tả chương trình; Chương 4 trình bày thực nghiệm, kiểm định và kết luận. Phụ lục in kết quả chạy, mã nguồn chính và hướng dẫn tạo kho Git."),
];

// ================= CHƯƠNG 2 =================
const P28 = csv("../data/places.csv");
const HH = JSON.parse(fs.readFileSync(ROOT + "/data/legs.json", "utf8")).elev, TT = JSON.parse(fs.readFileSync(ROOT + "/data/osrm_table.json", "utf8")).d;
const ch2 = [
  H1("CHƯƠNG 2. MÔ HÌNH HÓA VÀ THUẬT TOÁN"),
  H2("2.1. Dữ liệu thật"),
  P("Mô hình gồm Ga Đà Lạt (điểm 0) và 27 điểm tham quan phổ biến. Tọa độ được tra bằng dịch vụ Nominatim của OpenStreetMap [23]. Ma trận quãng đường và thời gian đường ô tô giữa mọi cặp điểm lấy từ bộ định tuyến OSRM [24] – ma trận có hướng vì có đường một chiều; mọi điểm được gắn vào đường gần nhất trong phạm vi dưới 135 m. Với mỗi cặp điểm, hình dạng tuyến đường OSRM được lấy mẫu mỗi 200 m, tra độ cao trên mô hình số độ cao Copernicus GLO-90 qua Open-Meteo [25], làm trơn bằng trung bình trượt 3 điểm rồi cộng dồn phần tăng (mét phải leo) và phần giảm (mét được xuống). Dữ liệu truy xuất ngày 23/12/2026 và lưu sẵn trong thư mục data/ của kho Git nên chạy lại không cần mạng."),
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
  P("Theo mục 1.3–1.5, bài toán NP-khó, không đối xứng và không thỏa bất đẳng thức tam giác theo điện năng, nên các thuật toán xấp xỉ có bảo đảm không áp dụng được; lời giải chính xác chỉ khả thi với khoảng chục điểm. Trong ứng dụng điều phối, lộ trình phải có ngay khi khách đổi danh sách và phải dễ giải thích cho tài xế. Do đó tiểu luận chọn hai thuật toán tham lam cùng khung, cùng độ phức tạp, chỉ khác điểm số; Held–Karp chỉ dùng để đo khoảng cách tới tối ưu trên bộ nhỏ."),
  H2("2.5. Khung tham lam chung"),
  P("Cả hai thuật toán bắt đầu tại GA, mỗi bước chọn một điểm chưa thăm theo một điểm số, đi tới đó, lặp đến khi hết điểm rồi quay về GA. Vì chỉ khác điểm số, so sánh tách được đúng tác động của ý tưởng “nhìn trước đường về”."),
  H2("2.6. G1 – Greedy Algorithm (láng giềng gần nhất)"),
  ...code(`G1(V, km):
    tour ← [GA];  cur ← GA;  left ← V
    while left ≠ ∅:
        j* ← argmin_{j ∈ left}  km(cur, j)          # điểm chưa thăm gần nhất
        tour.append(j*);  left ← left \\ {j*};  cur ← j*
    tour.append(GA)                                 # quay về Ga
    return tour`),
  P(["Giải thích lựa chọn. Láng giềng gần nhất là heuristic xây dựng kinh điển và tự nhiên nhất cho TSP [8]: “đi tới chỗ gần nhất chưa đến”. Đây cũng là cách một tài xế không có công cụ hỗ trợ thường làm, nên là mốc so sánh phù hợp. Khi hai điểm cùng khoảng cách, chọn điểm có chỉ số nhỏ hơn để kết quả xác định. Điểm yếu đã biết: G1 ", { t: "cận thị", b: true }, " (mục 1.5.3)."]),
  H2("2.7. G2 – Return-Aware Greedy (nhìn trước đường về)"),
  P("G2 là biến thể do nhóm đề xuất. Thay vì chỉ nhìn khoảng cách tới điểm kế tiếp, G2 trừ đi một phần quãng đường từ điểm đó về Ga:"),
  F("điểm(j) = km(cur, j) − λ·km(j, GA)"),
  B(["Thành phần thứ nhất giữ tính “gần”: không nhảy sang điểm quá xa vị trí hiện tại."]),
  B(["Thành phần thứ hai thưởng cho điểm ", { t: "xa Ga", b: true }, ": khi đang ở gần một điểm xa, G2 ghé luôn điểm đó; các điểm gần Ga được để dành đến cuối. Kết quả là lộ trình đi ra xa trước rồi quay dần về, tránh chặng về dài của G1."]),
  B(["λ = 0 thì G2 trùng G1; λ quá lớn thì G2 nhảy qua lại giữa các điểm xa nhất, tốn km. Giá trị λ được tinh chỉnh bằng thực nghiệm (mục 4.3)."]),
  ...code(`G2(V, km, λ):
    back[j] ← km(j, GA)  với mọi j ∈ V               # tính một lần: O(n)
    tour ← [GA];  cur ← GA;  left ← V
    while left ≠ ∅:
        j* ← argmin_{j ∈ left}  km(cur, j) − λ·back[j]
        tour.append(j*);  left ← left \\ {j*};  cur ← j*
    tour.append(GA)
    return tour`),
  P("Giải thích lựa chọn. Ý tưởng tương tự thuật toán tiết kiệm Clarke–Wright [12]: ghép hai điểm vào cùng một đoạn khi điều đó tiết kiệm được đường về kho. G2 giữ sự đơn giản của láng giềng gần nhất (một vòng lặp, một điểm số), chỉ thêm một tham số và một phép trừ."),
  P(["Vì sao chọn điểm theo km mà không theo kWh? Nhóm đã thử biến thể tính cùng công thức trên ma trận điện năng E (gọi là G2-kWh). Kết quả ở mục 4.6 cho thấy biến thể này ", { t: "kém hơn", b: true }, " G2 theo km: độ leo dọc đường đo từ DEM 90 m có nhiễu vài chục mét mỗi chặng, và trong một lộ trình khép kín tổng độ leo gần như không phụ thuộc thứ tự (mục 4.9). Do đó G2 chọn điểm theo km, còn mọi so sánh đều tính bằng điện năng theo địa hình."]),
  H2("2.8. Held–Karp – lời giải tối ưu đối chứng"),
  ...code(`HK(V, E):                                            # V = (v_0..v_{n-1})
    dp[S][k] ← +∞ với mọi S ⊆ V, k;   dp[{k}][k] ← E(GA, v_k)
    for S theo thứ tự mặt nạ bit tăng dần:
        for k ∈ S với dp[S][k] < +∞:
            for j ∉ S:
                if dp[S][k] + E(v_k, v_j) < dp[S∪{j}][j]:
                    dp[S∪{j}][j] ← dp[S][k] + E(v_k, v_j);  cha[S∪{j}][j] ← k
    k* ← argmin_k dp[V][k] + E(v_k, GA)
    truy vết cha từ (V, k*) để lấy thứ tự; return tour, chi phí`),
  P("Tập S được mã hóa bằng mặt nạ bit n bit nên duyệt mặt nạ tăng dần bảo đảm mọi tập con của S∪{j} đã được tính trước. Held–Karp được kiểm tra bằng vét cạn mọi hoán vị với n ≤ 7 (mục 3.8)."),
  H2("2.9. Ví dụ chạy tay"),
  P("Bốn điểm: Chợ Đà Lạt (CHO), Dinh III (D3), Thiền viện Trúc Lâm (TVTL) và Ga cáp treo Robin (CT). Ga cáp treo và Thiền viện là hai đầu của tuyến cáp treo, Thiền viện nằm thấp và xa nhất (7,19 km từ GA). Quãng đường từ các điểm về GA: CHO 2,62 km, D3 4,05 km, TVTL 7,15 km, CT 4,11 km. Bảng dưới là vết chạy in từ demo.py (điểm số tính bằng km)."),
  table(["Bước", "G1 – Greedy Algorithm: km(cur, j)", "G2 – Return-Aware Greedy (λ = 0,9): km(cur, j) − 0,9·km(j, GA)"], [
    ["Tại GA", "CHO 2,50 · CT 3,38 · D3 4,05 · TVTL 7,19 → CHO", "CT −0,31 · CHO 0,14 · D3 0,41 · TVTL 0,76 → CT"],
    ["Bước 2", "Tại CHO: D3 2,79 · CT 3,41 · TVTL 5,90 → D3", "Tại CT: TVTL −1,69 · D3 1,68 · CHO 1,76 → TVTL"],
    ["Bước 3", "Tại D3: CT 4,48 · TVTL 4,69 → CT", "Tại TVTL: D3 1,05 · CHO 3,44 → D3"],
    ["Bước 4", "Tại CT: TVTL 4,74 → TVTL, rồi về GA 7,15 km", "Tại D3: CHO 0,23 → CHO, rồi về GA 2,62 km"],
    ["Kết quả", "GA → CHO → D3 → CT → TVTL → GA\n21,7 km · leo 410 m · 6,44 kWh", "GA → CT → TVTL → D3 → CHO → GA\n18,0 km · leo 288 m · 4,91 kWh (= tối ưu)"],
  ], [1200, 3800, 4071]),
  caption("Bảng 2.4. Vết chạy hai thuật toán trên ví dụ 4 điểm (in từ demo.py; điểm số sắp tăng dần)"),
  P("Lấy ví dụ bước đầu của G2: điểm của CT = 3,38 − 0,9·4,11 = −0,31, nhỏ hơn điểm của CHO = 2,50 − 0,9·2,62 = 0,14. Dù chợ gần Ga hơn, G2 đi ga cáp treo trước vì từ đó tiến được về phía Thiền viện – điểm xa nhất."),
  IMG("vi_du.png", 600, 284),
  caption("Hình 2.3. Lộ trình của G1 (trái) và G2 (phải) trên đường bộ thật"),
  P(["G1 ghé các điểm gần trước nên kết thúc ở Thiền viện Trúc Lâm – điểm xa và thấp nhất – rồi phải leo 7,15 km đèo Prenn về Ga. G2 thấy Thiền viện “xa Ga” nên đi luôn khi đang ở ga cáp treo, sau đó quay về qua Dinh III và chợ. Lộ trình G2 ngắn hơn 3,6 km và ", { t: "tiết kiệm 23,8% điện năng", b: true }, "; Held–Karp xác nhận đây là lộ trình tối ưu trong 4! = 24 thứ tự."]),
];

// ================= CHƯƠNG 3 =================
const ch3 = [
  H1("CHƯƠNG 3. PHÂN TÍCH VÀ CÀI ĐẶT"),
  H2("3.1. Độ phức tạp thời gian của G1"),
  B("Khởi tạo tour, left: O(n)."),
  B("Vòng while chạy n lần; lần thứ k quét n − k + 1 điểm còn lại để tìm min, mỗi phép so sánh O(1)."),
  B("Xóa điểm khỏi danh sách left: O(n − k + 1) với mảng Python (có thể O(1) nếu dùng mảng đánh dấu đã thăm)."),
  F("T_G1(n) = O(n) + Σ_{k=1..n} 2·O(n − k + 1) = O(n(n + 1)) = O(n²)"),
  P("Không có trường hợp tốt hay xấu khác nhau: mọi đầu vào cùng kích thước đều cần đúng n(n + 1)/2 lần tính điểm số, nên T_G1(n) = Θ(n²)."),
  H2("3.2. Độ phức tạp thời gian của G2"),
  B("Tính back[j] cho mọi j: O(n), chỉ một lần."),
  B("Vòng chính giống G1, mỗi ứng viên thêm một phép nhân và một phép trừ: vẫn O(1)."),
  F("T_G2(n) = O(n) + O(n²) = Θ(n²)"),
  P("Hai thuật toán cùng bậc; G2 tốn hằng số lớn hơn (tính điểm số cho từng ứng viên, tạo từ điển điểm số khi ghi vết), dự kiến chậm hơn G1 khoảng 1,5–2 lần."),
  H2("3.3. Held–Karp"),
  P("Có 2ⁿ tập con S, mỗi tập n đỉnh kết thúc k, mỗi trạng thái xét n đỉnh j tiếp theo: Θ(n²·2ⁿ) thời gian, Θ(n·2ⁿ) bộ nhớ. Tỉ số thời gian giữa n + 1 và n là ((n + 1)/n)²·2 ≈ 2,3–2,5 với n từ 8 tới 12, nên mỗi điểm thêm vào làm thời gian tăng hơn gấp đôi."),
  H2("3.4. Độ phức tạp bộ nhớ"),
  table(["Thuật toán", "Thời gian", "Bộ nhớ phụ", "Ghi chú"], [
    ["G1", "Θ(n²)", "O(n)", "lộ trình, danh sách điểm còn lại"], ["G2", "Θ(n²)", "O(n)", "thêm mảng back[j]"], ["Held–Karp", "Θ(n²·2ⁿ)", "Θ(n·2ⁿ)", "bảng dp và bảng cha"],
  ], [2000, 2200, 2000, 2871]),
  caption("Bảng 3.1. Tóm tắt độ phức tạp (chưa tính ma trận đầu vào (n+1)² dùng chung)"),
  H2("3.5. Tính đúng và tính tối ưu"),
  P(["Bất biến vòng lặp của G1 và G2: sau k vòng, tour gồm GA và đúng k điểm phân biệt của V, left gồm đúng n − k điểm còn lại, và tour ∪ left = {GA} ∪ V. Bất biến đúng khi k = 0; mỗi vòng chuyển đúng một điểm từ left sang tour nên vẫn đúng. Khi vòng lặp dừng (left rỗng) mọi điểm có mặt đúng một lần; thêm GA ở cuối cho chu trình hợp lệ. Hàm is_valid_tour kiểm tra lại trên mọi bộ dữ liệu thực nghiệm (0 vi phạm)."]),
  P("Tính đúng của Held–Karp suy ra từ cấu trúc con tối ưu: đường đi tối ưu qua S kết thúc tại j phải gồm một đường đi tối ưu qua S \\ {j} kết thúc tại một k nào đó, cộng cung (k, j); công thức truy hồi xét mọi k nên bảo đảm cực tiểu."),
  P(["Không bảo đảm tối ưu. G1 và G2 đều là heuristic: ví dụ mục 2.9 cho thấy G1 tốn 6,44 kWh trong khi tối ưu là 4,91 kWh. G2 không làm thay đổi tỉ số xấu nhất về lý thuyết – vẫn có thể xây dựng bộ dữ liệu khiến G2 kém (ví dụ λ lớn làm lộ trình nhảy qua lại giữa hai cụm điểm xa) – nên cần thực nghiệm để đánh giá trên dữ liệu thật."]),
  H2("3.6. Thuật toán nào tốt hơn, khi nào"),
  P("Phân tích hình học cho thấy ưu thế của G2 phụ thuộc vào phân bố điểm:"),
  B(["G2 tốt hơn khi các điểm phân tán ở nhiều hướng quanh Ga và có điểm ở xa: G1 dễ để điểm xa tới cuối rồi phải đi chặng về dài; G2 ghé điểm xa khi đang ở gần nó."]),
  B(["Hai thuật toán gần như như nhau khi mọi điểm nằm về một phía của Ga, gần như thẳng hàng (đi ra rồi đi về theo cùng một hướng là tối ưu với cả hai), hoặc khi chỉ có 1–3 điểm."]),
  B(["G2 có thể kém hơn khi λ quá lớn: điểm số bị chi phối bởi khoảng cách về Ga, lộ trình nhảy giữa các điểm xa nhất ở các hướng khác nhau. Do đó λ phải được tinh chỉnh."]),
  B(["Về thời gian, G1 luôn nhanh hơn một hằng số; cả hai đều không đáng kể so với thời gian người dùng thao tác (dưới 1 ms với vài chục điểm)."]),
  B(["Held–Karp luôn tốt nhất về chất lượng nhưng chỉ khả thi với n ≤ 12–15; với n ≥ 20 thời gian và bộ nhớ vượt quá mức chấp nhận được trên điện thoại."]),
  H2("3.7. Dự đoán trước thực nghiệm"),
  P("Từ phân tích trên, nhóm nêu các giả thuyết trước khi chạy thực nghiệm, kèm điều kiện dự đoán đúng hoặc không đúng:", { noIndent: true }),
  table(["#", "Dự đoán", "Lý do", "Điều kiện"], [
    ["H1", "G2 tốn ít điện năng và ít km hơn G1", "Tránh chặng về dài từ điểm xa cuối lộ trình", "Các điểm phân tán quanh Ga; nếu mọi điểm nằm một phía gần như thẳng hàng thì hai thuật toán như nhau"],
    ["H2", "Lợi thế của G2 tăng theo n", "Càng nhiều điểm, G1 càng dễ bỏ sót điểm xa", "Điểm chọn ngẫu nhiên đều từ cùng một vùng"],
    ["H3", "Cùng bậc O(n²); G2 chậm hơn hằng số 1,5–2 lần", "G2 tính thêm phép trừ và tra back[j]", "Hệ số góc log–log ≈ 2 khi n đủ lớn"],
    ["H4", "G2 gần tối ưu hơn G1", "Khắc phục đúng điểm yếu cận thị", "So trên bộ nhỏ n ≤ 11 có lời giải tối ưu"],
    ["H5", "Bỏ qua độ leo thì ước tính điện năng thấp hơn thực tế nhiều", "Đà Lạt nhiều đèo dốc: 100 m leo ≈ 6 km", "Lộ trình có điểm ở độ cao khác Ga"],
  ], [600, 2700, 2900, 2871]),
  caption("Bảng 3.2. Các giả thuyết dự đoán (được kiểm chứng ở mục 4.11)"),
  H2("3.8. Mô tả chương trình"),
  H4("3.8.1. Kho Git và cấu trúc mã nguồn"),
  P(`Toàn bộ mã nguồn, dữ liệu thật đã tải sẵn, kết quả và hình được quản lý trong kho Git tsp-dalat (${GIT}). Ngôn ngữ Python 3, chỉ dùng numpy, scipy (kiểm định thống kê) và matplotlib (vẽ hình).`),
  ...code(`tsp-dalat/
├── README.md            mô tả, cách chạy, lưu ý dữ liệu
├── requirements.txt     numpy, scipy, matplotlib
├── Makefile             make all | quick | test | demo | clean
├── run_all.py           TÁI TẠO TOÀN BỘ: kiểm thử → thực nghiệm → hình
├── demo.py              demo tại chỗ (vài giây)
├── data/                places.csv, osrm_table.json, legs.json, geom.json (dữ liệu thật)
├── src/model.py         đọc dữ liệu, mô hình điện năng 2 hệ số
├── src/algorithms.py    G1, G2, Held–Karp, kiểm tra lộ trình hợp lệ
├── src/instances.py     sinh bộ dữ liệu từ điểm thật; bộ tổng hợp cỡ lớn
├── src/experiments.py   tinh chỉnh λ, Wilcoxon, Friedman, thời gian chạy...
├── src/plots.py         hình cho báo cáo (sáng) và slide (tối)
├── map/                 bản đồ tương tác (make_html.py → lo_trinh_tham_quan_da_lat.html)
├── report/              mã dựng báo cáo Word và slide từ kết quả
├── tests/test_algorithms.py   kiểm thử đơn vị
├── results/             summary.txt, tuning.csv, test.csv, wilcoxon.csv, ...
└── figures/             *.png`),
  H4("3.8.2. Tái tạo bằng một lệnh"),
  ...code(`git clone ${GIT}
cd tsp-dalat
pip install -r requirements.txt
python run_all.py          # ≈ 15 giây; thêm --quick để chạy nhanh khi demo
python map/make_html.py    # tạo bản đồ tương tác`),
  P("run_all.py chạy kiểm thử đơn vị trước; nếu có kiểm thử thất bại thì dừng. Sau đó chạy lần lượt 7 thí nghiệm (ví dụ tay, tinh chỉnh λ, so sánh chính + Wilcoxon + Friedman, thời gian chạy, so với tối ưu, vai trò địa hình, case study) và vẽ toàn bộ hình. Mọi bộ dữ liệu sinh từ seed cố định nên các con số chất lượng (km, kWh, p-value) được tái tạo chính xác; chỉ cột thời gian chạy thay đổi theo máy. Bảng, số liệu trong báo cáo này được sinh tự động từ results/ bằng report/build_report.js nên luôn khớp với kết quả chạy."),
  H4("3.8.3. Các mô-đun"),
  table(["Tệp", "Chức năng chính", "Hàm/lớp"], [
    ["src/model.py", "Đọc 4 tệp dữ liệu, tạo ma trận D (km), T (phút), UP/DOWN (m), E (kWh)", "Network, leg_energy, tour_metrics"],
    ["src/algorithms.py", "Hai thuật toán tham lam và quy hoạch động", "greedy_nn, greedy_return, held_karp, is_valid_tour"],
    ["src/instances.py", "Sinh tập điểm ngẫu nhiên từ 27 điểm thật; bộ tổng hợp cỡ lớn khớp hệ số từ dữ liệu thật", "make_instance, make_synthetic, calibrate"],
    ["src/experiments.py", "7 thí nghiệm, kiểm định, ghi kết quả", "run, wilcoxon_report, timed, machine_info"],
    ["src/plots.py", "Vẽ 8 hình, mỗi hình hai bản sáng/tối", "make_all"],
  ], [2100, 4600, 2371]),
  caption("Bảng 3.3. Các mô-đun của chương trình"),
  H4("3.8.4. Mã nguồn hai thuật toán"),
  ...code(SRC("src/algorithms.py").split("def tour_cost")[0].split('"""\n\n\n')[1].trim()),
  P("Hàm greedy_return nhận ma trận chi phí bất kỳ: truyền D cho G2, truyền E cho biến thể đối chứng G2-kWh. Tham số trace (tùy chọn) ghi điểm số của mọi ứng viên ở mỗi bước để in vết chạy và để bản đồ tương tác hiển thị."),
  H4("3.8.5. Kiểm thử"),
  table(["Kiểm thử", "Nội dung"], [
    ["test_physics", "Leo dốc tốn điện hơn đường bằng; E(1 km, 0 m) = a; E(0 km, 100 m) = 100·b"],
    ["test_data", "km > 0, mét leo ≥ 0 với mọi cặp; mét leo chiều đi bằng mét xuống chiều về"],
    ["test_valid_tours", "G1, G2, G2-kWh cho lộ trình hợp lệ trên 80 bộ ngẫu nhiên 1–20 điểm"],
    ["test_g2_lambda0_equals_g1", "G2 với λ = 0 trùng G1 trên 50 bộ"],
    ["test_held_karp_vs_bruteforce", "Held–Karp bằng vét cạn mọi hoán vị trên 25 bộ n ≤ 7"],
    ["test_greedy_not_better_than_optimal", "G1, G2 không bao giờ tốt hơn tối ưu trên 30 bộ n = 8"],
  ], [3300, 5771]),
  caption("Bảng 3.4. Kiểm thử đơn vị (tests/test_algorithms.py; 6/6 đạt)"),
  H4("3.8.6. Demo tại chỗ và bản đồ tương tác"),
  P("Lệnh python demo.py in vết chạy ví dụ 4 điểm và so sánh G1, G2, tối ưu trên một tập ngẫu nhiên trong vài giây; python demo.py 10 7 chạy 10 điểm với seed 7. Bản đồ tương tác map/lo_trinh_tham_quan_da_lat.html (mở bằng trình duyệt, không cần mạng) cho phép chọn điểm, kéo λ, chạy từng bước từng thuật toán, xem bảng điểm số của mỗi bước và so điện năng với lời giải tối ưu."),
  H4("3.8.7. Quy trình của run_all.py"),
  table(["Bước", "Việc thực hiện", "Đầu ra"], [
    ["0", "Chạy 6 kiểm thử đơn vị; dừng nếu có kiểm thử thất bại", "báo cáo kiểm thử"],
    ["1", "In cấu hình máy, tham số mô hình; vết chạy ví dụ 4 điểm", "results/summary.txt"],
    ["2", "Tinh chỉnh λ trên 24 bộ; chọn λ*; tinh chỉnh riêng cho G2-kWh", "results/tuning.csv"],
    ["3", "So sánh G1 – G2(λ*) trên 120 bộ; Wilcoxon theo cỡ và gộp", "results/test.csv, wilcoxon.csv"],
    ["3b", "Friedman 4 cấu hình; hậu kiểm Wilcoxon – Holm", "results/friedman.csv"],
    ["4", "Đo thời gian G1, G2 tới n = 1.600; Held–Karp n = 4–12; hồi quy log–log", "results/scaling.csv, scaling_hk.csv"],
    ["5", "So với tối ưu Held–Karp trên 300 bộ nhỏ", "results/results.json"],
    ["6", "Vai trò địa hình: tối ưu theo km so với tối ưu theo kWh", "results/results.json"],
    ["7", "Case study 12 điểm; vẽ 8 hình × 2 bản", "figures/*.png"],
  ], [800, 5500, 2771]),
  caption("Bảng 3.5. Các bước của run_all.py (tổng thời gian khoảng 15 giây)"),
];

// ================= CHƯƠNG 4 =================
const tun = Object.entries(R.tuning).map(([l, v]) => [Number(l), v]);
const sizes = [["S", 6], ["M", 10], ["L", 15], ["XL", 20]];
const lamTxt = (l) => vn(l, String(l).includes(".") ? String(l).split(".")[1].length : 0);
const ch4 = [
  H1("CHƯƠNG 4. THỰC NGHIỆM VÀ KẾT LUẬN"),
  H2("4.1. Cấu hình máy và dữ liệu"),
  table(["Thành phần", "Cấu hình"], [
    ["CPU", "Intel Xeon @ 2,10 GHz, 2 vCPU (máy ảo đám mây)"], ["RAM", "7,8 GB"], ["Hệ điều hành", "Linux 6.18 x86_64 (glibc 2.39)"],
    ["Phần mềm", "Python 3.13.18; numpy 2.5.3; scipy 1.18.1; matplotlib"], ["Đo thời gian", "time.perf_counter, trung vị 5 lần chạy (3 lần với bộ lớn), đơn luồng"],
  ], [2200, 6871]),
  caption("Bảng 4.1. Cấu hình máy thực nghiệm (run_all.py tự ghi vào results/summary.txt)"),
  table(["Tập dữ liệu", "Số bộ", "Kích thước", "Seed", "Dùng cho"], [
    ["Tinh chỉnh", "24", "n = 6, 10, 15, 20 xen kẽ", "1000–1023", "Chọn λ*"], ["Kiểm định chính", "120", "30 bộ × 4 cỡ S, M, L, XL", "2000+", "So sánh, Wilcoxon, Friedman"],
    ["Bộ nhỏ có tối ưu", String(OP.N), "n = 5–11", "99", "So với Held–Karp"], ["Vai trò địa hình", String(FL.N), "n = 10", "3000+", "Tối ưu theo km vs theo kWh"],
    ["Tổng hợp cỡ lớn", "5", `n = ${SC.rows.map((r) => r.n).join(", ")}`, "7", "Đo thời gian chạy"], ["Case study", "1", "12 điểm nổi tiếng", "–", "Minh họa"],
  ], [2000, 900, 2400, 1300, 2471]),
  caption("Bảng 4.2. Các tập dữ liệu thực nghiệm (mỗi bộ là tập điểm thật chọn ngẫu nhiên, trừ bộ tổng hợp)"),
  H2("4.2. Thiết kế thực nghiệm"),
  B("Tách dữ liệu tinh chỉnh và kiểm định (mục 1.8.4): λ được chọn trên 24 bộ; so sánh chính dùng 120 bộ khác."),
  B("Thiết kế cặp đôi: trên mỗi bộ, G1 và G2 chạy cùng tập điểm nên kết quả tạo thành 120 cặp."),
  B("Chỉ tiêu: điện năng (kWh, chỉ tiêu chính), quãng đường (km), tổng mét leo, thời gian chạy (ms)."),
  B("Kiểm định: Wilcoxon dấu-hạng cặp đôi, α = 0,05; báo cáo p hai phía, p một phía (H1: G1 > G2) và r. Friedman cho 4 cấu hình với hậu kiểm Wilcoxon hiệu chỉnh Holm."),
  H2("4.3. Tinh chỉnh tham số λ"),
  P(`Lưới λ ∈ {${tun.map(([l]) => lamTxt(l)).join("; ")}}, chọn λ* cực tiểu điện năng trung bình trên 24 bộ tinh chỉnh (λ = 0 chính là G1).`),
  table(["λ", "Ē (kWh)", "km̄", "Leo trung bình (m)", "Ē / Ē_G1"], tun.map(([l, v]) => [(l === LAM ? "λ* = " : "") + lamTxt(l) + (l === 0 ? " (= G1)" : ""), vn(v[0], 3), vn(v[1], 2), vn(v[2], 0), vn(v[3], 3)]), [1900, 1700, 1700, 2000, 1771]),
  caption(`Bảng 4.3. Kết quả tinh chỉnh λ (λ* = ${vn(LAM)} cho điện năng trung bình nhỏ nhất)`),
  IMG("tinh_chinh.png", 560, 266),
  caption("Hình 4.1. Điện năng và quãng đường trung bình của G2 theo λ (đường đứt nét: G1)"),
  P(`Điện năng giảm dần khi λ tăng từ 0 tới khoảng 0,8–1,0 rồi tăng trở lại, đúng như phân tích ở mục 3.6: λ nhỏ chưa đủ để kéo lộ trình ra điểm xa trước, λ lớn làm G2 nhảy giữa các điểm xa Ga. λ* = ${vn(LAM)} là điểm cân bằng; mọi λ trong khoảng 0,4–1,5 đều tốt hơn G1, nên kết quả không quá nhạy với λ.`),
  H2("4.4. Kết quả chính"),
  table(["Cỡ", "n", "kWh G1", "kWh G2", "Δ kWh", "km G1", "km G2", "ms G1", "ms G2"],
    [...sizes.map(([s, n]) => [s, String(n), vn(M[s].kwh_g1, 2), vn(M[s].kwh_g2, 2), pct(M[s].kwh_g1, M[s].kwh_g2), vn(M[s].km_g1, 1), vn(M[s].km_g2, 1), vn(M[s].ms_g1, 4), vn(M[s].ms_g2, 4)]),
     ["Tất cả", "6–20", vn(ALL.kwh_g1, 2), vn(ALL.kwh_g2, 2), pct(ALL.kwh_g1, ALL.kwh_g2), vn(ALL.km_g1, 1), vn(ALL.km_g2, 1), vn(ALL.ms_g1, 4), vn(ALL.ms_g2, 4)]],
    [800, 600, 1050, 1050, 1000, 1050, 1050, 1235, 1236]),
  caption("Bảng 4.4. Trung bình trên 30 bộ mỗi cỡ"),
  table(["Cỡ", "Mét leo G1", "Mét leo G2", "Δ leo", "Phút chạy xe G1", "Phút chạy xe G2", "Δ phút"], [...sizes.map(([s]) => s), "Tất cả"].map((s) => [s, vn(M[s].leo_g1, 0), vn(M[s].leo_g2, 0), pct(M[s].leo_g1, M[s].leo_g2), vn(M[s].phut_g1, 0), vn(M[s].phut_g2, 0), pct(M[s].phut_g1, M[s].phut_g2)]), [1200, 1300, 1300, 1150, 1450, 1450, 1221]),
  caption("Bảng 4.4b. Tổng mét phải leo và thời gian chạy xe (OSRM) trung bình mỗi lộ trình"),
  IMG("ket_qua.png", 600, 218),
  caption("Hình 4.2. Phần trăm thay đổi của G2 so với G1 trên từng bộ: điện năng (trái), quãng đường (phải); dưới 0 là G2 tốt hơn"),
  P(`G2 tốn ít điện năng hơn ở mọi cỡ, trung bình ${vn(gainAll)}%; mức tiết kiệm tăng từ ${g(M.S.kwh_g1, M.S.kwh_g2)}% (6 điểm) lên ${g(M.XL.kwh_g1, M.XL.kwh_g2)}% (20 điểm). Quãng đường giảm còn nhiều hơn (${g(ALL.km_g1, ALL.km_g2)}%) và tổng mét leo giảm ${g(ALL.leo_g1, ALL.leo_g2)}%. Thời gian chạy xe (theo OSRM) giảm từ ${vn(ALL.phut_g1, 0)} xuống ${vn(ALL.phut_g2, 0)} phút mỗi lộ trình. Đổi lại G2 chậm hơn khoảng ${vn(ALL.ms_g2 / ALL.ms_g1, 1)} lần, nhưng cả hai đều chạy dưới 0,1 ms với 20 điểm.`),
  H2("4.5. Kiểm định Wilcoxon (α = 0,05)"),
  table(["Cỡ", "Chỉ tiêu", "G2 tốt hơn / hòa / kém", "Trung vị hiệu G1 − G2", "p (hai phía)", "p (một phía)", "r", "Kết luận"],
    R.wilcoxon.map((d) => [d.co, d.metric.replace(" (kWh)", "").replace(" (km)", "").replace(" (ms)", "").replace(" (m)", ""), `${d.thang} / ${d.hoa} / ${d.thua}`,
      vn(d.med_diff, d.metric.includes("ms") ? 4 : 2) + (d.metric.includes("kWh") ? " kWh" : d.metric.includes("km") ? " km" : d.metric.includes("ms") ? " ms" : " m"), sci(d.p_2phia), sci(d.p_1phia), vn(d.r, 2), d.metric.includes("ms") ? "Bác H0 (G1 nhanh hơn)" : d.p_2phia < 0.05 ? "Bác H0" : "Không bác H0"]),
    [750, 1250, 1300, 1450, 1150, 1150, 600, 1421]),
  caption("Bảng 4.5. Wilcoxon dấu-hạng cặp đôi, α = 0,05 (trích results/wilcoxon.csv; xấp xỉ chuẩn)"),
  P(`Ở mọi cỡ và cả hai chỉ tiêu chất lượng, p < 0,05 nên bác bỏ H0: G2 tốt hơn G1 có ý nghĩa thống kê. Gộp 120 bộ, G2 tốt hơn ở ${WX("Tất cả", "điện").thang} bộ, hòa ${WX("Tất cả", "điện").hoa}, kém ${WX("Tất cả", "điện").thua}; cỡ hiệu ứng r ≈ ${vn(WX("Tất cả", "điện").r, 2)} thuộc mức lớn. Các trường hợp hòa là bộ nhỏ mà hai thuật toán cho cùng thứ tự. Với thời gian chạy, kiểm định cũng có ý nghĩa nhưng theo chiều ngược lại: G1 nhanh hơn ở mọi bộ.`),
  H2("4.6. Kiểm định Friedman cho bốn cấu hình"),
  P("Để kiểm tra phần nào của G2 mang lại cải thiện, nhóm so sánh thêm bốn cấu hình trên cùng 120 bộ với chỉ tiêu điện năng: G1; G1-kWh (láng giềng gần nhất theo kWh thay cho km); G2-kWh (G2 tính điểm trên ma trận kWh, λ tinh chỉnh riêng = " + vn(LK) + "); và G2 (λ* = " + vn(LAM) + ")."),
  table(["Cấu hình", "Hạng trung bình (1 = tốt nhất)", "Điện năng trung bình (kWh)"],
    Object.keys(FR.ranks).map((k) => [k.replace("λ*=" + LAM, "λ* = " + vn(LAM)).replace("λ=" + LK, "λ = " + vn(LK)), vn(FR.ranks[k], 2), vn(FR.mean[k], 2)]), [3600, 2800, 2671]),
  caption(`Bảng 4.6. Friedman với k = 4, N = 120: χ²_F = ${vn(FR.chi2, 2)}, p = ${sci(FR.p)} → bác H0`),
  table(["Cặp so sánh", "p (Wilcoxon)", "p hiệu chỉnh Holm", "Kết luận (α = 0,05)"], FR.post.map((x) => [x.cap.replace("λ*=" + LAM, "λ* = " + vn(LAM)).replace("λ=" + LK, "λ = " + vn(LK)), sci(x.p), sci(x.p_holm), x.p_holm < 0.05 ? "Khác nhau có ý nghĩa" : "Không khác"]), [3600, 1700, 1900, 1871]),
  caption("Bảng 4.7. Hậu kiểm từng cặp với hiệu chỉnh Holm"),
  P(["Hai kết luận: (1) chỉ đổi thước đo chọn điểm từ km sang kWh (G1-kWh) ", { t: "không giúp gì", b: true }, ", thậm chí kém hơn G1 một chút; (2) cải thiện đến từ ý tưởng ", { t: "nhìn trước đường về", b: true }, " – cả G2-kWh và G2 đều tốt hơn hẳn, trong đó G2 tính trên km tốt nhất. Đây là lý do G2 chọn điểm theo km (mục 2.7)."]),
  H2("4.7. Thời gian chạy theo n"),
  table(["n", "ms G1", "ms G2", "G2/G1"], SC.rows.map((r) => [r.n.toLocaleString("vi-VN"), vn(r.ms_g1, 2), vn(r.ms_g2, 2), vn(r.ms_g2 / r.ms_g1, 2)]), [2000, 2400, 2400, 2271]),
  caption("Bảng 4.8. Thời gian chạy G1, G2 trên bộ tổng hợp cỡ lớn"),
  table(["n", ...SC.hk.map((r) => String(r.n))], [["ms Held–Karp", ...SC.hk.map((r) => vn(r.ms, 1))]], [1700, ...SC.hk.map(() => Math.floor(7371 / SC.hk.length))]),
  caption("Bảng 4.9. Thời gian chạy Held–Karp (Python thuần) theo số điểm"),
  IMG("thoi_gian.png", 600, 218),
  caption("Hình 4.3. Thời gian chạy (trái: thang log–log, đường chấm là tham chiếu O(n²); phải: Held–Karp thang log)"),
  P(`Hệ số góc log–log đo được là ${vn(SC.slope_g1, 2)} (G1) và ${vn(SC.slope_g2, 2)} (G2): gần 2, khớp phân tích Θ(n²) (hơi thấp hơn 2 vì ở n nhỏ chi phí cố định của Python còn đáng kể). G2 chậm hơn G1 khoảng ${vn(Math.min(...SC.rows.map((r) => r.ms_g2 / r.ms_g1)), 1)}–${vn(Math.max(...SC.rows.map((r) => r.ms_g2 / r.ms_g1)), 1)} lần. Held–Karp tăng theo hàm mũ: mỗi điểm thêm vào làm thời gian tăng khoảng 2,3–2,7 lần, khớp tỉ số lý thuyết ở mục 3.3; với 12 điểm đã cần ${vn(SC.hk[SC.hk.length - 1].ms, 1)} ms; ngoại suy theo tỉ lệ đó, 20 điểm cần khoảng một phút (và khoảng 20 triệu ô nhớ), 25 điểm cần hơn một giờ – trong khi G1, G2 chỉ cần vài phần trăm mili giây.`),
  H2("4.8. So với lời giải tối ưu"),
  P(`Trên ${OP.N} bộ nhỏ 5–11 điểm, lời giải tối ưu theo điện năng được tìm bằng Held–Karp. G1 vượt tối ưu trung bình ${vn(OP.gap_g1)}% (tối đa ${vn(OP.max_g1)}%), G2 chỉ ${vn(OP.gap_g2)}% (tối đa ${vn(OP.max_g2)}%). Số bộ đạt đúng tối ưu: G1 ${OP.opt_g1}/${OP.N}, G2 ${OP.opt_g2}/${OP.N}. Cả hai là heuristic nhưng G2 gần tối ưu hơn rõ rệt; mức vượt tối ưu của G1 nằm trong khoảng thường gặp của láng giềng gần nhất (Bảng 1.1).`),
  IMG("sai_lech.png", 520, 234),
  caption("Hình 4.4. Phân phối mức điện năng vượt tối ưu của G1 và G2 trên 300 bộ nhỏ"),
  H2("4.9. Vai trò của địa hình"),
  B(["Nếu lập kế hoạch và ước tính điện năng chỉ theo km (a·km, bỏ qua độ leo), con số ước tính ", { t: `thấp hơn thực tế trung bình ${vn(FL.under)}%`, b: true }, " – gần một nửa điện năng của xe là để leo dốc. Với xe điện, sai số này quyết định có cần sạc giữa chừng hay không."]),
  B([`Tuy vậy, trên ${FL.N} bộ 10 điểm, lộ trình ngắn nhất theo km (Held–Karp trên km) chỉ tốn điện hơn lộ trình tối ưu theo kWh trung bình ${vn(FL.excess)}% (tối đa ${vn(FL.excess_max)}%), dù thứ tự khác nhau ở ${FL.differ}/${FL.N} bộ. Lý do: lộ trình khép kín về Ga nên tổng độ leo gần như cố định – xuống bao nhiêu thì phải leo lại bấy nhiêu.`]),
  P("Kết luận thực tế: địa hình phải có trong mô hình để ước tính đúng điện năng, nhưng để chọn thứ tự đi thì quãng đường là thước đo đủ tốt – điều quan trọng hơn là tránh tính cận thị."),
  H2("4.10. Case study: tour một ngày 12 điểm nổi tiếng"),
  P("Tour gồm 12 điểm: Chợ Đà Lạt, Hồ Xuân Hương, Dinh III, Thiền viện Trúc Lâm, thác Datanla, Thung lũng Tình yêu, Đồi Mộng Mơ, Nhà thờ Con Gà, Biệt thự Hằng Nga, chùa Linh Phước, thác Prenn và khu du lịch Langbiang."),
  table(["Thuật toán", "Lộ trình", "km", "Leo (m)", "kWh"], ["G1", "G2", "Tối ưu"].map((k) => [k === "G2" ? `G2 (λ* = ${vn(LAM)})` : k === "G1" ? "G1" : "Tối ưu (HK)", tourTxt(CS[k].tour), vn(CS[k].km, 1), vn(CS[k].leo, 0), vn(CS[k].kwh, 2)]), [1400, 4871, 900, 950, 950]),
  caption("Bảng 4.10. Ba lộ trình của tour 12 điểm"),
  IMG("case_study.png", 600, 240),
  caption("Hình 4.5. Lộ trình G1, G2 và tối ưu trên đường bộ thật; số là thứ tự ghé"),
  P(`Trên tour này G2 chỉ tốt hơn G1 ${g(CS.G1.kwh, CS.G2.kwh)}% và còn cách tối ưu ${vn((CS.G2.kwh / CS["Tối ưu"].kwh - 1) * 100)}%. Lộ trình tối ưu đi hướng đông (chùa Linh Phước) trước rồi xuống phía nam đèo Prenn, vòng qua trung tâm và lên Langbiang. Đây là ví dụ cho thấy tham lam không bảo đảm tối ưu trên từng bộ riêng lẻ; kết luận chung phải dựa trên kiểm định nhiều bộ (mục 4.5).`),
  H2("4.11. Đối chiếu dự đoán"),
  table(["#", "Dự đoán", "Kết quả thực nghiệm", "Đánh giá"], [
    ["H1", "G2 ít điện năng, ít km hơn G1", `−${vn(gainAll)}% kWh, −${g(ALL.km_g1, ALL.km_g2)}% km; p = ${sci(WX("Tất cả", "điện").p_2phia)}`, "Đúng"],
    ["H2", "Lợi thế tăng theo n", `Tiết kiệm ${g(M.S.kwh_g1, M.S.kwh_g2)}% → ${g(M.M.kwh_g1, M.M.kwh_g2)}% → ${g(M.L.kwh_g1, M.L.kwh_g2)}% → ${g(M.XL.kwh_g1, M.XL.kwh_g2)}% từ S đến XL`, "Đúng"],
    ["H3", "Cùng O(n²); G2 chậm hơn 1,5–2 lần", `Hệ số góc ${vn(SC.slope_g1, 2)} / ${vn(SC.slope_g2, 2)}; G2/G1 ≈ ${vn(ALL.ms_g2 / ALL.ms_g1, 1)} trên bộ thật`, "Đúng"],
    ["H4", "G2 gần tối ưu hơn G1", `Vượt tối ưu ${vn(OP.gap_g1)}% (G1) so với ${vn(OP.gap_g2)}% (G2)`, "Đúng"],
    ["H5", "Bỏ qua độ leo thì ước tính điện năng thấp hơn nhiều", `Thấp hơn ${vn(FL.under)}%; nhưng thứ tự tối ưu chỉ lệch ${vn(FL.excess)}%`, "Đúng (kèm phát hiện thêm)"],
  ], [600, 2700, 4171, 1600]),
  caption("Bảng 4.11. Đối chiếu dự đoán (Bảng 3.2) với kết quả"),
  H2("4.12. Hạn chế và mối đe dọa tính hợp lệ"),
  B("Hai hệ số điện năng là giả định; con số kWh tuyệt đối chỉ mang tính minh họa, xu hướng so sánh đáng tin hơn."),
  B("Độ leo lấy từ DEM 90 m dọc tuyến OSRM nên mỗi chặng có thể sai vài chục mét; ma trận leo dùng cùng hình dạng tuyến cho hai chiều."),
  B("Chưa xét giờ mở cửa, thời gian tham quan tại điểm, kẹt xe theo giờ và giới hạn pin; mô hình là TSP thuần."),
  B("Bộ tổng hợp cỡ lớn chỉ dùng để đo thời gian; thời gian đo bằng Python trên máy ảo 2 vCPU nên tỉ lệ G2/G1 mới có ý nghĩa."),
  B("λ* được chọn trên dữ liệu cùng phân phối với dữ liệu kiểm định; nếu tập điểm khác nhiều cần tinh chỉnh lại (run_all.py làm tự động)."),
  H2("4.13. Kết luận"),
  P("Tiểu luận đã mô hình hóa bài toán lập lộ trình xe điện tham quan Đà Lạt thành TSP có hướng trên dữ liệu thật: 27 điểm tham quan và Ga Đà Lạt, quãng đường ô tô OSRM, độ cao phải leo dọc đường từ Copernicus DEM, chi phí là điện năng theo địa hình với hai hệ số. Hai thuật toán tham lam cùng khung và cùng độ phức tạp Θ(n²) được cài đặt: G1 – Greedy Algorithm đi tới điểm gần nhất; G2 – Return-Aware Greedy trừ thêm λ lần quãng đường từ điểm đó về Ga để đi xa trước, về gần sau. Held–Karp Θ(n²·2ⁿ) cung cấp lời giải tối ưu để đối chứng."),
  P(`Thực nghiệm trên 120 cặp bộ dữ liệu cho thấy G2 giảm ${vn(gainAll)}% điện năng và ${g(ALL.km_g1, ALL.km_g2)}% quãng đường, có ý nghĩa thống kê theo Wilcoxon ở mọi cỡ (gộp p = ${sci(WX("Tất cả", "điện").p_2phia)}, r ≈ ${vn(WX("Tất cả", "điện").r, 2)}); khoảng cách tới tối ưu giảm từ ${vn(OP.gap_g1)}% xuống ${vn(OP.gap_g2)}%; đổi lại G2 chậm hơn khoảng ${vn(ALL.ms_g2 / ALL.ms_g1, 1)} lần nhưng vẫn dưới 1 ms với vài chục điểm. Cả năm dự đoán đưa ra trước thực nghiệm đều được xác nhận. Kiểm định Friedman cho bốn cấu hình chỉ ra nguồn cải thiện: địa hình chiếm gần một nửa điện năng nên bắt buộc phải có khi ước tính, nhưng cải thiện về thứ tự đi đến từ việc khắc phục tính cận thị của tham lam chứ không từ việc tính độ dốc khi chọn điểm.`),
  P("Về mặt học thuật, tiểu luận minh họa một quy trình đầy đủ: phân tích lý thuyết chỉ ra điểm yếu của thuật toán (cận thị), đề xuất cải tiến nhắm đúng điểm yếu, nêu dự đoán trước, rồi kiểm chứng bằng thực nghiệm có kiểm định thống kê và thí nghiệm đối chứng. Về mặt ứng dụng, G2 đủ đơn giản để chạy trên điện thoại của tài xế."),
  H2("4.14. Hướng phát triển"),
  B("Thêm giờ mở cửa và thời gian tham quan tại điểm (TSP với cửa sổ thời gian, bài toán thiết kế chuyến đi du lịch [16])."),
  B("Ràng buộc dung lượng pin và điểm sạc (bài toán định tuyến xe điện [17])."),
  B("Cải tiến lời giải tham lam bằng tìm kiếm cục bộ 2-opt [10] hoặc Or-opt và so sánh thời gian – chất lượng."),
  B("Nhiều xe cùng lúc (VRP) cho các nhà xe du lịch, dùng thuật toán tiết kiệm Clarke–Wright [12] làm mốc."),
];

const refs = [
  "D. L. Applegate, R. E. Bixby, V. Chvátal, and W. J. Cook, The Traveling Salesman Problem: A Computational Study. Princeton, NJ, USA: Princeton Univ. Press, 2006.",
  "M. R. Garey and D. S. Johnson, Computers and Intractability: A Guide to the Theory of NP-Completeness. San Francisco, CA, USA: W. H. Freeman, 1979.",
  "R. M. Karp, “Reducibility among combinatorial problems,” in Complexity of Computer Computations, R. E. Miller and J. W. Thatcher, Eds. New York, NY, USA: Plenum, 1972, pp. 85–103.",
  "T. H. Cormen, C. E. Leiserson, R. L. Rivest, and C. Stein, Introduction to Algorithms, 4th ed. Cambridge, MA, USA: MIT Press, 2022.",
  "A. Levitin, Introduction to the Design and Analysis of Algorithms, 3rd ed. Boston, MA, USA: Pearson, 2012.",
  "M. Held and R. M. Karp, “A dynamic programming approach to sequencing problems,” J. Soc. Ind. Appl. Math., vol. 10, no. 1, pp. 196–210, 1962.",
  "R. Bellman, “Dynamic programming treatment of the travelling salesman problem,” J. ACM, vol. 9, no. 1, pp. 61–63, 1962.",
  "D. J. Rosenkrantz, R. E. Stearns, and P. M. Lewis II, “An analysis of several heuristics for the traveling salesman problem,” SIAM J. Comput., vol. 6, no. 3, pp. 563–581, 1977.",
  "N. Christofides, “Worst-case analysis of a new heuristic for the travelling salesman problem,” Graduate School of Industrial Administration, Carnegie Mellon Univ., Pittsburgh, PA, USA, Rep. 388, 1976.",
  "G. A. Croes, “A method for solving traveling-salesman problems,” Oper. Res., vol. 6, no. 6, pp. 791–812, 1958.",
  "S. Lin and B. W. Kernighan, “An effective heuristic algorithm for the traveling-salesman problem,” Oper. Res., vol. 21, no. 2, pp. 498–516, 1973.",
  "G. Clarke and J. W. Wright, “Scheduling of vehicles from a central depot to a number of delivery points,” Oper. Res., vol. 12, no. 4, pp. 568–581, 1964.",
  "C. E. Miller, A. W. Tucker, and R. A. Zemlin, “Integer programming formulation of traveling salesman problems,” J. ACM, vol. 7, no. 4, pp. 326–329, 1960.",
  "D. S. Johnson and L. A. McGeoch, “The traveling salesman problem: A case study in local optimization,” in Local Search in Combinatorial Optimization, E. Aarts and J. K. Lenstra, Eds. Chichester, U.K.: Wiley, 1997, pp. 215–310.",
  "P. Vansteenwegen and D. Van Oudheusden, “The mobile tourist guide: An OR opportunity,” OR Insight, vol. 20, no. 3, pp. 21–27, 2007.",
  "D. Gavalas, C. Konstantopoulos, K. Mastakas, and G. Pantziou, “A survey on algorithmic approaches for solving tourist trip design problems,” J. Heuristics, vol. 20, no. 3, pp. 291–328, 2014.",
  "M. Schneider, A. Stenger, and D. Goeke, “The electric vehicle-routing problem with time windows and recharging stations,” Transp. Sci., vol. 48, no. 4, pp. 500–520, 2014.",
  "F. Wilcoxon, “Individual comparisons by ranking methods,” Biometrics Bull., vol. 1, no. 6, pp. 80–83, 1945.",
  "M. Friedman, “The use of ranks to avoid the assumption of normality implicit in the analysis of variance,” J. Amer. Statist. Assoc., vol. 32, no. 200, pp. 675–701, 1937.",
  "S. Holm, “A simple sequentially rejective multiple test procedure,” Scand. J. Statist., vol. 6, no. 2, pp. 65–70, 1979.",
  "J. Demšar, “Statistical comparisons of classifiers over multiple data sets,” J. Mach. Learn. Res., vol. 7, pp. 1–30, 2006.",
  "P. Virtanen et al., “SciPy 1.0: Fundamental algorithms for scientific computing in Python,” Nat. Methods, vol. 17, pp. 261–272, 2020.",
  "OpenStreetMap contributors, “Nominatim: Open-source geocoding with OpenStreetMap data.” [Online]. Available: https://nominatim.openstreetmap.org (accessed Dec. 23, 2026).",
  "D. Luxen and C. Vetter, “Real-time routing with OpenStreetMap data,” in Proc. 19th ACM SIGSPATIAL Int. Conf. Adv. Geogr. Inf. Syst., Chicago, IL, USA, 2011, pp. 513–516.",
  "European Space Agency, “Copernicus DEM GLO-90,” 2021; accessed via Open-Meteo Elevation API. [Online]. Available: https://open-meteo.com/en/docs/elevation-api (accessed Dec. 23, 2026).",
];
const tltk = [
  H1n("TÀI LIỆU THAM KHẢO"),
  ...refs.map((t, i) => new Paragraph({ spacing: { after: 100, line: 290 }, indent: { left: 567, hanging: 567 }, alignment: AlignmentType.LEFT, tabStops: [{ type: "left", position: 567 }], children: [new TextRun({ text: `[${i + 1}]\t` }), new TextRun(t)] })),
  NOTE("Trình bày theo chuẩn IEEE, đánh số theo thứ tự xuất hiện trong bài. [23]–[25] là nguồn dữ liệu được truy xuất trực tiếp khi làm tiểu luận (dữ liệu lưu trong data/ của kho Git). “Return-Aware Greedy” là tên nhóm đặt cho biến thể đề xuất, không phải tên một thuật toán đã công bố."),
];
const githow = `# 1. Tạo repo rỗng tên tsp-dalat trên https://github.com/new (Public, KHÔNG tạo README)
# 2. Giải nén tsp-dalat_ma_nguon.zip, mở terminal trong thư mục tsp-dalat (đã có sẵn lịch sử Git):
git remote add origin https://github.com/<tài-khoản>/tsp-dalat.git
git branch -M main
git push -u origin main
# 3. Kiểm tra trên máy khác:
git clone https://github.com/<tài-khoản>/tsp-dalat.git && cd tsp-dalat
pip install -r requirements.txt && python run_all.py
# 4. Thay <tài-khoản> trong README.md và trang bìa báo cáo bằng link thật.`;
const phuluc = [
  H1n("PHỤ LỤC"),
  H2("Phụ lục A. Kết quả chạy run_all.py"), P("Nguyên văn tệp results/summary.txt sinh ra bởi lệnh python run_all.py trên máy thực nghiệm:"), ...code(SRC("results/summary.txt")),
  H2("Phụ lục B. Mô hình dữ liệu và điện năng (src/model.py)"), ...code(SRC("src/model.py")),
  H2("Phụ lục C. Mã nguồn thuật toán (src/algorithms.py)"), ...code(SRC("src/algorithms.py")),
  H2("Phụ lục D. Hướng dẫn đưa mã nguồn lên GitHub"), ...code(githow),
  H2("Phụ lục E. Kết quả từng bộ dữ liệu kiểm định"),
  P("Trích results/test.csv: điện năng (kWh) và quãng đường (km) của G1 và G2 (λ* = " + vn(LAM) + ") trên 120 bộ; cột Δ là phần trăm thay đổi điện năng của G2 so với G1 (âm là G2 tốt hơn).", { noIndent: true }),
  tableS(["Cỡ", "Seed", "kWh G1", "kWh G2", "Δ%", "km G1", "km G2", "Cỡ", "Seed", "kWh G1", "kWh G2", "Δ%", "km G1", "km G2"],
    (() => { const T = csv("test.csv"); const h = T.length / 2; const f = (r) => [r.size, r.seed, vn(+r.kwh_g1, 2), vn(+r.kwh_g2, 2), vn((r.kwh_g2 / r.kwh_g1 - 1) * 100, 1), vn(+r.km_g1, 1), vn(+r.km_g2, 1)];
      return T.slice(0, h).map((r, i) => [...f(r), ...f(T[h + i])]); })(),
    [430, 640, 700, 700, 650, 650, 650, 430, 640, 700, 700, 650, 650, 651]),
  caption("Bảng E.1. Kết quả 120 bộ dữ liệu kiểm định (60 bộ S, M ở nửa trái; 60 bộ L, XL ở nửa phải)"),
];

const doc = new Document({
  creator: "Nhóm 5 – CTK34", title: "Greedy Algorithm vs Return-Aware Greedy – lộ trình tham quan Đà Lạt",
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

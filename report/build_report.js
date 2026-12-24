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
const LAM = R.lam_star, ALL = R.main, NT = R.n_test, NTU = R.n_tune;
const WX = (m) => R.wilcoxon.find((d) => d.metric.startsWith(m));
const SC = R.scaling, OP = R.optimal, FL = R.flat, CS = R.case, AL = R.all, WH = R.when;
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
    ["2", MEM[1][0], MEM[1][1], "Tìm hiểu cơ sở lý thuyết TSP, chiến lược tham lam, quy hoạch động (Chương 1); cài đặt thước đo vét cạn và bộ kiểm thử đơn vị; phân tích độ phức tạp, tính đúng và dự đoán H1–H5 (Chương 3); thiết kế slide báo cáo", MEM[1][2]],
    ["3", MEM[2][0], MEM[2][1], "Thiết kế và chạy thực nghiệm (src/experiments.py): Wilcoxon, kiểm tra trên toàn bộ 17.550 bộ 4 điểm, phân tích khi nào G2 tốt hơn, đo thời gian, so với tối ưu; vẽ hình (src/plots.py); bản đồ tương tác, demo.py, README và kho Git; viết Chương 4", MEM[2][2]],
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
    ["Vét cạn", "Thử mọi 4! = 24 thứ tự – thước đo lời giải tối ưu, không phải thuật toán được so sánh"], ["C(27, 4)", "17.550 – số bộ 4 điểm khác nhau chọn từ 27 điểm"], ["TSP / ATSP", "Bài toán người du lịch / bài toán người du lịch có hướng (bất đối xứng)"],
    ["DEM", "Mô hình số độ cao (Digital Elevation Model)"], ["OSRM", "Open Source Routing Machine – bộ định tuyến trên dữ liệu OpenStreetMap"],
    ["W, Z, r", "Thống kê Wilcoxon, giá trị chuẩn hóa và cỡ hiệu ứng r = Z/√N"], ["ρ", "Hệ số tương quan hạng Spearman"],
  ], [2000, 7071]),
  new Paragraph({ spacing: { before: 360, after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "TÓM TẮT", bold: true, size: 28 })] }),
  P(`Tiểu luận nghiên cứu bài toán lập lộ trình cho xe điện du lịch xuất phát và quay về Ga Đà Lạt, đi qua các điểm tham quan khách chọn sao cho tốn ít điện năng nhất. Bài toán được mô hình hóa thành bài toán người du lịch có hướng trên dữ liệu thật của 27 điểm tham quan: quãng đường ô tô từ OSRM, độ cao phải leo dọc đường từ mô hình số độ cao Copernicus, chi phí là điện năng theo địa hình với hai hệ số. Hai thuật toán tham lam cùng độ phức tạp O(n²) được cài đặt và so sánh: G1 – Greedy Algorithm (láng giềng gần nhất) và G2 – Return-Aware Greedy do nhóm đề xuất, thêm thành phần “nhìn trước đường về Ga” với một tham số λ. Thực nghiệm dùng các tour 4 điểm tham quan – cỡ một buổi tham quan điển hình: λ được tinh chỉnh trên ${NTU} bộ, so sánh chính trên ${NT} bộ khác. G2 giảm ${vn(gainAll)}% điện năng và ${g(ALL.km_g1, ALL.km_g2)}% quãng đường so với G1, có ý nghĩa thống kê theo kiểm định Wilcoxon ở mức α = 0,05 (p = ${sci(WX("điện").p_2phia)}, r ≈ ${vn(WX("điện").r, 2)}); khoảng cách tới lời giải tối ưu (tìm bằng vét cạn 24 thứ tự) giảm từ ${vn(OP.gap_g1)}% xuống ${vn(OP.gap_g2)}%. Kết quả được kiểm tra lại trên toàn bộ ${AL.N.toLocaleString("vi-VN")} bộ 4 điểm. G2 tốt hơn rõ nhất khi G1 kết thúc ở điểm xa Ga; địa hình chiếm khoảng ${vn(FL.under, 0)}% điện năng nhưng ít làm thay đổi thứ tự đi tốt nhất. Toàn bộ kết quả tái tạo được bằng một lệnh python run_all.py.`),
  P([{ t: "Từ khóa: ", b: true }, "bài toán người du lịch, thuật toán tham lam, láng giềng gần nhất, Return-Aware Greedy, xe điện, địa hình, kiểm định Wilcoxon, Đà Lạt."]),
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
    ["1", "Tìm hiểu, phân tích thuật toán; cơ sở lý thuyết", "Chương 1: TSP, các nhóm phương pháp giải, chiến lược tham lam, lời giải tối ưu bằng vét cạn, phương pháp đánh giá thực nghiệm"],
    ["2", "Mô hình hóa bài toán thực tế; ≥ 2 thuật toán có mã giả, giải thích lựa chọn", "Chương 2: 28 điểm thật, mô hình điện năng 2 hệ số; hai thuật toán G1 – Greedy Algorithm và G2 – Return-Aware Greedy"],
    ["3", "Độ phức tạp; dự đoán trước thực nghiệm; mô tả chương trình", "Chương 3: cả hai Θ(n²); 5 giả thuyết H1–H5 kèm điều kiện; kho Git, tái tạo bằng 1 lệnh"],
    ["4", "Thực nghiệm: dữ liệu, tham số, kiểm định Wilcoxon (α = 0,05) cho 2 thuật toán, thời gian chạy, cấu hình máy", `Chương 4: tour 4 điểm; tinh chỉnh λ trên ${NTU} bộ; ${NT} cặp kết quả + Wilcoxon; kiểm tra trên toàn bộ ${AL.N.toLocaleString("vi-VN")} bộ; đo thời gian tới n = ${SC.rows[SC.rows.length - 1].n.toLocaleString("vi-VN")}`],
  ], [500, 3500, 5071]),
  P("Phạm vi: một xe, một điểm xuất phát; mỗi tour gồm 4 điểm tham quan do khách chọn – cỡ một buổi tham quan điển hình của các nhà xe Đà Lạt. Chưa xét giờ mở cửa, thời gian lưu lại tại điểm và giới hạn pin. Các mở rộng này được bàn ở mục 4.13."),
  H2("1.3. Bài toán người du lịch"),
  H4("1.3.1. Định nghĩa"),
  P("Cho đồ thị đầy đủ G = (N, A) với tập đỉnh N = {0, 1, …, n} và chi phí c(i, j) ≥ 0 trên mỗi cung (i, j). Một chu trình Hamilton đi qua mỗi đỉnh đúng một lần rồi trở về đỉnh xuất phát. Bài toán người du lịch tìm chu trình Hamilton có tổng chi phí nhỏ nhất [1], [2]. Nếu c(i, j) = c(j, i) với mọi cặp, ta có TSP đối xứng; ngược lại là TSP có hướng (ATSP). Nếu chi phí thỏa bất đẳng thức tam giác c(i, k) ≤ c(i, j) + c(j, k), bài toán gọi là TSP metric."),
  P("Bài toán của tiểu luận là ATSP: đỉnh 0 là Ga Đà Lạt, các đỉnh còn lại là điểm tham quan, chi phí là điện năng E(i, j). Ma trận không đối xứng vì hai lý do: đường một chiều làm km(i, j) ≠ km(j, i), và đi xuống dốc ít tốn điện hơn đi lên."),
  H4("1.3.2. Độ khó"),
  P("Phiên bản quyết định của TSP (“có chu trình Hamilton chi phí ≤ K không?”) thuộc danh sách 21 bài toán NP-đầy đủ của Karp [3]; phiên bản tối ưu là NP-khó [4]. Không gian tìm kiếm có n! thứ tự cho n điểm tham quan khi điểm xuất phát cố định: n = 10 cho khoảng 3,6 triệu, n = 12 cho 479 triệu, n = 20 cho 2,4·10¹⁸ thứ tự. Với TSP tổng quát (không metric), thậm chí không tồn tại thuật toán xấp xỉ đa thức với tỉ số hằng nếu P ≠ NP [4]."),
  H4("1.3.3. Mô hình quy hoạch nguyên"),
  P("Một cách phát biểu chính xác là quy hoạch nguyên Miller–Tucker–Zemlin [5]: biến x_ij ∈ {0, 1} bằng 1 nếu đi trực tiếp từ i tới j; biến phụ u_i thể hiện thứ tự ghé đỉnh i. Mục tiêu min Σ c(i, j)·x_ij với ràng buộc mỗi đỉnh có đúng một cung vào và một cung ra, cùng ràng buộc loại chu trình con u_i − u_j + n·x_ij ≤ n − 1 cho mọi i ≠ j ∈ {1..n}. Mô hình này cần bộ giải quy hoạch nguyên để chạy hiệu quả; với tour 4 điểm của tiểu luận, lời giải tối ưu tìm được trực tiếp bằng vét cạn (mục 1.6)."),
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
  P(["TSP ", { t: "không có", b: true }, " tính chất lựa chọn tham lam: cung rẻ nhất xuất phát từ Ga chưa chắc nằm trong chu trình tối ưu. Vì vậy mọi thuật toán tham lam cho TSP chỉ là heuristic. Rosenkrantz, Stearns và Lewis [12] chứng minh láng giềng gần nhất trên TSP metric có tỉ số xấu nhất không quá ½⌈log₂ n⌉ + ½ và tồn tại các bộ dữ liệu làm tỉ số tăng theo log n. Nguyên nhân cốt lõi là tính ", { t: "cận thị", b: true }, ": thuật toán bỏ lại các điểm xa, để rồi cuối lộ trình phải đi các chặng rất dài, trong đó có chặng quay về điểm xuất phát. Đây chính là điểm yếu mà thuật toán G2 của tiểu luận nhắm tới."]),
  H4("1.5.4. Ví dụ láng giềng gần nhất cho lời giải kém"),
  P("Xét kho tại tọa độ 0 trên một đường thẳng và ba điểm tại −1, 2 và −4, chi phí là khoảng cách. Láng giềng gần nhất đi 0 → −1 (1) → 2 (3) → −4 (6) → 0 (4), tổng 14. Lộ trình tối ưu đi hết một phía rồi mới sang phía kia: 0 → 2 → −1 → −4 → 0 hoặc 0 → −1 → −4 → 2 → 0, tổng 12. Láng giềng gần nhất thua 16,7% chỉ vì ở bước 2 nó chọn điểm 2 (gần hơn) thay vì điểm −4 (cùng phía), để rồi phải quay lại phía âm với một chặng dài 6. Nếu tính trước khoảng cách về kho – điểm −4 cách kho 4, điểm 2 cách kho 2 – ta sẽ ưu tiên đi tới điểm xa kho khi đang ở cùng phía với nó; đó là trực giác của G2."),
  table(["Thuật toán", "Thứ tự", "Các chặng", "Tổng"], [["Láng giềng gần nhất", "0 → −1 → 2 → −4 → 0", "1 + 3 + 6 + 4", "14"], ["Tối ưu", "0 → −1 → −4 → 2 → 0", "1 + 3 + 6 + 2", "12"], ["G2 (λ = 0,9)", "0 → −1 → −4 → 2 → 0", "điểm(−4) = 3 − 3,6 < điểm(2) = 3 − 1,8", "12"]], [2300, 2600, 2700, 1471]),
  caption("Bảng 1.2. Ví dụ một chiều: láng giềng gần nhất thua tối ưu 16,7%, G2 đạt tối ưu"),
  H2("1.6. Lời giải tối ưu: vét cạn và quy hoạch động"),
  P("Để biết một heuristic tốt đến đâu, cần so với lời giải tối ưu. Cách đơn giản nhất là vét cạn: với điểm xuất phát cố định, thử mọi n! thứ tự ghé n điểm, tính chi phí mỗi thứ tự bằng n + 1 phép cộng và giữ thứ tự rẻ nhất; thời gian Θ(n·n!). Với n = 4 chỉ có 4! = 24 thứ tự, tức khoảng 120 phép cộng – chạy trong vài chục micro-giây. Vì vậy tiểu luận dùng vét cạn làm thước đo lời giải tối ưu cho các tour 4 điểm. Vét cạn chỉ là công cụ đo, không phải thuật toán được so sánh: nó không dùng được khi số điểm lớn (n = 12 đã có 479 triệu thứ tự)."),
  P("Với n lớn hơn, lời giải tối ưu thường được tìm bằng quy hoạch động Held–Karp [10], [11]: gọi dp[S][k] là chi phí nhỏ nhất của đường đi xuất phát từ đỉnh 0, đi qua đúng tập S ⊆ V và kết thúc tại k ∈ S."),
  F("dp[{k}][k] = c(0, k);     dp[S ∪ {j}][j] = min_{k ∈ S} ( dp[S][k] + c(k, j) ),  j ∉ S"),
  P("Thời gian O(n²·2ⁿ) và bộ nhớ O(n·2ⁿ) – nhanh hơn vét cạn rất nhiều nhưng vẫn tăng theo hàm mũ. Đây là lý do trong ứng dụng thời gian thực người ta dùng heuristic như láng giềng gần nhất; với cỡ tour 4 điểm của tiểu luận, vét cạn đã đủ nên không cần Held–Karp."),
  H2("1.7. Phân tích độ phức tạp thuật toán"),
  P("Độ phức tạp thời gian được đo bằng số phép toán cơ bản theo kích thước đầu vào n, biểu diễn bằng ký hiệu tiệm cận: f(n) = O(g(n)) nếu tồn tại c > 0 và n₀ sao cho f(n) ≤ c·g(n) với mọi n ≥ n₀ [2], [17]. Với thuật toán có vòng lặp lồng nhau, số phép toán thường được tính bằng tổng; ví dụ Σ_{k=1..n} (n − k + 1) = n(n + 1)/2 = O(n²)."),
  P("Phân tích lý thuyết cho bậc tăng trưởng nhưng bỏ qua hằng số; vì vậy tiểu luận kiểm chứng thêm bằng thực nghiệm: nếu T(n) ≈ c·n^k thì log T = log c + k·log n, nên hệ số góc của đường thẳng hồi quy trên thang log–log ước lượng bậc k. Kỳ vọng k ≈ 2 cho thuật toán O(n²)."),
  H2("1.8. Phương pháp đánh giá thực nghiệm"),
  H4("1.8.1. Thiết kế cặp đôi"),
  P("Hai thuật toán chạy trên cùng N bộ dữ liệu cho N cặp kết quả (x_i, y_i). So sánh cặp loại bỏ khác biệt giữa các bộ dữ liệu (bộ nhiều điểm luôn tốn điện hơn bộ ít điểm) và chỉ giữ khác biệt do thuật toán. Kết quả của thuật toán heuristic thường không phân phối chuẩn, nên dùng kiểm định phi tham số dựa trên hạng [18]."),
  H4("1.8.2. Kiểm định Wilcoxon dấu-hạng"),
  P("Với hiệu d_i = x_i − y_i, bỏ các cặp d_i = 0, xếp hạng |d_i| tăng dần (hạng trung bình nếu trùng) và tính W⁺ = tổng hạng của các d_i > 0, W⁻ = tổng hạng của các d_i < 0 [19]. Giả thuyết H0: phân phối của d đối xứng quanh 0 (hai thuật toán như nhau). Với N' cặp khác 0 đủ lớn, thống kê chuẩn hóa"),
  F("Z = ( W − N'(N'+1)/4 ) / √( N'(N'+1)(2N'+1)/24 )"),
  P("xấp xỉ phân phối chuẩn tắc. Bác bỏ H0 khi p < α = 0,05. Cỡ hiệu ứng r = |Z|/√N' cho biết mức độ khác biệt: khoảng 0,1 là nhỏ, 0,3 trung bình, từ 0,5 trở lên là lớn. Tiểu luận dùng hàm scipy.stats.wilcoxon [20]."),
  H4("1.8.3. Cặp hòa, kiểm định hai phía và một phía"),
  P("Với tour 4 điểm, nhiều bộ dữ liệu cho hai thuật toán cùng một thứ tự đi (hiệu d_i = 0). Theo cách của Wilcoxon (zero_method = “wilcox”), các cặp hòa bị loại trước khi xếp hạng; kiểm định chỉ dựa trên N' cặp khác 0, còn số cặp hòa được báo cáo riêng. Kiểm định hai phía trả lời câu hỏi “hai thuật toán có khác nhau không”; kiểm định một phía với đối thuyết H1: G1 > G2 trả lời câu hỏi “G2 có tốn ít điện hơn không”. Tiểu luận báo cáo cả hai."),
  P("Kiểm định Friedman [21] kèm hiệu chỉnh nhiều phép so sánh Holm [22] chỉ cần khi so từ ba thuật toán trở lên [18]. Tiểu luận so đúng hai thuật toán nên Wilcoxon cặp đôi là kiểm định phù hợp."),
  H4("1.8.4. Tránh rò rỉ khi tinh chỉnh tham số"),
  P("Tham số λ của G2 được chọn trên một tập dữ liệu tinh chỉnh riêng; các bộ kiểm định được lọc để không trùng bộ nào với tập tinh chỉnh. Nếu chọn λ trên chính dữ liệu kiểm định, kết quả sẽ lạc quan quá mức."),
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
  P("Theo mục 1.3–1.5, bài toán NP-khó, không đối xứng và không thỏa bất đẳng thức tam giác theo điện năng, nên các thuật toán xấp xỉ có bảo đảm không áp dụng được; lời giải chính xác chỉ khả thi với số điểm nhỏ. Trong ứng dụng điều phối, lộ trình phải có ngay khi khách đổi danh sách và phải dễ giải thích cho tài xế. Do đó tiểu luận chọn hai thuật toán tham lam cùng khung, cùng độ phức tạp, chỉ khác điểm số. Với tour 4 điểm, lời giải tối ưu tìm được bằng vét cạn và chỉ được dùng để đo hai thuật toán cách tối ưu bao xa."),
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
  P(["Giải thích lựa chọn. Láng giềng gần nhất là heuristic xây dựng kinh điển và tự nhiên nhất cho TSP [12]: “đi tới chỗ gần nhất chưa đến”. Đây cũng là cách một tài xế không có công cụ hỗ trợ thường làm, nên là mốc so sánh phù hợp. Khi hai điểm cùng khoảng cách, chọn điểm có chỉ số nhỏ hơn để kết quả xác định. Điểm yếu đã biết: G1 ", { t: "cận thị", b: true }, " (mục 1.5.3)."]),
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
  P("Giải thích lựa chọn. Ý tưởng tương tự thuật toán tiết kiệm Clarke–Wright [9]: ghép hai điểm vào cùng một đoạn khi điều đó tiết kiệm được đường về kho. G2 giữ sự đơn giản của láng giềng gần nhất (một vòng lặp, một điểm số), chỉ thêm một tham số và một phép trừ."),
  P(["Vì sao chọn điểm theo km mà không theo kWh? Có hai lý do. Thứ nhất, độ leo dọc đường đo từ DEM 90 m có nhiễu vài chục mét mỗi chặng, còn quãng đường OSRM chính xác hơn nhiều. Thứ hai, lộ trình khép kín về Ga nên ", { t: "tổng độ leo gần như không phụ thuộc thứ tự", b: true }, " – xuống bao nhiêu thì phải leo lại bấy nhiêu; mục 4.10 kiểm chứng điều này: lộ trình ngắn nhất theo km chỉ tốn điện hơn lộ trình tối ưu theo kWh dưới 1%. Do đó G2 chọn điểm theo km, còn mọi so sánh đều tính bằng điện năng theo địa hình."]),
  H2("2.8. Thước đo tối ưu: vét cạn 24 thứ tự"),
  ...code(`BRUTE(V, E):                                         # chỉ dùng để ĐO, |V| = 4
    best ← +∞
    for π in mọi hoán vị của V:                      # 4! = 24 hoán vị
        c ← E(GA, π₁) + Σ E(πₖ, πₖ₊₁) + E(πₙ, GA)
        if c < best:  best ← c;  tour ← [GA, π, GA]
    return tour, best`),
  P("Hàm brute_force trong src/algorithms.py cài đặt đúng mã giả trên bằng itertools.permutations. Lời giải tối ưu theo điện năng dùng để tính mức vượt tối ưu của G1 và G2 (mục 4.9); lời giải tối ưu theo km dùng để kiểm tra vai trò địa hình (mục 4.10). Vét cạn không tham gia so sánh như một thuật toán thứ ba."),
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
  P(["G1 ghé các điểm gần trước nên kết thúc ở Thiền viện Trúc Lâm – điểm xa và thấp nhất – rồi phải leo 7,15 km đèo Prenn về Ga. G2 thấy Thiền viện “xa Ga” nên đi luôn khi đang ở ga cáp treo, sau đó quay về qua Dinh III và chợ. Lộ trình G2 ngắn hơn 3,6 km và ", { t: "tiết kiệm 23,8% điện năng", b: true }, "; vét cạn 24 thứ tự xác nhận đây là lộ trình tối ưu."]),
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
  H2("3.3. Áp dụng cho tour 4 điểm"),
  P("Với n = 4, G1 tính 4 + 3 + 2 + 1 = 10 khoảng cách để chọn điểm; G2 tính thêm 4 khoảng cách về Ga và 10 phép trừ. Cả hai chạy trong vài micro-giây. Thước đo vét cạn cần 24 × 5 = 120 phép cộng, tức chậm hơn G2 khoảng một bậc nhưng vẫn tức thì; sự khác biệt chỉ lộ ra khi n tăng vì n! tăng nhanh hơn mọi đa thức. Vì vậy, ngoài thực nghiệm chính với n = 4, thời gian tính của G1 và G2 còn được đo trên bộ tổng hợp tới n = 1.600 điểm để kiểm chứng bậc Θ(n²)."),
  H2("3.4. Độ phức tạp bộ nhớ"),
  table(["Thuật toán", "Thời gian", "Bộ nhớ phụ", "Ghi chú"], [
    ["G1", "Θ(n²)", "O(n)", "lộ trình, danh sách điểm còn lại"], ["G2", "Θ(n²)", "O(n)", "thêm mảng back[j]"], ["Vét cạn (thước đo)", "Θ(n·n!)", "O(n)", "chỉ dùng với n = 4"],
  ], [2000, 2200, 2000, 2871]),
  caption("Bảng 3.1. Tóm tắt độ phức tạp (chưa tính ma trận đầu vào (n+1)² dùng chung)"),
  H2("3.5. Tính đúng và tính tối ưu"),
  P(["Bất biến vòng lặp của G1 và G2: sau k vòng, tour gồm GA và đúng k điểm phân biệt của V, left gồm đúng n − k điểm còn lại, và tour ∪ left = {GA} ∪ V. Bất biến đúng khi k = 0; mỗi vòng chuyển đúng một điểm từ left sang tour nên vẫn đúng. Khi vòng lặp dừng (left rỗng) mọi điểm có mặt đúng một lần; thêm GA ở cuối cho chu trình hợp lệ. Hàm is_valid_tour kiểm tra lại trên mọi bộ dữ liệu thực nghiệm (0 vi phạm)."]),
  P("Vét cạn đúng hiển nhiên vì xét mọi thứ tự; kiểm thử đơn vị so lời giải của nó với cực tiểu tính độc lập và kiểm tra G1, G2 không bao giờ tốt hơn nó."),
  P(["Không bảo đảm tối ưu. G1 và G2 đều là heuristic: ví dụ mục 2.9 cho thấy G1 tốn 6,44 kWh trong khi tối ưu là 4,91 kWh. G2 không làm thay đổi tỉ số xấu nhất về lý thuyết – vẫn có thể xây dựng bộ dữ liệu khiến G2 kém (ví dụ λ lớn làm lộ trình nhảy qua lại giữa hai cụm điểm xa) – nên cần thực nghiệm để đánh giá trên dữ liệu thật."]),
  H2("3.6. Thuật toán nào tốt hơn, khi nào"),
  P("Phân tích hình học cho thấy ưu thế của G2 phụ thuộc vào phân bố điểm:"),
  B(["G2 tốt hơn khi các điểm phân tán ở nhiều hướng quanh Ga và có điểm ở xa: G1 dễ để điểm xa tới cuối rồi phải đi chặng về dài; G2 ghé điểm xa khi đang ở gần nó."]),
  B(["Hai thuật toán thường cho cùng thứ tự (hòa) khi mọi điểm nằm về một phía của Ga, gần như thẳng hàng (đi ra rồi đi về theo cùng một hướng là tối ưu với cả hai), hoặc khi điểm G1 ghé cuối cùng đã gần Ga. Với chỉ 4 điểm, số quyết định ít (4 bước, bước cuối bắt buộc) nên tỉ lệ hòa sẽ đáng kể."]),
  B(["G2 có thể kém hơn khi λ quá lớn: điểm số bị chi phối bởi khoảng cách về Ga, lộ trình nhảy giữa các điểm xa nhất ở các hướng khác nhau. Do đó λ phải được tinh chỉnh."]),
  B(["Về thời gian, G1 luôn nhanh hơn một hằng số; cả hai đều không đáng kể so với thời gian người dùng thao tác (dưới 1 ms với vài chục điểm)."]),
  B(["Dấu hiệu dễ quan sát nhất: nếu chặng cuối của G1 (từ điểm ghé cuối về Ga) dài, G1 đã mắc lỗi cận thị và G2 có nhiều cơ hội tốt hơn; nếu chặng cuối ngắn, hai thuật toán khó khác nhau."]),
  H2("3.7. Dự đoán trước thực nghiệm"),
  P("Từ phân tích trên, nhóm nêu các giả thuyết trước khi chạy thực nghiệm, kèm điều kiện dự đoán đúng hoặc không đúng:", { noIndent: true }),
  table(["#", "Dự đoán", "Lý do", "Điều kiện"], [
    ["H1", "G2 tốn ít điện năng và ít km hơn G1", "Tránh chặng về dài từ điểm xa cuối lộ trình", "Các điểm phân tán quanh Ga; nếu mọi điểm nằm một phía gần như thẳng hàng thì hai thuật toán như nhau"],
    ["H2", "G2 tốt hơn rõ khi chặng về Ga của G1 dài; khi chặng về ngắn, hai thuật toán thường hòa", "Đúng điểm yếu cận thị mà G2 nhắm tới", "Tương quan dương giữa độ dài chặng về của G1 và mức G2 tiết kiệm"],
    ["H3", "Cùng bậc O(n²); G2 chậm hơn hằng số 1,5–2 lần", "G2 tính thêm phép trừ và tra back[j]", "Hệ số góc log–log ≈ 2 khi n đủ lớn"],
    ["H4", "G2 gần tối ưu hơn G1", "Khắc phục đúng điểm yếu cận thị", "So với lời giải tối ưu từ vét cạn trên cùng các bộ kiểm định"],
    ["H5", "Bỏ qua độ leo thì ước tính điện năng thấp hơn thực tế nhiều", "Đà Lạt nhiều đèo dốc: 100 m leo ≈ 6 km", "Lộ trình có điểm ở độ cao khác Ga"],
  ], [600, 2700, 2900, 2871]),
  caption("Bảng 3.2. Các giả thuyết dự đoán (được kiểm chứng ở mục 4.12)"),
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
├── src/algorithms.py    G1, G2, thước đo vét cạn, kiểm tra lộ trình hợp lệ
├── src/instances.py     sinh bộ 4 điểm từ điểm thật; bộ tổng hợp cỡ lớn
├── src/experiments.py   tinh chỉnh λ, Wilcoxon, kiểm tra 17.550 bộ, thời gian...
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
  P("run_all.py chạy kiểm thử đơn vị trước; nếu có kiểm thử thất bại thì dừng. Sau đó chạy lần lượt 8 thí nghiệm (ví dụ tay, tinh chỉnh λ, so sánh chính + Wilcoxon, kiểm tra trên toàn bộ 17.550 bộ, khi nào G2 tốt hơn, so với tối ưu, vai trò địa hình, thời gian tính, case study) và vẽ toàn bộ hình. Mọi bộ dữ liệu sinh từ seed cố định nên các con số chất lượng (km, kWh, p-value) được tái tạo chính xác; chỉ cột thời gian chạy thay đổi theo máy. Bảng, số liệu trong báo cáo này được sinh tự động từ results/ bằng report/build_report.js nên luôn khớp với kết quả chạy."),
  H4("3.8.3. Các mô-đun"),
  table(["Tệp", "Chức năng chính", "Hàm/lớp"], [
    ["src/model.py", "Đọc 4 tệp dữ liệu, tạo ma trận D (km), T (phút), UP/DOWN (m), E (kWh)", "Network, leg_energy, tour_metrics"],
    ["src/algorithms.py", "Hai thuật toán tham lam; thước đo vét cạn", "greedy_nn, greedy_return, brute_force, is_valid_tour"],
    ["src/instances.py", "Sinh bộ 4 điểm ngẫu nhiên từ 27 điểm thật (lọc trùng); bộ tổng hợp cỡ lớn khớp hệ số từ dữ liệu thật", "make_instance, distinct_instances, make_synthetic, calibrate"],
    ["src/experiments.py", "8 thí nghiệm, kiểm định, ghi kết quả", "run, wilcoxon_report, timed, machine_info"],
    ["src/plots.py", "Vẽ 8 hình, mỗi hình hai bản sáng/tối", "make_all"],
  ], [2100, 4600, 2371]),
  caption("Bảng 3.3. Các mô-đun của chương trình"),
  H4("3.8.4. Mã nguồn hai thuật toán"),
  ...code(SRC("src/algorithms.py").split("def tour_cost")[0].split("from itertools import permutations")[1].trim()),
  P("Hai hàm chỉ khác một dòng tính điểm số; mảng back được tính một lần trước vòng lặp. Tham số trace (tùy chọn) ghi điểm số của mọi ứng viên ở mỗi bước để in vết chạy và để bản đồ tương tác hiển thị."),
  H4("3.8.5. Kiểm thử"),
  table(["Kiểm thử", "Nội dung"], [
    ["test_physics", "Leo dốc tốn điện hơn đường bằng; E(1 km, 0 m) = a; E(0 km, 100 m) = 100·b"],
    ["test_data", "km > 0, mét leo ≥ 0 với mọi cặp; mét leo chiều đi bằng mét xuống chiều về"],
    ["test_valid_tours", "G1, G2 cho lộ trình hợp lệ trên 200 bộ 4 điểm"],
    ["test_g2_lambda0_equals_g1", "G2 với λ = 0 trùng G1 trên 200 bộ"],
    ["test_brute_force", "Vét cạn cho lộ trình hợp lệ, chi phí đúng cực tiểu trên ví dụ tay"],
    ["test_greedy_not_better_than_optimal", "G1, G2 không bao giờ tốt hơn tối ưu trên 200 bộ 4 điểm"],
  ], [3300, 5771]),
  caption("Bảng 3.4. Kiểm thử đơn vị (tests/test_algorithms.py; 6/6 đạt)"),
  H4("3.8.6. Demo tại chỗ và bản đồ tương tác"),
  P("Lệnh python demo.py in vết chạy ví dụ 4 điểm và so sánh G1, G2 với lời giải tối ưu trên một bộ 4 điểm ngẫu nhiên; python demo.py 7 chạy bộ 4 điểm với seed 7. Bản đồ tương tác map/lo_trinh_tham_quan_da_lat.html (mở bằng trình duyệt, không cần mạng) cho phép chọn điểm, kéo λ, chạy từng bước từng thuật toán, xem bảng điểm số của mỗi bước và so điện năng với lời giải tối ưu."),
  H4("3.8.7. Quy trình của run_all.py"),
  table(["Bước", "Việc thực hiện", "Đầu ra"], [
    ["0", "Chạy 6 kiểm thử đơn vị; dừng nếu có kiểm thử thất bại", "báo cáo kiểm thử"],
    ["1", "In cấu hình máy, tham số mô hình; vết chạy ví dụ 4 điểm", "results/summary.txt"],
    ["2", `Tinh chỉnh λ trên ${NTU} bộ 4 điểm; chọn λ*`, "results/tuning.csv"],
    ["3", `So sánh G1 – G2(λ*) trên ${NT} bộ kiểm định; Wilcoxon cho 5 chỉ tiêu`, "results/test.csv, wilcoxon.csv"],
    ["3b", "Kiểm tra mọi λ trên toàn bộ 17.550 bộ 4 điểm", "results/results.json"],
    ["4", "Khi nào G2 tốt hơn: tương quan với độ dài chặng về của G1", "results/results.json"],
    ["5", "So với lời giải tối ưu (vét cạn)", "results/results.json"],
    ["6", "Vai trò địa hình: tối ưu theo km so với tối ưu theo kWh", "results/results.json"],
    ["7", "Đo thời gian G1, G2 tới n = 1.600; hồi quy log–log", "results/scaling.csv"],
    ["8", "Case study tour phổ biến; vẽ 8 hình × 2 bản", "figures/*.png"],
  ], [800, 5500, 2771]),
  caption("Bảng 3.5. Các bước của run_all.py (tổng thời gian khoảng 15 giây)"),
];

// ================= CHƯƠNG 4 =================
const tun = Object.entries(R.tuning).map(([l, v]) => [Number(l), v]);
const lamTxt = (l) => vn(l, String(l).includes(".") ? String(l).split(".")[1].length : 0);
const WE = WX("điện"), WK = WX("quãng"), WL = WX("độ cao"), WP = WX("thời gian chạy xe"), WT = WX("thời gian tính");
const nn = (x) => Number(x).toLocaleString("vi-VN");
const ALR = Object.entries(AL.rows).map(([l, v]) => [Number(l), v]);
const LS = AL.rows[String(LAM)];
const ch4 = [
  H1("CHƯƠNG 4. THỰC NGHIỆM VÀ KẾT LUẬN"),
  H2("4.1. Cấu hình máy và dữ liệu"),
  table(["Thành phần", "Cấu hình"], [
    ["CPU", "Intel Xeon @ 2,30 GHz, 2 vCPU (máy ảo đám mây)"], ["RAM", "7,8 GB"], ["Hệ điều hành", "Linux 6.18 x86_64 (glibc 2.39)"],
    ["Phần mềm", "Python 3.13.18; numpy 2.5.3; scipy 1.18.1; matplotlib"],
    ["Đo thời gian", "time.perf_counter, đơn luồng; n = 4: trung vị 5 lần đo, mỗi lần 200 lượt chạy; bộ lớn: trung vị 3 lần"],
  ], [2200, 6871]),
  caption("Bảng 4.1. Cấu hình máy thực nghiệm (run_all.py tự ghi vào results/summary.txt)"),
  table(["Tập dữ liệu", "Số bộ", "Mỗi bộ", "Seed", "Dùng cho"], [
    ["Tinh chỉnh", String(NTU), "Ga + 4 điểm ngẫu nhiên", "1000+", "Chọn λ*"],
    ["Kiểm định", String(NT), "Ga + 4 điểm ngẫu nhiên, không trùng tập tinh chỉnh", "2000+", "So sánh, Wilcoxon, so với tối ưu, vai trò địa hình"],
    ["Toàn bộ", nn(AL.N), "mọi cách chọn 4 trong 27 điểm", "–", "Kiểm tra độ vững của kết luận và của λ*"],
    ["Tổng hợp cỡ lớn", String(SC.rows.length), `n = ${SC.rows.map((r) => nn(r.n)).join("; ")}`, "7", "Chỉ để đo thời gian tính theo n"],
    ["Ví dụ tay, case study", "2", "4 điểm cố định", "–", "Minh họa, demo"],
  ], [1900, 900, 2700, 900, 2671]),
  caption("Bảng 4.2. Các tập dữ liệu thực nghiệm (mọi khoảng cách, độ cao là số đo thật, trừ bộ tổng hợp)"),
  P(`Mỗi bộ dữ liệu là một tour: xuất phát từ Ga Đà Lạt, ghé 4 điểm tham quan rồi quay về Ga. Bốn điểm được chọn ngẫu nhiên đều trong 27 điểm của Bảng 2.1 bằng seed cố định; các bộ trùng nhau bị loại. Có C(27, 4) = ${nn(AL.N)} bộ 4 điểm khác nhau, nên ngoài ${NT} bộ kiểm định, nhóm chạy thêm cả ${nn(AL.N)} bộ để xem kết luận có phụ thuộc vào mẫu đã rút hay không. Tour trung bình dài khoảng ${vn(ALL.km_g1, 0)} km, phải leo khoảng ${vn(ALL.leo_g1, 0)} m và chạy xe khoảng ${vn(ALL.phut_g1, 0)} phút – đúng cỡ một buổi tham quan.`),
  H2("4.2. Thiết kế thực nghiệm"),
  B(`Tách dữ liệu tinh chỉnh và kiểm định (mục 1.8.4): λ được chọn trên ${NTU} bộ; so sánh chính dùng ${NT} bộ khác.`),
  B(`Thiết kế cặp đôi: trên mỗi bộ, G1 và G2 chạy cùng 4 điểm nên kết quả tạo thành ${NT} cặp.`),
  B("Chỉ tiêu: điện năng (kWh, chỉ tiêu chính), quãng đường (km), tổng mét leo, thời gian chạy xe theo OSRM (phút) và thời gian tính của thuật toán (µs)."),
  B("Kiểm định: Wilcoxon dấu-hạng cặp đôi, α = 0,05; báo cáo số bộ G2 tốt hơn/hòa/kém, p hai phía, p một phía (H1: G1 > G2) và cỡ hiệu ứng r."),
  B("Thước đo: lời giải tối ưu tìm bằng vét cạn 24 thứ tự để tính mức vượt tối ưu của mỗi thuật toán."),
  H2("4.3. Tinh chỉnh tham số λ"),
  P(`Lưới λ ∈ {${tun.map(([l]) => lamTxt(l)).join("; ")}}, chọn λ* cực tiểu điện năng trung bình trên ${NTU} bộ tinh chỉnh (λ = 0 chính là G1).`),
  table(["λ", "Ē (kWh)", "km̄", "Leo TB (m)", "Ē / Ē_G1", "G2 tốt hơn / kém hơn G1"], tun.map(([l, v]) => [(l === LAM ? "λ* = " : "") + lamTxt(l) + (l === 0 ? " (= G1)" : ""), vn(v[0], 3), vn(v[1], 2), vn(v[2], 0), vn(v[3], 3), `${v[4]} / ${v[5]}`]), [1700, 1400, 1300, 1400, 1400, 1871]),
  caption(`Bảng 4.3. Kết quả tinh chỉnh λ trên ${NTU} bộ (λ* = ${vn(LAM)} cho điện năng trung bình nhỏ nhất)`),
  IMG("tinh_chinh.png", 560, 266),
  caption("Hình 4.1. Điện năng của G2 so với G1 theo λ: trên tập tinh chỉnh và trên toàn bộ 17.550 bộ"),
  P(`Điện năng giảm dần khi λ tăng từ 0 tới khoảng 0,8–1,0 rồi tăng trở lại, đúng như phân tích ở mục 3.6: λ nhỏ chưa đủ để kéo lộ trình ra điểm xa trước, λ lớn làm G2 nhảy giữa các điểm xa Ga. λ* = ${vn(LAM)} là điểm cân bằng. Cột cuối cho thấy với λ lớn, số bộ G2 tốt hơn tăng nhưng số bộ G2 kém hơn cũng tăng nhanh, nên điện năng trung bình xấu đi. Mọi λ trong lưới đều cho điện năng trung bình không lớn hơn G1.`),
  H2("4.4. Kết quả chính"),
  table(["Chỉ tiêu (trung bình mỗi tour)", "G1", "G2", "Thay đổi"], [
    ["Điện năng (kWh)", vn(ALL.kwh_g1, 2), vn(ALL.kwh_g2, 2), pct(ALL.kwh_g1, ALL.kwh_g2)],
    ["Quãng đường (km)", vn(ALL.km_g1, 1), vn(ALL.km_g2, 1), pct(ALL.km_g1, ALL.km_g2)],
    ["Mét phải leo (m)", vn(ALL.leo_g1, 0), vn(ALL.leo_g2, 0), pct(ALL.leo_g1, ALL.leo_g2)],
    ["Thời gian chạy xe theo OSRM (phút)", vn(ALL.phut_g1, 1), vn(ALL.phut_g2, 1), pct(ALL.phut_g1, ALL.phut_g2)],
    ["Chặng cuối từ điểm ghé cuối về Ga (km)", vn(WH.ve_g1, 2), vn(WH.ve_g2, 2), pct(WH.ve_g1, WH.ve_g2)],
    ["Thời gian tính của thuật toán (µs)", vn(ALL.us_g1, 2), vn(ALL.us_g2, 2), "× " + vn(ALL.us_g2 / ALL.us_g1, 2)],
    ["Điện năng tối ưu – vét cạn (kWh)", vn(ALL.kwh_opt, 2), vn(ALL.kwh_opt, 2), "–"],
  ], [4300, 1500, 1500, 1771]),
  caption(`Bảng 4.4. Trung bình trên ${NT} bộ 4 điểm kiểm định`),
  IMG("ket_qua.png", 600, 218),
  caption("Hình 4.2. Trái: phần trăm thay đổi của G2 so với G1 trên từng bộ (dưới 0 là G2 tốt hơn); phải: mức tiết kiệm theo độ dài chặng về Ga của G1"),
  P(`Trung bình mỗi tour 4 điểm, G2 tốn ít hơn ${vn(ALL.kwh_g1 - ALL.kwh_g2, 2)} kWh (${vn(gainAll)}%) và ngắn hơn ${vn(ALL.km_g1 - ALL.km_g2, 1)} km (${g(ALL.km_g1, ALL.km_g2)}%). Nguồn gốc của mức tiết kiệm thấy rõ ở chặng cuối: chặng về Ga của G2 ngắn hơn của G1 trung bình ${vn(WH.ve_g1 - WH.ve_g2, 1)} km – đúng điểm yếu cận thị mà G2 nhắm tới. Mức tiết kiệm trung bình nhỏ hơn ở các tour nhiều điểm vì với 4 điểm, nhiều bộ cho cùng thứ tự đi ở cả hai thuật toán (hòa), nhưng trên các bộ khác nhau G2 tiết kiệm tới ${vn(-Math.min(...csv("test.csv").map((r) => (r.kwh_g2 / r.kwh_g1 - 1) * 100)), 1)}%. Đổi lại G2 chậm hơn khoảng ${vn(ALL.us_g2 / ALL.us_g1, 1)} lần, nhưng cả hai chỉ mất khoảng 1–2 micro-giây.`),
  H2("4.5. Kiểm định Wilcoxon (α = 0,05)"),
  table(["Chỉ tiêu", "G2 tốt hơn / hòa / kém", "N'", "Trung vị hiệu G1 − G2", "p (hai phía)", "p (một phía)", "r", "Kết luận"],
    R.wilcoxon.map((d) => [d.metric.replace(/ \(.*\)/, ""), `${d.thang} / ${d.hoa} / ${d.thua}`, String(d.n_khac0),
      vn(d.med_diff, d.metric.includes("µs") ? 2 : d.metric.includes("phút") ? 1 : 2) + " " + d.metric.match(/\((.*)\)/)[1], sci(d.p_2phia), sci(d.p_1phia), vn(d.r, 2), d.metric.includes("µs") ? "Bác H0 (G1 nhanh hơn)" : d.p_2phia < 0.05 ? "Bác H0" : "Không bác H0"]),
    [1500, 1350, 650, 1350, 1100, 1100, 600, 1421]),
  caption(`Bảng 4.5. Wilcoxon dấu-hạng cặp đôi trên ${NT} cặp, α = 0,05 (trích results/wilcoxon.csv; N' = số cặp khác 0)`),
  P(`Với chỉ tiêu chính là điện năng: G2 tốt hơn ở ${WE.thang} bộ, hòa ${WE.hoa} bộ, kém ${WE.thua} bộ. Loại các cặp hòa, kiểm định dựa trên N' = ${WE.n_khac0} cặp, cho W = ${vn(WE.W, 1)}, p hai phía = ${sci(WE.p_2phia)} < 0,05 nên bác bỏ H0; p một phía = ${sci(WE.p_1phia)} xác nhận G2 tốn ít điện hơn. Cỡ hiệu ứng r ≈ ${vn(WE.r, 2)} thuộc mức lớn. Kết luận tương tự với quãng đường (p = ${sci(WK.p_2phia)}), mét leo (p = ${sci(WL.p_2phia)}) và thời gian chạy xe (p = ${sci(WP.p_2phia)}). Trung vị hiệu G1 − G2 rất nhỏ (${vn(WE.med_diff, 2)} kWh) vì hơn một phần ba số bộ là hòa; kiểm định dấu-hạng vẫn phát hiện được khác biệt vì trên các bộ không hòa, số bộ G2 tốt hơn nhiều gấp ${vn(WE.thang / WE.thua, 1)} lần số bộ G2 kém hơn.`),
  P(`Với thời gian tính, kiểm định cũng có ý nghĩa nhưng theo chiều ngược lại: G1 nhanh hơn ở cả ${WT.thua}/${NT} bộ, khớp phân tích hằng số ở mục 3.2.`),
  H2("4.6. Kiểm tra độ vững trên toàn bộ 17.550 bộ"),
  P(`Để chắc kết luận không phụ thuộc vào ${NT} bộ đã rút, nhóm chạy G1 và G2 với mọi λ trong lưới trên cả ${nn(AL.N)} bộ 4 điểm có thể có:`),
  table(["λ", "Ē (kWh)", "So với G1", "G2 tốt hơn", "Hòa", "G2 kém hơn"], ALR.map(([l, v]) => [(l === LAM ? "λ* = " : "") + lamTxt(l) + (l === 0 ? " (= G1)" : ""), vn(v.kwh, 3), vn((v.kwh / AL.kwh_g1 - 1) * 100, 2) + "%", nn(v.better), nn(v.tie), nn(v.worse)]), [1700, 1400, 1400, 1500, 1500, 1571]),
  caption(`Bảng 4.6. G2 so với G1 trên toàn bộ ${nn(AL.N)} bộ 4 điểm`),
  P(`Với λ* = ${vn(LAM)}, G2 tốt hơn G1 ở ${nn(LS.better)} bộ (${vn(LS.better / AL.N * 100, 0)}%), hòa ${nn(LS.tie)} bộ (${vn(LS.tie / AL.N * 100, 0)}%) và kém ${nn(LS.worse)} bộ (${vn(LS.worse / AL.N * 100, 0)}%); điện năng trung bình giảm ${vn((1 - LS.kwh / AL.kwh_g1) * 100, 1)}% – rất gần mức ${vn(gainAll)}% đo trên ${NT} bộ kiểm định. Giá trị λ tốt nhất trên toàn bộ là ${vn(AL.lam_best)}, sát λ* = ${vn(LAM)} chọn từ ${NTU} bộ tinh chỉnh, chênh lệch điện năng giữa hai giá trị không đáng kể (Hình 4.1). Nghĩa là quy trình tinh chỉnh không bị “quá khớp” với mẫu nhỏ.`),
  H2("4.7. Khi nào G2 tốt hơn G1?"),
  P(`Mục 3.6 dự đoán G2 tốt hơn khi G1 phải đi một chặng về Ga dài. Nhóm chia ${NT} bộ kiểm định theo độ dài chặng cuối của G1:`),
  table(["Chặng về Ga của G1", "Số bộ", "G2 tiết kiệm TB", "G2 tốt hơn", "Hòa", "G2 kém hơn"], WH.groups.map((x) => [x.nhom.replace("chặng về ", ""), String(x.so_bo), vn(x.tiet_kiem, 1) + "%", String(x.g2_tot), String(x.hoa), String(x.g2_kem)]), [2300, 1100, 1700, 1300, 1300, 1371]),
  caption("Bảng 4.7. Mức G2 tiết kiệm theo độ dài chặng về Ga của G1"),
  P(`Khi chặng về của G1 dài từ 8 km, G2 tiết kiệm trung bình ${vn(WH.groups[WH.groups.length - 1].tiet_kiem, 1)}% và tốt hơn ở ${WH.groups[WH.groups.length - 1].g2_tot}/${WH.groups[WH.groups.length - 1].so_bo} bộ; khi chặng về ngắn, hai thuật toán phần lớn hòa và mức tiết kiệm dưới 1%. Hệ số tương quan hạng Spearman giữa độ dài chặng về của G1 và phần trăm G2 tiết kiệm là ρ = ${vn(WH.rho, 2)} (p = ${sci(WH.p)} < 0,05): tương quan dương có ý nghĩa. Ở ${WE.thua} bộ G2 kém hơn, mức kém nhỏ (trung vị 1,4%, tối đa 8,2%); trong khi ở ${WE.thang} bộ G2 tốt hơn, mức tiết kiệm trung vị 3,9% và tối đa 19,6%. Khi G2 kém, nguyên nhân là thành phần −λ·km(j, GA) kéo G2 sang một điểm xa Ga trước khi đi hết các điểm gần nhau, làm một chặng giữa dài thêm.`),
  P("Hệ quả thực tế cho người điều phối: chạy cả hai thuật toán (tổng cộng vài micro-giây) rồi chọn lộ trình tốn ít điện hơn sẽ không bao giờ kém G1; còn nếu chỉ dùng một thuật toán, G2 là lựa chọn tốt hơn về trung bình."),
  H2("4.8. Thời gian tính"),
  table(["n", "ms G1", "ms G2", "G2/G1"], [["4 (dữ liệu thật)", vn(ALL.us_g1 / 1000, 4), vn(ALL.us_g2 / 1000, 4), vn(ALL.us_g2 / ALL.us_g1, 2)], ...SC.rows.map((r) => [nn(r.n), vn(r.ms_g1, 2), vn(r.ms_g2, 2), vn(r.ms_g2 / r.ms_g1, 2)])], [2600, 2200, 2200, 2071]),
  caption("Bảng 4.8. Thời gian tính G1, G2: n = 4 trên dữ liệu thật và n lớn trên bộ tổng hợp"),
  IMG("thoi_gian.png", 600, 218),
  caption("Hình 4.3. Thời gian tính theo n (trái, thang log–log, đường chấm là tham chiếu O(n²)) và ở n = 4 (phải)"),
  P(`Hệ số góc log–log đo được là ${vn(SC.slope_g1, 2)} (G1) và ${vn(SC.slope_g2, 2)} (G2): gần 2, khớp phân tích Θ(n²). G2 chậm hơn G1 khoảng ${vn(Math.min(...SC.rows.map((r) => r.ms_g2 / r.ms_g1)), 1)}–${vn(Math.max(...SC.rows.map((r) => r.ms_g2 / r.ms_g1)), 1)} lần ở mọi cỡ – hằng số chứ không phải bậc. Với n = 4 cả hai chỉ mất khoảng ${vn(ALL.us_g1, 1)}–${vn(ALL.us_g2, 1)} µs; thước đo vét cạn mất khoảng ${vn(SC.us_bf, 0)} µs, chậm hơn khoảng ${vn(SC.us_bf / ALL.us_g2, 0)} lần và sẽ tăng theo n! nếu số điểm tăng.`),
  H2("4.9. So với lời giải tối ưu"),
  P(`Trên ${OP.N} bộ kiểm định, lời giải tối ưu theo điện năng được tìm bằng vét cạn 24 thứ tự. G1 vượt tối ưu trung bình ${vn(OP.gap_g1)}% (tối đa ${vn(OP.max_g1)}%), G2 chỉ ${vn(OP.gap_g2)}% (tối đa ${vn(OP.max_g2)}%). Số bộ đạt đúng tối ưu: G1 ${OP.opt_g1}/${OP.N}, G2 ${OP.opt_g2}/${OP.N}. Khoảng cách tới tối ưu của G2 bằng khoảng một nửa của G1.`),
  IMG("sai_lech.png", 520, 234),
  caption(`Hình 4.4. Phân phối mức điện năng vượt tối ưu của G1 và G2 trên ${OP.N} bộ kiểm định`),
  P("Số bộ đạt đúng tối ưu thấp hơn số bộ có khoảng cách nhỏ vì cả hai thuật toán chọn điểm theo km, còn tối ưu được tính theo kWh: nhiều bộ chỉ vượt tối ưu dưới 1% do thứ tự ngắn nhất theo km khác thứ tự ít điện nhất (mục 4.10)."),
  H2("4.10. Vai trò của địa hình"),
  B(["Nếu lập kế hoạch và ước tính điện năng chỉ theo km (a·km, bỏ qua độ leo), con số ước tính ", { t: `thấp hơn thực tế trung bình ${vn(FL.under)}%`, b: true }, " – gần một nửa điện năng của xe là để leo dốc. Với xe điện, sai số này quyết định có cần sạc giữa chừng hay không."]),
  B([`Tuy vậy, trên ${FL.N} bộ kiểm định, lộ trình ngắn nhất theo km (vét cạn trên km) chỉ tốn điện hơn lộ trình tối ưu theo kWh trung bình ${vn(FL.excess, 2)}% (tối đa ${vn(FL.excess_max)}%), dù thứ tự khác nhau ở ${FL.differ}/${FL.N} bộ. Lý do: lộ trình khép kín về Ga nên tổng độ leo gần như cố định – xuống bao nhiêu thì phải leo lại bấy nhiêu.`]),
  P("Kết luận thực tế: địa hình phải có trong mô hình để ước tính đúng điện năng, nhưng để chọn thứ tự đi thì quãng đường là thước đo đủ tốt – điều quan trọng hơn là tránh tính cận thị. Đây là cơ sở cho lựa chọn G2 tính điểm theo km (mục 2.7)."),
  H2("4.11. Case study: tour phổ biến 4 điểm"),
  P("Tour gồm Hồ Xuân Hương (trung tâm), thác Datanla và thác Prenn (phía nam, đèo Prenn) và khu du lịch Langbiang (phía bắc, cách Ga 14,5 km) – bốn điểm thường có trong các tour một ngày."),
  table(["Thuật toán", "Lộ trình", "km", "Phút", "Leo (m)", "kWh"], ["G1", "G2", "Tối ưu"].map((k) => [k === "G2" ? `G2 (λ* = ${vn(LAM)})` : k === "G1" ? "G1" : "Tối ưu (vét cạn)", tourTxt(CS[k].tour), vn(CS[k].km, 1), vn(CS[k].phut, 0), vn(CS[k].leo, 0), vn(CS[k].kwh, 2)]), [1700, 3471, 900, 900, 1000, 1100]),
  caption("Bảng 4.9. Ba lộ trình của tour Hồ Xuân Hương – Datanla – Prenn – Langbiang"),
  IMG("case_study.png", 560, 310),
  caption("Hình 4.5. Lộ trình G1, G2 và tối ưu trên đường bộ thật; số là thứ tự ghé"),
  P(`G1 đi các điểm gần trước (Hồ Xuân Hương, Datanla, Prenn), rồi từ thác Prenn ở phía nam phải đi xuyên qua thành phố lên Langbiang ở phía bắc và quay về – lộ trình ${vn(CS.G1.km, 1)} km, ${vn(CS.G1.kwh, 2)} kWh. G2 thấy Langbiang “xa Ga” nên đi luôn sau Hồ Xuân Hương, rồi xuống phía nam và về Ga từ thác Prenn: ngắn hơn ${vn(CS.G1.km - CS.G2.km, 1)} km, tiết kiệm ${g(CS.G1.kwh, CS.G2.kwh)}% điện năng và chỉ còn cách tối ưu ${vn((CS.G2.kwh / CS["Tối ưu"].kwh - 1) * 100)}%. Lộ trình tối ưu theo điện năng đi xuống thác Prenn trước: dài hơn G2 ${vn(CS["Tối ưu"].km - CS.G2.km, 1)} km nhưng leo ít hơn ${vn(CS.G2.leo - CS["Tối ưu"].leo, 0)} m – một khác biệt mà chỉ mô hình có địa hình nhìn thấy.`),
  H2("4.12. Đối chiếu dự đoán"),
  table(["#", "Dự đoán", "Kết quả thực nghiệm", "Đánh giá"], [
    ["H1", "G2 ít điện năng, ít km hơn G1", `−${vn(gainAll)}% kWh, −${g(ALL.km_g1, ALL.km_g2)}% km; p = ${sci(WE.p_2phia)}; toàn bộ ${nn(AL.N)} bộ: −${vn((1 - LS.kwh / AL.kwh_g1) * 100, 1)}%`, "Đúng"],
    ["H2", "G2 tốt hơn rõ khi chặng về của G1 dài; chặng về ngắn thì thường hòa", `Chặng về ≥ 8 km: tiết kiệm ${vn(WH.groups[WH.groups.length - 1].tiet_kiem, 1)}%; dưới 8 km: < 1%; Spearman ρ = ${vn(WH.rho, 2)}, p = ${sci(WH.p)}`, "Đúng"],
    ["H3", "Cùng O(n²); G2 chậm hơn 1,5–2 lần", `Hệ số góc ${vn(SC.slope_g1, 2)} / ${vn(SC.slope_g2, 2)}; G2/G1 ≈ ${vn(ALL.us_g2 / ALL.us_g1, 1)} ở n = 4`, "Đúng"],
    ["H4", "G2 gần tối ưu hơn G1", `Vượt tối ưu ${vn(OP.gap_g1)}% (G1) so với ${vn(OP.gap_g2)}% (G2)`, "Đúng"],
    ["H5", "Bỏ qua độ leo thì ước tính điện năng thấp hơn nhiều", `Thấp hơn ${vn(FL.under)}%; nhưng thứ tự tối ưu theo km chỉ lệch ${vn(FL.excess, 2)}%`, "Đúng (kèm phát hiện thêm)"],
  ], [600, 2700, 4171, 1600]),
  caption("Bảng 4.10. Đối chiếu dự đoán (Bảng 3.2) với kết quả"),
  P(`Ngoài năm dự đoán, thực nghiệm cho một quan sát nhóm chưa lường trước về độ lớn: tỉ lệ hòa ở tour 4 điểm khá cao (${WE.hoa}/${NT} bộ kiểm định, ${vn(LS.tie / AL.N * 100, 0)}% trên toàn bộ), nên mức tiết kiệm trung bình (${vn(gainAll)}%) nhỏ hơn mức tiết kiệm trên các bộ G2 thực sự khác G1.`),
  H2("4.13. Hạn chế và mối đe dọa tính hợp lệ"),
  B("Hai hệ số điện năng là giả định; con số kWh tuyệt đối chỉ mang tính minh họa, xu hướng so sánh đáng tin hơn."),
  B("Độ leo lấy từ DEM 90 m dọc tuyến OSRM nên mỗi chặng có thể sai vài chục mét; ma trận leo dùng cùng hình dạng tuyến cho hai chiều."),
  B("Thực nghiệm chính chỉ xét tour 4 điểm theo yêu cầu đề tài; kết luận về độ lớn mức tiết kiệm có thể khác với tour nhiều điểm hơn."),
  B("Chưa xét giờ mở cửa, thời gian tham quan tại điểm, kẹt xe theo giờ và giới hạn pin; mô hình là TSP thuần."),
  B("Bộ tổng hợp cỡ lớn chỉ dùng để đo thời gian; thời gian đo bằng Python trên máy ảo 2 vCPU nên tỉ lệ G2/G1 mới có ý nghĩa."),
  H2("4.14. Kết luận"),
  P("Tiểu luận đã mô hình hóa bài toán lập lộ trình xe điện tham quan Đà Lạt thành TSP có hướng trên dữ liệu thật: 27 điểm tham quan và Ga Đà Lạt, quãng đường ô tô OSRM, độ cao phải leo dọc đường từ Copernicus DEM, chi phí là điện năng theo địa hình với hai hệ số. Hai thuật toán tham lam cùng khung và cùng độ phức tạp Θ(n²) được cài đặt: G1 – Greedy Algorithm đi tới điểm gần nhất; G2 – Return-Aware Greedy trừ thêm λ lần quãng đường từ điểm đó về Ga để đi xa trước, về gần sau."),
  P(`Thực nghiệm trên ${NT} cặp tour 4 điểm cho thấy G2 giảm ${vn(gainAll)}% điện năng và ${g(ALL.km_g1, ALL.km_g2)}% quãng đường, có ý nghĩa thống kê theo Wilcoxon (p = ${sci(WE.p_2phia)}, r ≈ ${vn(WE.r, 2)}); kết luận được xác nhận trên toàn bộ ${nn(AL.N)} bộ 4 điểm. Khoảng cách tới lời giải tối ưu giảm từ ${vn(OP.gap_g1)}% xuống ${vn(OP.gap_g2)}%. G2 tốt hơn rõ nhất khi G1 kết thúc ở điểm xa Ga, và hòa với G1 khi các điểm nằm về một phía. Đổi lại G2 chậm hơn khoảng ${vn(ALL.us_g2 / ALL.us_g1, 1)} lần nhưng vẫn chỉ vài micro-giây. Cả năm dự đoán đưa ra trước thực nghiệm đều được xác nhận. Địa hình chiếm gần một nửa điện năng nên bắt buộc phải có khi ước tính, nhưng cải thiện về thứ tự đi đến từ việc khắc phục tính cận thị của tham lam.`),
  P("Về mặt học thuật, tiểu luận minh họa một quy trình đầy đủ: phân tích lý thuyết chỉ ra điểm yếu của thuật toán (cận thị), đề xuất cải tiến nhắm đúng điểm yếu, nêu dự đoán trước, rồi kiểm chứng bằng thực nghiệm có kiểm định thống kê. Về mặt ứng dụng, G2 đủ đơn giản để chạy trên điện thoại của tài xế."),
  H2("4.15. Hướng phát triển"),
  B("Mở rộng thực nghiệm sang tour nhiều điểm hơn và tour nhiều ngày."),
  B("Thêm giờ mở cửa và thời gian tham quan tại điểm (TSP với cửa sổ thời gian, bài toán thiết kế chuyến đi du lịch [7])."),
  B("Ràng buộc dung lượng pin và điểm sạc (bài toán định tuyến xe điện [8])."),
  B("Cải tiến lời giải tham lam bằng tìm kiếm cục bộ 2-opt [14] và nhiều xe cùng lúc (VRP) với thuật toán tiết kiệm Clarke–Wright [9] làm mốc."),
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
  "J. Demšar, “Statistical comparisons of classifiers over multiple data sets,” J. Mach. Learn. Res., vol. 7, pp. 1–30, 2006.",
  "F. Wilcoxon, “Individual comparisons by ranking methods,” Biometrics Bull., vol. 1, no. 6, pp. 80–83, 1945.",
  "P. Virtanen et al., “SciPy 1.0: Fundamental algorithms for scientific computing in Python,” Nat. Methods, vol. 17, pp. 261–272, 2020.",
  "M. Friedman, “The use of ranks to avoid the assumption of normality implicit in the analysis of variance,” J. Amer. Statist. Assoc., vol. 32, no. 200, pp. 675–701, 1937.",
  "S. Holm, “A simple sequentially rejective multiple test procedure,” Scand. J. Statist., vol. 6, no. 2, pp. 65–70, 1979.",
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
# 4. Thay <tài-khoản> trong README.md, trang bìa báo cáo và slide bìa bằng link thật.`;
const phuluc = [
  H1n("PHỤ LỤC"),
  H2("Phụ lục A. Kết quả chạy run_all.py"), P("Nguyên văn tệp results/summary.txt sinh ra bởi lệnh python run_all.py trên máy thực nghiệm:"), ...code(SRC("results/summary.txt")),
  H2("Phụ lục B. Mô hình dữ liệu và điện năng (src/model.py)"), ...code(SRC("src/model.py")),
  H2("Phụ lục C. Mã nguồn thuật toán (src/algorithms.py)"), ...code(SRC("src/algorithms.py")),
  H2("Phụ lục D. Hướng dẫn đưa mã nguồn lên GitHub"), ...code(githow),
  H2("Phụ lục E. Kết quả từng bộ dữ liệu kiểm định"),
  P("Trích results/test.csv: bốn điểm của mỗi bộ, điện năng (kWh) của G1, G2 (λ* = " + vn(LAM) + ") và lời giải tối ưu (vét cạn); cột Δ% là phần trăm thay đổi điện năng của G2 so với G1 (âm là G2 tốt hơn, 0 là hòa).", { noIndent: true }),
  tableS(["Seed", "Bốn điểm", "G1", "G2", "Δ%", "Tối ưu", "Seed", "Bốn điểm", "G1", "G2", "Δ%", "Tối ưu"],
    (() => { const T = csv("test.csv"); const h = T.length / 2; const f = (r) => [r.seed, r.diem, vn(+r.kwh_g1, 2), vn(+r.kwh_g2, 2), vn((r.kwh_g2 / r.kwh_g1 - 1) * 100, 1), vn(+r.kwh_opt, 2)];
      return T.slice(0, h).map((r, i) => [...f(r), ...f(T[h + i])]); })(),
    [540, 1960, 510, 510, 470, 545, 540, 1960, 510, 510, 470, 546], [1, 7]),
  caption("Bảng E.1. Kết quả 120 bộ 4 điểm kiểm định (kWh)"),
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

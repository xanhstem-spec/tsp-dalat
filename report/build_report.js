const fs = require("fs");
const path = require("path"); const ROOT = path.join(__dirname, "..");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  AlignmentType, HeadingLevel, ShadingType, BorderStyle, LevelFormat, PageBreak,
  Footer, PageNumber, TableOfContents, VerticalAlign, ImageRun,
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

const cover = [
  center("BỘ GIÁO DỤC VÀ ĐÀO TẠO", 26, true, 40),
  center("TRƯỜNG ĐẠI HỌC ĐÀ LẠT", 28, true, 60),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("———————————")], spacing: { after: 900 } }),
  center("BÁO CÁO ĐỒ ÁN MÔN HỌC", 34, true, 160),
  center("PHÂN TÍCH VÀ THIẾT KẾ THUẬT TOÁN NÂNG CAO", 28, true, 600),
  center("CÀI ĐẶT, PHÂN TÍCH VÀ THỰC NGHIỆM CÁC THUẬT TOÁN", 26, false, 120),
  center("GREEDY ALGORITHM VÀ RETURN-AWARE GREEDY", 30, true, 80),
  center("CHO BÀI TOÁN LẬP LỘ TRÌNH XE ĐIỆN THAM QUAN ĐÀ LẠT", 30, true, 700),
  new Table({
    width: { size: 6800, type: WidthType.DXA }, columnWidths: [2400, 4400], alignment: AlignmentType.CENTER,
    rows: [["Giảng viên hướng dẫn:", "TS Nguyễn Thị Lương"], ["Học viên thực hiện:", "Nhóm 5"], ["Lớp:", "CTK34CHA_U"], ["Kho mã nguồn:", "tsp-dalat (Git) – python run_all.py"]]
      .map((r) => new TableRow({ children: r.map((t, i) => new TableCell({ borders: { top: noB, bottom: noB, left: noB, right: noB }, width: { size: i ? 4400 : 2400, type: WidthType.DXA },
        children: [new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: t, bold: i === 0 })] })] })) })),
  }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1400 }, children: [new TextRun({ text: "Xuân Hương - Đà Lạt, tháng 12 năm 2026", italics: true })] }),
];

const toc = [
  new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: "MỤC LỤC", bold: true, size: 30 })] }),
  new TableOfContents("Mục lục", { hyperlink: true, headingStyleRange: "1-2" }),
  new Paragraph({ children: [new TextRun({ text: "(Nếu mục lục chưa hiện số trang: trong Word bấm chuột phải vào mục lục → Update Field.)", italics: true, size: 22, color: "666666" })] }),
  new Paragraph({ spacing: { before: 400, after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "KÝ HIỆU VÀ TỪ VIẾT TẮT", bold: true, size: 28 })] }),
  table(["Ký hiệu", "Ý nghĩa"], [
    ["GA", "Ga Đà Lạt: điểm xuất phát và quay về của mọi lộ trình (điểm 0)"],
    ["V, n", "Tập điểm tham quan phải đi qua; n = |V|"],
    ["km(i, j)", "Quãng đường ô tô từ i đến j (OSRM, có hướng)"],
    ["leo(i, j)", "Tổng số mét phải leo dọc đường từ i đến j (Copernicus DEM, lấy mẫu mỗi 200 m)"],
    ["E(i, j)", "Điện năng chặng i → j: E = 0,14·km + 0,0083·leo (kWh)"],
    ["λ", "Tham số của G2: trọng số của quãng đường từ điểm ứng viên về Ga"],
    ["G1", "Greedy Algorithm – láng giềng gần nhất theo km"],
    ["G2", "Return-Aware Greedy – chọn điểm có km(hiện tại → j) − λ·km(j → GA) nhỏ nhất"],
    ["HK", "Held–Karp – quy hoạch động cho lời giải tối ưu (đối chứng)"],
    ["TSP", "Bài toán người du lịch (Travelling Salesman Problem)"],
  ], [2200, 6871]),
];

const ch1 = [
  H1("CHƯƠNG 1. GIỚI THIỆU"),
  H2("1.1. Bối cảnh"),
  P("Đà Lạt có hàng chục điểm tham quan nằm rải rác quanh trung tâm: hồ Xuân Hương, chợ Đà Lạt, Dinh III, Thiền viện Trúc Lâm, thác Datanla, thác Prenn, Thung lũng Tình yêu, khu du lịch Langbiang… Các nhà xe du lịch thường đưa khách đi bằng xe điện 14 chỗ, xuất phát từ khu Ga Đà Lạt và quay về cùng điểm. Mỗi ngày người điều phối phải trả lời một câu hỏi rất cụ thể: với danh sách điểm khách đã chọn, nên đi theo thứ tự nào để ít tốn điện, ít tốn thời gian nhất?"),
  P(["Đây là ", { t: "bài toán người du lịch (TSP)", b: true }, " – bài toán NP-khó kinh điển. Điểm đặc thù của Đà Lạt là địa hình: các điểm nằm ở độ cao từ 1.123 m (thác Prenn) tới 1.619 m (đồi chè Cầu Đất), nên cùng một quãng đường nhưng xe leo dốc tốn điện hơn nhiều. Vì vậy đồ án đo chi phí bằng ", { t: "điện năng theo địa hình", b: true }, " thay vì chỉ đếm km."]),
  H2("1.2. Mục tiêu và yêu cầu"),
  P("Đồ án thực hiện đủ năm yêu cầu của học phần trên một bài toán thực tế:", { noIndent: true }),
  table(["#", "Yêu cầu", "Nội dung trong báo cáo"], [
    ["1", "Mô hình hóa bài toán thực tế", "Chương 2: 28 điểm thật, ma trận đường bộ OSRM, độ cao Copernicus, mô hình điện năng 2 hệ số"],
    ["2", "Cài đặt ít nhất 2 thuật toán, có mã giả, giải thích lựa chọn", "Chương 3: G1 – Greedy Algorithm; G2 – Return-Aware Greedy (nhóm đề xuất); Held–Karp làm đối chứng"],
    ["3", "Phân tích độ phức tạp, dự đoán trước thực nghiệm", "Chương 4: O(n²) cho G1, G2; O(n²·2ⁿ) cho Held–Karp; 5 giả thuyết kèm điều kiện"],
    ["4", "Viết chương trình", "Chương 5: kho Git tsp-dalat, Python 3, tái tạo bằng một lệnh python run_all.py"],
    ["5", "Thực nghiệm, tinh chỉnh tham số, kiểm định Wilcoxon (α = 0,05), thời gian chạy, cấu hình máy", `Chương 6: tinh chỉnh λ, 120 cặp bộ dữ liệu, Wilcoxon + Friedman, đo đến n = ${SC.rows[SC.rows.length - 1].n.toLocaleString("vi-VN")}`],
  ], [500, 3000, 5571]),
  H2("1.3. Đóng góp chính"),
  B(["Xây dựng bộ dữ liệu thật cho ", { t: "27 điểm tham quan Đà Lạt và Ga Đà Lạt", b: true }, ": tọa độ OpenStreetMap, quãng đường và thời gian đường ô tô (OSRM), độ cao phải leo dọc đường (Copernicus DEM)."]),
  B(["Đề xuất ", { t: "Return-Aware Greedy (G2)", b: true }, ": tham lam láng giềng gần nhất có “nhìn trước đường về Ga”, chỉ thêm một tham số λ và giữ nguyên độ phức tạp O(n²)."]),
  B(["Thực nghiệm có kiểm định thống kê: G2 giảm trung bình ", { t: `${vn(gainAll)}% điện năng`, b: true }, ` và ${vn((1 - ALL.km_g2 / ALL.km_g1) * 100)}% quãng đường so với G1, có ý nghĩa ở mọi cỡ dữ liệu (Wilcoxon p = ${sci(WX("Tất cả", "điện").p_2phia)} trên 120 cặp); sai lệch so với tối ưu giảm từ ${vn(OP.gap_g1)}% xuống ${vn(OP.gap_g2)}%.`]),
  B(["Chỉ ra hai điều về địa hình: bỏ qua độ leo thì ước tính điện năng ", { t: `thấp hơn thực tế ${vn(FL.under)}%`, b: true }, `, nhưng thứ tự đi tối ưu theo km chỉ tốn điện hơn thứ tự tối ưu theo kWh ${vn(FL.excess)}% – nên G2 chọn điểm theo km mà vẫn đánh giá bằng kWh.`]),
  H2("1.4. Cấu trúc báo cáo"),
  P("Chương 2 mô hình hóa; Chương 3 trình bày các thuật toán; Chương 4 phân tích độ phức tạp và nêu dự đoán; Chương 5 mô tả chương trình; Chương 6 trình bày thực nghiệm và kiểm định; Chương 7 kết luận. Phụ lục in nguyên văn kết quả chạy."),
];

const P28 = csv("../data/places.csv");
const ch2 = [
  H1("CHƯƠNG 2. MÔ HÌNH HÓA BÀI TOÁN"),
  H2("2.1. Điểm tham quan và dữ liệu"),
  P("Mô hình gồm Ga Đà Lạt (điểm 0) và 27 điểm tham quan phổ biến. Tọa độ được tra bằng dịch vụ Nominatim của OpenStreetMap [13]. Ma trận quãng đường và thời gian đường ô tô giữa mọi cặp điểm lấy từ bộ định tuyến OSRM [14] – ma trận có hướng vì có đường một chiều. Với mỗi cặp điểm, hình dạng tuyến đường OSRM được lấy mẫu mỗi 200 m, tra độ cao trên mô hình số độ cao Copernicus GLO-90 qua Open-Meteo [15], làm trơn bằng trung bình trượt 3 điểm rồi cộng dồn phần tăng (mét phải leo) và phần giảm (mét được xuống). Dữ liệu truy xuất ngày 23/12/2026 và lưu sẵn trong thư mục data/ nên chạy lại không cần mạng."),
  table(["Mã", "Điểm", "Độ cao (m)", "km từ GA", "Mã", "Điểm", "Độ cao (m)", "km từ GA"],
    Array.from({ length: 14 }, (_, k) => { const a = P28[k], b = P28[k + 14]; const row = (p) => [p.ma, p.ten, null, null]; return [a, b]; })
      .map(([a, b]) => { const ia = +a.id, ib = +b.id; const H = JSON.parse(fs.readFileSync(ROOT + "/data/legs.json", "utf8")).elev; const T = JSON.parse(fs.readFileSync(ROOT + "/data/osrm_table.json", "utf8")).d;
        return [a.ma, a.ten, vn(H[ia], 0), ia ? vn(T[0][ia] / 1000, 2) : "–", b.ma, b.ten, vn(H[ib], 0), vn(T[0][ib] / 1000, 2)]; }),
    [820, 1830, 800, 800, 820, 1801, 800, 800]),
  caption("Bảng 2.1. Ga Đà Lạt và 27 điểm tham quan: độ cao (Copernicus DEM) và quãng đường ô tô từ Ga (OSRM)"),
  IMG("ban_do.png", 470, 423),
  caption("Hình 2.1. Vị trí các điểm, tô màu theo độ cao (★ là Ga Đà Lạt)"),
  IMG("do_cao.png", 600, 240),
  caption("Hình 2.2. Độ cao các điểm, sắp tăng dần; đường đứt nét là độ cao Ga Đà Lạt"),
  P(["Phần lớn điểm nằm trong khoảng 1.470–1.550 m quanh Ga (1.504 m), nhưng các điểm phía nam đèo Prenn thấp hơn hẳn: Thiền viện Trúc Lâm 1.426 m, thác Datanla 1.360 m, đường hầm điêu khắc 1.394 m và ", { t: "thác Prenn chỉ 1.123 m", b: true }, " – từ đây về Ga phải leo khoảng 456 m. Ngoài chênh cao hai đầu, đường đèo còn lên xuống dọc đường: trung bình mỗi km đường bộ phải leo thêm khoảng " + vn(SC.beta, 1) + " m."]),
  H2("2.2. Mô hình chi phí điện năng"),
  P("Để bài toán đơn giản, chi phí một chặng chỉ dùng hai hệ số cho xe điện du lịch 14 chỗ có tải (khoảng 2,6 tấn):"),
  F("E(i, j) = a·km(i, j) + b·leo(i, j)      (kWh)"),
  table(["Hệ số", "Giá trị", "Ý nghĩa"], [
    ["a", "0,14 kWh/km", "Điện năng chạy trên đường bằng: lực cản lăn, gió, điều hòa, đèn"],
    ["b", "0,0083 kWh/m", "Điện năng nâng xe 2,6 t lên 1 m: m·g/3,6·10⁶ = 0,0071 kWh, chia hiệu suất kéo 0,85"],
  ], [1200, 2000, 5871]),
  caption("Bảng 2.2. Hai hệ số của mô hình (giả định để minh họa, chỉnh được trong src/model.py)"),
  P(["Cách đọc trực quan: ", { t: "100 m leo ≈ 0,83 kWh ≈ 6 km đường bằng", b: true }, ". Mô hình không tính điện thu hồi khi xuống dốc (giả định thận trọng; xe du lịch cỡ nhỏ thu hồi rất ít). Vì leo(i, j) ≠ leo(j, i), ma trận E không đối xứng: chẳng hạn GA → thác Prenn tốn " + vn(0.14 * 13.729 + 0.0083 * 86.7, 2) + " kWh nhưng chiều về tốn " + vn(0.14 * 12.293 + 0.0083 * 456.2, 2) + " kWh."]),
  H2("2.3. Phát biểu toán học"),
  P(["Cho tập V gồm n điểm tham quan. Tìm một hoán vị π = (π₁, …, πₙ) của V sao cho tổng điện năng của lộ trình đóng"]),
  F("C(π) = E(GA, π₁) + Σ E(πₖ, πₖ₊₁) + E(πₙ, GA)"),
  P(["nhỏ nhất. Đây là ", { t: "TSP có hướng (asymmetric TSP)", b: true }, " với n + 1 đỉnh: có n! thứ tự khả dĩ (n = 12 đã là 479 triệu). Ngoài điện năng, báo cáo còn ghi tổng km, tổng mét leo và thời gian chạy xe để so sánh."]),
  H2("2.4. Độ khó và lý do dùng thuật toán tham lam"),
  P("TSP là NP-khó [4]; lời giải chính xác bằng quy hoạch động Held–Karp cần O(n²·2ⁿ) thời gian [5] nên chỉ dùng được với khoảng chục điểm. Trong thực tế điều phối, danh sách điểm thay đổi theo từng đoàn khách và cần trả lời ngay trên điện thoại, nên một thuật toán tham lam O(n²), dễ giải thích cho tài xế, là lựa chọn hợp lý. Đồ án so sánh hai thuật toán tham lam và dùng Held–Karp chỉ để đo khoảng cách tới tối ưu trên bộ nhỏ."),
];

const ch3 = [
  H1("CHƯƠNG 3. CÁC THUẬT TOÁN"),
  H2("3.1. Khung chung"),
  P("Cả hai thuật toán cùng một khung tham lam xây dựng lộ trình: bắt đầu tại GA, mỗi bước chọn một điểm chưa thăm theo một điểm số, đi tới đó, lặp đến khi hết điểm rồi quay về GA. Hai thuật toán chỉ khác nhau ở điểm số – nhờ đó so sánh tách được đúng tác động của ý tưởng “nhìn trước đường về”."),
  H2("3.2. G1 – Greedy Algorithm (láng giềng gần nhất)"),
  ...code(`G1(V, km):
    tour ← [GA];  cur ← GA;  left ← V
    while left ≠ ∅:
        j* ← argmin_{j ∈ left}  km(cur, j)          # điểm chưa thăm gần nhất
        tour.append(j*);  left ← left \\ {j*};  cur ← j*
    tour.append(GA)                                 # quay về Ga
    return tour`),
  P(["Giải thích lựa chọn. Láng giềng gần nhất là heuristic kinh điển và tự nhiên nhất cho TSP [5], [6]: “đi tới chỗ gần nhất chưa đến”. Đây là cách một tài xế không có công cụ hỗ trợ thường làm, nên là mốc so sánh phù hợp. Điểm yếu đã biết: G1 ", { t: "cận thị", b: true }, " – nó bỏ lại các điểm xa, rồi cuối cùng phải đi một chặng rất dài từ điểm xa nhất quay về Ga."]),
  H2("3.3. G2 – Return-Aware Greedy (nhìn trước đường về)"),
  P("G2 là biến thể do nhóm đề xuất. Thay vì chỉ nhìn khoảng cách tới điểm kế tiếp, G2 trừ đi một phần quãng đường từ điểm đó về Ga:"),
  F("điểm(j) = km(cur, j) − λ·km(j, GA)"),
  B(["Thành phần thứ nhất giữ tính “gần”: không nhảy sang điểm quá xa vị trí hiện tại."]),
  B(["Thành phần thứ hai thưởng cho điểm ", { t: "xa Ga", b: true }, ": khi đang ở gần một điểm xa, G2 ghé luôn điểm đó; các điểm gần Ga được để dành đến cuối. Kết quả là lộ trình đi ra xa trước rồi quay dần về, tránh chặng về dài của G1."]),
  B(["λ = 0 thì G2 trùng G1; λ quá lớn thì G2 nhảy qua lại giữa các điểm xa nhất, tốn km. Giá trị λ được tinh chỉnh bằng thực nghiệm (mục 6.3)."]),
  ...code(`G2(V, km, λ):
    back[j] ← km(j, GA)  với mọi j ∈ V               # tính một lần: O(n)
    tour ← [GA];  cur ← GA;  left ← V
    while left ≠ ∅:
        j* ← argmin_{j ∈ left}  km(cur, j) − λ·back[j]
        tour.append(j*);  left ← left \\ {j*};  cur ← j*
    tour.append(GA)
    return tour`),
  P(["Vì sao chọn điểm theo km mà không theo kWh? Nhóm đã thử biến thể tính cùng công thức trên ma trận điện năng E (gọi là G2-kWh). Kết quả ở mục 6.6 cho thấy biến thể này ", { t: "kém hơn", b: true }, ` G2 theo km: độ leo dọc đường đo từ DEM 90 m có nhiễu vài chục mét mỗi chặng, và trong một lộ trình khép kín tổng độ leo gần như không phụ thuộc thứ tự (mục 6.9). Do đó G2 chọn điểm theo km, còn mọi so sánh đều tính bằng điện năng theo địa hình.`]),
  H2("3.4. Held–Karp – lời giải tối ưu để đối chứng"),
  P("Gọi dp[S][k] là điện năng nhỏ nhất của đường đi từ GA qua đúng tập S ⊆ V và kết thúc tại k ∈ S. Ta có dp[{k}][k] = E(GA, k) và dp[S ∪ {j}][j] = min_{k ∈ S} dp[S][k] + E(k, j); lời giải tối ưu là min_k dp[V][k] + E(k, GA). Thuật toán chạy O(n²·2ⁿ) thời gian và O(n·2ⁿ) bộ nhớ [5], chỉ dùng khi n ≤ 12."),
  H2("3.5. Ví dụ chạy tay"),
  P("Bốn điểm: Chợ Đà Lạt (CHO), Dinh III (D3), Thiền viện Trúc Lâm (TVTL) và Ga cáp treo Robin (CT). Ga cáp treo và Thiền viện là hai đầu của tuyến cáp treo, Thiền viện nằm thấp và xa nhất (7,19 km từ GA). Bảng dưới là vết chạy in từ demo.py (điểm số tính bằng km)."),
  table(["Bước", "G1 – Greedy Algorithm: km(cur, j)", "G2 – Return-Aware Greedy (λ = 0,9): km(cur, j) − 0,9·km(j, GA)"], [
    ["Tại GA", "CHO 2,50 · CT 3,38 · D3 4,05 · TVTL 7,19 → CHO", "CT −0,31 · CHO 0,14 · D3 0,41 · TVTL 0,76 → CT"],
    ["Bước 2", "Tại CHO: D3 2,79 · CT 3,41 · TVTL 5,90 → D3", "Tại CT: TVTL −1,69 · D3 1,68 · CHO 1,76 → TVTL"],
    ["Bước 3", "Tại D3: CT 4,48 · TVTL 4,69 → CT", "Tại TVTL: D3 1,05 · CHO 3,44 → D3"],
    ["Bước 4", "Tại CT: TVTL 4,74 → TVTL, rồi về GA 7,15 km", "Tại D3: CHO 0,23 → CHO, rồi về GA 2,62 km"],
    ["Kết quả", "GA → CHO → D3 → CT → TVTL → GA\n21,7 km · leo 410 m · 6,44 kWh", "GA → CT → TVTL → D3 → CHO → GA\n18,0 km · leo 288 m · 4,91 kWh (= tối ưu)"],
  ], [1200, 3800, 4071]),
  caption("Bảng 3.1. Vết chạy hai thuật toán trên ví dụ 4 điểm (in từ demo.py; điểm số sắp tăng dần)"),
  IMG("vi_du.png", 600, 284),
  caption("Hình 3.1. Lộ trình của G1 (trái) và G2 (phải) trên đường bộ thật"),
  P(["G1 ghé các điểm gần trước nên kết thúc ở Thiền viện Trúc Lâm – điểm xa và thấp nhất – rồi phải leo 7,15 km đèo Prenn về Ga. G2 thấy Thiền viện “xa Ga” nên đi luôn khi đang ở ga cáp treo, sau đó quay về qua Dinh III và chợ. Lộ trình G2 ngắn hơn 3,6 km và ", { t: "tiết kiệm 23,8% điện năng", b: true }, "; Held–Karp xác nhận đây là lộ trình tối ưu."]),
];

const ch4 = [
  H1("CHƯƠNG 4. PHÂN TÍCH THUẬT TOÁN"),
  H2("4.1. Độ phức tạp thời gian của G1"),
  B("Vòng while chạy n lần; lần thứ k quét n − k + 1 điểm còn lại để tìm min, mỗi phép so sánh O(1)."),
  B("Xóa điểm khỏi danh sách left: O(n) mỗi lần với mảng Python (có thể O(1) nếu đánh dấu đã thăm)."),
  F("T_G1(n) = Σ_{k=1..n} O(n − k + 1) = O(n(n + 1)/2) = O(n²)"),
  H2("4.2. Độ phức tạp thời gian của G2"),
  B("Tính back[j] cho mọi j: O(n), chỉ một lần."),
  B("Vòng chính giống G1, mỗi ứng viên thêm một phép nhân và một phép trừ: vẫn O(1)."),
  F("T_G2(n) = O(n) + O(n²) = O(n²)"),
  P("Hai thuật toán cùng bậc; G2 tốn hằng số lớn hơn (tính điểm số cho từng ứng viên, tạo từ điển điểm số khi ghi vết), dự kiến chậm hơn G1 khoảng 1,5–2 lần."),
  H2("4.3. Held–Karp"),
  P("Có 2ⁿ tập con S, mỗi tập n điểm kết thúc k, mỗi trạng thái xét n điểm j tiếp theo: O(n²·2ⁿ) thời gian, O(n·2ⁿ) bộ nhớ. Thời gian tăng khoảng gấp đôi rưỡi mỗi khi thêm một điểm, nên chỉ dùng cho n ≤ 12."),
  H2("4.4. Bộ nhớ"),
  P("G1, G2 lưu lộ trình O(n) và danh sách điểm còn lại O(n); ma trận km dùng chung kích thước (n + 1)². Tổng bộ nhớ phụ O(n) ngoài ma trận đầu vào."),
  H2("4.5. Tính đúng và tính tối ưu"),
  P(["Tính hợp lệ. Mỗi vòng lấy đúng một điểm khỏi left và thêm vào tour, nên sau n vòng mọi điểm có mặt đúng một lần, lộ trình bắt đầu và kết thúc tại GA. Hàm is_valid_tour kiểm tra lại trên mọi bộ dữ liệu thực nghiệm (0 vi phạm)."]),
  P(["Không bảo đảm tối ưu. G1 và G2 đều là heuristic: ví dụ ở mục 3.5 cho thấy G1 tốn 6,44 kWh trong khi tối ưu là 4,91 kWh. Với láng giềng gần nhất, tỉ số xấu nhất so với tối ưu trên TSP metric có thể tăng theo log n [6]; G2 không thay đổi tính chất này về lý thuyết, nên cần thực nghiệm để đánh giá."]),
  H2("4.6. Dự đoán trước thực nghiệm"),
  P("Từ phân tích trên, nhóm nêu các giả thuyết trước khi chạy thực nghiệm, kèm điều kiện dự đoán đúng hoặc không đúng:", { noIndent: true }),
  table(["#", "Dự đoán", "Lý do", "Điều kiện"], [
    ["H1", "G2 tốn ít điện năng và ít km hơn G1", "Tránh chặng về dài từ điểm xa cuối lộ trình", "Các điểm phân tán quanh Ga; nếu mọi điểm nằm trên một phía gần như thẳng hàng thì hai thuật toán như nhau"],
    ["H2", "Lợi thế của G2 tăng theo n", "Càng nhiều điểm, G1 càng dễ bỏ sót điểm xa", "Điểm chọn ngẫu nhiên đều từ cùng một vùng"],
    ["H3", "Cùng bậc O(n²); G2 chậm hơn hằng số 1,5–2 lần", "G2 tính thêm phép trừ và tra back[j]", "Hệ số góc log–log ≈ 2 khi n đủ lớn"],
    ["H4", "G2 gần tối ưu hơn G1", "Khắc phục đúng điểm yếu cận thị", "So trên bộ nhỏ n ≤ 11 có lời giải tối ưu"],
    ["H5", "Bỏ qua độ leo thì ước tính điện năng thấp hơn thực tế nhiều", "Đà Lạt nhiều đèo dốc: 100 m leo ≈ 6 km", "Lộ trình có điểm ở độ cao khác Ga"],
  ], [600, 2700, 2900, 2871]),
  caption("Bảng 4.1. Các giả thuyết dự đoán (được kiểm chứng ở mục 6.10)"),
];

const ch5 = [
  H1("CHƯƠNG 5. CHƯƠNG TRÌNH"),
  H2("5.1. Kho Git và cấu trúc mã nguồn"),
  P("Toàn bộ mã nguồn, dữ liệu thật đã tải sẵn, kết quả và hình được quản lý trong kho Git tsp-dalat. Ngôn ngữ Python 3, chỉ dùng numpy, scipy (kiểm định thống kê) và matplotlib (vẽ hình)."),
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
├── tests/test_algorithms.py   kiểm thử đơn vị
├── results/             summary.txt, tuning.csv, test.csv, wilcoxon.csv, ...
└── figures/             *.png`),
  H2("5.2. Tái tạo bằng một lệnh"),
  ...code(`git clone <địa chỉ kho> && cd tsp-dalat
pip install -r requirements.txt
python run_all.py          # ≈ 15 giây; thêm --quick để chạy nhanh khi demo
python map/make_html.py    # tạo bản đồ tương tác`),
  P("run_all.py chạy kiểm thử đơn vị trước; nếu có kiểm thử thất bại thì dừng. Sau đó chạy lần lượt 7 thí nghiệm và vẽ toàn bộ hình. Mọi bộ dữ liệu sinh từ seed cố định nên các con số chất lượng (km, kWh, p-value) được tái tạo chính xác; chỉ cột thời gian chạy thay đổi theo máy."),
  H2("5.3. Hai thuật toán (src/algorithms.py)"),
  ...code(SRC("src/algorithms.py").split("def tour_cost")[0].split('"""\n\n\n')[1].trim()),
  H2("5.4. Mô hình điện năng (src/model.py)"),
  ...code(`PARAMS = dict(a=0.14, b=0.0083)      # kWh/km và kWh/m leo

def leg_energy(L_km, up_m, p=PARAMS):
    return p["a"] * L_km + p["b"] * up_m

# Network: D (km có hướng), T (phút), UP/DOWN (m leo/xuống), E (kWh) đọc từ data/`),
  H2("5.5. Sinh dữ liệu (src/instances.py)"),
  B(["Bộ dữ liệu thật: mỗi bộ là n điểm chọn ngẫu nhiên (seed cố định) trong 27 điểm; 4 cỡ S, M, L, XL tương ứng n = 6, 10, 15, 20."]),
  B([`Bộ tổng hợp cỡ lớn (chỉ để đo thời gian, vì Đà Lạt chỉ có vài chục điểm): điểm rải ngẫu nhiên trong vùng Đà Lạt, km = khoảng cách chim bay × hệ số đường vòng ${vn(SC.detour, 2)}, độ cao nội suy từ 28 điểm thật; các hệ số khớp từ dữ liệu thật.`]),
  H2("5.6. Kiểm thử"),
  P("tests/test_algorithms.py gồm 6 kiểm thử: mô hình điện năng; tính nhất quán dữ liệu (km > 0, mét leo chiều đi bằng mét xuống chiều về); lộ trình hợp lệ trên 80 bộ ngẫu nhiên; G2 với λ = 0 trùng G1 trên 50 bộ; Held–Karp bằng vét cạn mọi hoán vị trên 25 bộ n ≤ 7; G1, G2 không bao giờ tốt hơn tối ưu."),
  H2("5.7. Demo tại chỗ và bản đồ tương tác"),
  P("Lệnh python demo.py in vết chạy ví dụ 4 điểm và so sánh G1, G2, tối ưu trên một tập ngẫu nhiên trong vài giây. Bản đồ tương tác map/lo_trinh_tham_quan_da_lat.html (mở bằng trình duyệt, không cần mạng) cho phép chọn điểm, kéo λ, chạy từng bước từng thuật toán và xem bảng điểm số của mỗi bước."),
];

const tun = Object.entries(R.tuning).map(([l, v]) => [Number(l), v]);
const sizes = [["S", 6], ["M", 10], ["L", 15], ["XL", 20]];
const ch6 = [
  H1("CHƯƠNG 6. THỰC NGHIỆM"),
  H2("6.1. Cấu hình máy"),
  table(["Thành phần", "Cấu hình"], [
    ["CPU", "Intel Xeon @ 2,10 GHz, 2 vCPU (máy ảo đám mây)"], ["RAM", "7,8 GB"], ["Hệ điều hành", "Linux 6.18 x86_64 (glibc 2.39)"],
    ["Phần mềm", "Python 3.13.18; numpy 2.5.3; scipy 1.18.1; matplotlib"], ["Đo thời gian", "time.perf_counter, trung vị 5 lần chạy (3 lần với bộ lớn), đơn luồng"],
  ], [2200, 6871]),
  caption("Bảng 6.1. Cấu hình máy thực nghiệm (run_all.py tự ghi vào results/summary.txt)"),
  H2("6.2. Thiết kế thực nghiệm"),
  B("Tách dữ liệu tinh chỉnh và kiểm định: λ được chọn trên 24 bộ (seed 1000–1023, cỡ S/M/L/XL xen kẽ); so sánh chính dùng 120 bộ khác (seed 2000+, 30 bộ mỗi cỡ) để tránh rò rỉ thông tin."),
  B("Thiết kế cặp đôi: trên mỗi bộ, G1 và G2 chạy cùng tập điểm nên kết quả tạo thành 120 cặp – phù hợp kiểm định Wilcoxon dấu-hạng."),
  B("Chỉ tiêu: điện năng (kWh, chỉ tiêu chính), quãng đường (km), tổng mét leo, thời gian chạy (ms)."),
  B("Kiểm định: Wilcoxon dấu-hạng cặp đôi [7], α = 0,05; H0: phân phối hiệu G1 − G2 đối xứng quanh 0; báo cáo p hai phía, p một phía (H1: G1 > G2) và cỡ hiệu ứng r = Z/√N. Bổ sung Friedman [8] cho 4 cấu hình với hậu kiểm Wilcoxon hiệu chỉnh Holm [9], [10]."),
  H2("6.3. Tinh chỉnh tham số λ"),
  P(`Lưới λ ∈ {${tun.map(([l]) => vn(l, l % 1 ? (String(l).split(".")[1].length) : 0)).join("; ")}}, chọn λ* cực tiểu điện năng trung bình trên 24 bộ tinh chỉnh (λ = 0 chính là G1).`),
  table(["λ", "Ē (kWh)", "km̄", "Leo trung bình (m)", "Ē / Ē_G1"], tun.map(([l, v]) => [(l === LAM ? "λ* = " : "") + vn(l, String(l).includes(".") ? String(l).split(".")[1].length : 0) + (l === 0 ? " (= G1)" : ""), vn(v[0], 3), vn(v[1], 2), vn(v[2], 0), vn(v[3], 3)]), [1900, 1700, 1700, 2000, 1771]),
  caption(`Bảng 6.2. Kết quả tinh chỉnh λ (λ* = ${vn(LAM)} cho điện năng trung bình nhỏ nhất)`),
  IMG("tinh_chinh.png", 560, 266),
  caption("Hình 6.1. Điện năng và quãng đường trung bình của G2 theo λ (đường đứt nét: G1)"),
  P(`Điện năng giảm dần khi λ tăng từ 0 tới khoảng 0,8–1,0 rồi tăng trở lại: λ nhỏ chưa đủ để kéo lộ trình ra điểm xa trước, λ lớn làm G2 nhảy giữa các điểm xa Ga. λ* = ${vn(LAM)} là điểm cân bằng; mọi λ trong khoảng 0,4–1,5 đều tốt hơn G1.`),
  H2("6.4. Kết quả chính"),
  table(["Cỡ", "n", "kWh G1", "kWh G2", "Δ kWh", "km G1", "km G2", "ms G1", "ms G2"],
    [...sizes.map(([s, n]) => [s, String(n), vn(M[s].kwh_g1, 2), vn(M[s].kwh_g2, 2), pct(M[s].kwh_g1, M[s].kwh_g2), vn(M[s].km_g1, 1), vn(M[s].km_g2, 1), vn(M[s].ms_g1, 4), vn(M[s].ms_g2, 4)]),
     ["Tất cả", "6–20", vn(ALL.kwh_g1, 2), vn(ALL.kwh_g2, 2), pct(ALL.kwh_g1, ALL.kwh_g2), vn(ALL.km_g1, 1), vn(ALL.km_g2, 1), vn(ALL.ms_g1, 4), vn(ALL.ms_g2, 4)]],
    [800, 600, 1050, 1050, 1000, 1050, 1050, 1235, 1236]),
  caption("Bảng 6.3. Trung bình trên 30 bộ mỗi cỡ"),
  IMG("ket_qua.png", 600, 218),
  caption("Hình 6.2. Phần trăm thay đổi của G2 so với G1 trên từng bộ: điện năng (trái), quãng đường (phải); dưới 0 là G2 tốt hơn"),
  P(`G2 tốn ít điện năng hơn ở mọi cỡ, trung bình ${vn(gainAll)}%; mức tiết kiệm tăng từ ${vn((1 - M.S.kwh_g2 / M.S.kwh_g1) * 100)}% (6 điểm) lên ${vn((1 - M.XL.kwh_g2 / M.XL.kwh_g1) * 100)}% (20 điểm). Quãng đường giảm còn nhiều hơn (${vn((1 - ALL.km_g2 / ALL.km_g1) * 100)}%) và tổng mét leo giảm ${vn((1 - ALL.leo_g2 / ALL.leo_g1) * 100)}%. Đổi lại G2 chậm hơn khoảng ${vn(ALL.ms_g2 / ALL.ms_g1, 1)} lần, nhưng cả hai đều chạy dưới 0,1 ms với 20 điểm.`),
  H2("6.5. Kiểm định Wilcoxon"),
  table(["Cỡ", "Chỉ tiêu", "G2 tốt hơn / hòa / kém", "Trung vị hiệu G1 − G2", "p (hai phía)", "p (một phía)", "r", "Kết luận"],
    R.wilcoxon.filter((d) => !d.metric.startsWith("độ cao")).map((d) => [d.co, d.metric.replace(" (kWh)", "").replace(" (km)", "").replace(" (ms)", ""), `${d.thang} / ${d.hoa} / ${d.thua}`,
      vn(d.med_diff, d.metric.includes("ms") ? 4 : 2) + (d.metric.includes("kWh") ? " kWh" : d.metric.includes("km") ? " km" : " ms"), sci(d.p_2phia), sci(d.p_1phia), vn(d.r, 2), d.metric.includes("ms") ? "Bác H0 (G1 nhanh hơn)" : d.p_2phia < 0.05 ? "Bác H0" : "Không bác H0"]),
    [750, 1250, 1300, 1450, 1150, 1150, 600, 1421]),
  caption("Bảng 6.4. Wilcoxon dấu-hạng cặp đôi, α = 0,05 (trích results/wilcoxon.csv; xấp xỉ chuẩn)"),
  P(`Ở mọi cỡ và cả hai chỉ tiêu chất lượng, p < 0,05 nên bác bỏ H0: G2 tốt hơn G1 có ý nghĩa thống kê. Gộp 120 bộ, G2 tốt hơn ở ${WX("Tất cả", "điện").thang} bộ, hòa ${WX("Tất cả", "điện").hoa}, kém ${WX("Tất cả", "điện").thua}; cỡ hiệu ứng r ≈ ${vn(WX("Tất cả", "điện").r, 2)} thuộc mức lớn (ngưỡng thường dùng 0,5). Với thời gian chạy, kiểm định cũng có ý nghĩa nhưng theo chiều ngược lại: G1 nhanh hơn ở hầu hết các bộ.`),
  H2("6.6. Bổ sung: Friedman cho bốn cấu hình"),
  P("Để kiểm tra phần nào của G2 mang lại cải thiện, nhóm so sánh thêm bốn cấu hình trên cùng 120 bộ với chỉ tiêu điện năng: G1; G1-kWh (láng giềng gần nhất theo kWh thay cho km); G2-kWh (G2 tính điểm trên ma trận kWh, λ tinh chỉnh riêng = " + vn(LK) + "); và G2 (λ* = " + vn(LAM) + ")."),
  table(["Cấu hình", "Hạng trung bình (1 = tốt nhất)", "Điện năng trung bình (kWh)"],
    Object.keys(FR.ranks).map((k) => [k.replace("λ*=" + LAM, "λ* = " + vn(LAM)).replace("λ=" + LK, "λ = " + vn(LK)), vn(FR.ranks[k], 2), vn(FR.mean[k], 2)]), [3600, 2800, 2671]),
  caption(`Bảng 6.5. Friedman: χ²_F = ${vn(FR.chi2, 2)}, p = ${sci(FR.p)} → bác H0`),
  P("Hậu kiểm Wilcoxon từng cặp với hiệu chỉnh Holm: " + FR.post.map((x) => `${x.cap} p_Holm ≈ ${sci(x.p_holm)}`).join("; ") + "."),
  P(["Hai kết luận: (1) chỉ đổi thước đo chọn điểm từ km sang kWh (G1-kWh) ", { t: "không giúp gì", b: true }, ", thậm chí kém hơn G1 một chút; (2) cải thiện đến từ ý tưởng ", { t: "nhìn trước đường về", b: true }, " – cả G2-kWh và G2 đều tốt hơn hẳn, trong đó G2 tính trên km tốt nhất. Đây là lý do G2 chọn điểm theo km (mục 3.3)."]),
  H2("6.7. Thời gian chạy theo n"),
  table(["n", "ms G1", "ms G2", "G2/G1"], SC.rows.map((r) => [r.n.toLocaleString("vi-VN"), vn(r.ms_g1, 2), vn(r.ms_g2, 2), vn(r.ms_g2 / r.ms_g1, 2)]), [2000, 2400, 2400, 2271]),
  caption("Bảng 6.6. Thời gian chạy G1, G2 trên bộ tổng hợp cỡ lớn"),
  table(["n", ...SC.hk.map((r) => String(r.n))], [["ms Held–Karp", ...SC.hk.map((r) => vn(r.ms, 1))]], [1700, ...SC.hk.map(() => Math.floor(7371 / SC.hk.length))]),
  caption("Bảng 6.7. Thời gian chạy Held–Karp (pure Python) theo số điểm"),
  IMG("thoi_gian.png", 600, 218),
  caption("Hình 6.3. Thời gian chạy (trái: thang log–log, đường chấm là tham chiếu O(n²); phải: Held–Karp thang log)"),
  P(`Hệ số góc log–log đo được là ${vn(SC.slope_g1, 2)} (G1) và ${vn(SC.slope_g2, 2)} (G2): gần 2, khớp dự đoán O(n²). G2 chậm hơn G1 khoảng ${vn(Math.min(...SC.rows.map((r) => r.ms_g2 / r.ms_g1)), 1)}–${vn(Math.max(...SC.rows.map((r) => r.ms_g2 / r.ms_g1)), 1)} lần. Held–Karp tăng theo hàm mũ: mỗi điểm thêm vào làm thời gian tăng khoảng 2,3–2,7 lần; với 12 điểm đã cần ${vn(SC.hk[SC.hk.length - 1].ms, 1)} ms; ngoại suy theo tỉ lệ đó, 20 điểm cần khoảng một phút (và khoảng 20 triệu ô nhớ), 25 điểm cần hơn một giờ – trong khi G1, G2 chỉ cần vài phần trăm mili giây. Vì thế cần thuật toán tham lam khi số điểm lớn.`),
  H2("6.8. So với lời giải tối ưu trên bộ nhỏ"),
  P(`Trên ${OP.N} bộ nhỏ 5–11 điểm, lời giải tối ưu theo điện năng được tìm bằng Held–Karp. G1 vượt tối ưu trung bình ${vn(OP.gap_g1)}% (tối đa ${vn(OP.max_g1)}%), G2 chỉ ${vn(OP.gap_g2)}% (tối đa ${vn(OP.max_g2)}%). Số bộ đạt đúng tối ưu: G1 ${OP.opt_g1}/${OP.N}, G2 ${OP.opt_g2}/${OP.N}. Cả hai là heuristic nhưng G2 gần tối ưu hơn rõ rệt.`),
  IMG("sai_lech.png", 520, 234),
  caption("Hình 6.4. Phân phối mức điện năng vượt tối ưu của G1 và G2 trên 300 bộ nhỏ"),
  H2("6.9. Vai trò của địa hình"),
  B(["Nếu lập kế hoạch và ước tính điện năng chỉ theo km (a·km, bỏ qua độ leo), con số ước tính ", { t: `thấp hơn thực tế trung bình ${vn(FL.under)}%`, b: true }, " – gần một nửa điện năng của xe là để leo dốc. Với xe điện, sai số này quyết định có cần sạc giữa chừng hay không."]),
  B([`Tuy vậy, trên ${FL.N} bộ 10 điểm, lộ trình ngắn nhất theo km (Held–Karp trên km) chỉ tốn điện hơn lộ trình tối ưu theo kWh trung bình ${vn(FL.excess)}% (tối đa ${vn(FL.excess_max)}%), dù thứ tự khác nhau ở ${FL.differ}/${FL.N} bộ. Lý do: lộ trình khép kín về Ga nên tổng độ leo gần như cố định – xuống bao nhiêu thì phải leo lại bấy nhiêu.`]),
  P("Kết luận thực tế: địa hình phải có trong mô hình để ước tính đúng điện năng, nhưng để chọn thứ tự đi thì quãng đường là thước đo đủ tốt – điều quan trọng hơn là tránh tính cận thị."),
  H2("6.10. Case study: tour một ngày 12 điểm nổi tiếng và đối chiếu dự đoán"),
  P("Tour gồm 12 điểm: Chợ Đà Lạt, Hồ Xuân Hương, Dinh III, Thiền viện Trúc Lâm, thác Datanla, Thung lũng Tình yêu, Đồi Mộng Mơ, Nhà thờ Con Gà, Biệt thự Hằng Nga, chùa Linh Phước, thác Prenn và khu du lịch Langbiang."),
  table(["Thuật toán", "Lộ trình", "km", "Leo (m)", "kWh"], ["G1", "G2", "Tối ưu"].map((k) => [k === "G2" ? `G2 (λ* = ${vn(LAM)})` : k === "G1" ? "G1" : "Tối ưu (HK)", tourTxt(CS[k].tour), vn(CS[k].km, 1), vn(CS[k].leo, 0), vn(CS[k].kwh, 2)]), [1400, 4871, 900, 950, 950]),
  caption("Bảng 6.8. Ba lộ trình của tour 12 điểm"),
  IMG("case_study.png", 600, 240),
  caption("Hình 6.5. Lộ trình G1, G2 và tối ưu trên đường bộ thật; số là thứ tự ghé"),
  P(`Trên tour này G2 chỉ tốt hơn G1 ${vn((1 - CS.G2.kwh / CS.G1.kwh) * 100)}% và còn cách tối ưu ${vn((CS.G2.kwh / CS["Tối ưu"].kwh - 1) * 100)}%. Lộ trình tối ưu đi hướng đông (chùa Linh Phước) trước rồi xuống phía nam đèo Prenn, vòng qua trung tâm và lên Langbiang. Đây là ví dụ cho thấy tham lam không bảo đảm tối ưu trên từng bộ riêng lẻ; kết luận chung phải dựa trên kiểm định nhiều bộ (mục 6.5).`),
  table(["#", "Dự đoán", "Kết quả thực nghiệm", "Đánh giá"], [
    ["H1", "G2 ít điện năng, ít km hơn G1", `−${vn(gainAll)}% kWh, −${vn((1 - ALL.km_g2 / ALL.km_g1) * 100)}% km; p = ${sci(WX("Tất cả", "điện").p_2phia)}`, "Đúng"],
    ["H2", "Lợi thế tăng theo n", `Tiết kiệm ${vn((1 - M.S.kwh_g2 / M.S.kwh_g1) * 100)}% → ${vn((1 - M.M.kwh_g2 / M.M.kwh_g1) * 100)}% → ${vn((1 - M.L.kwh_g2 / M.L.kwh_g1) * 100)}% → ${vn((1 - M.XL.kwh_g2 / M.XL.kwh_g1) * 100)}% từ S đến XL`, "Đúng"],
    ["H3", "Cùng O(n²); G2 chậm hơn 1,5–2 lần", `Hệ số góc ${vn(SC.slope_g1, 2)} / ${vn(SC.slope_g2, 2)}; G2/G1 ≈ ${vn(ALL.ms_g2 / ALL.ms_g1, 1)} trên bộ thật`, "Đúng"],
    ["H4", "G2 gần tối ưu hơn G1", `Vượt tối ưu ${vn(OP.gap_g1)}% (G1) so với ${vn(OP.gap_g2)}% (G2)`, "Đúng"],
    ["H5", "Bỏ qua độ leo thì ước tính điện năng thấp hơn nhiều", `Thấp hơn ${vn(FL.under)}%; nhưng thứ tự tối ưu chỉ lệch ${vn(FL.excess)}%`, "Đúng (kèm phát hiện thêm)"],
  ], [600, 2700, 4171, 1600]),
  caption("Bảng 6.9. Đối chiếu dự đoán (Bảng 4.1) với kết quả"),
  H2("6.11. Hạn chế và mối đe dọa tính hợp lệ"),
  B("Hai hệ số điện năng là giả định; con số kWh tuyệt đối chỉ mang tính minh họa, xu hướng so sánh đáng tin hơn."),
  B("Độ leo lấy từ DEM 90 m dọc tuyến OSRM nên mỗi chặng có thể sai vài chục mét; ma trận leo dùng cùng hình dạng tuyến cho hai chiều."),
  B("Chưa xét giờ mở cửa, thời gian tham quan tại điểm, kẹt xe theo giờ và giới hạn pin; mô hình là TSP thuần."),
  B("Bộ tổng hợp cỡ lớn chỉ dùng để đo thời gian; thời gian đo bằng Python trên máy ảo 2 vCPU nên tỉ lệ G2/G1 mới có ý nghĩa."),
  B("λ* được chọn trên dữ liệu cùng phân phối với dữ liệu kiểm định; nếu tập điểm khác nhiều cần tinh chỉnh lại (run_all.py làm tự động)."),
];

const ch7 = [
  H1("CHƯƠNG 7. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN"),
  P("Đồ án đã mô hình hóa bài toán lập lộ trình xe điện tham quan Đà Lạt thành TSP có hướng trên dữ liệu thật: 27 điểm tham quan và Ga Đà Lạt, quãng đường ô tô OSRM, độ cao phải leo dọc đường từ Copernicus DEM, chi phí là điện năng theo địa hình với chỉ hai hệ số. Hai thuật toán tham lam cùng khung và cùng độ phức tạp O(n²) được cài đặt: G1 – Greedy Algorithm đi tới điểm gần nhất; G2 – Return-Aware Greedy trừ thêm λ lần quãng đường từ điểm đó về Ga để đi xa trước, về gần sau. Held–Karp O(n²·2ⁿ) cung cấp lời giải tối ưu để đối chứng."),
  P(`Thực nghiệm trên 120 cặp bộ dữ liệu cho thấy G2 giảm ${vn(gainAll)}% điện năng và ${vn((1 - ALL.km_g2 / ALL.km_g1) * 100)}% quãng đường, có ý nghĩa thống kê theo Wilcoxon ở mọi cỡ (gộp p = ${sci(WX("Tất cả", "điện").p_2phia)}, r ≈ ${vn(WX("Tất cả", "điện").r, 2)}); sai lệch so với tối ưu giảm từ ${vn(OP.gap_g1)}% xuống ${vn(OP.gap_g2)}%; đổi lại G2 chậm hơn khoảng ${vn(ALL.ms_g2 / ALL.ms_g1, 1)} lần nhưng vẫn dưới 1 ms với vài chục điểm. Cả năm dự đoán đưa ra trước thực nghiệm đều được xác nhận. Phân tích đối chứng cho thấy địa hình chiếm gần một nửa điện năng nên bắt buộc phải có khi ước tính, nhưng cải thiện về thứ tự đi đến từ việc khắc phục tính cận thị của tham lam chứ không từ việc tính độ dốc khi chọn điểm.`),
  P("Hướng phát triển: (1) thêm giờ mở cửa và thời gian tham quan (TSP với cửa sổ thời gian); (2) ràng buộc dung lượng pin và điểm sạc; (3) cải tiến lời giải tham lam bằng tìm kiếm cục bộ 2-opt hoặc Or-opt; (4) nhiều xe cùng lúc (bài toán định tuyến xe – VRP) cho các nhà xe du lịch."),
];

const refs = [
  ["[1]", "Applegate, D. L., Bixby, R. E., Chvátal, V., & Cook, W. J. (2006). The Traveling Salesman Problem: A Computational Study. Princeton University Press."],
  ["[2]", "Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). Introduction to Algorithms (4th ed.). MIT Press."],
  ["[3]", "Levitin, A. (2012). Introduction to the Design and Analysis of Algorithms (3rd ed.). Pearson."],
  ["[4]", "Garey, M. R., & Johnson, D. S. (1979). Computers and Intractability: A Guide to the Theory of NP-Completeness. W. H. Freeman."],
  ["[5]", "Held, M., & Karp, R. M. (1962). A dynamic programming approach to sequencing problems. Journal of the Society for Industrial and Applied Mathematics, 10(1), 196–210."],
  ["[6]", "Rosenkrantz, D. J., Stearns, R. E., & Lewis, P. M. (1977). An analysis of several heuristics for the traveling salesman problem. SIAM Journal on Computing, 6(3), 563–581."],
  ["[7]", "Wilcoxon, F. (1945). Individual comparisons by ranking methods. Biometrics Bulletin, 1(6), 80–83."],
  ["[8]", "Friedman, M. (1937). The use of ranks to avoid the assumption of normality implicit in the analysis of variance. Journal of the American Statistical Association, 32(200), 675–701."],
  ["[9]", "Demšar, J. (2006). Statistical comparisons of classifiers over multiple data sets. Journal of Machine Learning Research, 7, 1–30."],
  ["[10]", "Holm, S. (1979). A simple sequentially rejective multiple test procedure. Scandinavian Journal of Statistics, 6(2), 65–70."],
  ["[11]", "Virtanen, P., et al. (2020). SciPy 1.0: Fundamental algorithms for scientific computing in Python. Nature Methods, 17, 261–272."],
  ["[12]", "Bài giảng học phần Phân tích và thiết kế thuật toán nâng cao (2026). Chương trình Thạc sĩ CNTT, Trường Đại học Đà Lạt."],
  ["[13]", "OpenStreetMap contributors. Nominatim geocoding service, https://nominatim.openstreetmap.org (truy cập 23/12/2026)."],
  ["[14]", "Luxen, D., & Vetter, C. (2011). Real-time routing with OpenStreetMap data. ACM SIGSPATIAL GIS 2011. Dịch vụ OSRM router.project-osrm.org (truy cập 23/12/2026)."],
  ["[15]", "European Space Agency (2021). Copernicus DEM GLO-90; truy xuất qua Open-Meteo Elevation API, https://open-meteo.com/en/docs/elevation-api (truy cập 23/12/2026)."],
];
const tltk = [
  H1("TÀI LIỆU THAM KHẢO"),
  ...refs.map(([k, t]) => new Paragraph({ spacing: { after: 100, line: 290 }, indent: { left: 567, hanging: 567 }, alignment: AlignmentType.JUSTIFIED, children: [new TextRun({ text: k + "\t" }), new TextRun(t)], tabStops: [{ type: "left", position: 567 }] })),
  NOTE("Ghi chú: [13]–[15] là nguồn dữ liệu được truy xuất trực tiếp khi làm đồ án (dữ liệu đã lưu trong data/). [1]–[11] là tài liệu kinh điển, trích theo thông tin thư mục phổ biến – nên đối chiếu bản gốc khi trích dẫn chính thức. “Return-Aware Greedy” là tên nhóm đặt cho biến thể đề xuất, không phải tên một thuật toán đã công bố."),
];
const phuluc = [H1("PHỤ LỤC. KẾT QUẢ CHẠY run_all.py"), P("Nguyên văn tệp results/summary.txt sinh ra bởi lệnh python run_all.py trên máy thực nghiệm:"), ...code(SRC("results/summary.txt"))];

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
    children: [...cover, ...toc, ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7, ...tltk, ...phuluc],
  }],
});
const OUT = ROOT + "/report/Bao_cao_Do_an_Lo_trinh_tham_quan_Da_Lat_Greedy_ReturnAware.docx";
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log("OK", OUT); });

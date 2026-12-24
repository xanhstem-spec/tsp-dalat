// Nội dung slide bảo vệ – dùng chung khung mẫu "Báo cáo tập huấn Toán" (slide_head.js). Chạy: node report/build_slides.js
const fs = require("fs"), path = require("path");
const RS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "results", "results.json"), "utf8"));
const vn = (x, d = 1) => Number(x).toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
const sci = (p) => { const e = Math.floor(Math.log10(p)); return vn(p / 10 ** e, 1) + "·10" + String(e).replace("-", "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]); };
const ALL = RS.main, LAM = RS.lam_star, AL = RS.all, WH = RS.when, LS = RS.all.rows[String(RS.lam_star)];
const WX = (m) => RS.wilcoxon.find((d) => d.metric.startsWith(m)), WE = WX("điện");
const SC = RS.scaling, OP = RS.optimal, FL = RS.flat, CS = RS.case;
const nn = (x) => Number(x).toLocaleString("vi-VN");
const gain = (a, b) => vn((1 - b / a) * 100);
const CODES = fs.readFileSync(path.join(__dirname, "..", "data", "places.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(",")[1]);
const tour = (t) => t.map((i) => CODES[i]).join(" → ");

// ============ 1. BÌA ============
let s = pres.addSlide({ masterName: "DARK" });
s.addShape(pres.shapes.OVAL, { x: 7.9, y: -1.2, w: 7.0, h: 7.0, fill: { color: TEAL }, line: { color: TEAL }, objectName: "!!orb" });
s.addShape(pres.shapes.OVAL, { x: 9.7, y: 4.2, w: 3.4, h: 3.4, fill: { type: "none" }, line: { color: AMBER, width: 2.5 }, objectName: "!!ring" });
s.addShape(pres.shapes.OVAL, { x: 7.35, y: 5.85, w: 0.45, h: 0.45, fill: { color: AMBER }, line: { color: AMBER }, objectName: "!!dot" });
T(s, "λ", { x: 8.9, y: 0.0, w: 5.0, h: 4.8, fontFace: SERIF, fontSize: 260, color: GLYPH, align: "center", valign: "middle", objectName: "!!glyph" });
T(s, "TIỂU LUẬN KẾT THÚC HỌC PHẦN · PHÂN TÍCH VÀ ĐÁNH GIÁ THUẬT TOÁN NÂNG CAO", { x: 0.75, y: 1.0, w: 7.0, h: 0.4, fontSize: 14, bold: true, color: AMBER, charSpacing: 1, objectName: "!!kicker" });
T(s, "Greedy Algorithm và Return-Aware Greedy cho lộ trình xe điện tham quan Đà Lạt", { x: 0.75, y: 1.5, w: 7.0, h: 2.6, fontFace: SERIF, fontSize: 36, bold: true, color: WHITE, valign: "middle", objectName: "!!title" });
T(s, "Bài toán người du lịch trên đường bộ thật: Ga Đà Lạt và 27 điểm tham quan, độ cao 1.123–1.619 m", { x: 0.75, y: 4.15, w: 7.0, h: 0.85, fontFace: SERIF, fontSize: 18, italic: true, color: SOFT });
T(s, [R("Nhóm 5: Lương Đình Dũng · Phạm Tuấn Anh · Trần Việt Nhân", { breakLine: true }), R("GVHD: TS Nguyễn Thị Lương · CTK34CHA_U · Trường Đại học Đà Lạt", { breakLine: true, bold: false, color: SOFT }), R("Git: github.com/<tài-khoản>/tsp-dalat · python run_all.py · 27/12/2026", { bold: false, color: SOFT, fontFace: MONO, fontSize: 12 })], { x: 0.75, y: 5.2, w: 7.0, h: 1.35, fontSize: 15, bold: true, color: WHITE });
s.addNotes("[0:30] Kính chào thầy cô. Đồ án cài đặt, phân tích và thực nghiệm hai thuật toán tham lam cho bài toán lập lộ trình xe điện tham quan Đà Lạt: G1 Greedy Algorithm và G2 Return-Aware Greedy do nhóm đề xuất. Trình bày theo năm yêu cầu: mô hình hóa, thuật toán, phân tích, chương trình, thực nghiệm; cuối cùng là demo.");

// ============ 2. BỐI CẢNH ============
s = content("PHẦN 1  ·  BÀI TOÁN & MÔ HÌNH HÓA", "Bài toán thực tế và yêu cầu của tiểu luận");
card(s, 0.6, 1.7, 4.6, 4.95, "@ctx");
[["BÀI TOÁN", "Xe điện du lịch 14 chỗ xuất phát từ Ga Đà Lạt, ghé các điểm khách chọn rồi quay về Ga."],
 ["ĐỊA HÌNH", "Các điểm cao từ 1.123 m (thác Prenn) tới 1.619 m (đồi chè Cầu Đất); Ga 1.504 m. Leo dốc tốn điện."],
 ["CÂU HỎI", "Đi theo thứ tự nào để tốn ít điện nhất? Trả lời nhanh trên điện thoại cho tài xế."]].forEach(([h, d], i) => {
  T(s, h, { x: 0.95, y: 1.95 + i * 1.5, w: 4.0, h: 0.3, fontSize: 13, bold: true, color: i === 1 ? AMBER : TEAL, charSpacing: 1 });
  T(s, d, { x: 0.95, y: 2.3 + i * 1.5, w: 4.0, h: 1.05, fontSize: 15 });
});
[["Mô hình hóa thực tế", "28 điểm thật · OSRM · DEM"], ["≥ 2 thuật toán, mã giả, lý do", "G1 Greedy · G2 Return-Aware"], ["Độ phức tạp + dự đoán", "Cả hai Θ(n²); H1–H5"],
 ["Chương trình", "Kho Git, 1 lệnh run_all.py"], ["Thực nghiệm + Wilcoxon", "Tour 4 điểm · 120 cặp · 17.550 bộ"]].forEach(([a, b], i) => {
  const y = 1.7 + i * 1.0;
  card(s, 5.45, y, 7.28, 0.86, "@req" + i);
  badge(s, 5.65, y + 0.13, 0.6, i + 1, i % 2 === 1, "@reqb" + i, 18);
  T(s, a, { x: 6.45, y: y + 0.1, w: 3.0, h: 0.66, fontFace: SERIF, fontSize: 16, bold: true, color: NAVY, valign: "middle" });
  T(s, b, { x: 9.5, y: y + 0.1, w: 3.1, h: 0.66, fontSize: 14, color: TEAL, valign: "middle" });
});
s.addNotes("[1:00] Bài toán: mỗi ngày nhà xe nhận danh sách điểm khách muốn đi, cần quyết định thứ tự. Đà Lạt nhiều đèo dốc nên chi phí đo bằng điện năng theo địa hình. Bên phải là năm yêu cầu của học phần và nơi đồ án đáp ứng.");

// ============ 3. DỮ LIỆU ============
s = content("PHẦN 1  ·  BÀI TOÁN & MÔ HÌNH HÓA", "Dữ liệu thật: 28 điểm, đường bộ OSRM, độ cao DEM");
img(s, "ban_do.png", 0.68, 1.68, 5.3, 4.77, "@map");
table(s, ["Dữ liệu", "Nguồn", "Kích thước"], [["Tọa độ 28 điểm", "OpenStreetMap / Nominatim", "28"], ["km, phút đường ô tô (có hướng)", "OSRM", "28 × 28"],
  ["Mét leo / xuống dọc đường", "Copernicus DEM 90 m (Open-Meteo), mẫu mỗi 200 m", "378 cặp"], ["Hình dạng tuyến", "OSRM route", "91 chặng"]],
  { x: 6.3, y: 1.7, w: 6.43, colW: [2.3, 2.83, 1.3], fontSize: 13, rowH: 0.42 });
mint(s, 6.3, 4.1, 6.43, 2.35, "@note3");
T(s, [B("Ví dụ bất đối xứng: ", TEAL), R("GA → thác Prenn 13,7 km, leo 87 m; chiều về 12,3 km nhưng phải leo 456 m.", { breakLine: true }), R(" ", { breakLine: true }),
  B("Đường đèo lên xuống: ", TEAL), R(`trung bình mỗi km đường bộ phải leo thêm ~${vn(SC.beta, 0)} m ngoài chênh cao hai đầu.`)], { x: 6.55, y: 4.3, w: 6.0, h: 2.0, fontSize: 15, color: INK, valign: "middle" });
T(s, "Truy xuất 23/12/2026, lưu sẵn trong data/ nên chạy lại không cần mạng.", { x: 6.3, y: 6.6, w: 6.43, h: 0.3, fontSize: 10, color: MUTE, italic: true });
s.addNotes("[0:45] Dữ liệu đều là số đo thật: tọa độ từ OpenStreetMap, ma trận quãng đường và thời gian đường ô tô từ OSRM, độ cao lấy mẫu mỗi 200 mét dọc tuyến trên mô hình số độ cao Copernicus. Ma trận có hướng: đi xuống thác Prenn chỉ leo 87 mét, nhưng về phải leo 456 mét.");

// ============ 4. MÔ HÌNH ĐIỆN NĂNG ============
s = content("PHẦN 1  ·  BÀI TOÁN & MÔ HÌNH HÓA", "Chi phí: điện năng theo địa hình, chỉ hai hệ số");
card(s, 0.6, 1.7, 6.0, 2.1, "@phy");
T(s, "E(i, j) = 0,14·km + 0,0083·mét leo", { x: 0.8, y: 1.95, w: 5.6, h: 0.6, fontFace: SERIF, fontSize: 24, bold: true, color: NAVY, align: "center" });
T(s, "100 m leo ≈ 0,83 kWh ≈ 6 km đường bằng", { x: 0.8, y: 2.6, w: 5.6, h: 0.45, fontSize: 18, bold: true, color: TEAL, align: "center" });
T(s, "Xe điện 14 chỗ ~2,6 t có tải · hiệu suất kéo 0,85 · không tính thu hồi khi xuống dốc", { x: 0.8, y: 3.15, w: 5.6, h: 0.5, fontSize: 12, color: MUTE, align: "center" });
img(s, "do_cao.png", 6.95, 1.78, 5.7, 2.28, "@elev");
[["1", false, "Tìm hoán vị π của n điểm", "C(π) = E(GA,π₁) + Σ E(πₖ,πₖ₊₁) + E(πₙ,GA)  →  min"], ["2", true, "TSP có hướng – NP-khó", "n! thứ tự; tour 4 điểm có 24 thứ tự – vét cạn được để làm thước đo; n = 12 đã là 479 triệu"]].forEach(([n, a, h, d], i) => {
  const y = 4.35 + i * 1.2;
  card(s, 0.6, y, 12.13, 1.0, "@pb" + i);
  badge(s, 0.85, y + 0.2, 0.6, n, a, "@pbb" + i, 18);
  T(s, h, { x: 1.7, y: y + 0.12, w: 3.8, h: 0.76, fontFace: SERIF, fontSize: 18, bold: true, color: NAVY, valign: "middle" });
  T(s, d, { x: 5.6, y: y + 0.12, w: 7.0, h: 0.76, fontSize: 15, color: INK, valign: "middle" });
});
s.addNotes("[0:45] Để đơn giản, chi phí chặng chỉ dùng hai hệ số: 0,14 kWh mỗi km và 0,0083 kWh mỗi mét leo; dễ nhớ là 100 mét leo tương đương 6 km đường bằng. Bài toán là tìm thứ tự đi qua n điểm và về Ga sao cho tổng điện năng nhỏ nhất: TSP có hướng, NP-khó.");

// ============ 5. G1 ============
s = content("PHẦN 2  ·  THUẬT TOÁN & MÃ GIẢ", "G1 – Greedy Algorithm (láng giềng gần nhất)");
code(s, 0.6, 1.7, 7.0, 3.6, "Mã giả G1", ["G1(V, km):", "  tour ← [GA]; cur ← GA; left ← V", "  while left ≠ ∅:", { t: "    j* ← argmin_{j∈left} km(cur, j)", hl: "amber" }, "    tour.append(j*); left ← left∖{j*}", "    cur ← j*", "  tour.append(GA)      # quay về Ga", "  return tour"], 15);
card(s, 7.9, 1.7, 4.83, 3.6, "@why");
T(s, [B("Vì sao chọn?", NAVY), R("", { breakLine: true }), R("Heuristic kinh điển, tự nhiên nhất: “đi tới chỗ gần nhất chưa đến” – đúng cách một tài xế làm khi không có công cụ.", { breakLine: true }), R(" ", { breakLine: true }),
  B("Điểm yếu: cận thị", RED), R(" – bỏ lại điểm xa, cuối cùng phải đi chặng rất dài về Ga.")], { x: 8.15, y: 1.95, w: 4.35, h: 3.2, fontSize: 15 });
mint(s, 0.6, 5.55, 12.13, 1.2, "@g1c");
T(s, [B("Độ phức tạp: ", TEAL), R("n bước, bước k quét n − k + 1 điểm  ⇒  T(n) = n(n+1)/2 = "), B("O(n²)", NAVY), R("; bộ nhớ phụ O(n).")], { x: 0.85, y: 5.7, w: 11.6, h: 0.9, fontSize: 17, valign: "middle" });
s.addNotes("[0:45] G1 là láng giềng gần nhất: mỗi bước đi tới điểm chưa thăm gần nhất theo km. Đây là mốc so sánh tự nhiên. Điểm yếu đã biết là cận thị: các điểm xa bị bỏ lại tới cuối, rồi phải chạy một chặng dài về Ga. Độ phức tạp O(n bình phương).");

// ============ 6. G2 ============
s = content("PHẦN 2  ·  THUẬT TOÁN & MÃ GIẢ", "G2 – Return-Aware Greedy: nhìn trước đường về Ga");
card(s, 0.6, 1.7, 12.13, 1.05, "@g2f");
T(s, "điểm(j) = km(cur, j)  −  λ · km(j, GA)", { x: 0.8, y: 1.8, w: 11.7, h: 0.85, fontFace: SERIF, fontSize: 28, bold: true, color: NAVY, align: "center", valign: "middle" });
code(s, 0.6, 3.0, 6.6, 3.75, "Mã giả G2", ["G2(V, km, λ):", "  back[j] ← km(j, GA)     # O(n), 1 lần", "  tour ← [GA]; cur ← GA; left ← V", "  while left ≠ ∅:", { t: "    j* ← argmin km(cur,j) − λ·back[j]", hl: "amber" }, "    tour.append(j*); left ← left∖{j*}", "    cur ← j*", "  tour.append(GA); return tour"], 14);
[["Gần", "Thành phần km(cur, j) giữ lộ trình không nhảy xa."], ["Xa Ga trước", "−λ·km(j, GA) thưởng điểm xa Ga: ghé luôn khi đang ở gần; điểm gần Ga để dành cuối."], [`λ = 0 ⇒ G1`, `λ quá lớn ⇒ nhảy giữa các điểm xa. λ* = ${vn(LAM)} chọn bằng thực nghiệm.`]].forEach(([h, d], i) => {
  const y = 3.0 + i * 1.27;
  card(s, 7.45, y, 5.28, 1.12, "@g2r" + i);
  T(s, h, { x: 7.7, y: y + 0.12, w: 4.8, h: 0.32, fontSize: 15, bold: true, color: i === 1 ? AMBER : TEAL });
  T(s, d, { x: 7.7, y: y + 0.45, w: 4.8, h: 0.6, fontSize: 13.5 });
});
s.addNotes("[0:50] G2 do nhóm đề xuất: điểm số bằng khoảng cách tới điểm j trừ lambda lần khoảng cách từ j về Ga. Điểm xa Ga được ưu tiên khi đang ở gần nó, nên lộ trình đi ra xa trước rồi quay dần về. Lambda bằng 0 thì G2 chính là G1. Vẫn O(n bình phương).");

// ============ 7. VÍ DỤ ============
s = content("PHẦN 2  ·  VÍ DỤ CHẠY TAY", "Ví dụ 4 điểm: Chợ, Dinh III, Trúc Lâm, ga cáp treo");
img(s, "vi_du.png", 0.68, 1.68, 7.4, 3.5, "@vd");
table(s, ["Bước", "G1: km(cur, j)", "G2: km − 0,9·km(j, GA)"], [["Tại GA", "CHO 2,50 → CHO", "CT −0,31 → CT"], ["2", "D3 2,79 → D3", "TVTL −1,69 → TVTL"], ["3", "CT 4,48 → CT", "D3 1,05 → D3"], ["4", "TVTL 4,74 → TVTL", "CHO 0,23 → CHO"]],
  { x: 8.4, y: 1.7, w: 4.33, colW: [0.9, 1.6, 1.83], fontSize: 12.5, rowH: 0.42 });
mint(s, 8.4, 3.95, 4.33, 1.25, "@vdk");
T(s, [B("G2 tiết kiệm 23,8% điện", TEAL), R(" (6,44 → 4,91 kWh) và trùng lời giải tối ưu (vét cạn 24 thứ tự).")], { x: 8.6, y: 4.05, w: 3.95, h: 1.05, fontSize: 14, valign: "middle" });
card(s, 0.6, 5.5, 12.13, 1.25, "@vdx");
T(s, [B("G1 ", RED), R("ghé gần trước nên kết thúc ở Trúc Lâm – xa và thấp nhất – rồi leo 7,15 km đèo Prenn về Ga. "), B("G2 ", TEAL), R("thấy Trúc Lâm “xa Ga” nên đi luôn từ ga cáp treo, rồi về qua Dinh III và chợ.")], { x: 0.85, y: 5.62, w: 11.6, h: 1.0, fontSize: 15, valign: "middle" });
s.addNotes("[0:50] Ví dụ bốn điểm. G1 đi chợ, Dinh III, ga cáp treo, rồi Thiền viện Trúc Lâm và phải leo đèo Prenn dài về Ga: 6,44 kWh. G2 tại Ga đã thấy ga cáp treo có điểm số âm vì gần mà lại thuận đường ra Trúc Lâm, đi Trúc Lâm trước, rồi về qua Dinh III và chợ: 4,91 kWh, đúng bằng lời giải tối ưu.");

// ============ 8. ĐỘ PHỨC TẠP ============
s = content("PHẦN 3  ·  PHÂN TÍCH & DỰ ĐOÁN", "Độ phức tạp thời gian và bộ nhớ");
table(s, ["Thuật toán", "Thời gian", "Bộ nhớ phụ", "Với tour 4 điểm"], [["G1 Greedy", "Θ(n²)", "O(n)", "10 phép so sánh khoảng cách"], ["G2 Return-Aware", "O(n) + O(n²) = Θ(n²)", "O(n)", "thêm 4 km về Ga, 10 phép trừ"], ["Vét cạn (chỉ để đo)", "Θ(n·n!)", "O(n)", "24 thứ tự × 5 phép cộng"]],
  { x: 0.6, y: 1.75, w: 12.13, colW: [2.9, 3.0, 1.8, 4.43], fontSize: 15, rowH: 0.55 }, { 1: TEAL });
[["Tính hợp lệ", "Mỗi vòng lấy đúng 1 điểm khỏi left ⇒ mọi điểm có mặt đúng một lần, đầu cuối là GA (is_valid_tour kiểm tra lại: 0 vi phạm)."], ["Không bảo đảm tối ưu", "Ví dụ 4 điểm: G1 6,44 kWh so với tối ưu 4,91 kWh. Vét cạn chỉ là thước đo, không phải thuật toán thứ ba."]].forEach(([h, d], i) => {
  const x = 0.6 + i * 6.2;
  card(s, x, 4.2, 5.93, 2.5, "@an" + i);
  badge(s, x + 0.25, 4.45, 0.6, i + 1, i === 1, "@anb" + i, 18);
  T(s, h, { x: x + 1.05, y: 4.45, w: 4.6, h: 0.6, fontFace: SERIF, fontSize: 18, bold: true, color: NAVY, valign: "middle" });
  T(s, d, { x: x + 0.3, y: 5.2, w: 5.4, h: 1.4, fontSize: 14.5 });
});
s.addNotes("[0:45] Hai thuật toán cùng Theta n bình phương, bộ nhớ phụ O(n); G2 chỉ thêm một mảng khoảng cách về Ga. Với tour 4 điểm, lời giải tối ưu tìm được bằng vét cạn 24 thứ tự – chỉ dùng để đo hai thuật toán cách tối ưu bao xa. Cả hai tham lam luôn cho lộ trình hợp lệ nhưng không bảo đảm tối ưu.");

// ============ 9. DỰ ĐOÁN ============
s = content("PHẦN 3  ·  DỰ ĐOÁN TRƯỚC THỰC NGHIỆM", "Năm giả thuyết nêu trước khi chạy thực nghiệm");
table(s, ["#", "Dự đoán", "Lý do", "Điều kiện"], [["H1", "G2 ít điện năng, ít km hơn G1", "Tránh chặng về dài", "Điểm phân tán quanh Ga"], ["H2", "G2 tốt hơn rõ khi chặng về của G1 dài; chặng về ngắn thì thường hòa", "Đúng điểm yếu cận thị", "Tương quan dương"],
  ["H3", "Cùng O(n²); G2 chậm hơn 1,5–2 lần", "Thêm phép trừ, tra back[j]", "Hệ số góc log–log ≈ 2"], ["H4", "G2 gần tối ưu hơn G1", "Khắc phục cận thị", "So với vét cạn"], ["H5", "Bỏ qua độ leo ⇒ ước tính điện thấp hơn nhiều", "100 m leo ≈ 6 km", "Có điểm khác độ cao Ga"]],
  { x: 0.6, y: 1.75, w: 12.13, colW: [0.7, 4.6, 3.5, 3.33], fontSize: 14.5, rowH: 0.62 }, { 0: AMBER });
s.addNotes("[0:45] Đây là năm dự đoán nhóm nêu trước khi chạy, kèm điều kiện để dự đoán đúng. Đặc biệt H2 trả lời câu hỏi khi nào G2 tốt hơn: khi G1 kết thúc ở điểm xa Ga. Cuối phần thực nghiệm sẽ đối chiếu lại từng giả thuyết.");

// ============ 10. CHƯƠNG TRÌNH ============
s = content("PHẦN 3  ·  MÔ TẢ CHƯƠNG TRÌNH", "Kho Git tsp-dalat – tái tạo bằng một lệnh");
code(s, 0.6, 1.7, 6.6, 5.05, "Cấu trúc", ["tsp-dalat/", "├ run_all.py   kiểm thử → TN → hình", "├ demo.py      demo vài giây", "├ data/        dữ liệu thật đã lưu", { t: "├ src/algorithms.py  G1, G2", hl: "amber" }, "├ src/model.py       điện năng", "├ src/experiments.py thống kê", "├ src/plots.py       hình", "├ map/         bản đồ tương tác", "├ tests/       6 kiểm thử", "└ results/, figures/"], 14);
code(s, 7.5, 1.7, 5.23, 2.3, "Chạy", ["pip install -r requirements.txt", { t: "python run_all.py", hl: "amber" }, "python map/make_html.py"], 15);
card(s, 7.5, 4.25, 5.23, 2.5, "@prg");
T(s, [B("Python 3 · numpy · scipy · matplotlib", NAVY), R("", { breakLine: true }), R("• Seed cố định: km, kWh, p-value tái tạo chính xác", { breakLine: true }), R("• Kiểm thử: λ = 0 ⇒ G2 = G1; G1, G2 không bao giờ tốt hơn vét cạn", { breakLine: true }), R("• Thời gian toàn bộ ≈ 15 giây")], { x: 7.75, y: 4.45, w: 4.8, h: 2.2, fontSize: 14 });
s.addNotes("[0:30] Toàn bộ mã nguồn trong kho Git tsp-dalat. Một lệnh run_all.py chạy kiểm thử, toàn bộ thực nghiệm và vẽ hình trong khoảng 15 giây. Dữ liệu thật đã lưu sẵn nên chạy lại không cần mạng.");

// ============ 11. THIẾT KẾ TN ============
s = content("PHẦN 4  ·  THỰC NGHIỆM & KIỂM ĐỊNH", "Dữ liệu, cấu hình máy và thiết kế thực nghiệm");
table(s, ["Thành phần", "Cấu hình"], [["CPU", "Intel Xeon 2,30 GHz, 2 vCPU"], ["RAM", "7,8 GB"], ["HĐH", "Linux 6.18 x86_64"], ["Phần mềm", "Python 3.13; numpy 2.5; scipy 1.18"], ["Đo", "perf_counter, trung vị 5 × 200 lượt"]],
  { x: 0.6, y: 1.75, w: 5.6, colW: [1.6, 4.0], fontSize: 14, rowH: 0.5 });
[["Mỗi bộ = tour 4 điểm", `Ga + 4 điểm chọn ngẫu nhiên trong 27 điểm (có ${nn(AL.N)} bộ khác nhau)`], ["Tách dữ liệu", `${RS.n_tune} bộ tinh chỉnh λ ≠ ${RS.n_test} bộ kiểm định (lọc trùng)`], ["Cặp đôi + chỉ tiêu", `${RS.n_test} cặp G1–G2; điện năng (chính), km, mét leo, phút, µs`], ["Kiểm định", "Wilcoxon dấu-hạng, α = 0,05, r = Z/√N'; thước đo tối ưu: vét cạn 24 thứ tự"]].forEach(([h, d], i) => {
  const y = 1.75 + i * 1.22;
  card(s, 6.5, y, 6.23, 1.08, "@td" + i);
  badge(s, 6.7, y + 0.24, 0.6, i + 1, i % 2 === 1, "@tdb" + i, 18);
  T(s, h, { x: 7.5, y: y + 0.12, w: 5.0, h: 0.34, fontSize: 15, bold: true, color: TEAL });
  T(s, d, { x: 7.5, y: y + 0.48, w: 5.1, h: 0.55, fontSize: 13.5 });
});
s.addNotes("[0:45] Mỗi bộ dữ liệu là một tour: Ga và 4 điểm tham quan chọn ngẫu nhiên trong 27 điểm thật. Tập tinh chỉnh và tập kiểm định tách riêng để tránh rò rỉ. G1 và G2 chạy trên cùng bộ nên dùng Wilcoxon cặp đôi; chỉ có hai thuật toán nên không cần Friedman.");

// ============ 12. TINH CHỈNH ============
s = content("PHẦN 4  ·  TINH CHỈNH THAM SỐ", `Tinh chỉnh λ trên ${RS.n_tune} bộ: λ* = ${vn(LAM)}`);
img(s, "tinh_chinh.png", 0.68, 1.68, 8.3, 3.94, "@tune");
const T0 = RS.tuning["0.0"], TS = RS.tuning[String(LAM)];
mint(s, 9.3, 1.7, 3.43, 3.95, "@tunek");
T(s, [B("λ = 0 (G1)", RED), R(`: ${vn(T0[0], 2)} kWh`, { breakLine: true }), B(`λ* = ${vn(LAM)}`, TEAL), R(`: ${vn(TS[0], 2)} kWh`, { breakLine: true }), R(" ", { breakLine: true }), R(`Đường chấm: kiểm tra trên toàn bộ ${nn(AL.N)} bộ – λ tốt nhất ${vn(AL.lam_best)}, sát λ*: không quá khớp.`)], { x: 9.5, y: 1.9, w: 3.05, h: 3.6, fontSize: 15, valign: "middle" });
T(s, "Lưới λ ∈ {0; 0,2; 0,4; 0,5; …; 1,5}; chọn λ* cực tiểu điện năng trung bình. λ nhỏ chưa đủ kéo ra điểm xa; λ lớn làm G2 nhảy giữa các điểm xa Ga.", { x: 0.6, y: 5.95, w: 12.13, h: 0.7, fontSize: 15, color: INK });
s.addNotes("[0:40] Tinh chỉnh lambda trên tập riêng. Đường cong dạng chữ U: lambda nhỏ chưa đủ, lambda lớn quá thì nhảy qua lại. Chọn lambda sao bằng 0,9. Đường chấm là kiểm tra trên toàn bộ 17.550 bộ: lambda tốt nhất là 1, rất sát 0,9.");

// ============ 13. KẾT QUẢ CHÍNH ============
s = content("PHẦN 4  ·  KẾT QUẢ CHÍNH", `G2 giảm ${gain(ALL.kwh_g1, ALL.kwh_g2)}% điện năng, ${gain(ALL.km_g1, ALL.km_g2)}% quãng đường`);
table(s, ["Trung bình mỗi tour", "G1", "G2", "Δ"], [["Điện năng (kWh)", vn(ALL.kwh_g1, 2), vn(ALL.kwh_g2, 2), "−" + gain(ALL.kwh_g1, ALL.kwh_g2) + "%"], ["Quãng đường (km)", vn(ALL.km_g1, 1), vn(ALL.km_g2, 1), "−" + gain(ALL.km_g1, ALL.km_g2) + "%"],
  ["Mét leo (m)", vn(ALL.leo_g1, 0), vn(ALL.leo_g2, 0), "−" + gain(ALL.leo_g1, ALL.leo_g2) + "%"], ["Chặng về Ga (km)", vn(WH.ve_g1, 2), vn(WH.ve_g2, 2), "−" + gain(WH.ve_g1, WH.ve_g2) + "%"], ["Thời gian tính (µs)", vn(ALL.us_g1, 2), vn(ALL.us_g2, 2), "×" + vn(ALL.us_g2 / ALL.us_g1, 1)]],
  { x: 0.6, y: 1.75, w: 6.4, colW: [2.6, 1.2, 1.2, 1.4], fontSize: 14, rowH: 0.5 }, { 3: TEAL });
img(s, "ket_qua.png", 7.3, 1.75, 5.35, 1.95, "@box");
mint(s, 0.6, 4.95, 12.13, 1.8, "@resk");
T(s, [B("Nguồn tiết kiệm: ", TEAL), R(`chặng về Ga của G2 ngắn hơn G1 ${vn(WH.ve_g1 - WH.ve_g2, 1)} km – đúng điểm yếu cận thị.`, { breakLine: true }),
  B("Tour 4 điểm nhiều bộ hòa: ", AMBER), R(`G2 tốt hơn ${WE.thang}, hòa ${WE.hoa}, kém ${WE.thua} bộ; cả hai chỉ 1–2 µs.`)], { x: 0.85, y: 5.1, w: 11.6, h: 1.5, fontSize: 16, valign: "middle" });
s.addNotes(`[0:45] Trên ${RS.n_test} tour 4 điểm, G2 giảm trung bình ${gain(ALL.kwh_g1, ALL.kwh_g2)} phần trăm điện năng và ${gain(ALL.km_g1, ALL.km_g2)} phần trăm quãng đường. Mức tiết kiệm đến từ chặng cuối về Ga ngắn hơn. Với chỉ 4 điểm, hơn một phần ba số bộ hai thuật toán cho cùng thứ tự.`);

// ============ 14. WILCOXON ============
s = content("PHẦN 4  ·  KIỂM ĐỊNH", "Wilcoxon cặp đôi (α = 0,05): bác bỏ H0");
table(s, ["Chỉ tiêu", "G2 tốt / hòa / kém", "N'", "p (hai phía)", "p (một phía)", "r", "Kết luận"],
  RS.wilcoxon.map((d) => [d.metric.split(" (")[0], `${d.thang} / ${d.hoa} / ${d.thua}`, String(d.n_khac0), sci(d.p_2phia), sci(d.p_1phia), vn(d.r, 2), d.metric.includes("µs") ? "G1 nhanh hơn" : "Bác H0"]),
  { x: 0.6, y: 1.75, w: 12.13, colW: [2.7, 2.2, 0.8, 1.7, 1.7, 0.9, 2.13], fontSize: 14, rowH: 0.52 }, { 6: TEAL });
T(s, `Điện năng: loại ${WE.hoa} cặp hòa, còn N' = ${WE.n_khac0} cặp; p = ${sci(WE.p_2phia)} < 0,05, r ≈ ${vn(WE.r, 2)} – hiệu ứng lớn. Với thời gian tính, có ý nghĩa theo chiều ngược lại.`, { x: 0.6, y: 5.6, w: 12.13, h: 0.9, fontSize: 15 });
s.addNotes(`[0:45] Kiểm định Wilcoxon dấu-hạng cặp đôi ở mức 0,05. Với điện năng, loại ${WE.hoa} cặp hòa, còn ${WE.n_khac0} cặp; p rất nhỏ nên bác bỏ giả thuyết không, cỡ hiệu ứng khoảng ${vn(WE.r, 2)} là mức lớn. Quãng đường, mét leo, thời gian chạy xe cũng có ý nghĩa. Về thời gian tính thì G1 nhanh hơn.`);

// ============ 15. KHI NÀO + 17.550 ============
s = content("PHẦN 4  ·  KHI NÀO G2 TỐT HƠN?", "G2 thắng khi G1 phải đi chặng về Ga dài");
table(s, ["Chặng về của G1", "Số bộ", "G2 tiết kiệm", "Tốt / hòa / kém"], WH.groups.map((x) => [x.nhom.replace("chặng về ", ""), String(x.so_bo), vn(x.tiet_kiem, 1) + "%", `${x.g2_tot} / ${x.hoa} / ${x.g2_kem}`]),
  { x: 0.6, y: 1.75, w: 6.6, colW: [2.0, 1.1, 1.6, 1.9], fontSize: 14.5, rowH: 0.55 }, { 2: TEAL });
T(s, `Spearman ρ = ${vn(WH.rho, 2)}, p = ${sci(WH.p)}: chặng về của G1 càng dài, G2 càng tiết kiệm.`, { x: 0.6, y: 4.1, w: 6.6, h: 0.7, fontSize: 14, color: INK });
mint(s, 0.6, 5.0, 6.6, 1.75, "@whk");
T(s, [B("Gợi ý vận hành: ", TEAL), R("chạy cả hai (vài µs) rồi lấy lộ trình ít điện hơn – không bao giờ kém G1.")], { x: 0.85, y: 5.1, w: 6.1, h: 1.55, fontSize: 15, valign: "middle" });
card(s, 7.5, 1.75, 5.23, 5.0, "@all");
T(s, [B(`Kiểm tra toàn bộ ${nn(AL.N)} bộ 4 điểm`, NAVY), R("", { breakLine: true }), R(" ", { breakLine: true }), R(`G2 (λ* = ${vn(LAM)}) tốt hơn `, {}), B(`${nn(LS.better)} bộ (${vn(LS.better / AL.N * 100, 0)}%)`, TEAL), R("", { breakLine: true }),
  R(`hòa ${nn(LS.tie)} bộ (${vn(LS.tie / AL.N * 100, 0)}%)`, { breakLine: true }), R(`kém ${nn(LS.worse)} bộ (${vn(LS.worse / AL.N * 100, 0)}%)`, { breakLine: true }), R(" ", { breakLine: true }),
  R("Điện năng trung bình: ", {}), B(`−${vn((1 - LS.kwh / AL.kwh_g1) * 100, 1)}%`, TEAL), R(` (so với −${gain(ALL.kwh_g1, ALL.kwh_g2)}% trên ${RS.n_test} bộ)`)], { x: 7.8, y: 2.0, w: 4.7, h: 4.5, fontSize: 16 });
s.addNotes(`[0:45] Câu hỏi khi nào G2 tốt hơn: chia bộ theo độ dài chặng về Ga của G1. Khi chặng về từ 8 km, G2 tiết kiệm ${vn(WH.groups[WH.groups.length - 1].tiet_kiem, 1)} phần trăm; chặng về ngắn thì phần lớn hòa. Kiểm tra trên toàn bộ ${nn(AL.N)} bộ cho kết luận giống hệt, nên kết quả không phụ thuộc mẫu đã rút.`);

// ============ 16. THỜI GIAN ============
s = content("PHẦN 4  ·  THỜI GIAN TÍNH", "Thời gian: cả hai bậc hai, G2 chậm hơn một hằng số");
img(s, "thoi_gian.png", 0.68, 1.68, 8.6, 3.13, "@time");
mint(s, 9.6, 1.7, 3.13, 3.1, "@timek");
T(s, [B("Hệ số góc log–log", TEAL), R("", { breakLine: true }), R(`G1 ≈ ${vn(SC.slope_g1, 2)} · G2 ≈ ${vn(SC.slope_g2, 2)}`, { breakLine: true }), R("≈ 2 ⇒ khớp O(n²)", { breakLine: true }), R(" ", { breakLine: true }), B("n = 4", AMBER), R(`: ${vn(ALL.us_g1, 1)} µs và ${vn(ALL.us_g2, 1)} µs`)], { x: 9.8, y: 1.85, w: 2.8, h: 2.85, fontSize: 14.5, valign: "middle" });
table(s, ["n", ...SC.rows.map((r) => r.n.toLocaleString("vi-VN"))], [["ms G1", ...SC.rows.map((r) => vn(r.ms_g1, 1))], ["ms G2", ...SC.rows.map((r) => vn(r.ms_g2, 1))]], { x: 0.6, y: 5.15, w: 12.13, colW: [1.63, 2.1, 2.1, 2.1, 2.1, 2.1], fontSize: 14, rowH: 0.45 });
s.addNotes("[0:35] Với tour 4 điểm, cả hai chỉ mất 1–2 micro-giây. Để kiểm chứng độ phức tạp, nhóm đo thêm trên bộ tổng hợp tới 1.600 điểm: hệ số góc log–log gần 2, đúng O(n bình phương); G2 chậm hơn khoảng 2 lần – hằng số chứ không phải bậc.");

// ============ 17. TỐI ƯU + ĐỊA HÌNH ============
s = content("PHẦN 4  ·  SO VỚI TỐI ƯU", "So với tối ưu, và vai trò của địa hình");
img(s, "sai_lech.png", 0.68, 1.68, 6.2, 2.79, "@gap");
mint(s, 0.6, 4.75, 6.36, 2.0, "@gapk");
T(s, [B(`Trên ${OP.N} bộ kiểm định (tối ưu = vét cạn 24 thứ tự)`, TEAL), R("", { breakLine: true }), R(`G1 vượt tối ưu ${vn(OP.gap_g1)}% (tối đa ${vn(OP.max_g1)}%)`, { breakLine: true }), R(`G2 chỉ ${vn(OP.gap_g2)}% (tối đa ${vn(OP.max_g2)}%)`)], { x: 0.85, y: 4.9, w: 5.9, h: 1.7, fontSize: 16, valign: "middle" });
[["Bỏ qua độ leo khi ƯỚC TÍNH", `điện năng thấp hơn thực tế ${vn(FL.under)}% – gần nửa điện năng là để leo dốc.`], ["Nhưng khi chọn THỨ TỰ", `lộ trình ngắn nhất theo km chỉ tốn điện hơn tối ưu theo kWh ${vn(FL.excess, 2)}%: lộ trình khép kín, xuống bao nhiêu phải leo lại bấy nhiêu.`]].forEach(([h, d], i) => {
  const y = 1.7 + i * 2.55;
  card(s, 7.2, y, 5.53, 2.35, "@fl" + i);
  badge(s, 7.45, y + 0.25, 0.6, i + 1, i === 1, "@flb" + i, 18);
  T(s, h, { x: 8.25, y: y + 0.25, w: 4.3, h: 0.6, fontFace: SERIF, fontSize: 17, bold: true, color: NAVY, valign: "middle" });
  T(s, d, { x: 7.5, y: y + 0.95, w: 5.0, h: 1.3, fontSize: 14.5 });
});
s.addNotes(`[0:40] So với lời giải tối ưu tìm bằng vét cạn, G2 chỉ vượt ${vn(OP.gap_g2)} phần trăm, G1 vượt ${vn(OP.gap_g1)} phần trăm. Về địa hình có hai điều: bỏ qua độ leo thì ước tính điện thấp gần một nửa, nhưng thứ tự tối ưu theo km gần như trùng thứ tự tối ưu theo điện năng.`);

// ============ 19. ĐỐI CHIẾU ============
s = content("PHẦN 4  ·  ĐỐI CHIẾU DỰ ĐOÁN", "Cả năm dự đoán đều được xác nhận");
table(s, ["#", "Dự đoán", "Kết quả", "Đánh giá"], [["H1", "G2 ít điện, ít km hơn", `−${gain(ALL.kwh_g1, ALL.kwh_g2)}% kWh, −${gain(ALL.km_g1, ALL.km_g2)}% km; p = ${sci(WE.p_2phia)}`, "Đúng"],
  ["H2", "Tốt hơn rõ khi chặng về của G1 dài", `≥ 8 km: −${vn(WH.groups[WH.groups.length - 1].tiet_kiem, 1)}%; < 8 km: < 1%; ρ = ${vn(WH.rho, 2)}`, "Đúng"],
  ["H3", "O(n²); G2 chậm hơn 1,5–2 lần", `Hệ số góc ${vn(SC.slope_g1, 2)} / ${vn(SC.slope_g2, 2)}; G2/G1 ≈ ${vn(ALL.us_g2 / ALL.us_g1, 1)}`, "Đúng"],
  ["H4", "G2 gần tối ưu hơn", `${vn(OP.gap_g1)}% → ${vn(OP.gap_g2)}%`, "Đúng"], ["H5", "Bỏ qua độ leo ước tính thấp", `Thấp hơn ${vn(FL.under)}%`, "Đúng"]],
  { x: 0.6, y: 1.75, w: 12.13, colW: [0.7, 3.8, 5.8, 1.83], fontSize: 15, rowH: 0.62 }, { 3: TEAL });
s.addNotes("[0:30] Đối chiếu năm dự đoán ban đầu: cả năm đều đúng. Kèm theo một quan sát: với tour 4 điểm, tỉ lệ hòa khá cao nên mức tiết kiệm trung bình nhỏ hơn mức tiết kiệm trên các bộ thực sự khác nhau.");

// ============ 20. DEMO ============
s = content("PHẦN 4  ·  DEMO TẠI CHỖ", "Demo: bản đồ tương tác và demo.py");
card(s, 0.6, 1.7, 6.0, 5.05, "@demo1");
T(s, [B("Bản đồ tương tác", NAVY), R("", { breakLine: true }), R("map/lo_trinh_tham_quan_da_lat.html – mở bằng trình duyệt, không cần mạng", { breakLine: true }), R(" ", { breakLine: true }),
  R("• Chọn 4 điểm hoặc bộ mẫu", { breakLine: true }), R("• Kéo λ, chạy từng bước G1 / G2", { breakLine: true }), R("• Xem bảng điểm số mỗi bước", { breakLine: true }), R("• So điện năng với lời giải tối ưu")], { x: 0.85, y: 1.95, w: 5.5, h: 4.6, fontSize: 16 });
code(s, 6.9, 1.7, 5.83, 5.05, "Dòng lệnh", ["python demo.py", { t: "  # vết chạy ví dụ 4 điểm", hl: "muted" }, "python demo.py 7", { t: "  # bộ 4 điểm seed 7: G1, G2, tối ưu", hl: "muted" }, "", "python run_all.py --quick", { t: "  # toàn bộ thực nghiệm rút gọn", hl: "muted" }], 15);
s.addNotes("[1:30] Phần demo: mở bản đồ tương tác, chọn ví dụ 4 điểm, chạy từng bước G1 rồi G2 để thấy G2 chọn ga cáp treo và Trúc Lâm trước. Sau đó chạy demo.py trên dòng lệnh với một bộ ngẫu nhiên.");

// ============ 21. KẾT LUẬN ============
s = pres.addSlide({ masterName: "DARK" });
s.addShape(pres.shapes.OVAL, { x: 9.2, y: -1.6, w: 6.2, h: 6.2, fill: { color: TEAL }, line: { color: TEAL }, objectName: "!!orb" });
s.addShape(pres.shapes.OVAL, { x: 10.3, y: 4.6, w: 2.6, h: 2.6, fill: { type: "none" }, line: { color: AMBER, width: 2.5 }, objectName: "!!ring" });
s.addShape(pres.shapes.OVAL, { x: 8.7, y: 6.2, w: 0.4, h: 0.4, fill: { color: AMBER }, line: { color: AMBER }, objectName: "!!dot" });
T(s, "PHẦN 5  ·  KẾT LUẬN", { x: 0.75, y: 0.8, w: 8, h: 0.4, fontSize: 14, bold: true, color: AMBER, charSpacing: 2, objectName: "!!kicker" });
T(s, "Nhìn trước đường về: một thay đổi nhỏ, tiết kiệm điện có ý nghĩa thống kê", { x: 0.75, y: 1.3, w: 8.6, h: 1.6, fontFace: SERIF, fontSize: 32, bold: true, color: WHITE, objectName: "!!title" });
T(s, [R(`• G2 giảm ${gain(ALL.kwh_g1, ALL.kwh_g2)}% điện năng, ${gain(ALL.km_g1, ALL.km_g2)}% km; p = ${sci(WE.p_2phia)}, r ≈ ${vn(WE.r, 2)}`, { breakLine: true }), R(`• Sai lệch so với tối ưu ${vn(OP.gap_g1)}% → ${vn(OP.gap_g2)}%; vẫn O(n²)`, { breakLine: true }), R(`• Thắng rõ khi G1 kết thúc ở điểm xa Ga; xác nhận trên ${nn(AL.N)} bộ`, { breakLine: true }),
  R(`• Địa hình chiếm ~${vn(FL.under, 0)}% điện năng nhưng ít đổi thứ tự tối ưu`, { breakLine: true }), R(" ", { breakLine: true }), R("Hướng phát triển: cửa sổ thời gian, giới hạn pin, cải tiến 2-opt, nhiều xe (VRP)", { color: SOFT })], { x: 0.75, y: 3.1, w: 8.4, h: 3.6, fontSize: 17, color: WHITE });
s.addNotes("[0:40] Kết luận: chỉ thêm một tham số nhìn trước đường về, trên tour 4 điểm G2 tiết kiệm điện năng so với láng giềng gần nhất một cách có ý nghĩa thống kê, nhất là khi G1 kết thúc ở điểm xa Ga, giữ nguyên độ phức tạp O(n bình phương). Hướng phát triển: cửa sổ thời gian, giới hạn pin, tìm kiếm cục bộ 2-opt và nhiều xe. Em xin cảm ơn thầy cô.");

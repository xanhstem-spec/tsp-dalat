// Nội dung slide bảo vệ (15 phút, 17 slide) – dùng chung khung mẫu "Báo cáo tập huấn Toán" (slide_head.js). Chạy: node report/build_slides.js
const fs = require("fs"), path = require("path");
const RS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "results", "results.json"), "utf8"));
const vn = (x, d = 1) => Number(x).toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
const nn = (x) => Number(x).toLocaleString("vi-VN");
const sci = (p) => { const e = Math.floor(Math.log10(p)); return vn(p / 10 ** e, 1) + "·10" + String(e).replace("-", "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]); };
const ALL = RS.main, AL = RS.all, WH = RS.when, PR = RS.practical, SE = RS.sens, SC = RS.scaling, FL = RS.flat, CS = RS.case, NT = RS.n_test;
const WX = (m) => RS.wilcoxon.find((d) => d.metric.startsWith(m)), WE = WX("điện");
const gain = (a, b) => vn((1 - b / a) * 100);
const CODES = fs.readFileSync(path.join(__dirname, "..", "data", "places.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(",")[1]);
const tour = (t) => t.map((i) => CODES[i]).join(" → ");
const P1 = "PHẦN 1  ·  BÀI TOÁN & MÔ HÌNH HÓA", P2 = "PHẦN 2  ·  THUẬT TOÁN & MÃ GIẢ", P3 = "PHẦN 3  ·  PHÂN TÍCH & DỰ ĐOÁN", P4 = "PHẦN 4  ·  THỰC NGHIỆM & KIỂM ĐỊNH";

// ============ 1. BÌA ============
let s = pres.addSlide({ masterName: "DARK" });
s.addShape(pres.shapes.OVAL, { x: 7.9, y: -1.2, w: 7.0, h: 7.0, fill: { color: TEAL }, line: { color: TEAL }, objectName: "!!orb" });
s.addShape(pres.shapes.OVAL, { x: 9.7, y: 4.2, w: 3.4, h: 3.4, fill: { type: "none" }, line: { color: AMBER, width: 2.5 }, objectName: "!!ring" });
s.addShape(pres.shapes.OVAL, { x: 8.0, y: 6.55, w: 0.45, h: 0.45, fill: { color: AMBER }, line: { color: AMBER }, objectName: "!!dot" });
T(s, "d(i,S)", { x: 8.6, y: 0.2, w: 5.4, h: 4.4, fontFace: SERIF, fontSize: 110, color: GLYPH, align: "center", valign: "middle", objectName: "!!glyph" });
T(s, "TIỂU LUẬN KẾT THÚC HỌC PHẦN · PHÂN TÍCH VÀ ĐÁNH GIÁ THUẬT TOÁN NÂNG CAO", { x: 0.75, y: 0.9, w: 7.0, h: 0.6, fontSize: 14, bold: true, color: AMBER, charSpacing: 1, objectName: "!!kicker" });
T(s, "Nearest Neighbor Greedy và Held–Karp DP cho lộ trình xe điện tham quan Đà Lạt", { x: 0.75, y: 1.55, w: 7.0, h: 2.5, fontFace: SERIF, fontSize: 36, bold: true, color: WHITE, valign: "middle", objectName: "!!title" });
T(s, "Bài toán người du lịch trên đường bộ thật: Ga Đà Lạt và tour 4 điểm tham quan", { x: 0.75, y: 4.1, w: 7.0, h: 0.9, fontFace: SERIF, fontSize: 18, italic: true, color: SOFT });
T(s, [R("Nhóm 5: Lương Đình Dũng · Phạm Tuấn Anh · Trần Việt Nhân", { breakLine: true }), R("GVHD: TS Nguyễn Thị Lương · CTK34CHA_U · Trường Đại học Đà Lạt", { breakLine: true, bold: false, color: SOFT }), R("Git: github.com/<tài-khoản>/tsp-dalat · python run_all.py · 27/12/2026", { bold: false, color: SOFT, fontFace: MONO, fontSize: 13 })], { x: 0.75, y: 5.2, w: 7.0, h: 1.35, fontSize: 16, bold: true, color: WHITE });
s.addNotes("[0:20] Kính chào thầy cô. Nhóm 5 trình bày tiểu luận so sánh hai thuật toán đại diện cho hai phương pháp thiết kế của Chương 2 – Nearest Neighbor Greedy, thuộc phương pháp tham lam, và Held–Karp DP, thuộc phương pháp quy hoạch động – trên bài toán lập lộ trình xe điện tham quan Đà Lạt với dữ liệu thật. Trình bày theo năm phần: bài toán, thuật toán, phân tích – dự đoán, thực nghiệm – kiểm định, kết luận.");

// ============ 2. BÀI TOÁN ============
s = content(P1, "Bài toán: đi 4 điểm theo thứ tự nào để ít tốn điện nhất?");
card(s, 0.6, 1.7, 5.6, 5.0, "@ctx");
[["BÀI TOÁN", "Xe điện du lịch xuất phát từ Ga Đà Lạt, ghé 4 điểm khách chọn rồi quay về Ga."],
 ["ĐỊA HÌNH", "Điểm thấp nhất 1.123 m (thác Prenn), cao nhất 1.619 m (đồi chè Cầu Đất); Ga 1.504 m. Leo dốc tốn điện."],
 ["MÔ HÌNH", "TSP có hướng: c(i, j) ≠ c(j, i) vì đường một chiều và lên dốc khác xuống dốc."]].forEach(([h, d], i) => {
  T(s, h, { x: 0.95, y: 1.95 + i * 1.55, w: 5.0, h: 0.32, fontSize: 15, bold: true, color: i === 1 ? AMBER : TEAL, charSpacing: 1 });
  T(s, d, { x: 0.95, y: 2.32 + i * 1.55, w: 5.0, h: 1.1, fontSize: 17 });
});
[["G1 – Nearest Neighbor Greedy", "láng giềng gần nhất · O(n²) · không chắc tối ưu"], ["G2 – Held–Karp DP", "hàm d(i, S) của bài giảng · O(n²·2ⁿ) · tối ưu"], ["Câu hỏi", "NN Greedy mất bao nhiêu điện? Khi nào? Tới cỡ n nào phải dùng NN Greedy?"]].forEach(([a, b], i) => {
  const y = 1.7 + i * 1.7;
  card(s, 6.5, y, 6.23, 1.5, "@req" + i);
  badge(s, 6.7, y + 0.42, 0.66, i + 1, i === 2, "@reqb" + i, 20);
  T(s, a, { x: 7.6, y: y + 0.15, w: 4.9, h: 0.5, fontFace: SERIF, fontSize: 19, bold: true, color: NAVY, valign: "middle" });
  T(s, b, { x: 7.6, y: y + 0.68, w: 4.95, h: 0.7, fontSize: 16, color: INK, valign: "top" });
});
s.addNotes("[0:50] Mỗi ngày nhà xe nhận danh sách 4 điểm khách muốn đi và phải quyết định thứ tự. Đà Lạt nhiều đèo dốc nên chi phí đo bằng điện năng theo địa hình, và ma trận chi phí có hướng. Nhóm so sánh hai thuật toán đại diện cho hai phương pháp của Chương 2: Nearest Neighbor Greedy và Held–Karp DP, để trả lời ba câu hỏi ở bên phải.");

// ============ 3. DỮ LIỆU + MÔ HÌNH ============
s = content(P1, "Dữ liệu thật và chi phí điện năng hai hệ số");
img(s, "ban_do.png", 0.68, 1.68, 5.0, 4.5, "@map");
table(s, ["Dữ liệu", "Nguồn"], [["Tọa độ 28 điểm", "OpenStreetMap / Nominatim"], ["km, phút đường ô tô (có hướng)", "OSRM, 28 × 28"], ["Mét leo / xuống dọc đường", "Copernicus DEM 90 m, mẫu 200 m"]],
  { x: 6.0, y: 1.7, w: 6.73, colW: [3.3, 3.43], fontSize: 15, rowH: 0.45 });
card(s, 6.0, 3.65, 6.73, 1.45, "@phy");
T(s, "E(i, j) = 0,14·km + 0,0083·mét leo   (kWh)", { x: 6.2, y: 3.75, w: 6.33, h: 0.6, fontFace: SERIF, fontSize: 21, bold: true, color: NAVY, align: "center" });
T(s, "100 m leo ≈ 0,83 kWh ≈ 6 km đường bằng", { x: 6.2, y: 4.4, w: 6.33, h: 0.5, fontSize: 17, bold: true, color: TEAL, align: "center" });
mint(s, 6.0, 5.3, 6.73, 1.4, "@n3");
T(s, [B("Bất đối xứng: ", TEAL), R("GA → thác Prenn leo 87 m; chiều về phải leo 456 m. Leo dốc chiếm ~46% điện năng.")], { x: 6.2, y: 5.4, w: 6.35, h: 1.2, fontSize: 16, valign: "middle" });
s.addNotes("[1:00] Dữ liệu đều là số đo thật, lưu sẵn trong kho Git: tọa độ OpenStreetMap, ma trận km và thời gian có hướng từ OSRM, độ cao lấy mẫu mỗi 200 mét trên DEM Copernicus. Chi phí chỉ có hai hệ số; dễ nhớ là 100 mét leo bằng 6 km đường bằng. Ma trận bất đối xứng rõ: đi xuống thác Prenn leo 87 mét, chiều về phải leo 456 mét.");

// ============ 4. G1 ============
s = content(P2, "G1 – Nearest Neighbor Greedy (tham lam)");
code(s, 0.6, 1.7, 7.0, 3.6, "Mã giả G1", ["G1(V, c):", "  tour ← [GA]; cur ← GA; left ← V", "  while left ≠ ∅:", { t: "    j* ← argmin c(cur, j), j ∈ left", hl: "amber" }, "    tour.append(j*); left ← left∖{j*}", "    cur ← j*", "  tour.append(GA)      # quay về Ga", "  return tour"], 16);
card(s, 7.9, 1.7, 4.83, 3.6, "@why");
T(s, [B("Vì sao chọn?", NAVY), R("", { breakLine: true }), R("Mỗi bước làm điều tốt nhất trước mắt, không xem lại – đúng cách tài xế tự làm. Mốc so sánh tự nhiên.", { breakLine: true }), R(" ", { breakLine: true }),
  B("Điểm yếu: cận thị", RED), R(" – chặng cuối về Ga bị “ép”, có thể rất đắt.")], { x: 8.15, y: 1.95, w: 4.35, h: 3.2, fontSize: 17 });
mint(s, 0.6, 5.55, 12.13, 1.2, "@g1c");
T(s, [B("Độ phức tạp: ", TEAL), R("n bước, bước k xét n − k + 1 điểm  ⇒  n(n+1)/2 = "), B("Θ(n²)", NAVY), R("; n = 4: chỉ 10 lần xét.")], { x: 0.85, y: 5.7, w: 11.6, h: 0.9, fontSize: 19, valign: "middle" });
s.addNotes("[0:45] G1 là Nearest Neighbor Greedy, thuật toán tham lam láng giềng gần nhất: mỗi bước đi tới điểm chưa thăm tốn ít điện nhất từ vị trí hiện tại, không bao giờ xem lại. Độ phức tạp Theta n bình phương. Điểm yếu đã biết là cận thị: không nhìn trước được chặng cuối phải quay về Ga.");

// ============ 5. G2 ============
s = content(P2, "G2 – Held–Karp DP: hàm d(i, S) như bài giảng");
card(s, 0.6, 1.7, 12.13, 1.25, "@g2f");
T(s, [R("d(i, ∅) = c(i, GA)        ", { color: INK }), B("d(i, S) = min  { c(i, k) + d(k, S∖{k}) : k ∈ S }", NAVY), R("        đáp số d(GA, V)", { color: INK })], { x: 0.8, y: 1.8, w: 11.7, h: 1.05, fontFace: SERIF, fontSize: 21, align: "center", valign: "middle" });
code(s, 0.6, 3.15, 7.2, 3.6, "Mã giả G2", ["for i: d[∅][i] ← c(v_i, GA)", "for S theo |S| tăng dần (mặt nạ bit):", "  for i ∉ S:", { t: "    d[S][i] ← min_k c(v_i,v_k) + d[S∖k][k]", hl: "amber" }, "    J[S][i] ← k đạt min", "best ← min_k c(GA,v_k) + d[V∖k][k]", "truy vết J từ (V, k) ⇒ lộ trình"], 15);
[["Nguyên lý tối ưu", "Đoạn từ k về Ga qua các điểm còn lại cũng phải tối ưu."], ["Luôn tối ưu", "Xét mọi tập con, không cố định lựa chọn trước."], ["Giá phải trả", "Θ(n²·2ⁿ) thời gian, Θ(n·2ⁿ) bộ nhớ; n = 4: 64 ô."]].forEach(([h, d], i) => {
  const y = 3.15 + i * 1.22;
  card(s, 8.05, y, 4.68, 1.08, "@g2r" + i);
  T(s, h, { x: 8.3, y: y + 0.1, w: 4.2, h: 0.36, fontSize: 17, bold: true, color: i === 2 ? AMBER : TEAL });
  T(s, d, { x: 8.3, y: y + 0.48, w: 4.25, h: 0.55, fontSize: 15 });
});
s.addNotes("[1:00] G2 dùng đúng hàm quy hoạch động trong bài giảng Chương 2: d của i, S là chi phí nhỏ nhất đi từ i về Ga qua mọi điểm của S. Bảng tính theo kích thước S tăng dần, bảng J lưu điểm đạt min để truy vết. Theo nguyên lý tối ưu nên luôn cho lời giải tối ưu; giá phải trả là thời gian và bộ nhớ hàm mũ. Với 4 điểm bảng chỉ có 64 ô.");

// ============ 6. VÍ DỤ ============
s = content(P2, "Ví dụ: bài giảng và một tour Đà Lạt");
card(s, 0.6, 1.7, 5.0, 2.6, "@lec");
T(s, [B("Ví dụ bài giảng (4 thành phố)", NAVY), R("", { breakLine: true }), B("Held–Karp DP: ", TEAL), R("1 → 2 → 4 → 3 → 1 = 35", { breakLine: true }), B("NN Greedy: ", RED), R("1 → 2 → 3 → 4 → 1 = 39", { breakLine: true }), R("Chọn c(2,3) = 9 rẻ trước mắt, rồi phải trả 12 + 8.", { color: MUTE })], { x: 0.85, y: 1.9, w: 4.6, h: 2.3, fontSize: 17 });
mint(s, 0.6, 4.5, 5.0, 2.25, "@vdk");
T(s, [B("Tour Chợ – Dinh III – Trúc Lâm – ga cáp treo", NAVY), R("", { breakLine: true }), B("G1: ", RED), R(`${vn(RS.vd.g1.kwh, 2)} kWh`, { breakLine: true }), B("G2: ", TEAL), R(`${vn(RS.vd.g2.kwh, 2)} kWh (−${gain(RS.vd.g1.kwh, RS.vd.g2.kwh)}%)`, { breakLine: true }), R("G2 không đi chặng rẻ nhất GA → Chợ trước.", { color: MUTE })], { x: 0.85, y: 4.6, w: 4.6, h: 2.05, fontSize: 16, valign: "middle" });
img(s, "vi_du.png", 5.95, 1.75, 6.7, 3.17, "@vd");
T(s, "Nét liền: G1 · nét đứt: G2 · số là thứ tự ghé", { x: 5.95, y: 5.05, w: 6.7, h: 0.35, fontSize: 14, color: MUTE, italic: true, align: "center" });
s.addNotes("[1:00] Trên ví dụ của bài giảng, chương trình in đúng bảng d của i, S và đáp số 35; NN Greedy ra 39 vì ở bước hai chọn cạnh rẻ 9 rồi phải trả 12 cộng 8. Trên tour Đà Lạt bốn điểm, Held–Karp DP không đi chặng rẻ nhất từ Ga tới chợ mà đi ga cáp treo trước, tiết kiệm khoảng 5 phần trăm điện năng.");

// ============ 7. PHÂN TÍCH ============
s = content(P3, "Độ phức tạp và “thuật toán nào tốt hơn, khi nào”");
table(s, ["", "G1 NN Greedy", "G2 Held–Karp DP"], [["Thời gian", "Θ(n²)", "Θ(n²·2ⁿ)"], ["Bộ nhớ phụ", "O(n)", "Θ(n·2ⁿ)"], ["n = 4", "10 lần xét", "52 phép cộng, 64 ô"], ["Chất lượng", "không chắc tối ưu", "luôn tối ưu"]],
  { x: 0.6, y: 1.75, w: 6.3, colW: [1.9, 2.0, 2.4], fontSize: 16, rowH: 0.55 }, { 2: TEAL });
[["Chất lượng", "G2 luôn ≥ G1 (lý thuyết). Thực nghiệm đo G1 kém bao nhiêu, kém khi nào."], ["Thời gian", "n = 4: cả hai vài µs ⇒ dùng G2. n ≥ 15–20: G2 tăng hàm mũ ⇒ chỉ còn G1."]].forEach(([h, d], i) => {
  const y = 1.75 + i * 2.5;
  card(s, 7.2, y, 5.53, 2.25, "@an" + i);
  badge(s, 7.45, y + 0.25, 0.62, i + 1, i === 1, "@anb" + i, 19);
  T(s, h, { x: 8.3, y: y + 0.25, w: 4.2, h: 0.6, fontFace: SERIF, fontSize: 20, bold: true, color: NAVY, valign: "middle" });
  T(s, d, { x: 7.5, y: y + 1.0, w: 5.0, h: 1.15, fontSize: 16.5 });
});
T(s, "Tính đúng: G1 – bất biến vòng lặp; G2 – quy nạp theo |S|.", { x: 0.6, y: 4.65, w: 6.3, h: 0.6, fontSize: 15, color: MUTE, italic: true });
s.addNotes("[0:50] G1 Theta n bình phương, bộ nhớ O(n). G2 Theta n bình phương nhân 2 mũ n, bộ nhớ n nhân 2 mũ n. Về chất lượng G2 luôn bằng hoặc tốt hơn – lý thuyết đã bảo đảm; thực nghiệm trả lời G1 kém bao nhiêu và khi nào. Về thời gian, với 4 điểm cả hai chỉ vài micro-giây; từ khoảng 15 đến 20 điểm thì Held–Karp DP không còn dùng được.");

// ============ 8. DỰ ĐOÁN ============
s = content(P3, "Năm dự đoán nêu trước khi chạy thực nghiệm");
table(s, ["#", "Dự đoán", "Điều kiện / cách kiểm"], [["H1", "G2 ít điện hơn có ý nghĩa; G1 vượt tối ưu 5–10%", "Wilcoxon, 120 cặp"], ["H2", "G1 kém nhiều khi chặng cuối về Ga tốn điện", "Spearman ρ > 0"],
  ["H3", "G1 Θ(n²); G2 tăng 2,2–2,5 lần mỗi điểm", "Đo n = 4 … 15"], ["H4", "n = 4: G2 < 0,1 ms; vượt 100 ms khi n ≈ 13–15", "Máy 2 vCPU"], ["H5", "Bỏ qua độ leo ⇒ ước tính thấp nhiều; kết luận vững khi a, b ±30%", "Độ nhạy 9 tổ hợp"]],
  { x: 0.6, y: 1.75, w: 12.13, colW: [0.8, 7.3, 4.03], fontSize: 16.5, rowH: 0.72 }, { 0: AMBER });
s.addNotes("[0:40] Đây là năm dự đoán nhóm nêu trước khi chạy, kèm cách kiểm. Cuối phần thực nghiệm nhóm sẽ đối chiếu – và một dự đoán sẽ sai.");

// ============ 9. THIẾT KẾ TN ============
s = content(P4, "Dữ liệu, cấu hình máy và thiết kế thực nghiệm");
table(s, ["Thành phần", "Cấu hình"], [["CPU", "Intel Xeon 2,30 GHz, 2 vCPU"], ["RAM", "7,8 GB"], ["Phần mềm", "Python 3.13; scipy 1.18"], ["Đo", "perf_counter, trung vị"], ["Tái tạo", "python run_all.py (~10 s)"]],
  { x: 0.6, y: 1.75, w: 5.6, colW: [1.7, 3.9], fontSize: 16, rowH: 0.55 });
[["Dữ liệu", `${NT} tour 4 điểm ngẫu nhiên + toàn bộ ${nn(AL.N)} bộ`], ["Cặp đôi", "G1, G2 cùng 4 điểm, cùng ma trận kWh"], ["Kiểm định", "Wilcoxon α = 0,05 + Pratt + dấu + Holm"], ["Tham số", "Hai hệ số a, b: kiểm độ nhạy ±30%"]].forEach(([h, d], i) => {
  const y = 1.75 + i * 1.22;
  card(s, 6.5, y, 6.23, 1.08, "@td" + i);
  badge(s, 6.7, y + 0.24, 0.6, i + 1, i % 2 === 1, "@tdb" + i, 18);
  T(s, h, { x: 7.5, y: y + 0.1, w: 5.0, h: 0.38, fontSize: 17, bold: true, color: TEAL });
  T(s, d, { x: 7.5, y: y + 0.5, w: 5.1, h: 0.5, fontSize: 15.5 });
});
s.addNotes("[0:40] Mỗi bộ dữ liệu là một tour 4 điểm chọn ngẫu nhiên trong 27 điểm thật; nhóm còn chạy trên toàn bộ 17.550 bộ có thể có. Hai thuật toán chạy cùng ma trận điện năng nên dùng Wilcoxon cặp đôi; thêm kiểu Pratt và kiểm định dấu để không phụ thuộc cách xử lý cặp hòa. Hai thuật toán không có tham số tinh chỉnh; tham số của thực nghiệm là hai hệ số điện năng.");

// ============ 10. KẾT QUẢ CHÍNH ============
s = content(P4, `NN Greedy tốn hơn tối ưu ${vn(ALL.gap, 1)}% điện năng`);
table(s, ["Trung bình mỗi tour", "G1", "G2", "Chênh"], [["Điện năng (kWh)", vn(ALL.kwh_g1, 2), vn(ALL.kwh_g2, 2), "−" + gain(ALL.kwh_g1, ALL.kwh_g2) + "%"], ["Quãng đường (km)", vn(ALL.km_g1, 1), vn(ALL.km_g2, 1), "−" + gain(ALL.km_g1, ALL.km_g2) + "%"],
  ["Mét leo (m)", vn(ALL.leo_g1, 0), vn(ALL.leo_g2, 0), "−" + gain(ALL.leo_g1, ALL.leo_g2) + "%"], ["Chặng về Ga (km)", vn(WH.ve_g1, 1), vn(WH.ve_g2, 1), "−" + gain(WH.ve_g1, WH.ve_g2) + "%"], ["Thời gian tính (µs)", vn(ALL.us_g1, 1), vn(ALL.us_g2, 1), "×" + vn(ALL.us_g2 / ALL.us_g1, 0)]],
  { x: 0.6, y: 1.75, w: 6.4, colW: [2.6, 1.2, 1.2, 1.4], fontSize: 16, rowH: 0.52 }, { 3: TEAL });
img(s, "ket_qua.png", 7.3, 1.75, 5.35, 1.95, "@box");
mint(s, 0.6, 5.1, 12.13, 1.65, "@resk");
T(s, [B("G1 đạt tối ưu chỉ ", TEAL), R(`${RS.opt_g1}/${NT} bộ; tối đa vượt ${vn(RS.gap_max, 0)}%. Chặng về Ga của G1 dài gấp ${vn(WH.ve_g1 / WH.ve_g2, 1)} lần.`, { breakLine: true }),
  B("Đổi lại: ", AMBER), R(`G2 chậm hơn ~${vn(ALL.us_g2 / ALL.us_g1, 0)} lần nhưng chỉ ${vn(ALL.us_g2, 0)} µs.`)], { x: 0.85, y: 5.2, w: 11.6, h: 1.45, fontSize: 18, valign: "middle" });
s.addNotes(`[0:50] Trên ${NT} tour, NN Greedy tốn hơn tối ưu trung bình ${vn(ALL.gap, 1)} phần trăm, chỉ đạt tối ưu ở ${RS.opt_g1} bộ. Hình trái: mọi điểm nằm trên hoặc phía trên đường chéo, đúng như lý thuyết. Chặng về Ga của NN Greedy dài gấp đôi – dấu hiệu cận thị. Held–Karp DP chậm hơn khoảng mười lần nhưng vẫn chỉ khoảng 13 micro-giây.`);

// ============ 11. KIỂM ĐỊNH ============
s = content(P4, "Kiểm định (α = 0,05): bác bỏ H0 theo mọi cách");
table(s, ["Chỉ tiêu", "G2 tốt / hòa / kém", "p Wilcoxon", "p Pratt", "p dấu", "r"],
  RS.wilcoxon.filter((d) => !d.metric.includes("µs")).map((d) => [d.metric.split(" (")[0], `${d.thang} / ${d.hoa} / ${d.thua}`, sci(d.p_2phia), sci(d.p_pratt), sci(d.p_dau), vn(d.r, 2)]),
  { x: 0.6, y: 1.75, w: 7.9, colW: [2.4, 1.7, 1.15, 1.0, 1.0, 0.65], fontSize: 14.5, rowH: 0.52 });
T(s, "Holm cho 5 chỉ tiêu: mọi p hiệu chỉnh < 0,05.", { x: 0.6, y: 4.5, w: 7.9, h: 0.4, fontSize: 15, color: MUTE, italic: true });
card(s, 8.8, 1.75, 3.93, 4.95, "@all");
T(s, [B(`Toàn bộ ${nn(AL.N)} bộ`, NAVY), R("", { breakLine: true }), R(" ", { breakLine: true }), R("G1 đạt tối ưu: ", {}), B(`${vn(AL.opt / AL.N * 100, 1)}%`, TEAL), R("", { breakLine: true }), R("vượt TB: ", {}), B(`${vn(AL.mean, 1)}%`, TEAL), R("", { breakLine: true }),
  R(`vượt > 10%: ${vn(AL.over["10"] * 100, 0)}% số bộ`, { breakLine: true }), R(`tối đa: ${vn(AL.max, 0)}%`)], { x: 9.05, y: 2.0, w: 3.5, h: 4.5, fontSize: 18 });
mint(s, 0.6, 5.1, 7.9, 1.6, "@wxk");
T(s, [B("Điện năng: ", TEAL), R(`${WE.thang} thắng, ${WE.hoa} hòa, 0 thua; N' = ${WE.n_khac0}; r ≈ ${vn(WE.r, 2)} (lớn).`)], { x: 0.85, y: 5.2, w: 7.4, h: 1.4, fontSize: 17, valign: "middle" });
s.addNotes(`[0:50] Wilcoxon cặp đôi bác bỏ giả thuyết không với p cỡ 10 mũ trừ 20, cỡ hiệu ứng lớn. Kết luận không đổi khi giữ cặp hòa theo kiểu Pratt, khi chỉ đếm thắng thua bằng kiểm định dấu, và sau hiệu chỉnh Holm cho năm chỉ tiêu. Chạy trên toàn bộ ${nn(AL.N)} bộ cho kết quả gần như mẫu: NN Greedy chỉ tối ưu 7 phần trăm số bộ.`);

// ============ 12. KHI NÀO ============
s = content(P4, "Khi nào NN Greedy kém nhiều? Dự đoán H2 sai");
img(s, "ket_qua.png", 0.68, 1.75, 7.0, 2.55, "@kq2");
card(s, 7.95, 1.75, 4.78, 2.55, "@h2");
T(s, [B("H2 (dự đoán): ", RED), R(`chặng cuối đắt ⇒ G1 kém. Thực tế ρ = ${vn(WH.rho_last, 2)}: yếu, ngược dấu.`, { breakLine: true }), R(" ", { breakLine: true }), R("Chặng leo dốc về Ga là chi phí bắt buộc, không phải lỗi.", { color: MUTE })], { x: 8.2, y: 1.9, w: 4.35, h: 2.3, fontSize: 16 });
table(s, ["Chênh cao trong tour", "Số bộ", "G1 vượt tối ưu"], WH.groups.map((x) => [x.nhom, String(x.so_bo), vn(x.vuot, 1) + "%"]), { x: 0.6, y: 4.55, w: 6.5, colW: [3.0, 1.4, 2.1], fontSize: 16, rowH: 0.5 }, { 2: TEAL });
mint(s, 7.4, 4.55, 5.33, 2.15, "@exp");
T(s, [B("Khám phá: ", TEAL), R(`tour bằng phẳng ⇒ NN Greedy kém nhất (ρ = ${vn(WH.rho, 2)}). Tour nhiều dốc: điện chủ yếu để leo, mọi thứ tự tốn gần như nhau.`)], { x: 7.65, y: 4.65, w: 4.9, h: 1.95, fontSize: 16, valign: "middle" });
s.addNotes(`[0:50] Dự đoán H2 sai: điện năng chặng cuối của NN Greedy không làm nó kém hơn, hệ số tương quan ${vn(WH.rho_last, 2)}. Lý do: chặng leo dốc về Ga là chi phí bắt buộc, lộ trình tối ưu cũng phải leo. Phân tích khám phá cho thấy yếu tố rõ hơn là chênh cao: tour bằng phẳng trong nội thành thì NN Greedy kém 8 phần trăm, tour nhiều dốc chỉ kém 3 phần trăm. Đây là quan sát sau thực nghiệm, cần kiểm chứng thêm.`);

// ============ 13. Ý NGHĨA THỰC TẾ + ĐỘ NHẠY ============
s = content(P4, "Ý nghĩa thực tế và độ nhạy của mô hình");
table(s, ["1 xe, 730 tour/năm", "Mỗi tour", "Mỗi năm"], [["Điện năng (kWh)", vn(PR.dkwh, 2), vn(PR.kwh_year, 0)], ["Tiền điện (đồng)", nn(Math.round(PR.vnd_tour)), nn(Math.round(PR.vnd_year / 1000) * 1000)], ["Quãng đường (km)", vn(PR.dkm, 1), nn(Math.round(PR.dkm * 730))], ["Chạy xe ít hơn", vn(PR.dphut, 1) + " phút", nn(Math.round(PR.dphut * 730 / 60)) + " giờ"]],
  { x: 0.6, y: 1.75, w: 6.6, colW: [2.6, 1.8, 2.2], fontSize: 16, rowH: 0.52 }, { 2: TEAL });
T(s, "Giá điện EVN bình quân 2.159,9 đ/kWh (1/11/2026).", { x: 0.6, y: 4.45, w: 6.6, h: 0.4, fontSize: 14, color: MUTE, italic: true });
mint(s, 0.6, 4.95, 6.6, 1.8, "@prk");
T(s, [B("Tiền điện nhỏ; ", AMBER), R(`lợi ích thật là km, giờ chạy xe và rủi ro đuôi: có tour G1 vượt tối ưu ${vn(PR.worst.gap, 0)}% (${vn(PR.worst.kwh_g1 - PR.worst.kwh_g2, 1)} kWh).`)], { x: 0.85, y: 5.05, w: 6.1, h: 1.6, fontSize: 16, valign: "middle" });
img(s, "do_nhay.png", 7.6, 1.75, 4.2, 3.15, "@sens");
T(s, `a, b sai ±30%: G1 vượt tối ưu ${vn(Math.min(...SE.map((x) => x.gap)), 1)}–${vn(Math.max(...SE.map((x) => x.gap)), 1)}%; 9/9 tổ hợp p < 0,05.`, { x: 7.5, y: 5.05, w: 5.23, h: 1.6, fontSize: 16, color: INK, valign: "middle" });
s.addNotes(`[0:50] Ý nghĩa thống kê chưa đủ, nên nhóm quy đổi ra đơn vị vận hành: mỗi tour tiết kiệm khoảng ${vn(PR.dkwh, 2)} kWh, tiền điện chỉ khoảng một nghìn hai trăm đồng – nhỏ. Lợi ích thật là khoảng ${nn(Math.round(PR.dkm * 730))} km và ${nn(Math.round(PR.dphut * 730 / 60))} giờ chạy xe mỗi năm mỗi xe, và tránh các tour mà NN Greedy kém tới 19 phần trăm. Hai hệ số điện năng là giả định; khi sai cộng trừ 30 phần trăm, kết luận không đổi.`);

// ============ 14. THỜI GIAN ============
s = content(P4, "Thời gian: NN Greedy bậc hai, Held–Karp DP hàm mũ");
img(s, "thoi_gian.png", 0.68, 1.68, 8.6, 3.13, "@time");
mint(s, 9.6, 1.7, 3.13, 3.1, "@timek");
T(s, [B("G2 mỗi điểm thêm", TEAL), R("", { breakLine: true }), R(`×${vn(Math.min(...SC.ratio), 1)}–${vn(Math.max(...SC.ratio), 1)} thời gian`, { breakLine: true }), R(" ", { breakLine: true }), B("Vượt 100 ms", AMBER), R("", { breakLine: true }), R(`từ n = ${SC.n100}`)], { x: 9.8, y: 1.85, w: 2.8, h: 2.85, fontSize: 17, valign: "middle" });
table(s, ["n", "4", "8", "12", "15", "20 (ngoại suy)"], [["G1", ...[4, 8, 12, 15].map((n) => vn(SC.dp.find((r) => r.n === n).ms_g1 * 1000, 1) + " µs"), "~10 µs"], ["G2", ...[4, 8, 12, 15].map((n) => { const v = SC.dp.find((r) => r.n === n).ms_g2; return v < 1 ? vn(v, 3) + " ms" : vn(v, 0) + " ms"; }), `~${vn(SC.ext["20"], 0)} s`]],
  { x: 0.6, y: 5.15, w: 12.13, colW: [1.13, 2.0, 2.0, 2.0, 2.0, 3.0], fontSize: 16, rowH: 0.5 });
s.addNotes(`[0:40] Thời gian Held–Karp DP tăng khoảng 2,4 lần mỗi khi thêm một điểm, đúng bậc 2 mũ n, vượt 100 mili-giây từ ${SC.n100} điểm; ngoại suy 20 điểm cần khoảng ${vn(SC.ext["20"], 0)} giây. NN Greedy bậc hai, 1.600 điểm vẫn dưới 0,1 giây. Vậy tour nhỏ dùng Held–Karp DP, tour lớn mới cần NN Greedy.`);

// ============ 15. ĐỐI CHIẾU ============
s = content(P4, "Đối chiếu dự đoán: 4 đúng, 1 sai");
table(s, ["#", "Dự đoán", "Kết quả", "Đánh giá"], [["H1", "G2 ít điện; G1 vượt 5–10%", `G1 vượt ${vn(ALL.gap, 1)}%; p = ${sci(WE.p_2phia)}`, "Đúng"],
  ["H2", "G1 kém khi chặng cuối đắt", `ρ = ${vn(WH.rho_last, 2)} (ngược dấu)`, "Sai"],
  ["H3", "Θ(n²); G2 ×2,2–2,5 mỗi điểm", `Hệ số góc ${vn(SC.slope_g1, 2)}; ×${vn(Math.min(...SC.ratio), 1)}–${vn(Math.max(...SC.ratio), 1)}`, "Đúng"],
  ["H4", "G2 < 0,1 ms ở n = 4; 100 ms ở n ≈ 13–15", `${vn(SC.dp[0].ms_g2, 3)} ms; 100 ms từ n = ${SC.n100}`, "Đúng"], ["H5", "Bỏ độ leo ⇒ thấp nhiều; vững ±30%", `Thấp ${vn(FL.under, 0)}%; 9/9 p < 0,05`, "Đúng"]],
  { x: 0.6, y: 1.75, w: 12.13, colW: [0.8, 4.4, 5.13, 1.8], fontSize: 16.5, rowH: 0.66 }, { 3: TEAL });
T(s, "Dự đoán sai là phát hiện có giá trị: trực giác “cận thị ⇒ chặng cuối đắt” không đủ khi chi phí có leo dốc.", { x: 0.6, y: 5.8, w: 12.13, h: 0.8, fontSize: 16, color: INK });
s.addNotes("[0:30] Đối chiếu: bốn dự đoán đúng, một sai. Nhóm giữ nguyên dự đoán sai trong báo cáo vì đó là điều thực nghiệm dạy được mà phân tích lý thuyết không thấy.");

// ============ 16. DEMO ============
s = content(P4, "Demo tại chỗ: kho Git, demo.py và bản đồ tương tác");
code(s, 0.6, 1.7, 6.3, 5.05, "Dòng lệnh", ["git clone …/tsp-dalat && cd tsp-dalat", "pip install -r requirements.txt", { t: "python run_all.py", hl: "amber" }, { t: "  # 6 kiểm thử → 9 thí nghiệm → hình", hl: "muted" }, "", "python demo.py", { t: "  # ví dụ bài giảng + tour 4 điểm", hl: "muted" }, "python demo.py 7", { t: "  # bộ 4 điểm seed 7", hl: "muted" }], 15);
card(s, 7.2, 1.7, 5.53, 5.05, "@demo1");
T(s, [B("Bản đồ tương tác", NAVY), R("", { breakLine: true }), R("map/lo_trinh_tham_quan_da_lat.html – mở bằng trình duyệt, không cần mạng", { breakLine: true }), R(" ", { breakLine: true }),
  R("• Chọn 4 điểm hoặc bộ mẫu", { breakLine: true }), R("• Chạy từng bước G1 và G2", { breakLine: true }), R("• G2 hiện c(cur, j) + d(j, S∖{j})", { breakLine: true }), R("• So điện năng hai lộ trình")], { x: 7.45, y: 1.95, w: 5.05, h: 4.6, fontSize: 17 });
s.addNotes("[1:30] Demo: chạy demo.py để in ví dụ bài giảng và tour 4 điểm. Sau đó mở bản đồ, chọn ví dụ 4 điểm, chạy từng bước G1 rồi G2 để thấy ở bước đầu G2 không đi chặng rẻ nhất mà đi ga cáp treo trước, vì phần còn lại d của j, S rẻ hơn. Nếu còn thời gian, chọn tour phổ biến Hồ Xuân Hương, Datanla, Prenn, Langbiang.");

// ============ 17. KẾT LUẬN ============
s = pres.addSlide({ masterName: "DARK" });
s.addShape(pres.shapes.OVAL, { x: 9.2, y: -1.6, w: 6.2, h: 6.2, fill: { color: TEAL }, line: { color: TEAL }, objectName: "!!orb" });
s.addShape(pres.shapes.OVAL, { x: 10.3, y: 4.6, w: 2.6, h: 2.6, fill: { type: "none" }, line: { color: AMBER, width: 2.5 }, objectName: "!!ring" });
s.addShape(pres.shapes.OVAL, { x: 8.7, y: 6.2, w: 0.4, h: 0.4, fill: { color: AMBER }, line: { color: AMBER }, objectName: "!!dot" });
T(s, "PHẦN 5  ·  KẾT LUẬN", { x: 0.75, y: 0.8, w: 8, h: 0.4, fontSize: 14, bold: true, color: AMBER, charSpacing: 2, objectName: "!!kicker" });
T(s, "Tour nhỏ: dùng Held–Karp DP. Tour lớn: mới cần NN Greedy.", { x: 0.75, y: 1.3, w: 8.6, h: 1.6, fontFace: SERIF, fontSize: 32, bold: true, color: WHITE, objectName: "!!title" });
T(s, [R(`• NN Greedy tốn hơn tối ưu ${vn(ALL.gap, 1)}%; p = ${sci(WE.p_2phia)}, r ≈ ${vn(WE.r, 2)}`, { breakLine: true }), R(`• Vững: Pratt, dấu, Holm, ${nn(AL.N)} bộ, hệ số ±30%`, { breakLine: true }),
  R("• NN Greedy kém nhất ở tour bằng phẳng; H2 sai", { breakLine: true }), R(`• n = 4: G2 ~${vn(ALL.us_g2, 0)} µs; n ≥ 15–20: G2 hàm mũ`, { breakLine: true }), R(" ", { breakLine: true }), R("Hướng phát triển: so ở n = 5 … 15, nhánh cận, cửa sổ thời gian, giới hạn pin", { color: SOFT })], { x: 0.75, y: 3.1, w: 8.4, h: 3.6, fontSize: 18, color: WHITE });
s.addNotes("[0:30] Kết luận: với tour thực tế 4 điểm, Held–Karp DP là lựa chọn đúng – tối ưu và chỉ mất vài micro-giây; NN Greedy tốn hơn khoảng 6 phần trăm, có ý nghĩa thống kê và vững với mọi cách kiểm. NN Greedy chỉ cần khi số điểm vượt khoảng 15 đến 20. Em xin cảm ơn thầy cô và xin nhận câu hỏi.");

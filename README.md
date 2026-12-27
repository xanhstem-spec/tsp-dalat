# Lộ trình xe điện tham quan Đà Lạt: Nearest Neighbor Greedy vs Held–Karp DP

Tiểu luận kết thúc học phần **Phân tích và đánh giá thuật toán nâng cao** – Thạc sĩ CNTT CTK34, Trường Đại học Đà Lạt.

**Nhóm 5** (GVHD: TS Nguyễn Thị Lương): Lương Đình Dũng (2601069, nhóm trưởng) · Phạm Tuấn Anh (2601063) · Trần Việt Nhân (2601080)

Kho mã nguồn: `https://github.com/<tài-khoản>/tsp-dalat` *(thay `<tài-khoản>` sau khi tạo repo)*

Bài toán: một xe điện du lịch xuất phát từ **Ga Đà Lạt**, đi qua 4 điểm tham quan rồi quay về Ga (bài toán người du lịch có hướng).
Chi phí thật của mỗi chặng là **điện năng theo địa hình**: `E = 0,14·km + 0,0083·(mét phải leo)` kWh (100 m leo ≈ 6 km đường bằng).

| Thuật toán (Chương 2 của học phần) | Ý tưởng | Độ phức tạp |
|---|---|---|
| **G1 – Nearest Neighbor Greedy** (tham lam láng giềng gần nhất) | mỗi bước đi tới điểm chưa thăm tốn ít điện nhất | Θ(n²), không chắc tối ưu |
| **G2 – Held–Karp DP** (quy hoạch động trên tập con) | `d(i,S) = min_k c(i,k) + d(k, S∖{k})`, `d(i,∅) = c(i,GA)`, đáp số `d(GA,V)` | Θ(n²·2ⁿ), luôn tối ưu |

Kết quả (120 tour 4 điểm): G1 tốn hơn tối ưu 6.0% điện năng, chỉ đạt tối ưu 8/120 bộ;
Wilcoxon p = 4.1e-20 (vững với Pratt, kiểm định dấu, Holm); toàn bộ 17550 bộ 4 điểm: G1 vượt tối ưu TB 5.6%.

## Tái tạo toàn bộ kết quả bằng một lệnh

```bash
pip install -r requirements.txt
python run_all.py            # hoặc: make all   (≈ 10 giây)
python map/make_html.py      # tạo bản đồ tương tác map/lo_trinh_tham_quan_da_lat.html
```

`run_all.py` chạy 6 kiểm thử đơn vị → ví dụ bài giảng và ví dụ Đà Lạt (bảng d(i, S)) → 120 tour 4 điểm + Wilcoxon, Pratt, kiểm định dấu, Holm
→ toàn bộ 17.550 bộ → khi nào NN Greedy kém → ý nghĩa thực tế → độ nhạy hệ số a, b → vai trò địa hình → thời gian n = 4 … 15 (G1 tới 1.600) → case study → vẽ hình.
Kết quả: `results/summary.txt`, `results/*.csv`, `results/results.json`, `figures/*.png`. Mọi bộ dữ liệu sinh từ seed cố định
nên tái tạo chính xác (trừ cột thời gian chạy, phụ thuộc máy).

Demo tại chỗ: `python demo.py` (ví dụ bài giảng và tour 4 điểm) hoặc `python demo.py 7` (bộ 4 điểm ngẫu nhiên, seed 7).

## Cấu trúc

```
data/places.csv       28 điểm (0 = Ga Đà Lạt), tọa độ OpenStreetMap/Nominatim
data/osrm_table.json  ma trận km và phút đường ô tô có hướng (OSRM)
data/legs.json        độ cao các điểm + mét leo/xuống dọc đường mỗi cặp điểm (Copernicus DEM qua Open-Meteo)
data/geom.json        hình dạng đường thật của các chặng dùng trong hình
src/model.py          đọc dữ liệu, mô hình điện năng 2 hệ số
src/algorithms.py     G1 Nearest Neighbor Greedy (greedy_nn), G2 Held–Karp DP (dp_tsp); vét cạn chỉ để kiểm thử
src/instances.py      sinh bộ 4 điểm từ điểm thật; bộ tổng hợp cỡ lớn để đo thời gian
src/experiments.py    toàn bộ thực nghiệm + thống kê (scipy.stats.wilcoxon, binomtest, spearmanr; Holm)
src/plots.py          hình cho báo cáo (in đen trắng được) và slide (tối)
map/                  bản đồ tương tác (template.html + make_html.py)
tests/                kiểm thử đơn vị (unittest)
```

## Lưu ý về dữ liệu

Khoảng cách, thời gian, độ cao là số đo thật (truy xuất 23/12/2026) và đã lưu trong `data/` nên chạy lại không cần mạng.
Hai hệ số điện năng là **giả định** cho xe điện 14 chỗ (~2,6 t có tải; 0,14 kWh/km; hiệu suất kéo 0,85; bỏ qua hãm tái sinh) –
chỉnh trong `src/model.py`. Độ cao dọc đường lấy mẫu mỗi 200 m trên DEM 90 m nên có sai số vài chục mét mỗi chặng.


## Đưa kho lên GitHub (làm một lần)

1. Tạo repo rỗng tên `tsp-dalat` tại https://github.com/new (Public, không tạo README).
2. Trong thư mục này:
   ```bash
   git remote add origin https://github.com/<tài-khoản>/tsp-dalat.git
   git branch -M main
   git push -u origin main
   ```
3. Kiểm tra trên máy khác: `git clone https://github.com/<tài-khoản>/tsp-dalat.git && cd tsp-dalat && pip install -r requirements.txt && python run_all.py`
4. Thay `<tài-khoản>` trong README này, trang bìa báo cáo (report/body_report.js, biến `GIT`) và slide bìa, rồi dựng lại báo cáo: `cd report && ./build_pdf.sh`.

## Báo cáo và slide

- `report/Tieu_luan_Lo_trinh_tham_quan_Da_Lat_Nhom5.docx` / `.pdf` – tiểu luận 4 chương (43 trang), dựng bằng `report/build_pdf.sh` (Node `docx` + LibreOffice, mục lục 2 lượt).
- `report/Slide_Tieu_luan_Lo_trinh_tham_quan_Da_Lat_Nhom5.pptx` – 17 slide cho 15 phút, ghi chú có thời lượng từng slide (`node report/build_slides.js && python report/morph.py report/_slides_raw.pptx report/Slide_...pptx`).

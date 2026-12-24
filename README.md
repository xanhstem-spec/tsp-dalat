# Lộ trình xe điện tham quan Đà Lạt: Greedy Algorithm vs Return-Aware Greedy

Tiểu luận kết thúc học phần **Phân tích và đánh giá thuật toán nâng cao** – Thạc sĩ CNTT CTK34, Trường Đại học Đà Lạt.

**Nhóm 5** (GVHD: TS Nguyễn Thị Lương): Lương Đình Dũng (2601069, nhóm trưởng) · Phạm Tuấn Anh (2601063) · Trần Việt Nhân (2601080)

Kho mã nguồn: `https://github.com/<tài-khoản>/tsp-dalat` *(thay `<tài-khoản>` sau khi tạo repo)*

Bài toán: một xe điện du lịch xuất phát từ **Ga Đà Lạt**, đi qua n điểm tham quan rồi quay về Ga (bài toán người du lịch có hướng).
Chi phí thật của mỗi chặng là **điện năng theo địa hình**: `E = 0,14·km + 0,0083·(mét phải leo)` kWh (100 m leo ≈ 6 km đường bằng).

| Thuật toán | Quy tắc chọn điểm kế tiếp | Độ phức tạp |
|---|---|---|
| **G1 – Greedy Algorithm** | điểm chưa thăm **gần nhất** theo km | O(n²) |
| **G2 – Return-Aware Greedy** (nhóm đề xuất) | điểm có `km(hiện tại → j) − λ·km(j → Ga)` nhỏ nhất: đi xa trước, về gần Ga sau | O(n²) |

Thực nghiệm chỉ so **hai thuật toán** trên các **tour 4 điểm** (Ga + 4 điểm tham quan chọn ngẫu nhiên trong 27 điểm).
Lời giải tối ưu tìm bằng vét cạn 4! = 24 thứ tự, **chỉ làm thước đo** (không phải thuật toán thứ ba).

Kết quả chính (120 bộ kiểm định, λ* = 0.9): G2 giảm 2.4% điện năng,
3.1% km; Wilcoxon p = 1.4e-09; kiểm tra lại trên toàn bộ 17550 bộ 4 điểm.

## Tái tạo toàn bộ kết quả bằng một lệnh

```bash
pip install -r requirements.txt
python run_all.py            # hoặc: make all   (≈ 15 giây)
python map/make_html.py      # tạo bản đồ tương tác map/lo_trinh_tham_quan_da_lat.html
```

`run_all.py` chạy kiểm thử đơn vị → ví dụ chạy tay → tinh chỉnh λ (60 bộ 4 điểm) → thực nghiệm chính 120 bộ 4 điểm + Wilcoxon (α = 0,05)
→ kiểm tra trên toàn bộ 17550 bộ → khi nào G2 tốt hơn → so với tối ưu (vét cạn) → vai trò địa hình → thời gian tính đến n = 1.600 → case study → vẽ hình.
Kết quả: `results/summary.txt`, `results/*.csv`, `results/results.json`, `figures/*.png`. Mọi bộ dữ liệu sinh từ seed cố định
nên tái tạo chính xác (trừ cột thời gian chạy, phụ thuộc máy).

Demo tại chỗ: `python demo.py` (vết chạy ví dụ 4 điểm) hoặc `python demo.py 7` (bộ 4 điểm ngẫu nhiên, seed 7).

## Cấu trúc

```
data/places.csv       28 điểm (0 = Ga Đà Lạt), tọa độ OpenStreetMap/Nominatim
data/osrm_table.json  ma trận km và phút đường ô tô có hướng (OSRM)
data/legs.json        độ cao các điểm + mét leo/xuống dọc đường mỗi cặp điểm (Copernicus DEM qua Open-Meteo)
data/geom.json        hình dạng đường thật của các chặng dùng trong hình
src/model.py          đọc dữ liệu, mô hình điện năng 2 hệ số
src/algorithms.py     G1, G2, thước đo vét cạn
src/instances.py      sinh bộ 4 điểm từ điểm thật; bộ tổng hợp cỡ lớn để đo thời gian
src/experiments.py    toàn bộ thực nghiệm + thống kê (scipy.stats.wilcoxon, spearmanr)
src/plots.py          hình cho báo cáo (sáng) và slide (tối)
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
- `report/Slide_Tieu_luan_Lo_trinh_tham_quan_Da_Lat_Nhom5.pptx` – 20 slide cho 15 phút, ghi chú có thời lượng từng slide (`node report/build_slides.js && python report/morph.py report/_slides_raw.pptx report/Slide_...pptx`).

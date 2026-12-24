"""Đọc PDF, tìm trang của từng đề mục (bỏ qua các trang mục lục), ghi toc_pages.json."""
import json, subprocess, re
heads = json.load(open("toc_heads.json"))
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", "Tieu_luan_Lo_trinh_tham_quan_Da_Lat_Nhom5.pdf"], capture_output=True, text=True).stdout).group(1))
pages = [subprocess.run(["pdftotext", "-f", str(p), "-l", str(p), "-layout", "Tieu_luan_Lo_trinh_tham_quan_Da_Lat_Nhom5.pdf", "-"], capture_output=True, text=True).stdout for p in range(1, n + 1)]
norm = lambda s: re.sub(r"\s+", " ", s).strip()
lines = [[norm(l) for l in pg.splitlines()] for pg in pages]
start = next(i for i, pg in enumerate(pages) if "CHƯƠNG 1. TỔNG QUAN" in pg and "MỤC LỤC" not in pg and "...." not in pg)
out, cur = {}, start
for lv, t in heads:
    key = norm(t)[:38]
    rng = range(cur, n) if lv < 3 else range(start, n)
    for p in rng:
        if any(l.startswith(key) for l in lines[p]):
            out[t] = p + 1
            if lv < 3: cur = p
            break
missing = [t for _, t in heads if t not in out]
json.dump(out, open("toc_pages.json", "w"), ensure_ascii=False)
print(f"{n} trang; mục lục: {len(out)}/{len(heads)} đề mục; thiếu: {missing}")

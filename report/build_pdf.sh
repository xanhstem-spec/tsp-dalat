#!/bin/bash
# Dựng báo cáo 2 lượt (mục lục tĩnh có số trang) rồi xuất PDF. Chạy từ thư mục report/.
set -e
SOFF=${SOFF:-soffice}
cat head_report.js body_report.js > build_report.js
rm -f toc_pages.json
for pass in 1 2; do
  node build_report.js
  zip -d Tieu_luan_Lo_trinh_tham_quan_Da_Lat_Nhom5.docx '*/' >/dev/null 2>&1 || true
  $SOFF --headless --convert-to pdf Tieu_luan_Lo_trinh_tham_quan_Da_Lat_Nhom5.docx >/dev/null 2>&1
  python3 toc_pages.py
done

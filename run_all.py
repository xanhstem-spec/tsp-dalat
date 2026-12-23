"""Tái tạo TOÀN BỘ kết quả bằng một lệnh:   python run_all.py        (thêm --quick để chạy nhanh khi demo)
1) chạy kiểm thử đơn vị; 2) chạy mọi thực nghiệm → results/*.csv, results/summary.txt; 3) vẽ hình → figures/*.png"""
import sys, unittest
if __name__ == "__main__":
    suite = unittest.defaultTestLoader.discover("tests")
    ok = unittest.TextTestRunner(verbosity=1).run(suite).wasSuccessful()
    if not ok: sys.exit("Kiểm thử thất bại – dừng.")
    from src.experiments import run
    run(quick="--quick" in sys.argv)
    print("\nXong. Xem results/summary.txt, results/*.csv và figures/*.png")

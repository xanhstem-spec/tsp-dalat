"""Tạo bản đồ tương tác map/lo_trinh_tham_quan_da_lat.html (tự chứa dữ liệu, mở bằng trình duyệt, không cần mạng)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from src.model import Network, DATA as DDIR

HERE = os.path.dirname(os.path.abspath(__file__))
net = Network()
res = os.path.join(HERE, "..", "results", "results.json")
lam = json.load(open(res, encoding="utf-8"))["lam_star"] if os.path.exists(res) else 0.9
data = dict(places=[dict(ma=p["ma"], ten=p["ten"], lat=p["lat"], lon=p["lon"], h=net.H[i]) for i, p in enumerate(net.places)],
            D=[[round(x, 3) for x in r] for r in net.D], UP=[[round(x, 1) for x in r] for r in net.UP],
            T=[[round(x, 1) for x in r] for r in net.T], geom=json.load(open(os.path.join(DDIR, "geom.json")))["legs"],
            a=net.params["a"], b=net.params["b"], lam=lam)
html = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
html = html.replace("/*DATA*/", "const DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";")
out = os.path.join(HERE, "lo_trinh_tham_quan_da_lat.html")
open(out, "w", encoding="utf-8").write(html)
print("Đã tạo", out, f"({len(html)//1024} KB)")

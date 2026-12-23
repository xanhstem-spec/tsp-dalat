"""Mô hình lộ trình xe điện du lịch tham quan Đà Lạt.

Dữ liệu thật (thư mục data/):
  places.csv       28 điểm (0 = Ga Đà Lạt, xuất phát và quay về), tọa độ tra từ OpenStreetMap/Nominatim
  osrm_table.json  ma trận quãng đường (m) và thời gian (s) đường ô tô CÓ HƯỚNG giữa mọi cặp điểm (OSRM)
  legs.json        độ cao 28 điểm và tổng độ cao phải LEO / được XUỐNG dọc đường đi của mọi cặp điểm,
                   lấy mẫu độ cao Copernicus DEM 90 m (Open-Meteo) mỗi ~150 m trên hình dạng tuyến OSRM

Mô hình chi phí (rút gọn, chỉ 2 hệ số) cho xe điện du lịch 14 chỗ:
  E(i,j) = a·km(i,j) + b·leo(i,j)      (kWh)
  a = 0,14 kWh/km    : điện năng chạy trên đường bằng (lực cản, điều hòa, đèn)
  b = 0,0083 kWh/m   : điện năng để nâng xe ~2,6 t lên 1 m (m·g/3,6·10⁶ chia hiệu suất 0,85)
  ⇒ 100 m leo ≈ 0,83 kWh ≈ 6 km đường bằng. Xuống dốc không tính thu hồi điện (giả định đơn giản).
"""
import csv, json, os

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(HERE, "data")

PARAMS = dict(a=0.14, b=0.0083)      # kWh/km và kWh/m leo


def load_places():
    with open(os.path.join(DATA, "places.csv"), encoding="utf-8") as f:
        return [dict(id=int(r["id"]), ma=r["ma"], ten=r["ten"], lat=float(r["lat"]), lon=float(r["lon"]))
                for r in csv.DictReader(f)]


class Network:
    """Ma trận dữ liệu thật: D (km, có hướng), T (phút), UP/DOWN (m leo/xuống dọc đường), H (độ cao, m), E (kWh)."""

    def __init__(self, params=PARAMS):
        self.places = load_places()
        tab = json.load(open(os.path.join(DATA, "osrm_table.json"), encoding="utf-8"))
        legs = json.load(open(os.path.join(DATA, "legs.json"), encoding="utf-8"))
        n = self.n = len(self.places)
        self.D = [[tab["d"][i][j] / 1000.0 for j in range(n)] for i in range(n)]
        self.T = [[tab["t"][i][j] / 60.0 for j in range(n)] for i in range(n)]
        self.H = legs["elev"]
        self.UP = [[0.0] * n for _ in range(n)]
        self.DOWN = [[0.0] * n for _ in range(n)]
        for key, v in legs["legs"].items():
            i, j = map(int, key.split("-"))
            self.UP[i][j], self.DOWN[i][j] = v["up"], v["down"]      # đi i → j
            self.UP[j][i], self.DOWN[j][i] = v["down"], v["up"]      # đi ngược j → i
        self.params = params
        self.E = [[leg_energy(self.D[i][j], self.UP[i][j], params) if i != j else 0.0
                   for j in range(n)] for i in range(n)]
        self.E_flat = [[params["a"] * self.D[i][j] for j in range(n)] for i in range(n)]

    def name(self, i): return self.places[i]["ten"]
    def code(self, i): return self.places[i]["ma"]


def leg_energy(L_km, up_m, p=PARAMS):
    return p["a"] * L_km + p["b"] * up_m


def tour_metrics(net, tour):
    """tour = [0, a, b, ..., 0]. Trả về km, phút chạy xe, m leo, kWh."""
    km = sum(net.D[a][b] for a, b in zip(tour, tour[1:]))
    mi = sum(net.T[a][b] for a, b in zip(tour, tour[1:]))
    up = sum(net.UP[a][b] for a, b in zip(tour, tour[1:]))
    kwh = sum(net.E[a][b] for a, b in zip(tour, tour[1:]))
    return dict(km=km, phut=mi, leo=up, kwh=kwh)

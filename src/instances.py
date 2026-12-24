"""Sinh bộ dữ liệu thực nghiệm.

1) Bộ dữ liệu THẬT: mỗi bộ là một tập 4 điểm tham quan chọn ngẫu nhiên (seed cố định) trong 27 điểm thật
   (điểm 1..27); lộ trình xuất phát và quay về Ga Đà Lạt (điểm 0). Mọi khoảng cách, độ cao là số thật.
   Có C(27, 4) = 17.550 bộ 4 điểm khác nhau.
2) Bộ dữ liệu TỔNG HỢP CỠ LỚN (chỉ để đo thời gian chạy theo n, vì Đà Lạt chỉ có vài chục điểm):
   điểm rải ngẫu nhiên trong vùng Đà Lạt, độ cao nội suy (IDW) từ 28 điểm thật, km = khoảng cách chim bay ×
   hệ số đường vòng, mét leo = max(0, Δh) + β·km; hai hệ số này được khớp từ dữ liệu thật.
"""
import math, random
import numpy as np

N_POINTS = 4
ATTRACTIONS = list(range(1, 28))


def make_instance(seed, n=N_POINTS):
    return sorted(random.Random(seed).sample(ATTRACTIONS, n))


def distinct_instances(seeds, exclude=()):
    """Các bộ 4 điểm từ dãy seed, bỏ bộ trùng nhau hoặc trùng với bộ trong exclude (tách tập tinh chỉnh/kiểm định)."""
    seen, out = {tuple(v) for v in exclude}, []
    for sd in seeds:
        V = make_instance(sd)
        if tuple(V) not in seen:
            seen.add(tuple(V)); out.append((sd, V))
    return out


def haversine_km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(h))


def calibrate(net):
    """Hệ số đường vòng (km đường bộ / km chim bay) và β (m leo thêm mỗi km do đồi dốc trung gian)."""
    P = [(p["lat"], p["lon"]) for p in net.places]
    ratio, beta = [], []
    for i in range(net.n):
        for j in range(net.n):
            if i == j: continue
            hv = haversine_km(P[i], P[j])
            if hv > 0.3: ratio.append(net.D[i][j] / hv)
            beta.append((net.UP[i][j] - max(0.0, net.H[j] - net.H[i])) / net.D[i][j])
    return float(np.median(ratio)), float(np.median(beta))


def make_synthetic(net, n, seed=7):
    """Trả về (V, D, C) dạng mảng numpy cho n điểm + điểm 0 (Ga Đà Lạt); C = a·km + b·m leo."""
    detour, beta = calibrate(net)
    rnd = np.random.default_rng(seed)
    lat = np.concatenate([[net.places[0]["lat"]], rnd.uniform(11.87, 12.02, n)])
    lon = np.concatenate([[net.places[0]["lon"]], rnd.uniform(108.38, 108.56, n)])
    kl, ko = 111.0, 111.0 * math.cos(math.radians(11.95))
    plat = np.array([p["lat"] for p in net.places]); plon = np.array([p["lon"] for p in net.places]); ph = np.array(net.H, float)
    dd = np.hypot((lat[:, None] - plat[None]) * kl, (lon[:, None] - plon[None]) * ko) + 1e-6
    w = 1 / dd ** 2; h = (w * ph).sum(1) / w.sum(1)
    D = np.hypot((lat[:, None] - lat[None]) * kl, (lon[:, None] - lon[None]) * ko) * detour
    UP = np.maximum(0.0, h[None, :] - h[:, None]) + beta * D
    np.fill_diagonal(UP, 0.0)
    C = net.params["a"] * D + net.params["b"] * UP
    return list(range(1, n + 1)), D, C

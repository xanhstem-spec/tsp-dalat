"""Demo tại chỗ (vài giây): python demo.py [seed]
1) Ví dụ bài giảng (4 thành phố); 2) tour Đà Lạt 4 điểm: vết chạy G1 Nearest Neighbor Greedy và bảng d(i, S) của G2 Held–Karp DP;
3) so sánh G1, G2 trên một bộ 4 điểm ngẫu nhiên."""
import sys, time
from src.model import Network, tour_metrics
from src.algorithms import greedy_nn, dp_tsp, tour_cost
from src.instances import make_instance
from src.experiments import LECTURE, dp_levels

net = Network(); E = net.E; code = net.code
print("== 1. Ví dụ bài giảng (ma trận 4 thành phố, có hướng) ==")
t, c, rows = dp_levels([1, 2, 3], LECTURE, lambda i: str(i + 1), sname="1")
for size, items in rows:
    print(f"  |S| = {size}: " + "; ".join(items))
g = greedy_nn([1, 2, 3], LECTURE)
print(f"  G2 Held–Karp DP  : {' → '.join(str(x + 1) for x in t)} = {c:g}")
print(f"  G1 NN Greedy     : {' → '.join(str(x + 1) for x in g)} = {tour_cost(g, LECTURE):g}")

vd = [1, 4, 5, 27]
print("\n== 2. Tour Đà Lạt:", ", ".join(net.name(i) for i in vd), "==")
tc = []; t1 = greedy_nn(vd, E, trace=tc)
print("  G1 Nearest Neighbor Greedy (chi phí kWh của từng ứng viên):")
for cur, best, sc in tc:
    print(f"    tại {code(cur):5}: " + ", ".join(f"{code(j)}={v:.2f}" for j, v in sorted(sc.items(), key=lambda x: x[1])) + f"  → {code(best)}")
t2, c2, rows = dp_levels(vd, E, code)
print("  G2 Held–Karp DP – dòng cuối của bảng d(i, S):")
print("    " + rows[-1][1][0])
for nm, t in (("G1", t1), ("G2", t2)):
    m = tour_metrics(net, t); print(f"  {nm}: {' → '.join(code(x) for x in t)}: {m['km']:.1f} km, leo {m['leo']:.0f} m, {m['kwh']:.2f} kWh")

seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
V = make_instance(seed)
print(f"\n== 3. Bộ 4 điểm ngẫu nhiên (seed {seed}): " + ", ".join(net.name(i) for i in V) + " ==")
for nm, f in (("G1 NN Greedy", lambda: greedy_nn(V, E)), ("G2 Held–Karp DP", lambda: dp_tsp(V, E)[0])):
    t0 = time.perf_counter(); t = f(); us = (time.perf_counter() - t0) * 1e6; m = tour_metrics(net, t)
    print(f"  {nm:18}: {m['km']:6.1f} km · leo {m['leo']:5.0f} m · {m['kwh']:6.2f} kWh · {us:7.1f} µs   {' → '.join(code(x) for x in t)}")

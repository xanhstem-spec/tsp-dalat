"""Demo tại chỗ (vài giây): python demo.py [seed]
In vết chạy ví dụ 4 điểm, rồi so sánh G1, G2 với lời giải tối ưu (vét cạn 24 thứ tự) trên một bộ 4 điểm ngẫu nhiên."""
import sys, time
from src.model import Network, tour_metrics
from src.algorithms import greedy_nn, greedy_return, brute_force
from src.instances import make_instance

LAM = 0.9
net = Network(); D, E = net.D, net.E
code = net.code
vd = [1, 4, 5, 27]
print("== Ví dụ 4 điểm:", ", ".join(net.name(i) for i in vd), "==")
for name, f in (("G1 Greedy Algorithm", lambda tc: greedy_nn(vd, D, trace=tc)),
                (f"G2 Return-Aware Greedy λ={LAM}", lambda tc: greedy_return(vd, D, LAM, trace=tc))):
    tc = []; t = f(tc); m = tour_metrics(net, t); print(name)
    for cur, best, sc in tc:
        print(f"   tại {code(cur):5}: " + ", ".join(f"{code(j)}={v:.2f}" for j, v in sc.items()) + f"  → {code(best)}")
    print(f"   ⇒ {' → '.join(code(x) for x in t)}: {m['km']:.1f} km, leo {m['leo']:.0f} m, {m['kwh']:.2f} kWh")
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
V = make_instance(seed)
print(f"\n== Bộ 4 điểm ngẫu nhiên (seed {seed}): " + ", ".join(net.name(i) for i in V) + " ==")
for name, f in (("G1", lambda: greedy_nn(V, D)), ("G2", lambda: greedy_return(V, D, LAM)), ("Tối ưu*", lambda: brute_force(V, E)[0])):
    t0 = time.perf_counter(); t = f(); us = (time.perf_counter() - t0) * 1e6; m = tour_metrics(net, t)
    print(f"  {name:8}: {m['km']:6.1f} km · leo {m['leo']:5.0f} m · {m['kwh']:6.2f} kWh · {us:7.1f} µs   {' → '.join(code(x) for x in t)}")
print("  (*) Tối ưu = vét cạn 24 thứ tự, chỉ dùng làm thước đo.")

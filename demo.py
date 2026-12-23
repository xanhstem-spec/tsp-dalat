"""Demo tại chỗ (vài giây): python demo.py [số điểm] [seed]
In vết chạy ví dụ 4 điểm, rồi so sánh G1, G2 và lời giải tối ưu trên một tập điểm ngẫu nhiên."""
import sys, time, random
from src.model import Network, tour_metrics
from src.algorithms import greedy_nn, greedy_return, held_karp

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
n = int(sys.argv[1]) if len(sys.argv) > 1 else 10; seed = int(sys.argv[2]) if len(sys.argv) > 2 else 2026
V = sorted(random.Random(seed).sample(range(1, net.n), n))
print(f"\n== {n} điểm ngẫu nhiên (seed {seed}) ==")
algs = [("G1", lambda: greedy_nn(V, D)), ("G2", lambda: greedy_return(V, D, LAM))]
if n <= 12: algs.append(("Tối ưu", lambda: held_karp(V, E)[0]))
for name, f in algs:
    t0 = time.perf_counter(); t = f(); ms = (time.perf_counter() - t0) * 1000; m = tour_metrics(net, t)
    print(f"  {name:7}: {m['km']:6.1f} km · leo {m['leo']:5.0f} m · {m['kwh']:6.2f} kWh · {ms:8.2f} ms   {' → '.join(code(x) for x in t)}")

"""Toàn bộ thực nghiệm. Kết quả ghi vào results/ (CSV, TXT, JSON) và figures/ (PNG)."""
import csv, json, math, os, platform, random, statistics, subprocess, sys, time
from itertools import combinations
import numpy as np
from scipy import stats
from .model import Network, PARAMS, tour_metrics
from .algorithms import greedy_nn, greedy_return, held_karp, tour_cost, is_valid_tour
from .instances import SIZES, make_instance, make_synthetic, calibrate

R = "results"; FG = "figures"
LAMBDAS = [0.0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.2, 1.5]
VD = [1, 4, 5, 27]                                      # ví dụ tay: Chợ, Dinh III, Thiền viện Trúc Lâm, Ga cáp treo Robin
LAM_VD = 0.9
CASE = [1, 2, 4, 5, 6, 7, 8, 10, 12, 13, 15, 23]       # tour 1 ngày: 12 điểm nổi tiếng


def timed(f, *a, reps=5):
    ts = []
    for _ in range(reps):
        t0 = time.perf_counter(); out = f(*a); ts.append(time.perf_counter() - t0)
    return out, statistics.median(ts) * 1000


def machine_info():
    lines = [f"Python {platform.python_version()} · {platform.platform()}",
             f"numpy {np.__version__} · scipy {__import__('scipy').__version__}"]
    try:
        cpu = subprocess.run(["lscpu"], capture_output=True, text=True).stdout
        for k in ("Model name", "CPU(s)"):
            for ln in cpu.splitlines():
                if ln.startswith(k + ":"): lines.append(ln.strip())
    except Exception:
        lines.append(f"CPU: {platform.processor()} ({os.cpu_count()} lõi)")
    try:
        mem = open("/proc/meminfo").readline().split()[1]; lines.append(f"RAM: {int(mem)/1024/1024:.1f} GB")
    except Exception: pass
    return lines


def wilcoxon_report(x, y, name):
    """Wilcoxon cặp đôi hai phía và một phía (x > y, tức G2 nhỏ hơn); r = Z/√N với N = số cặp khác 0."""
    x = np.asarray(x, float); y = np.asarray(y, float); d = x - y
    nz = int(np.sum(np.abs(d) > 1e-9))
    base = dict(metric=name, n=len(d), n_khac0=nz, tb_g1=float(np.mean(x)), tb_g2=float(np.mean(y)),
                med_diff=float(np.median(d)), thang=int(np.sum(d > 1e-9)), hoa=int(np.sum(np.abs(d) <= 1e-9)), thua=int(np.sum(d < -1e-9)))
    if nz == 0:
        return {**base, "W": float("nan"), "p_2phia": 1.0, "p_1phia": 1.0, "r": 0.0}
    w2 = stats.wilcoxon(x, y, alternative="two-sided", method="approx", zero_method="wilcox")
    w1 = stats.wilcoxon(x, y, alternative="greater", method="approx", zero_method="wilcox")
    z = stats.norm.isf(w2.pvalue / 2)
    return {**base, "W": float(w2.statistic), "p_2phia": float(w2.pvalue), "p_1phia": float(w1.pvalue), "r": float(z / math.sqrt(nz))}


def write_csv(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)


def run(quick=False):
    os.makedirs(R, exist_ok=True); os.makedirs(FG, exist_ok=True)
    log = open(f"{R}/summary.txt", "w", encoding="utf-8")
    def say(*a):
        s = " ".join(str(x) for x in a); print(s); log.write(s + "\n"); log.flush()

    net = Network(); D, UP, E = net.D, net.UP, net.E
    say("=== CẤU HÌNH MÁY ==="); [say("  " + l) for l in machine_info()]
    say("  Tham số mô hình:", PARAMS)
    say(f"  Dữ liệu: {net.n} điểm (0 = Ga Đà Lạt), độ cao {min(net.H):.0f}–{max(net.H):.0f} m; 100 m leo ≈ {100*PARAMS['b']/PARAMS['a']:.1f} km đường bằng")
    out = dict(params=PARAMS)

    # ---------- 1. Ví dụ chạy tay ----------
    say("\n=== [1] VÍ DỤ CHẠY TAY (4 điểm) ===")
    vd = VD
    say("  Các điểm: " + ", ".join(f"{net.code(i)} = {net.name(i)} ({net.H[i]:.0f} m)" for i in [0] + vd))
    say("  Ma trận km và kWh (hàng = đi từ, cột = đến):")
    for i in [0] + vd:
        say(f"    {net.code(i):5} " + "  ".join(f"{net.code(j)}:{D[i][j]:5.2f}km/{E[i][j]:4.2f}kWh" for j in [0] + vd if j != i))
    for nm, f in (("G1 Greedy Algorithm", lambda tc: greedy_nn(vd, D, trace=tc)),
                  (f"G2 Return-Aware Greedy (λ = {LAM_VD})", lambda tc: greedy_return(vd, D, LAM_VD, trace=tc))):
        tc = []; t = f(tc); m = tour_metrics(net, t)
        say(f"  {nm}:")
        for cur, best, sc in tc:
            say(f"    tại {net.code(cur)}: " + ", ".join(f"{net.code(j)}={v:.2f}" for j, v in sc.items()) + f"  → chọn {net.code(best)}")
        say(f"    ⇒ {' → '.join(net.code(x) for x in t)}: {m['km']:.2f} km, leo {m['leo']:.0f} m, {m['kwh']:.2f} kWh")
    hk, _ = held_karp(vd, E); m = tour_metrics(net, hk)
    say(f"  Tối ưu (Held–Karp): {' → '.join(net.code(x) for x in hk)}: {m['km']:.2f} km, leo {m['leo']:.0f} m, {m['kwh']:.2f} kWh")

    # ---------- 2. Tinh chỉnh λ ----------
    say("\n=== [2] TINH CHỈNH λ trên 24 bộ tinh chỉnh (seed 1000–1023, cỡ S/M/L/XL xen kẽ) ===")
    tune = []
    for sd in (range(1000, 1012) if quick else range(1000, 1024)):
        size = list(SIZES)[sd % 4]; V = make_instance(sd, SIZES[size])
        g1 = tour_metrics(net, greedy_nn(V, D))
        for lam in LAMBDAS:
            m = tour_metrics(net, greedy_return(V, D, lam))
            mk = tour_metrics(net, greedy_return(V, E, lam))             # đối chứng: G2 tính điểm theo kWh địa hình
            tune.append(dict(seed=sd, size=size, n=len(V), lam=lam, kwh=round(m["kwh"], 4), km=round(m["km"], 4),
                             leo=round(m["leo"], 1), kwh_g1=round(g1["kwh"], 4), kwh_g2kwh=round(mk["kwh"], 4)))
    write_csv(f"{R}/tuning.csv", tune)
    agg = {}
    for lam in LAMBDAS:
        rr = [r for r in tune if r["lam"] == lam]
        agg[lam] = (np.mean([r["kwh"] for r in rr]), np.mean([r["km"] for r in rr]), np.mean([r["leo"] for r in rr]),
                    np.mean([r["kwh"] / r["kwh_g1"] for r in rr]))
        say(f"  λ={lam:<5} Ē={agg[lam][0]:7.3f} kWh  km̄={agg[lam][1]:6.2f}  leō={agg[lam][2]:6.0f} m  Ē/Ē_G1={agg[lam][3]:.3f}")
    lam_star = min(LAMBDAS, key=lambda l: agg[l][0]); say(f"  ⇒ chọn λ* = {lam_star}")
    aggk = {lam: np.mean([r["kwh_g2kwh"] for r in tune if r["lam"] == lam]) for lam in LAMBDAS}
    lam_kwh = min(LAMBDAS, key=lambda l: aggk[l])
    say(f"  Đối chứng G2 tính điểm theo kWh địa hình: λ tốt nhất = {lam_kwh}, Ē = {aggk[lam_kwh]:.3f} kWh")
    out["lam_star"] = lam_star; out["lam_kwh"] = lam_kwh; out["tuning"] = {str(k): v for k, v in agg.items()}
    out["tuning_kwh"] = {str(k): v for k, v in aggk.items()}

    # ---------- 3. Thực nghiệm chính + Wilcoxon ----------
    per = 10 if quick else 30
    say(f"\n=== [3] THỰC NGHIỆM CHÍNH: 4 cỡ × {per} bộ (seed 2000+), G1 vs G2(λ*={lam_star}) ===")
    rows = []
    for si, (size, n) in enumerate(SIZES.items()):
        for i in range(per):
            sd = 2000 + 100 * si + i; V = make_instance(sd, n)
            t1, ms1 = timed(greedy_nn, V, D); t2, ms2 = timed(greedy_return, V, D, lam_star)
            assert is_valid_tour(t1, V) and is_valid_tour(t2, V)
            m1, m2 = tour_metrics(net, t1), tour_metrics(net, t2)
            rows.append(dict(size=size, seed=sd, n=n, kwh_g1=round(m1["kwh"], 4), kwh_g2=round(m2["kwh"], 4),
                             km_g1=round(m1["km"], 3), km_g2=round(m2["km"], 3), leo_g1=round(m1["leo"], 1), leo_g2=round(m2["leo"], 1),
                             phut_g1=round(m1["phut"], 1), phut_g2=round(m2["phut"], 1), ms_g1=round(ms1, 4), ms_g2=round(ms2, 4)))
    write_csv(f"{R}/test.csv", rows)
    summ = []
    for size in list(SIZES) + ["Tất cả"]:
        rr = rows if size == "Tất cả" else [r for r in rows if r["size"] == size]
        s = {k: float(np.mean([r[k] for r in rr])) for k in rows[0] if k not in ("size", "seed")}
        s["size"] = size; summ.append(s)
        say(f"  Cỡ {size:6}: n={s['n']:.0f}  kWh G1={s['kwh_g1']:.3f} G2={s['kwh_g2']:.3f} ({(s['kwh_g2']/s['kwh_g1']-1)*100:+.1f}%)"
            f"  km G1={s['km_g1']:.2f} G2={s['km_g2']:.2f} ({(s['km_g2']/s['km_g1']-1)*100:+.1f}%)"
            f"  leo G1={s['leo_g1']:.0f} G2={s['leo_g2']:.0f} m  ms G1={s['ms_g1']:.4f} G2={s['ms_g2']:.4f}")
    out["main"] = summ
    st = []
    for size in list(SIZES) + ["Tất cả"]:
        rr = rows if size == "Tất cả" else [r for r in rows if r["size"] == size]
        for m, a, b in (("điện năng (kWh)", "kwh_g1", "kwh_g2"), ("quãng đường (km)", "km_g1", "km_g2"),
                        ("độ cao phải leo (m)", "leo_g1", "leo_g2"), ("thời gian chạy (ms)", "ms_g1", "ms_g2")):
            st.append({"co": size, **wilcoxon_report([r[a] for r in rr], [r[b] for r in rr], m)})
    write_csv(f"{R}/wilcoxon.csv", st)
    say("  Kiểm định Wilcoxon cặp đôi (α = 0,05); thắng = G2 nhỏ hơn G1")
    for d in st:
        say(f"   [{d['co']:6}] {d['metric']:21} G2 nhỏ hơn/hòa/lớn hơn={d['thang']}/{d['hoa']}/{d['thua']}"
            f"  W={d['W']:.1f}  p2={d['p_2phia']:.2e}  p1={d['p_1phia']:.2e}  r={d['r']:.2f}  → {'BÁC H0' if d['p_2phia'] < 0.05 else 'không bác H0'}")
    out["wilcoxon"] = st

    # ---------- 3b. Friedman 3 cấu hình ----------
    say(f"\n=== [3b] FRIEDMAN cho 4 cấu hình trên cùng {4*per} bộ, chỉ tiêu kWh: G1; G1-kWh = láng giềng gần nhất theo kWh;"
        f" G2-kWh(λ = {lam_kwh}) = G2 tính điểm theo kWh; G2(λ* = {lam_star}) ===")
    J = {"G1": [], "G1-kWh": [], f"G2-kWh(λ={lam_kwh})": [], f"G2(λ*={lam_star})": []}
    for si, (size, n) in enumerate(SIZES.items()):
        for i in range(per):
            V = make_instance(2000 + 100 * si + i, n)
            J["G1"].append(tour_cost(greedy_nn(V, D), E))
            J["G1-kWh"].append(tour_cost(greedy_nn(V, E), E))
            J[f"G2-kWh(λ={lam_kwh})"].append(tour_cost(greedy_return(V, E, lam_kwh), E))
            J[f"G2(λ*={lam_star})"].append(tour_cost(greedy_return(V, D, lam_star), E))
    fr = stats.friedmanchisquare(*J.values())
    ranks = np.mean([stats.rankdata([J[k][i] for k in J]) for i in range(len(J["G1"]))], axis=0)
    say(f"  χ²_F = {fr.statistic:.2f}, p = {fr.pvalue:.2e}  → {'BÁC H0: có khác biệt' if fr.pvalue < 0.05 else 'không bác H0'}")
    say("  Hạng trung bình (1 = tốt nhất): " + ", ".join(f"{k} {r:.2f}" for k, r in zip(J, ranks)))
    names = list(J); pairs = [(a, b) for a in range(4) for b in range(a + 1, 4)]; raw = []; m_ = len(pairs)
    for a, b in pairs:
        d = np.array(J[names[a]]) - np.array(J[names[b]])
        p = stats.wilcoxon(J[names[a]], J[names[b]], method="approx").pvalue if np.any(np.abs(d) > 1e-9) else 1.0
        raw.append(p)
    order = np.argsort(raw); holm = [0.0] * m_; prev = 0.0
    for rank_, idx in enumerate(order):
        prev = max(prev, min(1.0, raw[idx] * (m_ - rank_))); holm[idx] = prev
    post = []
    for (a, b), p, ph in zip(pairs, raw, holm):
        say(f"  Hậu kiểm Wilcoxon {names[a]} vs {names[b]}: p = {p:.2e}, Holm = {ph:.2e}")
        post.append(dict(cap=f"{names[a]} – {names[b]}", p=p, p_holm=ph))
    write_csv(f"{R}/friedman.csv", [dict(cau_hinh=k, hang_tb=round(float(r), 3), kwh_tb=round(float(np.mean(J[k])), 4)) for k, r in zip(J, ranks)])
    out["friedman"] = dict(chi2=fr.statistic, p=fr.pvalue, ranks={k: float(r) for k, r in zip(J, ranks)},
                           mean={k: float(np.mean(v)) for k, v in J.items()}, post=post)

    # ---------- 4. Thời gian chạy theo n ----------
    detour, beta = calibrate(net)
    say(f"\n=== [4] THỜI GIAN CHẠY THEO n (bộ tổng hợp: hệ số đường vòng {detour:.2f}, β = {beta:.2f} m leo/km) ===")
    sc = []
    for n in ([100, 200, 400, 800] if quick else [100, 200, 400, 800, 1600]):
        V, Ds, Cs = make_synthetic(net, n)
        _, t1 = timed(greedy_nn, V, Ds, reps=3); _, t2 = timed(greedy_return, V, Ds, lam_star, reps=3)
        sc.append(dict(n=n, ms_g1=round(t1, 2), ms_g2=round(t2, 2)))
        say(f"  n={n:6d}   ms: G1={t1:10.2f}  G2={t2:10.2f}  (G2/G1 = {t2/t1:.2f})")
    hk_t = []
    for n in range(4, (10 if quick else 13)):
        V = make_instance(500 + n, n); _, t = timed(held_karp, V, E, reps=1); hk_t.append(dict(n=n, ms=round(t, 2)))
        say(f"  Held–Karp n={n:3d}: {t:10.1f} ms")
    write_csv(f"{R}/scaling.csv", sc); write_csv(f"{R}/scaling_hk.csv", hk_t)
    xs = np.log([r["n"] for r in sc]); s1 = np.polyfit(xs, np.log([r["ms_g1"] for r in sc]), 1)[0]; s2 = np.polyfit(xs, np.log([r["ms_g2"] for r in sc]), 1)[0]
    say(f"  Hệ số góc log–log: G1 ≈ {s1:.2f}, G2 ≈ {s2:.2f} (≈ 2 nghĩa là bậc hai)")
    out["scaling"] = dict(rows=sc, hk=hk_t, slope_g1=s1, slope_g2=s2, detour=detour, beta=beta)

    # ---------- 5. So với tối ưu ----------
    N = 100 if quick else 300
    say(f"\n=== [5] SO VỚI LỜI GIẢI TỐI ƯU (Held–Karp) TRÊN {N} BỘ NHỎ 5–11 ĐIỂM ===")
    rnd = random.Random(99); o1 = o2 = 0; g1s, g2s = [], []
    for _ in range(N):
        V = sorted(rnd.sample(range(1, 28), rnd.randint(5, 11)))
        _, opt = held_karp(V, E)
        a = tour_cost(greedy_nn(V, D), E); b = tour_cost(greedy_return(V, D, lam_star), E)
        o1 += a <= opt + 1e-9; o2 += b <= opt + 1e-9; g1s.append((a / opt - 1) * 100); g2s.append((b / opt - 1) * 100)
    say(f"  Đạt tối ưu: G1 {o1}/{N} ({o1/N:.0%}), G2 {o2}/{N} ({o2/N:.0%})")
    say(f"  Sai lệch so với tối ưu: G1 trung bình {np.mean(g1s):.1f}% (tối đa {max(g1s):.1f}%), G2 trung bình {np.mean(g2s):.1f}% (tối đa {max(g2s):.1f}%)")
    out["optimal"] = dict(N=N, opt_g1=o1, opt_g2=o2, gap_g1=float(np.mean(g1s)), gap_g2=float(np.mean(g2s)),
                          max_g1=float(max(g1s)), max_g2=float(max(g2s)), gaps_g1=g1s, gaps_g2=g2s)

    # ---------- 6. Bỏ qua địa hình ----------
    say("\n=== [6] NẾU LẬP KẾ HOẠCH BỎ QUA ĐỊA HÌNH ===")
    exc, und = [], []
    for sd in range(3000, 3000 + (30 if quick else 100)):
        V = make_instance(sd, 10)
        tk, _ = held_karp(V, D); te, oe = held_karp(V, E)
        exc.append((tour_cost(tk, E) / oe - 1) * 100)
        t1 = greedy_nn(V, D); und.append((1 - tour_cost(t1, net.E_flat) / tour_cost(t1, E)) * 100)
    say(f"  (a) Lộ trình NGẮN NHẤT theo km tốn điện hơn lộ trình tối ưu theo kWh trung bình {np.mean(exc):.1f}% (tối đa {max(exc):.1f}%), "
        f"khác nhau ở {sum(e > 1e-6 for e in exc)}/{len(exc)} bộ")
    say(f"  (b) Ước tính điện năng chỉ theo km (a·km, bỏ qua độ leo) thấp hơn thực tế trung bình {np.mean(und):.1f}%")
    out["flat"] = dict(excess=float(np.mean(exc)), excess_max=float(max(exc)), differ=int(sum(e > 1e-6 for e in exc)), N=len(exc), under=float(np.mean(und)))

    # ---------- 7. Case study ----------
    say("\n=== [7] CASE STUDY: tour 1 ngày 12 điểm nổi tiếng ===")
    cs = {}
    for nm, t in (("G1", greedy_nn(CASE, D)), ("G2", greedy_return(CASE, D, lam_star)), ("Tối ưu", held_karp(CASE, E)[0])):
        m = tour_metrics(net, t); cs[nm] = dict(tour=t, **m)
        say(f"  {nm:7}: {' → '.join(net.code(x) for x in t)}")
        say(f"           {m['km']:.1f} km, {m['phut']:.0f} phút chạy xe, leo {m['leo']:.0f} m, {m['kwh']:.2f} kWh")
    out["case"] = cs
    json.dump(out, open(f"{R}/results.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1, default=float)
    log.close()
    from . import plots
    plots.make_all(net, out)


if __name__ == "__main__":
    run("--quick" in sys.argv)

"""Toàn bộ thực nghiệm. Kết quả ghi vào results/ (CSV, TXT, JSON) và figures/ (PNG)."""
import csv, json, math, os, platform, random, statistics, subprocess, sys, time
from itertools import combinations
import numpy as np
from scipy import stats
from .model import Network, PARAMS, tour_metrics
from .algorithms import greedy_nn, greedy_return, brute_force, tour_cost, is_valid_tour
from .instances import N_POINTS, ATTRACTIONS, distinct_instances, make_synthetic, calibrate

R = "results"; FG = "figures"
LAMBDAS = [0.0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.2, 1.5]
VD = [1, 4, 5, 27]                                      # ví dụ tay: Chợ, Dinh III, Thiền viện Trúc Lâm, Ga cáp treo Robin
LAM_VD = 0.9
CASE = [2, 6, 15, 23]                                   # tour phổ biến: Hồ Xuân Hương, Datanla, Prenn, Langbiang
N_TUNE, N_TEST = 60, 120                                # số bộ 4 điểm: tinh chỉnh λ / kiểm định


def timed(f, *a, reps=5, inner=1):
    """Trung vị của reps lần đo; mỗi lần chạy inner lượt (để đo được thời gian cỡ micro-giây). Trả về ms/lượt."""
    ts = []
    for _ in range(reps):
        t0 = time.perf_counter()
        for _ in range(inner): out = f(*a)
        ts.append((time.perf_counter() - t0) / inner)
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
    for f in ("friedman.csv", "scaling_hk.csv"):                         # tệp của phiên bản cũ
        if os.path.exists(f"{R}/{f}"): os.remove(f"{R}/{f}")
    log = open(f"{R}/summary.txt", "w", encoding="utf-8")
    def say(*a):
        s = " ".join(str(x) for x in a); print(s); log.write(s + "\n"); log.flush()

    net = Network(); D, UP, E = net.D, net.UP, net.E
    say("=== CẤU HÌNH MÁY ==="); [say("  " + l) for l in machine_info()]
    say("  Tham số mô hình:", PARAMS)
    say(f"  Dữ liệu: {net.n} điểm (0 = Ga Đà Lạt), độ cao {min(net.H):.0f}–{max(net.H):.0f} m; 100 m leo ≈ {100*PARAMS['b']/PARAMS['a']:.1f} km đường bằng")
    say(f"  Mỗi bộ dữ liệu: Ga Đà Lạt + {N_POINTS} điểm tham quan chọn ngẫu nhiên trong 27 điểm (có {math.comb(27, N_POINTS)} bộ khác nhau)")
    out = dict(params=PARAMS, n_points=N_POINTS)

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
    bf, _ = brute_force(vd, E); m = tour_metrics(net, bf)
    say(f"  Tối ưu (vét cạn 24 thứ tự): {' → '.join(net.code(x) for x in bf)}: {m['km']:.2f} km, leo {m['leo']:.0f} m, {m['kwh']:.2f} kWh")

    # ---------- 2. Tinh chỉnh λ ----------
    tune_sets = distinct_instances(range(1000, 1000 + (30 if quick else N_TUNE)))
    say(f"\n=== [2] TINH CHỈNH λ trên {len(tune_sets)} bộ 4 điểm (seed 1000+) ===")
    tune = []
    for sd, V in tune_sets:
        g1 = tour_metrics(net, greedy_nn(V, D))
        for lam in LAMBDAS:
            m = tour_metrics(net, greedy_return(V, D, lam))
            tune.append(dict(seed=sd, lam=lam, kwh=round(m["kwh"], 4), km=round(m["km"], 4), leo=round(m["leo"], 1), kwh_g1=round(g1["kwh"], 4)))
    write_csv(f"{R}/tuning.csv", tune)
    agg = {}
    for lam in LAMBDAS:
        rr = [r for r in tune if r["lam"] == lam]
        agg[lam] = (float(np.mean([r["kwh"] for r in rr])), float(np.mean([r["km"] for r in rr])), float(np.mean([r["leo"] for r in rr])),
                    float(np.mean([r["kwh"] / r["kwh_g1"] for r in rr])), sum(r["kwh"] < r["kwh_g1"] - 1e-9 for r in rr), sum(r["kwh"] > r["kwh_g1"] + 1e-9 for r in rr))
        say(f"  λ={lam:<5} Ē={agg[lam][0]:7.3f} kWh  km̄={agg[lam][1]:6.2f}  leō={agg[lam][2]:6.0f} m  Ē/Ē_G1={agg[lam][3]:.3f}  tốt hơn/kém hơn G1 = {agg[lam][4]}/{agg[lam][5]}")
    lam_star = min(LAMBDAS, key=lambda l: (round(agg[l][0], 6), l)); say(f"  ⇒ chọn λ* = {lam_star}")
    out["lam_star"] = lam_star; out["tuning"] = {str(k): v for k, v in agg.items()}; out["n_tune"] = len(tune_sets)

    # ---------- 3. Thực nghiệm chính + Wilcoxon ----------
    test_sets = distinct_instances(range(2000, 2400), exclude=[V for _, V in tune_sets])[: (40 if quick else N_TEST)]
    say(f"\n=== [3] THỰC NGHIỆM CHÍNH: {len(test_sets)} bộ 4 điểm (seed 2000+, không trùng tập tinh chỉnh), G1 vs G2(λ*={lam_star}) ===")
    rows = []
    for sd, V in test_sets:
        t1, ms1 = timed(greedy_nn, V, D, inner=200); t2, ms2 = timed(greedy_return, V, D, lam_star, inner=200)
        assert is_valid_tour(t1, V) and is_valid_tour(t2, V)
        m1, m2 = tour_metrics(net, t1), tour_metrics(net, t2); to, opt = brute_force(V, E)
        rows.append(dict(seed=sd, diem="-".join(net.code(v) for v in V), kwh_g1=round(m1["kwh"], 4), kwh_g2=round(m2["kwh"], 4),
                         km_g1=round(m1["km"], 3), km_g2=round(m2["km"], 3), leo_g1=round(m1["leo"], 1), leo_g2=round(m2["leo"], 1),
                         phut_g1=round(m1["phut"], 1), phut_g2=round(m2["phut"], 1), us_g1=round(ms1 * 1000, 3), us_g2=round(ms2 * 1000, 3),
                         kwh_opt=round(opt, 4), ve_g1=round(D[t1[-2]][0], 3), ve_g2=round(D[t2[-2]][0], 3), xa_nhat=round(max(D[0][v] for v in V), 3)))
    write_csv(f"{R}/test.csv", rows)
    s = {k: float(np.mean([r[k] for r in rows])) for k in rows[0] if k not in ("seed", "diem")}
    say(f"  Trung bình: kWh G1={s['kwh_g1']:.3f} G2={s['kwh_g2']:.3f} ({(s['kwh_g2']/s['kwh_g1']-1)*100:+.1f}%)"
        f"  km G1={s['km_g1']:.2f} G2={s['km_g2']:.2f} ({(s['km_g2']/s['km_g1']-1)*100:+.1f}%)"
        f"  leo G1={s['leo_g1']:.0f} G2={s['leo_g2']:.0f} m  phút G1={s['phut_g1']:.1f} G2={s['phut_g2']:.1f}  µs G1={s['us_g1']:.2f} G2={s['us_g2']:.2f}")
    out["main"] = s; out["n_test"] = len(rows)
    st = []
    for m, a, b in (("điện năng (kWh)", "kwh_g1", "kwh_g2"), ("quãng đường (km)", "km_g1", "km_g2"),
                    ("độ cao phải leo (m)", "leo_g1", "leo_g2"), ("thời gian chạy xe (phút)", "phut_g1", "phut_g2"), ("thời gian tính (µs)", "us_g1", "us_g2")):
        st.append(wilcoxon_report([r[a] for r in rows], [r[b] for r in rows], m))
    write_csv(f"{R}/wilcoxon.csv", st)
    say("  Kiểm định Wilcoxon cặp đôi (α = 0,05); thắng = G2 nhỏ hơn G1; H0: trung vị hiệu G1 − G2 bằng 0")
    for d in st:
        say(f"   {d['metric']:25} G2 nhỏ hơn/hòa/lớn hơn={d['thang']}/{d['hoa']}/{d['thua']}  N'={d['n_khac0']}"
            f"  W={d['W']:.1f}  p2={d['p_2phia']:.2e}  p1={d['p_1phia']:.2e}  r={d['r']:.2f}  → {'BÁC H0' if d['p_2phia'] < 0.05 else 'không bác H0'}")
    out["wilcoxon"] = st

    # ---------- 3b. Kiểm tra trên toàn bộ 17.550 bộ ----------
    say(f"\n=== [3b] KIỂM TRA ĐỘ VỮNG: TOÀN BỘ {math.comb(27, N_POINTS)} BỘ 4 ĐIỂM ===")
    allr = {lam: [0.0, 0, 0, 0] for lam in LAMBDAS}; tot1 = 0.0; NALL = 0
    for V in combinations(ATTRACTIONS, N_POINTS):
        V = list(V); c1 = tour_cost(greedy_nn(V, D), E); tot1 += c1; NALL += 1
        for lam in LAMBDAS:
            c2 = tour_cost(greedy_return(V, D, lam), E); a_ = allr[lam]; a_[0] += c2
            a_[1] += c2 < c1 - 1e-9; a_[2] += abs(c2 - c1) <= 1e-9; a_[3] += c2 > c1 + 1e-9
    for lam in LAMBDAS:
        a_ = allr[lam]
        say(f"  λ={lam:<5} Ē={a_[0]/NALL:7.3f} kWh ({(a_[0]/tot1-1)*100:+.2f}% so với G1)  G2 tốt hơn/hòa/kém = {a_[1]}/{a_[2]}/{a_[3]}")
    lam_all = min(LAMBDAS, key=lambda l: allr[l][0])
    say(f"  G1: Ē = {tot1/NALL:.3f} kWh. λ tốt nhất trên toàn bộ = {lam_all} (λ* chọn từ {len(tune_sets)} bộ = {lam_star})")
    out["all"] = dict(N=NALL, kwh_g1=tot1 / NALL, lam_best=lam_all, rows={str(l): dict(kwh=v[0] / NALL, better=v[1], tie=v[2], worse=v[3]) for l, v in allr.items()})

    # ---------- 4. Khi nào G2 tốt hơn ----------
    say("\n=== [4] KHI NÀO G2 TỐT HƠN G1? ===")
    gain = np.array([(r["kwh_g1"] - r["kwh_g2"]) / r["kwh_g1"] * 100 for r in rows]); ve = np.array([r["ve_g1"] for r in rows])
    rho = stats.spearmanr(ve, gain)
    say(f"  Tương quan Spearman giữa độ dài chặng về Ga của G1 và % điện năng G2 tiết kiệm: ρ = {rho.statistic:.2f}, p = {rho.pvalue:.2e}")
    groups = []
    for nm, lo, hi in (("chặng về < 4 km", 0, 4), ("4–8 km", 4, 8), ("≥ 8 km", 8, 1e9)):
        idx = [i for i in range(len(rows)) if lo <= ve[i] < hi]
        if not idx: continue
        g = dict(nhom=nm, so_bo=len(idx), tiet_kiem=float(np.mean(gain[idx])), g2_tot=int(sum(gain[i] > 1e-7 for i in idx)),
                 hoa=int(sum(abs(gain[i]) <= 1e-7 for i in idx)), g2_kem=int(sum(gain[i] < -1e-7 for i in idx)))
        groups.append(g)
        say(f"  {nm:16}: {g['so_bo']:3} bộ, G2 tiết kiệm TB {g['tiet_kiem']:5.1f}%, G2 tốt hơn/hòa/kém = {g['g2_tot']}/{g['hoa']}/{g['g2_kem']}")
    out["when"] = dict(rho=float(rho.statistic), p=float(rho.pvalue), groups=groups,
                       ve_g1=float(np.mean([r["ve_g1"] for r in rows])), ve_g2=float(np.mean([r["ve_g2"] for r in rows])))
    say(f"  Chặng cuối về Ga trung bình: G1 {out['when']['ve_g1']:.2f} km, G2 {out['when']['ve_g2']:.2f} km")

    # ---------- 5. So với tối ưu ----------
    say(f"\n=== [5] SO VỚI LỜI GIẢI TỐI ƯU (vét cạn 24 thứ tự, chỉ làm thước đo) TRÊN {len(rows)} BỘ KIỂM ĐỊNH ===")
    g1s = [(r["kwh_g1"] / r["kwh_opt"] - 1) * 100 for r in rows]; g2s = [(r["kwh_g2"] / r["kwh_opt"] - 1) * 100 for r in rows]
    o1 = sum(g <= 1e-6 for g in g1s); o2 = sum(g <= 1e-6 for g in g2s)
    say(f"  Đạt tối ưu: G1 {o1}/{len(rows)} ({o1/len(rows):.0%}), G2 {o2}/{len(rows)} ({o2/len(rows):.0%})")
    say(f"  Sai lệch so với tối ưu: G1 trung bình {np.mean(g1s):.1f}% (tối đa {max(g1s):.1f}%), G2 trung bình {np.mean(g2s):.1f}% (tối đa {max(g2s):.1f}%)")
    out["optimal"] = dict(N=len(rows), opt_g1=o1, opt_g2=o2, gap_g1=float(np.mean(g1s)), gap_g2=float(np.mean(g2s)),
                          max_g1=float(max(g1s)), max_g2=float(max(g2s)), gaps_g1=g1s, gaps_g2=g2s)

    # ---------- 6. Vai trò địa hình ----------
    say("\n=== [6] NẾU LẬP KẾ HOẠCH BỎ QUA ĐỊA HÌNH ===")
    exc, und = [], []
    for sd, V in test_sets:
        tk, _ = brute_force(V, D); _, oe = brute_force(V, E)
        exc.append((tour_cost(tk, E) / oe - 1) * 100)
        for t in (greedy_nn(V, D), greedy_return(V, D, lam_star)):
            und.append((1 - tour_cost(t, net.E_flat) / tour_cost(t, E)) * 100)
    say(f"  (a) Lộ trình NGẮN NHẤT theo km tốn điện hơn lộ trình tối ưu theo kWh trung bình {np.mean(exc):.2f}% (tối đa {max(exc):.1f}%), "
        f"khác nhau ở {sum(e > 1e-6 for e in exc)}/{len(exc)} bộ")
    say(f"  (b) Ước tính điện năng chỉ theo km (a·km, bỏ qua độ leo) thấp hơn thực tế trung bình {np.mean(und):.1f}%")
    out["flat"] = dict(excess=float(np.mean(exc)), excess_max=float(max(exc)), differ=int(sum(e > 1e-6 for e in exc)), N=len(exc), under=float(np.mean(und)))

    # ---------- 7. Thời gian chạy theo n ----------
    detour, beta = calibrate(net)
    say(f"\n=== [7] THỜI GIAN TÍNH THEO n (n = 4 trên dữ liệu thật; n lớn trên bộ tổng hợp: hệ số đường vòng {detour:.2f}, β = {beta:.2f} m leo/km) ===")
    sc = []
    for n in ([100, 200, 400, 800] if quick else [100, 200, 400, 800, 1600]):
        V, Ds, Cs = make_synthetic(net, n)
        _, t1 = timed(greedy_nn, V, Ds, reps=3); _, t2 = timed(greedy_return, V, Ds, lam_star, reps=3)
        sc.append(dict(n=n, ms_g1=round(t1, 3), ms_g2=round(t2, 3)))
        say(f"  n={n:6d}   ms: G1={t1:10.2f}  G2={t2:10.2f}  (G2/G1 = {t2/t1:.2f})")
    write_csv(f"{R}/scaling.csv", sc)
    xs = np.log([r["n"] for r in sc]); s1 = np.polyfit(xs, np.log([r["ms_g1"] for r in sc]), 1)[0]; s2 = np.polyfit(xs, np.log([r["ms_g2"] for r in sc]), 1)[0]
    say(f"  Hệ số góc log–log: G1 ≈ {s1:.2f}, G2 ≈ {s2:.2f} (≈ 2 nghĩa là bậc hai)")
    _, tb = timed(brute_force, VD, E, inner=50)
    say(f"  n = 4: G1 {s['us_g1']:.2f} µs, G2 {s['us_g2']:.2f} µs; vét cạn 24 thứ tự (thước đo) {tb*1000:.1f} µs")
    out["scaling"] = dict(rows=sc, slope_g1=s1, slope_g2=s2, detour=detour, beta=beta, us_bf=tb * 1000)

    # ---------- 8. Case study ----------
    say("\n=== [8] CASE STUDY: tour phổ biến 4 điểm – " + ", ".join(net.name(i) for i in CASE) + " ===")
    cs = {}
    for nm, t in (("G1", greedy_nn(CASE, D)), ("G2", greedy_return(CASE, D, lam_star)), ("Tối ưu", brute_force(CASE, E)[0])):
        m = tour_metrics(net, t); cs[nm] = dict(tour=t, **m)
        say(f"  {nm:7}: {' → '.join(net.code(x) for x in t)}: {m['km']:.1f} km, {m['phut']:.0f} phút chạy xe, leo {m['leo']:.0f} m, {m['kwh']:.2f} kWh")
    out["case"] = cs
    json.dump(out, open(f"{R}/results.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1, default=float)
    log.close()
    from . import plots
    plots.make_all(net, out)


if __name__ == "__main__":
    run("--quick" in sys.argv)

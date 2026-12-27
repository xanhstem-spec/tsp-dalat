"""Toàn bộ thực nghiệm. Kết quả ghi vào results/ (CSV, TXT, JSON) và figures/ (PNG)."""
import csv, json, math, os, platform, random, statistics, subprocess, sys, time
from itertools import combinations
import numpy as np
from scipy import stats
from .model import Network, PARAMS, tour_metrics
from .algorithms import greedy_nn, dp_tsp, tour_cost, is_valid_tour
from .instances import N_POINTS, ATTRACTIONS, distinct_instances, make_instance, make_synthetic, calibrate

R = "results"; FG = "figures"
VD = [1, 4, 5, 27]                                      # ví dụ tay: Chợ, Dinh III, Thiền viện Trúc Lâm, Ga cáp treo Robin
CASE = [2, 6, 15, 23]                                   # tour phổ biến: Hồ Xuân Hương, Datanla, Prenn, Langbiang
N_TEST = 120                                            # số bộ 4 điểm kiểm định
LECTURE = [[0, 10, 15, 20], [5, 0, 9, 10], [6, 13, 0, 12], [8, 8, 9, 0]]   # ví dụ bài giảng Chương 2 (đáp số 35)
PRICE = 2159.9                                          # giá bán lẻ điện bình quân EVN từ 1/11/2026, đồng/kWh (chưa VAT)
TOURS_PER_YEAR = 2 * 365                                # giả định: 1 xe chạy 2 tour mỗi ngày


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
    """Wilcoxon cặp đôi hai phía, một phía (x > y: G2 nhỏ hơn), kiểu Pratt (giữ cặp hòa) và kiểm định dấu; r = Z/√N', N' = số cặp khác 0."""
    x = np.asarray(x, float); y = np.asarray(y, float); d = x - y
    nz = int(np.sum(np.abs(d) > 1e-9))
    base = dict(metric=name, n=len(d), n_khac0=nz, tb_g1=float(np.mean(x)), tb_g2=float(np.mean(y)),
                med_diff=float(np.median(d)), thang=int(np.sum(d > 1e-9)), hoa=int(np.sum(np.abs(d) <= 1e-9)), thua=int(np.sum(d < -1e-9)))
    if nz == 0:
        return {**base, "W": float("nan"), "p_2phia": 1.0, "p_1phia": 1.0, "r": 0.0, "p_pratt": 1.0, "p_dau": 1.0}
    w2 = stats.wilcoxon(x, y, alternative="two-sided", method="approx", zero_method="wilcox")
    w1 = stats.wilcoxon(x, y, alternative="greater", method="approx", zero_method="wilcox")
    wp = stats.wilcoxon(x, y, alternative="two-sided", method="approx", zero_method="pratt")      # giữ cặp hòa khi xếp hạng
    sg = stats.binomtest(base["thang"], base["thang"] + base["thua"], 0.5, alternative="two-sided")  # kiểm định dấu
    z = stats.norm.isf(w2.pvalue / 2)
    return {**base, "W": float(w2.statistic), "p_2phia": float(w2.pvalue), "p_1phia": float(w1.pvalue), "r": float(z / math.sqrt(nz)),
            "p_pratt": float(wp.pvalue), "p_dau": float(sg.pvalue)}


def write_csv(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)


def holm(ps):
    order = sorted(range(len(ps)), key=lambda i: ps[i]); out = [0.0] * len(ps); prev = 0.0
    for r, i in enumerate(order):
        prev = max(prev, min(1.0, ps[i] * (len(ps) - r))); out[i] = prev
    return out


def dp_levels(V, C, names, s=0, sname="GA"):
    """In bảng d(i, S) theo |S| tăng dần như bài giảng; trả về danh sách dòng (|S|, chuỗi)."""
    tb = {}; tour, best = dp_tsp(V, C, s, table=tb); d, J, n = tb["d"], tb["J"], len(V)
    rows = []
    for size in range(n):
        items = []
        for S in range(1 << n):
            if bin(S).count("1") != size: continue
            for i in range(n):
                if (S >> i) & 1: continue
                Sname = "{" + ", ".join(names(V[k]) for k in range(n) if (S >> k) & 1) + "}" if S else "∅"
                items.append(f"d({names(V[i])}, {Sname}) = {d[S][i]:.2f}" + (f" [J = {names(V[J[S][i]])}]" if S else ""))
        rows.append((size, items))
    full = (1 << n) - 1
    cand = [f"{C[s][V[k]]:.2f} + {d[full ^ (1 << k)][k]:.2f}" for k in range(n)]
    rows.append((n, [f"d({sname}, V) = min{{{'; '.join(cand)}}} = {best:.2f} [J = {names(V[tb['first']])}]"]))
    return tour, best, rows


def run(quick=False):
    os.makedirs(R, exist_ok=True); os.makedirs(FG, exist_ok=True)
    for f in os.listdir(R):
        os.remove(os.path.join(R, f))                                    # xóa kết quả phiên bản cũ
    log = open(f"{R}/summary.txt", "w", encoding="utf-8")
    def say(*a):
        s = " ".join(str(x) for x in a); print(s); log.write(s + "\n"); log.flush()

    net = Network(); D, UP, E = net.D, net.UP, net.E; code = net.code
    say("=== CẤU HÌNH MÁY ==="); [say("  " + l) for l in machine_info()]
    say("  Tham số mô hình:", PARAMS)
    say(f"  Dữ liệu: {net.n} điểm (0 = Ga Đà Lạt), độ cao {min(net.H):.0f}–{max(net.H):.0f} m; 100 m leo ≈ {100*PARAMS['b']/PARAMS['a']:.1f} km đường bằng")
    say(f"  Mỗi bộ dữ liệu: Ga Đà Lạt + {N_POINTS} điểm tham quan chọn ngẫu nhiên trong 27 điểm (có {math.comb(27, N_POINTS)} bộ khác nhau)")
    say("  Cả hai thuật toán dùng cùng ma trận chi phí E (kWh). G1 = Nearest Neighbor Greedy, G2 = Held–Karp DP.")
    out = dict(params=PARAMS, n_points=N_POINTS, price=PRICE, tours_year=TOURS_PER_YEAR)

    # ---------- 1. Ví dụ bài giảng ----------
    say("\n=== [1] VÍ DỤ BÀI GIẢNG (Chương 2, mục 2.3.2): ma trận chi phí 4 thành phố, có hướng ===")
    nm1 = lambda i: str(i + 1)
    tl, cl, rows = dp_levels([1, 2, 3], LECTURE, nm1, sname="1")
    for size, items in rows:
        say(f"  |S| = {size}: " + "; ".join(items))
    tg = greedy_nn([1, 2, 3], LECTURE)
    say(f"  G2 Held–Karp DP  : {' → '.join(nm1(x) for x in tl)} = {cl:g}")
    say(f"  G1 NN Greedy     : {' → '.join(nm1(x) for x in tg)} = {tour_cost(tg, LECTURE):g}")
    out["lecture"] = dict(dp=tl, dp_cost=cl, g=tg, g_cost=tour_cost(tg, LECTURE), rows=rows)

    # ---------- 2. Ví dụ tay Đà Lạt ----------
    say("\n=== [2] VÍ DỤ ĐÀ LẠT 4 ĐIỂM ===")
    vd = VD
    say("  Các điểm: " + ", ".join(f"{code(i)} = {net.name(i)} ({net.H[i]:.0f} m)" for i in [0] + vd))
    say("  Ma trận kWh (hàng = đi từ, cột = đến):")
    for i in [0] + vd:
        say(f"    {code(i):5} " + "  ".join(f"{code(j)}:{E[i][j]:5.2f}" for j in [0] + vd if j != i))
    tc = []; t1 = greedy_nn(vd, E, trace=tc); m1 = tour_metrics(net, t1)
    say("  G1 Nearest Neighbor Greedy:")
    for cur, best, sc in tc:
        say(f"    tại {code(cur)}: " + ", ".join(f"{code(j)}={v:.2f}" for j, v in sorted(sc.items(), key=lambda x: x[1])) + f"  → chọn {code(best)}")
    say(f"    ⇒ {' → '.join(code(x) for x in t1)}: {m1['km']:.2f} km, leo {m1['leo']:.0f} m, {m1['kwh']:.2f} kWh")
    t2, c2, rows = dp_levels(vd, E, code)
    say("  G2 Held–Karp DP – bảng d(i, S) theo |S|:")
    for size, items in rows:
        say(f"    |S| = {size} ({len(items)} giá trị): " + "; ".join(items[:4]) + (" …" if len(items) > 4 else ""))
    m2 = tour_metrics(net, t2)
    say(f"    ⇒ {' → '.join(code(x) for x in t2)}: {m2['km']:.2f} km, leo {m2['leo']:.0f} m, {m2['kwh']:.2f} kWh")
    out["vd"] = dict(g1=dict(tour=t1, trace=[(c, b, s) for c, b, s in tc], **m1), g2=dict(tour=t2, **m2), rows=rows)

    # ---------- 3. Thực nghiệm chính + kiểm định ----------
    test_sets = distinct_instances(range(2000, 2400))[: (40 if quick else N_TEST)]
    say(f"\n=== [3] THỰC NGHIỆM CHÍNH: {len(test_sets)} bộ 4 điểm (seed 2000+, không trùng nhau), G1 Nearest Neighbor Greedy vs G2 Held–Karp DP ===")
    rows = []
    for sd, V in test_sets:
        a, us1 = timed(greedy_nn, V, E, inner=200); (b, _), us2 = timed(dp_tsp, V, E, inner=200)
        assert is_valid_tour(a, V) and is_valid_tour(b, V)
        x1, x2 = tour_metrics(net, a), tour_metrics(net, b)
        rows.append(dict(seed=sd, diem="-".join(code(v) for v in V), kwh_g1=round(x1["kwh"], 4), kwh_g2=round(x2["kwh"], 4),
                         km_g1=round(x1["km"], 3), km_g2=round(x2["km"], 3), leo_g1=round(x1["leo"], 1), leo_g2=round(x2["leo"], 1),
                         phut_g1=round(x1["phut"], 1), phut_g2=round(x2["phut"], 1), us_g1=round(us1 * 1000, 3), us_g2=round(us2 * 1000, 3),
                         gap=round((x1["kwh"] / x2["kwh"] - 1) * 100, 3), ve_g1=round(D[a[-2]][0], 3), ve_g2=round(D[b[-2]][0], 3)))
    write_csv(f"{R}/test.csv", rows)
    s = {k: float(np.mean([r[k] for r in rows])) for k in rows[0] if k not in ("seed", "diem")}
    say(f"  Trung bình: kWh G1={s['kwh_g1']:.3f} G2={s['kwh_g2']:.3f} (G1 vượt tối ưu {s['gap']:.2f}%)"
        f"  km G1={s['km_g1']:.2f} G2={s['km_g2']:.2f}  leo G1={s['leo_g1']:.0f} G2={s['leo_g2']:.0f} m"
        f"  phút G1={s['phut_g1']:.1f} G2={s['phut_g2']:.1f}  µs G1={s['us_g1']:.2f} G2={s['us_g2']:.2f}")
    out["main"] = s; out["n_test"] = len(rows)
    o1 = sum(r["gap"] <= 1e-6 for r in rows)
    say(f"  G1 đạt tối ưu {o1}/{len(rows)} bộ; vượt tối ưu tối đa {max(r['gap'] for r in rows):.1f}%; trung vị {np.median([r['gap'] for r in rows]):.2f}%")
    out["opt_g1"] = o1; out["gap_max"] = float(max(r["gap"] for r in rows)); out["gap_med"] = float(np.median([r["gap"] for r in rows]))
    st = []
    for m, a_, b_ in (("điện năng (kWh)", "kwh_g1", "kwh_g2"), ("quãng đường (km)", "km_g1", "km_g2"),
                      ("độ cao phải leo (m)", "leo_g1", "leo_g2"), ("thời gian chạy xe (phút)", "phut_g1", "phut_g2"), ("thời gian tính (µs)", "us_g1", "us_g2")):
        st.append(wilcoxon_report([r[a_] for r in rows], [r[b_] for r in rows], m))
    for d_, ph in zip(st, holm([d_["p_2phia"] for d_ in st])):
        d_["p_holm"] = ph
    write_csv(f"{R}/wilcoxon.csv", st)
    say("  Kiểm định cặp đôi (α = 0,05); 'thắng' = G2 nhỏ hơn G1; H0: hai thuật toán như nhau")
    for d_ in st:
        say(f"   {d_['metric']:25} G2 nhỏ hơn/hòa/lớn hơn={d_['thang']}/{d_['hoa']}/{d_['thua']}  N'={d_['n_khac0']}  W={d_['W']:.1f}"
            f"  p(Wilcoxon)={d_['p_2phia']:.2e}  p(1 phía)={d_['p_1phia']:.2e}  p(Pratt)={d_['p_pratt']:.2e}  p(dấu)={d_['p_dau']:.2e}"
            f"  p(Holm)={d_['p_holm']:.2e}  r={d_['r']:.2f}  → {'BÁC H0' if d_['p_holm'] < 0.05 else 'không bác H0'}")
    out["wilcoxon"] = st

    # ---------- 3b. Toàn bộ 17.550 bộ ----------
    say(f"\n=== [3b] KIỂM TRA TRÊN TOÀN BỘ {math.comb(27, N_POINTS)} BỘ 4 ĐIỂM ===")
    gaps = []
    for V in combinations(ATTRACTIONS, N_POINTS):
        V = list(V); a = tour_cost(greedy_nn(V, E), E); _, o = dp_tsp(V, E); gaps.append((a / o - 1) * 100)
    gaps = np.array(gaps)
    q = {str(k): float(np.percentile(gaps, k)) for k in (50, 75, 90, 95, 99)}
    say(f"  G1 đạt tối ưu: {int((gaps <= 1e-6).sum())}/{len(gaps)} ({(gaps <= 1e-6).mean():.1%}); vượt tối ưu TB {gaps.mean():.2f}%, "
        f"trung vị {q["50"]:.2f}%, P90 {q["90"]:.2f}%, P99 {q["99"]:.2f}%, tối đa {gaps.max():.1f}%")
    for th in (1, 5, 10, 20):
        say(f"    vượt tối ưu > {th:2d}%: {(gaps > th).mean():.1%} số bộ")
    out["all"] = dict(N=len(gaps), opt=int((gaps <= 1e-6).sum()), mean=float(gaps.mean()), q=q, max=float(gaps.max()),
                      over={str(th): float((gaps > th).mean()) for th in (1, 5, 10, 20)}, hist=np.histogram(gaps, bins=np.arange(0, 42, 1))[0].tolist())

    # ---------- 4. Khi nào G1 kém ----------
    say("\n=== [4] KHI NÀO NN GREEDY KÉM NHIỀU? ===")
    gp = np.array([r["gap"] for r in rows]); Vs = [V for _, V in test_sets]
    last = np.array([E[greedy_nn(V, E)[-2]][0] for V in Vs])               # điện năng chặng cuối về Ga của G1
    rho1 = stats.spearmanr(last, gp)
    say(f"  (dự đoán H2) Spearman giữa điện năng chặng cuối về Ga của G1 và mức G1 vượt tối ưu: ρ = {rho1.statistic:.2f}, p = {rho1.pvalue:.2e}")
    er = np.array([max(net.H[v] for v in V + [0]) - min(net.H[v] for v in V + [0]) for V in Vs])   # chênh cao trong tour (kể cả Ga)
    rho2 = stats.spearmanr(er, gp)
    say(f"  (khám phá) Spearman giữa chênh lệch độ cao trong tour và mức G1 vượt tối ưu: ρ = {rho2.statistic:.2f}, p = {rho2.pvalue:.2e}")
    groups = []
    for nm, lo, hi in (("< 100 m", 0, 100), ("100–200 m", 100, 200), ("≥ 200 m", 200, 1e9)):
        idx = [i for i in range(len(rows)) if lo <= er[i] < hi]
        if not idx: continue
        g = dict(nhom=nm, so_bo=len(idx), vuot=float(np.mean(gp[idx])), toi_uu=int(sum(gp[i] <= 1e-6 for i in idx)), vuot_max=float(max(gp[idx])),
                 leo_share=float(np.mean([PARAMS["b"] * rows[i]["leo_g2"] / rows[i]["kwh_g2"] for i in idx]) * 100))
        groups.append(g)
        say(f"  chênh cao {nm:9}: {g['so_bo']:3} bộ, G1 vượt tối ưu TB {g['vuot']:5.1f}% (tối đa {g['vuot_max']:.1f}%), G1 đạt tối ưu {g['toi_uu']} bộ, "
            f"phần điện để leo dốc {g['leo_share']:.0f}%")
    out["when"] = dict(rho_last=float(rho1.statistic), p_last=float(rho1.pvalue), rho=float(rho2.statistic), p=float(rho2.pvalue), groups=groups,
                       ve_g1=s["ve_g1"], ve_g2=s["ve_g2"])
    say(f"  Chặng cuối về Ga trung bình: G1 {s['ve_g1']:.2f} km, G2 {s['ve_g2']:.2f} km")

    # ---------- 5. Ý nghĩa thực tế ----------
    say("\n=== [5] Ý NGHĨA THỰC TẾ ===")
    dk = s["kwh_g1"] - s["kwh_g2"]
    say(f"  Mỗi tour G2 tiết kiệm TB {dk:.3f} kWh ({dk/s['kwh_g1']*100:.1f}%), {s['km_g1']-s['km_g2']:.2f} km, {s['phut_g1']-s['phut_g2']:.1f} phút chạy xe")
    say(f"  Giá điện {PRICE:,.1f} đ/kWh: {dk*PRICE:,.0f} đ/tour; {TOURS_PER_YEAR} tour/năm/xe ⇒ {dk*PRICE*TOURS_PER_YEAR:,.0f} đ/năm/xe, {dk*TOURS_PER_YEAR:.0f} kWh/năm/xe")
    worst = max(rows, key=lambda r: r["kwh_g1"] - r["kwh_g2"])
    say(f"  Bộ chênh nhiều nhất: {worst['diem']}: G1 {worst['kwh_g1']:.2f} kWh, G2 {worst['kwh_g2']:.2f} kWh ({worst['kwh_g1']-worst['kwh_g2']:.2f} kWh, {worst['gap']:.1f}%)")
    out["practical"] = dict(dkwh=dk, dkm=s["km_g1"] - s["km_g2"], dphut=s["phut_g1"] - s["phut_g2"], vnd_tour=dk * PRICE, vnd_year=dk * PRICE * TOURS_PER_YEAR,
                            kwh_year=dk * TOURS_PER_YEAR, worst=worst)

    # ---------- 6. Độ nhạy hệ số mô hình ----------
    say("\n=== [6] ĐỘ NHẠY THEO HAI HỆ SỐ ĐIỆN NĂNG (a, b nhân 0,7 / 1 / 1,3) ===")
    base_opt = {sd: dp_tsp(V, E)[0] for sd, V in test_sets}
    sens = []
    for fa in (0.7, 1.0, 1.3):
        for fb in (0.7, 1.0, 1.3):
            nt = Network(dict(a=PARAMS["a"] * fa, b=PARAMS["b"] * fb)); Ex = nt.E
            g1c, g2c, diff = [], [], 0
            for sd, V in test_sets:
                g1c.append(tour_cost(greedy_nn(V, Ex), Ex)); t, c = dp_tsp(V, Ex); g2c.append(c); diff += t != base_opt[sd]
            w = stats.wilcoxon(g1c, g2c, method="approx").pvalue
            gap = float(np.mean([(x / y - 1) * 100 for x, y in zip(g1c, g2c)]))
            sens.append(dict(fa=fa, fb=fb, gap=gap, opt=int(sum(abs(x - y) < 1e-9 for x, y in zip(g1c, g2c))), doi_thu_tu=diff, p=float(w)))
            say(f"  a×{fa:.1f}, b×{fb:.1f}: G1 vượt tối ưu TB {gap:5.2f}%, G1 đạt tối ưu {sens[-1]['opt']:3}/{len(test_sets)}, "
                f"lộ trình tối ưu đổi so với gốc ở {diff:3} bộ, Wilcoxon p = {w:.1e}")
    out["sens"] = sens

    # ---------- 7. Vai trò địa hình ----------
    say("\n=== [7] NẾU LẬP KẾ HOẠCH BỎ QUA ĐỊA HÌNH ===")
    exc, und = [], []
    for sd, V in test_sets:
        tk, _ = dp_tsp(V, D); _, oe = dp_tsp(V, E)
        exc.append((tour_cost(tk, E) / oe - 1) * 100)
        for t in (greedy_nn(V, E), base_opt[sd]):
            und.append((1 - tour_cost(t, net.E_flat) / tour_cost(t, E)) * 100)
    say(f"  (a) Lộ trình NGẮN NHẤT theo km tốn điện hơn lộ trình tối ưu theo kWh trung bình {np.mean(exc):.2f}% (tối đa {max(exc):.1f}%), "
        f"khác nhau ở {sum(e > 1e-6 for e in exc)}/{len(exc)} bộ")
    say(f"  (b) Ước tính điện năng chỉ theo km (a·km, bỏ qua độ leo) thấp hơn thực tế trung bình {np.mean(und):.1f}%")
    out["flat"] = dict(excess=float(np.mean(exc)), excess_max=float(max(exc)), differ=int(sum(e > 1e-6 for e in exc)), N=len(exc), under=float(np.mean(und)))

    # ---------- 8. Thời gian tính theo n ----------
    say("\n=== [8] THỜI GIAN TÍNH THEO n ===")
    hk = []
    for n in range(4, (12 if quick else 16)):
        V = make_instance(500 + n, n)
        _, t1 = timed(greedy_nn, V, E, reps=5, inner=50); _, t2 = timed(dp_tsp, V, E, reps=3 if n < 13 else 1, inner=20 if n < 9 else 1)
        hk.append(dict(n=n, ms_g1=round(t1, 5), ms_g2=round(t2, 4), o_dp=n * (1 << n)))
        say(f"  dữ liệu thật n={n:3d}: G1 {t1*1000:9.1f} µs   G2 {t2:10.3f} ms   (ô nhớ d: {n*(1<<n):,})")
    rat = [hk[i + 1]["ms_g2"] / hk[i]["ms_g2"] for i in range(len(hk) - 1) if hk[i]["ms_g2"] > 0.05]
    say(f"  Tỉ số thời gian G2(n+1)/G2(n) (n ≥ 8): {', '.join(f'{x:.2f}' for x in rat)}")
    last = hk[-1]; ext = {}
    for n in (20, 25, 30):
        ext[str(n)] = last["ms_g2"] * (n * n * 2 ** n) / (last["n"] ** 2 * 2 ** last["n"]) / 1000
    say("  Ngoại suy G2 theo n²·2ⁿ: " + ", ".join(f"n={k}: {v:,.0f} s" for k, v in ext.items()))
    detour, beta = calibrate(net)
    sc = []
    for n in ([100, 200, 400, 800] if quick else [100, 200, 400, 800, 1600]):
        V, Ds, Cs = make_synthetic(net, n); Cl = Cs.tolist()
        _, t1 = timed(greedy_nn, V, Cl, reps=3)
        sc.append(dict(n=n, ms_g1=round(t1, 3)))
        say(f"  bộ tổng hợp n={n:5d}: G1 {t1:9.2f} ms")
    write_csv(f"{R}/scaling.csv", sc); write_csv(f"{R}/scaling_dp.csv", hk)
    xs = np.log([r["n"] for r in sc]); s1 = np.polyfit(xs, np.log([r["ms_g1"] for r in sc]), 1)[0]
    xd = np.array([r["n"] for r in hk if r["n"] >= 8]); yd = np.log([r["ms_g2"] for r in hk if r["n"] >= 8])
    s2 = np.polyfit(xd, yd - 2 * np.log(xd), 1)[0] / math.log(2)
    say(f"  Hệ số góc log–log G1 ≈ {s1:.2f} (≈ 2: bậc hai); G2: log(T/n²) tăng {s2:.2f}·n·log 2 (≈ 1: đúng 2ⁿ)")
    n100 = next((r["n"] for r in hk if r["ms_g2"] > 100), None); n1s = next((r["n"] for r in hk if r["ms_g2"] > 1000), None)
    say(f"  G2 vượt 100 ms từ n = {n100}; vượt 1 s từ n = {n1s}")
    out["scaling"] = dict(rows=sc, dp=hk, ratio=rat, ext=ext, slope_g1=s1, base2=s2, detour=detour, beta=beta, n100=n100, n1s=n1s)

    # ---------- 9. Case study ----------
    say("\n=== [9] CASE STUDY: tour phổ biến 4 điểm – " + ", ".join(net.name(i) for i in CASE) + " ===")
    cs = {}
    for nm, t in (("G1", greedy_nn(CASE, E)), ("G2", dp_tsp(CASE, E)[0])):
        m = tour_metrics(net, t); cs[nm] = dict(tour=t, **m)
        say(f"  {nm}: {' → '.join(code(x) for x in t)}: {m['km']:.1f} km, {m['phut']:.0f} phút chạy xe, leo {m['leo']:.0f} m, {m['kwh']:.2f} kWh")
    out["case"] = cs
    json.dump(out, open(f"{R}/results.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1, default=float)
    log.close()
    from . import plots
    plots.make_all(net, out)


if __name__ == "__main__":
    run("--quick" in sys.argv)

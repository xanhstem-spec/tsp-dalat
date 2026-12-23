"""Vẽ hình cho báo cáo (nền sáng) và slide (nền tối, hậu tố _dark)."""
import csv, json, os
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import Normalize
from .model import DATA, tour_metrics
from .algorithms import greedy_nn, greedy_return, held_karp

plt.rcParams["font.family"] = "DejaVu Sans"
FG = "figures"
VD = [1, 4, 5, 27]


def _theme(dark):
    return dict(bg="#0F172A" if dark else "white", fg="#E2E8F0" if dark else "#1F2937", gr="#475569" if dark else "#D1D5DB",
                road="#334155" if dark else "#E5E7EB", g1="#F87171" if dark else "#B91C1C", g2="#34D399" if dark else "#15803D",
                opt="#FBBF24" if dark else "#B45309", a="#38BDF8" if dark else "#2563EB")


def _style(ax, T):
    ax.set_facecolor(T["bg"]); ax.tick_params(colors=T["fg"]); [s.set_color(T["gr"]) for s in ax.spines.values()]
    ax.xaxis.label.set_color(T["fg"]); ax.yaxis.label.set_color(T["fg"]); ax.title.set_color(T["fg"])


def _legend(ax, T, **kw):
    lg = ax.legend(facecolor=T["bg"], edgecolor=T["gr"], **kw); [t.set_color(T["fg"]) for t in lg.get_texts()]


def _read(p):
    with open(p, encoding="utf-8") as f: return list(csv.DictReader(f))


NET_PTS = None


def _geom():
    """Hình dạng đường thật (OSRM) của các chặng dùng trong hình; chặng không có thì vẽ thẳng."""
    p = os.path.join(DATA, "geom.json")
    return json.load(open(p, encoding="utf-8"))["legs"] if os.path.exists(p) else {}


def _leg_path(G, a, b):
    k = f"{min(a, b)}-{max(a, b)}"
    if k in G:
        g = G[k]; return g if a < b else g[::-1]
    pa, pb = NET_PTS[a], NET_PTS[b]
    return [pa, pb]


def _basemap(ax, net, T, G, labels=True, sub=None, size=26):
    H = np.array(net.H, float); norm = Normalize(1100, 1650)
    pts = range(net.n) if sub is None else sub
    xs = [net.places[i]["lon"] for i in pts]; ys = [net.places[i]["lat"] for i in pts]
    sc = ax.scatter(xs, ys, c=[H[i] for i in pts], cmap="terrain", norm=norm, s=size, zorder=4, edgecolor=T["fg"], lw=0.6)
    ax.scatter([net.places[0]["lon"]], [net.places[0]["lat"]], marker="*", s=size * 9, color=T["a"], zorder=6, edgecolor=T["bg"], lw=0.8)
    if labels:
        for i in pts:
            ax.annotate(net.code(i), (net.places[i]["lon"], net.places[i]["lat"]), xytext=(4, 3), textcoords="offset points",
                        fontsize=7, color=T["fg"], zorder=7)
    ax.set_aspect(1 / np.cos(np.radians(11.95))); ax.set_xticks([]); ax.set_yticks([]); _style(ax, T)
    return sc


def _draw_tour(ax, G, tour, color, lw=2.2, z=3):
    for a, b in zip(tour, tour[1:]):
        g = _leg_path(G, a, b)
        ax.plot([p[1] for p in g], [p[0] for p in g], color=color, lw=lw, zorder=z, alpha=0.9, solid_capstyle="round")


def _zoom(ax, net, sub, pad=0.006):
    la = [net.places[i]["lat"] for i in sub] + [net.places[0]["lat"]]; lo = [net.places[i]["lon"] for i in sub] + [net.places[0]["lon"]]
    ax.set_xlim(min(lo) - pad, max(lo) + pad); ax.set_ylim(min(la) - pad, max(la) + pad)


def make_all(net, out):
    os.makedirs(FG, exist_ok=True)
    global NET_PTS
    NET_PTS = [(p["lat"], p["lon"]) for p in net.places]
    G = _geom(); lam = out["lam_star"]; D, UP, E = net.D, net.UP, net.E
    for dark in (False, True):
        T = _theme(dark); sf = "_dark" if dark else ""

        # 0. Bản đồ 28 điểm + mạng đường + độ cao
        fig, ax = plt.subplots(figsize=(8, 7.2), dpi=200); fig.patch.set_facecolor(T["bg"])
        sc = _basemap(ax, net, T, G, size=34)
        cb = fig.colorbar(sc, ax=ax, shrink=0.6, pad=0.01); cb.set_label("Độ cao (m)", color=T["fg"]); cb.ax.tick_params(colors=T["fg"])
        ax.set_title("Ga Đà Lạt (★) và 27 điểm tham quan, tô màu theo độ cao", fontsize=11, weight="bold")
        fig.tight_layout(); fig.savefig(f"{FG}/ban_do{sf}.png", facecolor=T["bg"]); plt.close()

        # 1. Độ cao các điểm
        order = sorted(range(net.n), key=lambda i: net.H[i])
        fig, ax = plt.subplots(figsize=(9, 3.6), dpi=200); fig.patch.set_facecolor(T["bg"])
        ax.bar(range(net.n), [net.H[i] for i in order], color=[T["a"] if i == 0 else T["opt"] for i in order])
        ax.set_xticks(range(net.n)); ax.set_xticklabels([net.code(i) for i in order], rotation=70, fontsize=7.5)
        ax.set_ylim(1000, 1680); ax.set_ylabel("Độ cao (m)"); ax.axhline(net.H[0], color=T["a"], ls="--", lw=1)
        ax.text(0.2, net.H[0] + 8, f"Ga Đà Lạt {net.H[0]:.0f} m", color=T["a"], fontsize=8.5); _style(ax, T)
        fig.tight_layout(); fig.savefig(f"{FG}/do_cao{sf}.png", facecolor=T["bg"]); plt.close()

        # 2. Ví dụ tay
        fig, axs = plt.subplots(1, 2, figsize=(11, 5.2), dpi=200); fig.patch.set_facecolor(T["bg"])
        for ax, (nm, t, col) in zip(axs, (("G1 – Greedy Algorithm", greedy_nn(VD, D), T["g1"]),
                                          ("G2 – Return-Aware Greedy (λ = 0,9)", greedy_return(VD, D, 0.9), T["g2"]))):
            _basemap(ax, net, T, G, sub=[0] + VD, size=60); _draw_tour(ax, G, t, col, lw=3); _zoom(ax, net, VD, 0.008)
            m = tour_metrics(net, t)
            ax.set_title(f"{nm}\n{' → '.join(net.code(x) for x in t)}\n{m['km']:.1f} km · leo {m['leo']:.0f} m · {m['kwh']:.2f} kWh", fontsize=10, color=col)
        fig.tight_layout(); fig.savefig(f"{FG}/vi_du{sf}.png", facecolor=T["bg"]); plt.close()

        # 3. Tinh chỉnh λ
        rows = _read("results/tuning.csv"); lams = sorted({float(r["lam"]) for r in rows})
        Ek = [np.mean([float(r["kwh"]) for r in rows if float(r["lam"]) == l]) for l in lams]
        Km = [np.mean([float(r["km"]) for r in rows if float(r["lam"]) == l]) for l in lams]
        fig, ax = plt.subplots(figsize=(8, 3.8), dpi=200); fig.patch.set_facecolor(T["bg"]); x = range(len(lams))
        ax.plot(x, Ek, "o-", color=T["g2"], lw=2.5, label="Ē (kWh) – G2"); ax.axhline(Ek[0], color=T["g1"], ls="--", label="Ē (kWh) – G1 (= λ 0)")
        i_s = lams.index(lam); ax.plot([i_s], [Ek[i_s]], "o", ms=13, mfc="none", mec=T["opt"], mew=2.5, label=f"λ* = {lam:g}")
        ax.set_ylabel("Điện năng trung bình (kWh)"); ax.set_xticks(list(x)); ax.set_xticklabels([f"{l:g}" for l in lams]); ax.set_xlabel("λ (trọng số km từ điểm đó về Ga)")
        ax2 = ax.twinx(); ax2.plot(x, Km, "s:", color=T["a"], lw=2, label="km̄ – G2"); ax2.set_ylabel("Quãng đường TB (km)")
        _style(ax, T); _style(ax2, T); ax2.yaxis.label.set_color(T["a"])
        h1, l1 = ax.get_legend_handles_labels(); h2, l2 = ax2.get_legend_handles_labels()
        lg = ax.legend(h1 + h2, l1 + l2, fontsize=8.5, loc="upper center", facecolor=T["bg"], edgecolor=T["gr"]); [t.set_color(T["fg"]) for t in lg.get_texts()]
        fig.tight_layout(); fig.savefig(f"{FG}/tinh_chinh{sf}.png", facecolor=T["bg"]); plt.close()

        # 4. Kết quả chính: % thay đổi kWh và km của G2 so với G1 theo cỡ
        rows = _read("results/test.csv"); sizes = ["S", "M", "L", "XL"]
        fig, axs = plt.subplots(1, 2, figsize=(11, 4), dpi=200); fig.patch.set_facecolor(T["bg"])
        for ax, (a, b, ttl) in zip(axs, (("kwh_g1", "kwh_g2", "Điện năng: (G2 − G1)/G1"), ("km_g1", "km_g2", "Quãng đường: (G2 − G1)/G1"))):
            data = [[(float(r[b]) / float(r[a]) - 1) * 100 for r in rows if r["size"] == s] for s in sizes]
            bp = ax.boxplot(data, patch_artist=True, widths=0.55)
            for p in bp["boxes"]: p.set_facecolor(T["g2"] if "Điện" in ttl else T["a"]); p.set_alpha(0.75); p.set_edgecolor(T["fg"])
            for k_ in ("whiskers", "caps", "medians"): [l.set_color(T["fg"]) for l in bp[k_]]
            for f_ in bp["fliers"]: f_.set_markeredgecolor(T["fg"])
            ax.axhline(0, color=T["g1"], ls="--", lw=1)
            ax.set_xticks(range(1, 5)); ax.set_xticklabels([f"{s}\nn={n}" for s, n in zip(sizes, (6, 10, 15, 20))])
            ax.set_ylabel("%"); ax.set_title(ttl, fontsize=11, weight="bold"); _style(ax, T); ax.grid(axis="y", color=T["gr"], lw=0.4)
        fig.tight_layout(); fig.savefig(f"{FG}/ket_qua{sf}.png", facecolor=T["bg"]); plt.close()

        # 5. Thời gian chạy
        sc_ = _read("results/scaling.csv"); hk = _read("results/scaling_hk.csv")
        fig, axs = plt.subplots(1, 2, figsize=(11, 4), dpi=200); fig.patch.set_facecolor(T["bg"])
        ns = np.array([float(r["n"]) for r in sc_]); t1 = np.array([float(r["ms_g1"]) for r in sc_]); t2 = np.array([float(r["ms_g2"]) for r in sc_])
        ax = axs[0]; ax.loglog(ns, t1, "o-", color=T["g1"], lw=2, label="G1"); ax.loglog(ns, t2, "s-", color=T["g2"], lw=2, label="G2")
        ax.loglog(ns, t1[0] * (ns / ns[0]) ** 2, ":", color=T["fg"], lw=1, label="tham chiếu O(n²)")
        ax.set_xlabel("n (số điểm)"); ax.set_ylabel("ms"); ax.set_title("G1, G2: bậc hai theo n", fontsize=11, weight="bold"); _style(ax, T); _legend(ax, T, fontsize=8.5)
        ax = axs[1]; hn = [int(r["n"]) for r in hk]; ht = [float(r["ms"]) for r in hk]
        ax.semilogy(hn, ht, "D-", color=T["opt"], lw=2, label="Held–Karp (tối ưu)")
        ax.set_xlabel("n (số điểm)"); ax.set_ylabel("ms"); ax.set_title("Held–Karp: tăng theo hàm mũ O(n²·2ⁿ)", fontsize=11, weight="bold"); _style(ax, T); _legend(ax, T, fontsize=8.5)
        fig.tight_layout(); fig.savefig(f"{FG}/thoi_gian{sf}.png", facecolor=T["bg"]); plt.close()

        # 6. Sai lệch so với tối ưu
        fig, ax = plt.subplots(figsize=(8, 3.6), dpi=200); fig.patch.set_facecolor(T["bg"])
        bins = np.arange(0, max(out["optimal"]["max_g1"], out["optimal"]["max_g2"]) + 3, 2)
        ax.hist(out["optimal"]["gaps_g1"], bins=bins, color=T["g1"], alpha=0.6, label=f"G1: TB {out['optimal']['gap_g1']:.1f}%")
        ax.hist(out["optimal"]["gaps_g2"], bins=bins, color=T["g2"], alpha=0.6, label=f"G2: TB {out['optimal']['gap_g2']:.1f}%")
        ax.set_xlabel("Điện năng vượt so với tối ưu (%)"); ax.set_ylabel("Số bộ dữ liệu"); _style(ax, T); _legend(ax, T, fontsize=9)
        fig.tight_layout(); fig.savefig(f"{FG}/sai_lech{sf}.png", facecolor=T["bg"]); plt.close()

        # 7. Case study
        cs = out["case"]
        fig, axs = plt.subplots(1, 3, figsize=(15, 6), dpi=200); fig.patch.set_facecolor(T["bg"])
        from .experiments import CASE
        for ax, (nm, col) in zip(axs, (("G1", T["g1"]), ("G2", T["g2"]), ("Tối ưu", T["opt"]))):
            t = cs[nm]["tour"]; _basemap(ax, net, T, G, sub=[0] + CASE, size=40); _draw_tour(ax, G, t, col, lw=2.6); _zoom(ax, net, CASE, 0.011)
            for k_, (a, b) in enumerate(zip(t, t[1:])):
                pass
            for pos, v in enumerate(t[1:-1], 1):
                ax.annotate(str(pos), (net.places[v]["lon"], net.places[v]["lat"]), xytext=(-9, -11), textcoords="offset points", fontsize=8, color=col, weight="bold", zorder=8)
            label = {"G1": "G1 – Greedy Algorithm", "G2": f"G2 – Return-Aware Greedy (λ* = {lam:g})", "Tối ưu": "Tối ưu (Held–Karp)"}[nm]
            ax.set_title(f"{label}\n{cs[nm]['km']:.1f} km · leo {cs[nm]['leo']:.0f} m · {cs[nm]['kwh']:.2f} kWh", fontsize=10.5, color=col, weight="bold")
        fig.tight_layout(); fig.savefig(f"{FG}/case_study{sf}.png", facecolor=T["bg"]); plt.close()

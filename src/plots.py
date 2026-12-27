"""Vẽ hình cho báo cáo (nền sáng) và slide (nền tối, hậu tố _dark)."""
import csv, json, os
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import Normalize
from .model import DATA, tour_metrics
from .algorithms import greedy_nn, dp_tsp

plt.rcParams["font.family"] = "DejaVu Sans"
FG = "figures"
VD = [1, 4, 5, 27]


def _theme(dark):
    return dict(bg="#0F172A" if dark else "white", fg="#E2E8F0" if dark else "#1F2937", gr="#475569" if dark else "#D1D5DB",
                road="#334155" if dark else "#E5E7EB", g1="#F87171" if dark else "#7F1D1D", g2="#7DD3FC" if dark else "#60A5FA",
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


def _draw_tour(ax, G, tour, color, lw=2.2, z=3, ls="-"):
    for a, b in zip(tour, tour[1:]):
        g = _leg_path(G, a, b)
        ax.plot([p[1] for p in g], [p[0] for p in g], color=color, lw=lw, zorder=z, alpha=0.95, solid_capstyle="round", ls=ls)


def _zoom(ax, net, sub, pad=0.006, G=None, tours=()):
    la = [net.places[i]["lat"] for i in sub] + [net.places[0]["lat"]]; lo = [net.places[i]["lon"] for i in sub] + [net.places[0]["lon"]]
    for t in tours:                                                        # gồm cả hình dạng đường thật của lộ trình
        for a, b in zip(t, t[1:]):
            g = _leg_path(G, a, b); la += [q[0] for q in g]; lo += [q[1] for q in g]
    ax.set_xlim(min(lo) - pad, max(lo) + pad); ax.set_ylim(min(la) - pad, max(la) + pad)


LS1, LS2 = "-", (0, (4, 2))                                             # G1 nét liền, G2 nét đứt (đọc được khi in đen trắng)


def _numbers(ax, net, t, col):
    for pos, v in enumerate(t[1:-1], 1):
        ax.annotate(str(pos), (net.places[v]["lon"], net.places[v]["lat"]), xytext=(-10, -12), textcoords="offset points", fontsize=9, color=col, weight="bold", zorder=8)


def make_all(net, out):
    os.makedirs(FG, exist_ok=True)
    global NET_PTS
    NET_PTS = [(p["lat"], p["lon"]) for p in net.places]
    G = _geom(); D, UP, E = net.D, net.UP, net.E
    for dark in (False, True):
        T = _theme(dark); sf = "_dark" if dark else ""
        k1 = dict(color=T["g1"], hatch="///" if not dark else None, edgecolor=T["fg"], lw=0.6)
        k2 = dict(color=T["g2"], hatch="..." if not dark else None, edgecolor=T["fg"], lw=0.6)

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

        # 2. Ví dụ tay: G1 và G2 trên đường bộ thật
        fig, axs = plt.subplots(1, 2, figsize=(11, 5.2), dpi=200); fig.patch.set_facecolor(T["bg"])
        for ax, (nm, t, col, ls) in zip(axs, (("G1 – Nearest Neighbor Greedy (nét liền)", out["vd"]["g1"]["tour"], T["g1"], LS1),
                                              ("G2 – Held–Karp DP (nét đứt)", out["vd"]["g2"]["tour"], T["g2"], LS2))):
            _basemap(ax, net, T, G, sub=[0] + VD, size=60); _draw_tour(ax, G, t, col, lw=3, ls=ls); _zoom(ax, net, VD, 0.008); _numbers(ax, net, t, T["fg"])
            m = tour_metrics(net, t)
            ax.set_title(f"{nm}\n{' → '.join(net.code(x) for x in t)}\n{m['km']:.1f} km · leo {m['leo']:.0f} m · {m['kwh']:.2f} kWh", fontsize=10, color=T["fg"])
        fig.tight_layout(); fig.savefig(f"{FG}/vi_du{sf}.png", facecolor=T["bg"]); plt.close()

        # 3. Kết quả chính: điện năng G1 vs G2 từng bộ + mức vượt tối ưu theo chênh cao
        rows = _read("results/test.csv")
        fig, axs = plt.subplots(1, 2, figsize=(11, 4), dpi=200); fig.patch.set_facecolor(T["bg"])
        ax = axs[0]; x = np.array([float(r["kwh_g2"]) for r in rows]); y = np.array([float(r["kwh_g1"]) for r in rows])
        ax.scatter(x, y, s=16, facecolors="none", edgecolors=T["fg"], lw=0.8, label="một tour 4 điểm")
        lim = [0, max(y) * 1.05]; ax.plot(lim, lim, color=T["fg"], ls=":", lw=1, label="G1 = G2 (đạt tối ưu)")
        ax.set_xlim(lim); ax.set_ylim(lim); ax.set_xlabel("G2 – Held–Karp DP (kWh, tối ưu)"); ax.set_ylabel("G1 – NN Greedy (kWh)")
        ax.set_title(f"{len(rows)} bộ: mọi điểm nằm trên hoặc phía trên đường chéo", fontsize=11, weight="bold"); _style(ax, T); _legend(ax, T, fontsize=8.5, loc="upper left")
        ax = axs[1]; gr = out["when"]["groups"]
        ax.bar(range(len(gr)), [g["vuot"] for g in gr], width=0.6, **k1)
        for i, g in enumerate(gr):
            ax.text(i, g["vuot"] + 0.2, f"{g['vuot']:.1f}%\n({g['so_bo']} bộ)", ha="center", fontsize=9, color=T["fg"])
        ax.set_xticks(range(len(gr))); ax.set_xticklabels([g["nhom"] for g in gr]); ax.set_ylabel("G1 vượt tối ưu TB (%)"); ax.set_xlabel("Chênh lệch độ cao trong tour")
        ax.set_ylim(0, max(g["vuot"] for g in gr) * 1.35); ax.set_title("NN Greedy kém nhiều khi tour ít dốc", fontsize=11, weight="bold"); _style(ax, T)
        fig.tight_layout(); fig.savefig(f"{FG}/ket_qua{sf}.png", facecolor=T["bg"]); plt.close()

        # 4. Phân phối mức vượt tối ưu của G1 trên toàn bộ 17.550 bộ
        A = out["all"]; h = np.array(A["hist"]); bins = np.arange(0, len(h) + 1)
        fig, ax = plt.subplots(figsize=(8, 3.6), dpi=200); fig.patch.set_facecolor(T["bg"])
        ax.bar(bins[:-1] + 0.5, h, width=1.0, **k1, label=f"G1 – NN Greedy: TB {A['mean']:.1f}%, trung vị {A['q']['50']:.1f}%")
        ax.axvline(0, color=T["fg"], lw=2.5, ls=LS2, label=f"G2 – Held–Karp DP: luôn 0%")
        ax.set_xlabel("Điện năng vượt so với tối ưu (%)"); ax.set_ylabel("Số bộ 4 điểm"); ax.set_xlim(-0.8, 35); _style(ax, T); _legend(ax, T, fontsize=9)
        fig.tight_layout(); fig.savefig(f"{FG}/sai_lech{sf}.png", facecolor=T["bg"]); plt.close()

        # 5. Thời gian tính
        sc_ = _read("results/scaling.csv"); dp = _read("results/scaling_dp.csv")
        fig, axs = plt.subplots(1, 2, figsize=(11, 4), dpi=200); fig.patch.set_facecolor(T["bg"])
        ax = axs[0]; ns = np.array([float(r["n"]) for r in dp]); t1 = np.array([float(r["ms_g1"]) for r in dp]); t2 = np.array([float(r["ms_g2"]) for r in dp])
        ax.semilogy(ns, t1, "o-", color=T["g1"], lw=2, ms=6, label="G1 – NN Greedy O(n²)")
        ax.semilogy(ns, t2, "s--", color=T["g2"], lw=2, ms=6, mfc="none", mew=1.6, label="G2 – Held–Karp DP O(n²·2ⁿ)")
        ax.axhline(100, color=T["fg"], ls=":", lw=1); ax.text(4.1, 120, "100 ms", fontsize=8.5, color=T["fg"])
        ax.set_xlabel("n (số điểm tham quan, dữ liệu thật)"); ax.set_ylabel("ms (thang log)"); ax.set_title("n = 4 … 15 trên dữ liệu thật", fontsize=11, weight="bold"); _style(ax, T); _legend(ax, T, fontsize=8.5)
        ax = axs[1]; nn_ = np.array([float(r["n"]) for r in sc_]); tt = np.array([float(r["ms_g1"]) for r in sc_])
        ax.loglog(nn_, tt, "o-", color=T["g1"], lw=2, label="G1 – NN Greedy"); ax.loglog(nn_, tt[0] * (nn_ / nn_[0]) ** 2, ":", color=T["fg"], lw=1, label="tham chiếu O(n²)")
        ax.set_xlabel("n (bộ tổng hợp)"); ax.set_ylabel("ms"); ax.set_title("NN Greedy tới n = 1.600: bậc hai", fontsize=11, weight="bold"); _style(ax, T); _legend(ax, T, fontsize=8.5)
        fig.tight_layout(); fig.savefig(f"{FG}/thoi_gian{sf}.png", facecolor=T["bg"]); plt.close()

        # 6. Độ nhạy hệ số
        S = out["sens"]; M = np.array([[next(x["gap"] for x in S if x["fa"] == fa and x["fb"] == fb) for fb in (0.7, 1.0, 1.3)] for fa in (0.7, 1.0, 1.3)])
        fig, ax = plt.subplots(figsize=(5.6, 4.2), dpi=200); fig.patch.set_facecolor(T["bg"])
        im = ax.imshow(M, cmap="Greys", vmin=M.min() - 0.5, vmax=M.max() + 2.5)
        for i in range(3):
            for j in range(3):
                ax.text(j, i, f"{M[i, j]:.2f}%", ha="center", va="center", fontsize=11, color="black", weight="bold")
        ax.set_xticks(range(3)); ax.set_xticklabels(["b × 0,7", "b × 1", "b × 1,3"]); ax.set_yticks(range(3)); ax.set_yticklabels(["a × 0,7", "a × 1", "a × 1,3"])
        ax.set_title("G1 vượt tối ưu TB khi đổi hai hệ số", fontsize=11, weight="bold"); _style(ax, T)
        fig.tight_layout(); fig.savefig(f"{FG}/do_nhay{sf}.png", facecolor=T["bg"]); plt.close()

        # 7. Case study
        cs = out["case"]
        from .experiments import CASE
        fig, axs = plt.subplots(1, 2, figsize=(10, 7.2), dpi=200); fig.patch.set_facecolor(T["bg"])
        for ax, (nm, col, ls, label) in zip(axs, (("G1", T["g1"], LS1, "G1 – Nearest Neighbor Greedy (nét liền)"), ("G2", T["g2"], LS2, "G2 – Held–Karp DP (nét đứt)"))):
            t = cs[nm]["tour"]; _basemap(ax, net, T, G, sub=[0] + CASE, size=40); _draw_tour(ax, G, t, col, lw=2.8, ls=ls)
            _zoom(ax, net, CASE, 0.006, G, [cs[k]["tour"] for k in cs]); _numbers(ax, net, t, T["fg"])
            ax.set_title(f"{label}\n{cs[nm]['km']:.1f} km · leo {cs[nm]['leo']:.0f} m · {cs[nm]['kwh']:.2f} kWh", fontsize=10.5, color=T["fg"], weight="bold")
        fig.tight_layout(); fig.savefig(f"{FG}/case_study{sf}.png", facecolor=T["bg"]); plt.close()

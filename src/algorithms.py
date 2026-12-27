"""Hai thuật toán cho bài toán lộ trình tham quan (TSP có hướng), theo Chương 2 của học phần.

Đầu vào chung: V = danh sách điểm phải đi (không gồm điểm xuất phát), s = điểm xuất phát/quay về (Ga Đà Lạt),
C[i][j] = chi phí đi i → j. Trong tiểu luận C = E: điện năng theo địa hình (kWh) = a·km + b·mét leo.

G1  Nearest Neighbor Greedy (NN Greedy – tham lam láng giềng gần nhất): từ điểm hiện tại đi tới điểm CHƯA THĂM có c(cur, j) nhỏ nhất.
    O(n²), không bảo đảm tối ưu.
G2  Held–Karp DP (quy hoạch động trên tập con, ký hiệu như bài giảng): d(i, S) = chi phí nhỏ nhất đi từ i về s, qua mỗi điểm của S đúng một lần.
        d(i, ∅) = c(i, s);   d(i, S) = min_{k ∈ S} { c(i, k) + d(k, S∖{k}) };   đáp số d(s, V).
    J(i, S) lưu điểm k đạt min để truy vết lộ trình. O(n²·2ⁿ) thời gian, O(n·2ⁿ) bộ nhớ, luôn tối ưu.
brute_force: vét cạn n! thứ tự – chỉ dùng trong kiểm thử để kiểm tra G2.
"""
from itertools import permutations


def greedy_nn(V, C, s=0, trace=None):
    """G1. O(n²): n bước, mỗi bước quét các điểm chưa thăm."""
    tour, cur, left = [s], s, list(V)
    while left:
        row = C[cur]
        best = min(left, key=lambda j: (row[j], j))                    # rẻ nhất, hòa thì chọn chỉ số nhỏ
        if trace is not None:
            trace.append((cur, best, {j: row[j] for j in left}))
        left.remove(best); tour.append(best); cur = best
    tour.append(s)
    return tour


def dp_tsp(V, C, s=0, table=None):
    """G2. Held–Karp DP (quy hoạch động trên tập con). S được mã hóa bằng mặt nạ bit trên chỉ số của V.
    d[S][i]: đi từ V[i] về s qua đúng các điểm của S (V[i] ∉ S). Tính theo |S| tăng dần (mặt nạ tăng dần)."""
    V = list(V); n = len(V)
    if n == 0:
        return [s, s], 0.0
    INF = float("inf"); full = (1 << n) - 1
    d = [[INF] * n for _ in range(1 << n)]
    J = [[-1] * n for _ in range(1 << n)]
    for i in range(n):
        d[0][i] = C[V[i]][s]                                            # d(i, ∅) = c(i, s)
    for S in range(1, 1 << n):
        dS, JS = d[S], J[S]
        for i in range(n):
            if (S >> i) & 1:
                continue                                                # i ∉ S
            ci, best, arg = C[V[i]], INF, -1
            for k in range(n):
                if (S >> k) & 1:
                    v = ci[V[k]] + d[S ^ (1 << k)][k]                 # c(i, k) + d(k, S∖{k})
                    if v < best:
                        best, arg = v, k
            dS[i], JS[i] = best, arg
    cs = C[s]; best, k = min((cs[V[k]] + d[full ^ (1 << k)][k], k) for k in range(n))   # d(s, V)
    if table is not None:
        table.update(d=d, J=J, V=V, best=best, first=k)
    tour, S = [s], full
    while k != -1:                                                      # truy vết bằng J
        tour.append(V[k]); S ^= 1 << k; k = J[S][k]
    return tour + [s], best


def tour_cost(tour, C):
    return sum(C[a][b] for a, b in zip(tour, tour[1:]))


def brute_force(V, C, s=0):
    """Chỉ dùng để KIỂM THỬ G2: thử mọi n! thứ tự."""
    best_t, best_c = None, float("inf")
    for p in permutations(V):
        t = [s, *p, s]; c = tour_cost(t, C)
        if c < best_c - 1e-12:
            best_t, best_c = t, c
    return best_t, best_c


def is_valid_tour(tour, V, s=0):
    return tour[0] == s and tour[-1] == s and sorted(tour[1:-1]) == sorted(V)

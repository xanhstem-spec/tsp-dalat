"""Hai thuật toán tham lam và lời giải tối ưu đối chứng cho bài toán lộ trình tham quan (TSP có hướng).

Đầu vào chung: V = danh sách điểm phải đi (không gồm điểm xuất phát), s = điểm xuất phát/quay về (Ga Đà Lạt),
D[i][j] = km đường bộ i → j; E[i][j] = điện năng theo địa hình (kWh) = a·km + b·mét leo, dùng để ĐÁNH GIÁ.

G1  Greedy Algorithm (láng giềng gần nhất): từ điểm hiện tại đi tới điểm CHƯA THĂM GẦN NHẤT theo km.
G2  Return-Aware Greedy (nhìn trước đường về): đi tới điểm chưa thăm j có điểm số  D[i][j] − λ·D[j][s]  nhỏ nhất:
    gần điểm hiện tại, nhưng ưu tiên điểm XA GA ⇒ đi ra xa trước, quay dần về gần Ga sau, tránh chặng về dài.
    λ = 0: G2 trùng G1. Hàm nhận ma trận chi phí bất kỳ: truyền E thay cho D là biến thể dùng địa hình (đối chứng).
HK  Held–Karp (quy hoạch động trên tập con) cho lời giải tối ưu theo C, dùng để kiểm chứng khi |V| ≤ 12.
"""


def greedy_nn(V, D, s=0, trace=None):
    """G1. O(n²): n bước, mỗi bước quét các điểm chưa thăm."""
    tour, cur, left = [s], s, list(V)
    while left:
        row = D[cur]
        best = min(left, key=lambda j: (row[j], j))                    # gần nhất, hòa thì chọn chỉ số nhỏ
        if trace is not None:
            trace.append((cur, best, {j: row[j] for j in left}))
        left.remove(best); tour.append(best); cur = best
    tour.append(s)
    return tour


def greedy_return(V, C, lam, s=0, trace=None):
    """G2. O(n²): điểm số = C[cur][j] − λ·C[j][s] (C = km cho G2; C = kWh cho biến thể đối chứng)."""
    back = {j: C[j][s] for j in V}                                    # chi phí về Ga, tính 1 lần: O(n)
    tour, cur, left = [s], s, list(V)
    while left:
        cr = C[cur]
        sc = {j: cr[j] - lam * back[j] for j in left}
        best = min(left, key=lambda j: (sc[j], j))
        if trace is not None:
            trace.append((cur, best, sc))
        left.remove(best); tour.append(best); cur = best
    tour.append(s)
    return tour


def tour_cost(tour, C):
    return sum(C[a][b] for a, b in zip(tour, tour[1:]))


def held_karp(V, C, s=0):
    """Lời giải tối ưu của TSP có hướng theo ma trận chi phí C. O(n²·2ⁿ) thời gian, O(n·2ⁿ) bộ nhớ."""
    V = list(V); n = len(V)
    if n == 0:
        return [s, s], 0.0
    INF = float("inf"); full = (1 << n) - 1
    dp = [[INF] * n for _ in range(1 << n)]
    par = [[-1] * n for _ in range(1 << n)]
    for k in range(n):
        dp[1 << k][k] = C[s][V[k]]
    for mask in range(1, 1 << n):
        row = dp[mask]
        for k in range(n):
            if not (mask >> k) & 1 or row[k] == INF:
                continue
            base, ck = row[k], C[V[k]]
            for j in range(n):
                if (mask >> j) & 1:
                    continue
                nm = mask | (1 << j); val = base + ck[V[j]]
                if val < dp[nm][j]:
                    dp[nm][j] = val; par[nm][j] = k
    best, last = min((dp[full][k] + C[V[k]][s], k) for k in range(n))
    tour, mask = [], full
    while last != -1:
        tour.append(V[last]); pk = par[mask][last]; mask ^= 1 << last; last = pk
    return [s] + tour[::-1] + [s], best


def is_valid_tour(tour, V, s=0):
    return tour[0] == s and tour[-1] == s and sorted(tour[1:-1]) == sorted(V)

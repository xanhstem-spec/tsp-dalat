"""Hai thuật toán tham lam (G1, G2) và thước đo tối ưu cho bài toán lộ trình tham quan (TSP có hướng).

Đầu vào chung: V = danh sách điểm phải đi (không gồm điểm xuất phát), s = điểm xuất phát/quay về (Ga Đà Lạt),
D[i][j] = km đường bộ i → j; E[i][j] = điện năng theo địa hình (kWh) = a·km + b·mét leo, dùng để ĐÁNH GIÁ.

G1  Greedy Algorithm (láng giềng gần nhất): từ điểm hiện tại đi tới điểm CHƯA THĂM GẦN NHẤT theo km.
G2  Return-Aware Greedy (nhìn trước đường về): đi tới điểm chưa thăm j có điểm số  D[i][j] − λ·D[j][s]  nhỏ nhất:
    gần điểm hiện tại, nhưng ưu tiên điểm XA GA ⇒ đi ra xa trước, quay dần về gần Ga sau, tránh chặng về dài.
    λ = 0: G2 trùng G1.
brute_force: vét cạn n! thứ tự – chỉ là THƯỚC ĐO lời giải tối ưu cho bộ 4 điểm, không phải thuật toán thứ ba.
"""
from itertools import permutations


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
    """G2. O(n²): điểm số = C[cur][j] − λ·C[j][s], C = ma trận km."""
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


def brute_force(V, C, s=0):
    """THƯỚC ĐO (không phải thuật toán được so sánh): thử mọi n! thứ tự, trả về lộ trình tối ưu theo C.
    Với 4 điểm chỉ có 4! = 24 thứ tự nên chạy tức thì; dùng để đo G1, G2 cách tối ưu bao xa."""
    best_t, best_c = None, float("inf")
    for p in permutations(V):
        t = [s, *p, s]; c = tour_cost(t, C)
        if c < best_c - 1e-12:
            best_t, best_c = t, c
    return best_t, best_c


def is_valid_tour(tour, V, s=0):
    return tour[0] == s and tour[-1] == s and sorted(tour[1:-1]) == sorted(V)

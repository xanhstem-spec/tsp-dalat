import itertools, random, unittest
from src.model import Network, leg_energy, PARAMS
from src.algorithms import greedy_nn, dp_tsp, brute_force, tour_cost, is_valid_tour
from src.instances import make_instance, N_POINTS

NET = Network()
LECTURE = [[0, 10, 15, 20], [5, 0, 9, 10], [6, 13, 0, 12], [8, 8, 9, 0]]   # ví dụ bài giảng Chương 2, đáp số 35


class TestTSP(unittest.TestCase):
    def test_physics(self):
        self.assertGreater(leg_energy(5, 100), leg_energy(5, 0))            # leo dốc tốn điện hơn
        self.assertAlmostEqual(leg_energy(1, 0), PARAMS["a"])
        self.assertAlmostEqual(leg_energy(0, 100), 100 * PARAMS["b"])

    def test_data(self):
        n = NET.n
        for i in range(n):
            for j in range(n):
                if i != j:
                    self.assertGreater(NET.D[i][j], 0); self.assertGreaterEqual(NET.UP[i][j], 0)
        self.assertEqual(NET.UP[1][2], NET.DOWN[2][1])

    def test_lecture_example(self):
        t, c = dp_tsp([1, 2, 3], LECTURE)
        self.assertEqual(c, 35); self.assertEqual(t, [0, 1, 3, 2, 0])      # 1 → 2 → 4 → 3 → 1 (đánh số từ 1)
        self.assertEqual(tour_cost(greedy_nn([1, 2, 3], LECTURE), LECTURE), 39)

    def test_valid_tours(self):
        for sd in range(200):                                                # mọi bộ 4 điểm: lộ trình hợp lệ
            V = make_instance(sd)
            self.assertEqual(len(V), N_POINTS)
            for t in (greedy_nn(V, NET.E), dp_tsp(V, NET.E)[0]):
                self.assertTrue(is_valid_tour(t, V))

    def test_dp_equals_bruteforce(self):
        rnd = random.Random(3)
        for _ in range(60):
            V = rnd.sample(range(1, NET.n), rnd.randint(1, 7))
            t, c = dp_tsp(V, NET.E); _, b = brute_force(V, NET.E)
            self.assertAlmostEqual(c, b, places=9); self.assertAlmostEqual(tour_cost(t, NET.E), c, places=9)

    def test_greedy_not_better_than_dp(self):
        for sd in range(200):
            V = make_instance(sd); _, opt = dp_tsp(V, NET.E)
            self.assertGreaterEqual(tour_cost(greedy_nn(V, NET.E), NET.E), opt - 1e-9)


if __name__ == "__main__":
    unittest.main()

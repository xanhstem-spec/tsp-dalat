import itertools, random, unittest
from src.model import Network, leg_energy, PARAMS
from src.algorithms import greedy_nn, greedy_return, brute_force, tour_cost, is_valid_tour
from src.instances import make_instance, N_POINTS

NET = Network()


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

    def test_valid_tours(self):
        for sd in range(200):                                                # mọi bộ 4 điểm: lộ trình hợp lệ
            V = make_instance(sd)
            self.assertEqual(len(V), N_POINTS)
            for t in (greedy_nn(V, NET.D), greedy_return(V, NET.D, 0.9)):
                self.assertTrue(is_valid_tour(t, V))

    def test_g2_lambda0_equals_g1(self):
        for sd in range(200):                                                # G2 với λ = 0 chính là G1
            V = make_instance(sd)
            self.assertEqual(greedy_nn(V, NET.D), greedy_return(V, NET.D, 0.0))

    def test_brute_force(self):
        V = [1, 4, 5, 27]                                                    # ví dụ tay: tối ưu 4,91 kWh
        t, c = brute_force(V, NET.E)
        self.assertTrue(is_valid_tour(t, V)); self.assertAlmostEqual(tour_cost(t, NET.E), c, places=9)
        self.assertAlmostEqual(c, min(tour_cost([0, *p, 0], NET.E) for p in itertools.permutations(V)), places=9)

    def test_greedy_not_better_than_optimal(self):
        for sd in range(200):
            V = make_instance(sd); _, opt = brute_force(V, NET.E)
            for t in (greedy_nn(V, NET.D), greedy_return(V, NET.D, 0.9)):
                self.assertGreaterEqual(tour_cost(t, NET.E), opt - 1e-9)


if __name__ == "__main__":
    unittest.main()

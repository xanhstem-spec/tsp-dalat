import itertools, random, unittest
from src.model import Network, leg_energy, PARAMS
from src.algorithms import greedy_nn, greedy_return, held_karp, tour_cost, is_valid_tour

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
        for sd in range(80):
            V = sorted(random.Random(sd).sample(range(1, NET.n), random.Random(sd).randint(1, 20)))
            for t in (greedy_nn(V, NET.D), greedy_return(V, NET.D, 0.9), greedy_return(V, NET.E, 0.8)):
                self.assertTrue(is_valid_tour(t, V))

    def test_g2_lambda0_equals_g1(self):
        for sd in range(50):                                                 # G2 với λ = 0 chính là G1
            V = sorted(random.Random(sd).sample(range(1, NET.n), 10))
            self.assertEqual(greedy_nn(V, NET.D), greedy_return(V, NET.D, 0.0))

    def test_held_karp_vs_bruteforce(self):
        rnd = random.Random(3)
        for _ in range(25):
            V = rnd.sample(range(1, NET.n), rnd.randint(1, 7))
            best = min(tour_cost([0, *p, 0], NET.E) for p in itertools.permutations(V))
            t, c = held_karp(V, NET.E)
            self.assertAlmostEqual(c, best, places=9); self.assertAlmostEqual(tour_cost(t, NET.E), c, places=9)
            self.assertTrue(is_valid_tour(t, V))

    def test_greedy_not_better_than_optimal(self):
        rnd = random.Random(5)
        for _ in range(30):
            V = rnd.sample(range(1, NET.n), 8); _, opt = held_karp(V, NET.E)
            for t in (greedy_nn(V, NET.D), greedy_return(V, NET.D, 0.9)):
                self.assertGreaterEqual(tour_cost(t, NET.E), opt - 1e-9)


if __name__ == "__main__":
    unittest.main()

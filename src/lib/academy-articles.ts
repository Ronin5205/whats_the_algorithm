import type { Article } from "./academy";

/**
 * One article per tag in `TAG_PRIORITY`. Code is C++17 throughout, because that
 * is what the problems these tags come from are overwhelmingly solved in, and
 * is written to be read rather than pasted: short names, no I/O boilerplate.
 */
export const ARTICLES: readonly Article[] = [
  {
    tag: "greedy",
    blurb: "Take the locally best option and never look back — when you can prove that is enough.",
    idea: [
      "A greedy algorithm builds an answer one irrevocable decision at a time, always taking whatever looks best right now. It is the cheapest thing that can possibly work, which is why it is the most common tag on Codeforces and also the most commonly wrong guess.",
      "The whole difficulty is the proof. A greedy is correct when the problem admits an exchange argument: given any optimal answer, you can swap its first decision for the greedy one without making it worse. If you cannot sketch that swap, you probably need dp instead.",
    ],
    spot: [
      "Asks for a minimum or a maximum, not a count.",
      "Objects have one obvious ordering key — deadline, cost, length, ratio.",
      "n is 1e5 or more, so anything exponential is out.",
    ],
    example: {
      title: "Maximum non-overlapping intervals",
      explain:
        "Sort by right endpoint and keep any interval that starts after the last one you kept. The exchange argument: an optimal solution's first interval can be replaced by the earliest-ending one, which leaves at least as much room for everything after it.",
      code: {
        cpp: `int maxNonOverlapping(vector<pair<int, int>> a) {   // {left, right}
    sort(a.begin(), a.end(), [](auto& x, auto& y) {
        return x.second < y.second;                    // earliest finish first
    });
    int taken = 0, lastEnd = INT_MIN;
    for (auto& [l, r] : a)
        if (l >= lastEnd) { ++taken; lastEnd = r; }
    return taken;
}`,
        python: `def max_non_overlapping(intervals):        # [(left, right), ...]
    intervals.sort(key=lambda iv: iv[1])   # earliest finish first
    taken, last_end = 0, float("-inf")
    for l, r in intervals:
        if l >= last_end:
            taken += 1
            last_end = r
    return taken`,
      },
    },
    complexity: "O(n log n) for the sort, O(n) for the sweep.",
    pitfalls: [
      "Sorting by the wrong key. Left endpoint and length both look reasonable here and both are wrong.",
      "Believing a greedy because it passes the samples — samples are tiny and rarely contain the counterexample.",
      "Greedy on a problem that asks 'how many ways': counting is almost never greedy.",
    ],
  },
  {
    tag: "math",
    blurb: "The answer is a formula or an invariant; the coding is incidental.",
    idea: [
      "The math tag is the catch-all for problems whose difficulty lives in the derivation rather than the algorithm. You stare at the statement, find the closed form, and the implementation is three lines.",
      "Typical content: parity and invariants, arithmetic series, modular arithmetic, gcd and lcm identities, simple counting. When a problem has n up to 1e18 and a one-number answer, it is almost always this.",
    ],
    spot: [
      "Constraints are absurd — 1e18, or 1e5 test cases with O(1) expected per case.",
      "The output is a single number derived from two or three inputs.",
      "Samples look like a sequence you could eyeball.",
    ],
    example: {
      title: "Sum of multiples of a or b up to n",
      explain:
        "Inclusion–exclusion over two arithmetic series, with the lcm handling the overlap. Nothing is iterated: the count of multiples is a division and their sum is a triangular number.",
      code: {
        cpp: `long long seriesSum(long long n, long long d) {     // sum of multiples of d in [1, n]
    long long k = n / d;
    return d % MOD * (k % MOD) % MOD * ((k + 1) % MOD) % MOD * INV2 % MOD;
}

long long sumOfMultiples(long long n, long long a, long long b) {
    long long l = a / __gcd(a, b) * b;                 // divide first, or b * a overflows
    return ((seriesSum(n, a) + seriesSum(n, b) - seriesSum(n, l)) % MOD + MOD) % MOD;
}`,
        python: `from math import gcd

def series_sum(n, d):                      # sum of multiples of d in [1, n]
    k = n // d
    return d * k * (k + 1) // 2            # Python ints never overflow

def sum_of_multiples(n, a, b):
    l = a // gcd(a, b) * b
    return (series_sum(n, a) + series_sum(n, b) - series_sum(n, l)) % MOD`,
      },
    },
    complexity: "O(log min(a, b)) for the gcd; the rest is constant time.",
    pitfalls: [
      "Overflow: multiplying before dividing by the gcd is the classic way to lose a long long.",
      "Negative intermediate values under a modulus — add MOD back before the final reduction.",
      "Deriving a formula from the samples alone. Two samples fit infinitely many formulas.",
    ],
  },
  {
    tag: "implementation",
    blurb: "No trick at all — just do exactly what the statement says, carefully.",
    idea: [
      "An implementation problem tells you the algorithm. The work is translating a long statement into code without dropping a case, and keeping that code structured enough to debug under time pressure.",
      "These reward the boring virtues: named helpers, one loop per concept, reading the statement twice before typing. The failure mode is never 'too slow', it is 'wrong answer on test 7'.",
    ],
    spot: [
      "A long statement with numbered rules, or a process described step by step.",
      "Constraints small relative to the described work — the literal solution really is intended.",
      "A fussy output format: grids, several lines, specific rounding.",
    ],
    example: {
      title: "Simulating a rule set",
      explain:
        "Spiral-filling a grid is pure bookkeeping. Encoding the four directions as delta arrays collapses four near-identical branches into one loop, which is exactly where the bugs would otherwise live.",
      code: {
        cpp: `vector<vector<int>> spiral(int n, int m) {
    vector<vector<int>> g(n, vector<int>(m, 0));
    int dr[] = {0, 1, 0, -1}, dc[] = {1, 0, -1, 0}, d = 0, r = 0, c = 0;
    for (int v = 1; v <= n * m; ++v) {
        g[r][c] = v;
        int nr = r + dr[d], nc = c + dc[d];
        if (nr < 0 || nr >= n || nc < 0 || nc >= m || g[nr][nc]) {
            d = (d + 1) % 4;                           // turn, then step
            nr = r + dr[d]; nc = c + dc[d];
        }
        r = nr; c = nc;
    }
    return g;
}`,
        python: `def spiral(n, m):
    g = [[0] * m for _ in range(n)]
    dr, dc = (0, 1, 0, -1), (1, 0, -1, 0)
    d = r = c = 0
    for v in range(1, n * m + 1):
        g[r][c] = v
        nr, nc = r + dr[d], c + dc[d]
        if not (0 <= nr < n and 0 <= nc < m) or g[nr][nc]:
            d = (d + 1) % 4                # turn, then step
            nr, nc = r + dr[d], c + dc[d]
        r, c = nr, nc
    return g`,
      },
    },
    complexity: "Whatever the statement describes — here O(n * m).",
    pitfalls: [
      "Off-by-one between 0- and 1-indexing; convert once at read time, not at every use.",
      "Copy-pasted branches that differ by one character.",
      "Skipping a sentence because it looked like flavour text.",
    ],
  },
  {
    tag: "dp",
    blurb: "Define a state, define a transition, and never recompute a subproblem twice.",
    idea: [
      "Dynamic programming applies when the answer decomposes into overlapping subproblems with optimal substructure. You pick a state — the smallest description of a partial solution that still determines the future — and a transition between states.",
      "Solving a dp is two questions: what is the state, and in what order do states become known. Iterative tables and memoised recursion are the same algorithm; pick whichever makes the order obvious.",
    ],
    spot: [
      "'In how many ways', 'maximum total value', 'minimum cost', with choices made in sequence.",
      "A constraint that looks like a second dimension: capacity, budget, remaining moves, a small k.",
      "n times that constraint lands near 1e7 — a comfortable table.",
    ],
    example: {
      title: "0/1 knapsack",
      explain:
        "dp[w] is the best value achievable with capacity w using the items seen so far. Iterating capacity downwards is what makes it 0/1 rather than unbounded: each item reads from a row that does not yet include itself.",
      code: {
        cpp: `int knapsack(const vector<int>& wt, const vector<int>& val, int cap) {
    vector<int> dp(cap + 1, 0);
    for (size_t i = 0; i < wt.size(); ++i)
        for (int w = cap; w >= wt[i]; --w)             // downwards: each item once
            dp[w] = max(dp[w], dp[w - wt[i]] + val[i]);
    return dp[cap];
}`,
        python: `def knapsack(weights, values, cap):
    dp = [0] * (cap + 1)
    for wt, val in zip(weights, values):
        for w in range(cap, wt - 1, -1):   # downwards: each item once
            dp[w] = max(dp[w], dp[w - wt] + val)
    return dp[cap]`,
      },
    },
    complexity: "O(n * cap) time, O(cap) memory after the rolling-array reduction.",
    pitfalls: [
      "Looping capacity upwards by accident, which silently solves the unbounded knapsack.",
      "Initialising with 0 when the problem needs 'unreachable' — use a sentinel and check it.",
      "A state that is not a state: if two partial solutions with the same index behave differently later, a dimension is missing.",
    ],
  },
  {
    tag: "constructive algorithms",
    blurb: "Don't search for an answer — build one that is correct by construction.",
    idea: [
      "You are asked to output any object with some property, or report that none exists. There is no optimisation and usually no search: you find a pattern, argue it always satisfies the constraints, and print it.",
      "The method is always the same: solve n = 1, 2, 3 by hand, notice the shape, guess the general rule, then hunt for the impossible cases — they are usually tiny n or a parity obstruction.",
    ],
    spot: [
      "'Print any valid ...', or 'if it is impossible, print -1'.",
      "Nothing to minimise, or a bound the statement hands you as a target.",
      "Small output and suspiciously little algorithmic machinery implied.",
    ],
    example: {
      title: "A permutation whose adjacent differences are all distinct",
      explain:
        "Zig-zag between the ends: 1, n, 2, n-1, … The consecutive differences come out as n-1, n-2, n-3, … which are distinct by construction, so nothing needs checking.",
      code: {
        cpp: `vector<int> zigzag(int n) {
    vector<int> p;
    int lo = 1, hi = n;
    while (lo <= hi) {
        p.push_back(lo++);
        if (lo <= hi) p.push_back(hi--);
    }
    return p;                                          // diffs: n-1, n-2, n-3, ...
}`,
        python: `def zigzag(n):
    p = []
    lo, hi = 1, n
    while lo <= hi:
        p.append(lo)
        lo += 1
        if lo <= hi:
            p.append(hi)
            hi -= 1
    return p                               # diffs: n-1, n-2, n-3, ...`,
      },
    },
    complexity: "O(n) — you print the answer, you never search for it.",
    pitfalls: [
      "Forgetting the impossible cases; n = 1 and n = 2 break most constructions.",
      "Checking on the samples only. A construction that fails for one n in a million is still wrong.",
      "Valid object, invalid format — these problems use strict checkers.",
    ],
  },
  {
    tag: "data structures",
    blurb: "The algorithm is obvious; answering the queries fast enough is the problem.",
    idea: [
      "This tag means the solution hangs on a structure supporting your operations in logarithmic time: a Fenwick tree, a segment tree, a heap, a balanced set, a sparse table.",
      "Pick by the operation pair. Prefix sums with point updates is a Fenwick tree. Range queries with range updates is a segment tree with lazy propagation. Static range minimum is a sparse table. 'The current smallest' is a priority queue.",
    ],
    spot: [
      "q queries interleaved with updates, both up to 1e5 or 2e5.",
      "'After each operation, output …' — you cannot reorder the queries offline.",
      "The naive loop per query is O(n) and n * q is 1e10.",
    ],
    example: {
      title: "Fenwick tree — prefix sums with point updates",
      explain:
        "Each index stores the sum of a block whose length is its lowest set bit, so a prefix walk touches one node per bit. Forty lines shorter than a segment tree and enough for most sum problems.",
      code: {
        cpp: `struct Fenwick {
    vector<long long> t;
    explicit Fenwick(int n) : t(n + 1, 0) {}

    void add(int i, long long v) {                     // 1-indexed
        for (; i < (int)t.size(); i += i & -i) t[i] += v;
    }
    long long prefix(int i) const {
        long long s = 0;
        for (; i > 0; i -= i & -i) s += t[i];
        return s;
    }
    long long range(int l, int r) const { return prefix(r) - prefix(l - 1); }
};`,
        python: `class Fenwick:
    def __init__(self, n):
        self.t = [0] * (n + 1)             # 1-indexed

    def add(self, i, v):
        while i < len(self.t):
            self.t[i] += v
            i += i & -i

    def prefix(self, i):
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i
        return s

    def range(self, l, r):
        return self.prefix(r) - self.prefix(l - 1)`,
      },
    },
    complexity: "O(log n) per update and per query, O(n) memory.",
    pitfalls: [
      "Off-by-one: a Fenwick tree is 1-indexed, and index 0 loops forever if you let it.",
      "Reaching for a segment tree when a sorted vector or a multiset would do.",
      "Sums overflowing int long before the array does.",
    ],
  },
  {
    tag: "brute force",
    blurb: "Enumerate everything. The constraints say you are allowed to.",
    idea: [
      "Brute force means the search space is small enough to walk in full — all pairs, all subsets, all starting positions, all values of one parameter. The tag lands on a problem when noticing the space is small is the actual insight.",
      "Count the space before writing anything: n ≤ 20 suggests subsets (2^n), n ≤ 10 suggests permutations (n!), n ≤ 5000 suggests all pairs, and an answer bounded by 1e6 suggests iterating the answer itself.",
    ],
    spot: [
      "Conspicuously small bounds — n ≤ 20, n ≤ 100, sum of n ≤ 2000.",
      "A statement that is hard to reason about but cheap to check for a fixed candidate.",
      "'Best over all pairs / subsets / substrings' with no structure to exploit.",
    ],
    example: {
      title: "Best subset under a limit",
      explain:
        "With n ≤ 20 every subset fits in a machine word. Iterating the bitmask and testing bits is the whole algorithm.",
      code: {
        cpp: `int bestSubset(const vector<int>& w, const vector<int>& v, int cap) {
    int n = w.size(), best = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        int weight = 0, value = 0;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) { weight += w[i]; value += v[i]; }
        if (weight <= cap) best = max(best, value);
    }
    return best;
}`,
        python: `def best_subset(w, v, cap):
    n, best = len(w), 0
    for mask in range(1 << n):
        weight = sum(w[i] for i in range(n) if mask >> i & 1)
        if weight <= cap:
            best = max(best, sum(v[i] for i in range(n) if mask >> i & 1))
    return best`,
      },
    },
    complexity: "O(2^n * n) here; in general, the size of the space times the cost of one check.",
    pitfalls: [
      "Doing the arithmetic wrong: 2^25 checks of 25 steps each is 8e8, which is not fine.",
      "Nested loops that quietly become cubic because the innermost check is itself linear.",
      "Missing that the space collapses — often only one parameter needs enumerating.",
    ],
  },
  {
    tag: "binary search",
    blurb: "Halve a monotone search space — over an array, or over the answer itself.",
    idea: [
      "Binary search needs one thing: a predicate that reads false, false, …, true, true over the range you search. Then the boundary is findable in a logarithmic number of probes.",
      "The interesting half is binary searching the answer. If 'can we achieve x?' is easier than 'what is the best x?', and achievability is monotone in x, search x and answer the easy question each time.",
    ],
    spot: [
      "'Minimise the maximum' or 'maximise the minimum' — the giveaway phrasing.",
      "A feasibility check that is an easy greedy or sweep.",
      "A sorted array plus queries asking where a value would sit.",
    ],
    example: {
      title: "Minimise the maximum load",
      explain:
        "Split an array into k contiguous parts, minimising the largest part sum. Checking a candidate limit is one greedy pass, and feasibility only improves as the limit grows — exactly the monotone predicate binary search needs.",
      code: {
        cpp: `bool fits(const vector<int>& a, int k, long long limit) {
    long long cur = 0; int parts = 1;
    for (int x : a) {
        if (x > limit) return false;                   // no single part could hold it
        if (cur + x > limit) { ++parts; cur = 0; }
        cur += x;
    }
    return parts <= k;
}

long long minMaxLoad(const vector<int>& a, int k) {
    long long lo = 0, hi = accumulate(a.begin(), a.end(), 0LL);
    while (lo < hi) {                                  // lo ends on the first feasible limit
        long long mid = lo + (hi - lo) / 2;
        if (fits(a, k, mid)) hi = mid; else lo = mid + 1;
    }
    return lo;
}`,
        python: `def fits(a, k, limit):
    cur, parts = 0, 1
    for x in a:
        if x > limit:
            return False                   # no single part could hold it
        if cur + x > limit:
            parts += 1
            cur = 0
        cur += x
    return parts <= k

def min_max_load(a, k):
    lo, hi = 0, sum(a)
    while lo < hi:                         # lo ends on the first feasible limit
        mid = (lo + hi) // 2
        if fits(a, k, mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`,
      },
    },
    complexity: "O(n log S), where S is the width of the answer range.",
    pitfalls: [
      "An infinite loop from mid rounding down while you set lo = mid.",
      "Searching a predicate that is not monotone — check the direction before trusting it.",
      "Floating-point binary search with an equality condition; iterate a fixed 100 times instead.",
    ],
  },
  {
    tag: "sortings",
    blurb: "Put things in the right order and the problem falls apart.",
    idea: [
      "Sorting is rarely the point on its own; the tag marks problems where choosing the order is the insight. Sort by ratio, by deadline, by a difference of costs, or by a comparator derived from an exchange argument.",
      "It also covers order-based reasoning generally: inversions, coordinate compression, and processing events in time order.",
    ],
    spot: [
      "Pairs of values where you must decide which to serve first.",
      "Coordinates up to 1e9 but only n of them — compress them.",
      "The answer is invariant under permutation of the input, so you may as well sort it.",
    ],
    example: {
      title: "A comparator from an exchange argument",
      explain:
        "Ordering jobs to minimise total weighted completion time. Comparing two adjacent jobs shows i should precede j exactly when t_i * w_j < t_j * w_i, and that pairwise rule is a valid strict weak ordering — so sorting by it is optimal.",
      code: {
        cpp: `struct Job { long long t, w; };

void scheduleOptimally(vector<Job>& jobs) {
    sort(jobs.begin(), jobs.end(), [](const Job& a, const Job& b) {
        return a.t * b.w < b.t * a.w;                  // adjacent-swap argument
    });
}`,
        python: `from functools import cmp_to_key

def schedule_optimally(jobs):              # jobs: [(t, w), ...]
    # i before j exactly when t_i * w_j < t_j * w_i -- an adjacent-swap argument.
    jobs.sort(key=cmp_to_key(
        lambda a, b: a[0] * b[1] - b[0] * a[1]
    ))
    return jobs`,
      },
    },
    complexity: "O(n log n); counting sort gets O(n + V) when values are small.",
    pitfalls: [
      "A comparator that is not a strict weak ordering — returning true for equal elements is undefined behaviour, and it really does crash.",
      "Overflow inside the comparator; the products above need long long.",
      "Sorting pairs and forgetting ties then break by the second field.",
    ],
  },
  {
    tag: "graphs",
    blurb: "Model the problem as vertices and edges, then run something standard on it.",
    idea: [
      "The general graph tag covers what is not specifically a tree, a flow, or a shortest path: connectivity, cycles, bipartiteness, topological order, strongly connected components.",
      "Most of the difficulty is modelling. States become vertices and legal moves become edges; once the graph exists, the algorithm is off the shelf.",
    ],
    spot: [
      "Explicit edges in the input, or pairwise relations in words ('a must come before b').",
      "Questions about reachability, components, cycles, or a valid ordering.",
      "A grid — which is a graph with four edges per cell.",
    ],
    example: {
      title: "Topological order (Kahn's algorithm)",
      explain:
        "Repeatedly emit a vertex with no remaining prerequisites. If the queue empties early, the leftover vertices lie on a cycle — the same pass that orders a DAG also detects that it is not one.",
      code: {
        cpp: `vector<int> topoOrder(int n, const vector<vector<int>>& adj) {
    vector<int> indeg(n, 0), order;
    for (int u = 0; u < n; ++u) for (int v : adj[u]) ++indeg[v];

    queue<int> q;
    for (int u = 0; u < n; ++u) if (!indeg[u]) q.push(u);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);
    }
    return order.size() == (size_t)n ? order : vector<int>{};   // empty means a cycle
}`,
        python: `from collections import deque

def topo_order(n, adj):
    indeg = [0] * n
    for u in range(n):
        for v in adj[u]:
            indeg[v] += 1

    q = deque(u for u in range(n) if indeg[u] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else []   # empty means a cycle`,
      },
    },
    complexity: "O(n + m) time and memory for a traversal.",
    pitfalls: [
      "Building an adjacency matrix when n is 1e5.",
      "Adding an undirected edge in one direction only.",
      "Assuming the graph is connected — loop over every vertex as a possible start.",
    ],
  },
  {
    tag: "dfs and similar",
    blurb: "Walk the graph. Depth-first, breadth-first, flood fill — the traversal is the answer.",
    idea: [
      "Traversal problems ask what is reachable, how components split, or how far away things are in unweighted steps. DFS explores one branch to exhaustion; BFS explores by distance and therefore finds shortest paths when every edge costs one.",
      "The same skeleton solves flood fill on grids, cycle detection, bipartite checking by 2-colouring, and computing entry/exit times for subtree reasoning.",
    ],
    spot: [
      "'How many connected regions', 'can you get from A to B', 'minimum number of moves'.",
      "A grid of '.' and '#'.",
      "Unweighted edges — if weights appear, it becomes a shortest-paths problem.",
    ],
    example: {
      title: "BFS on a grid",
      explain:
        "A queue plus a distance array. Because every move costs one, the first time BFS reaches a cell it has reached it optimally, so dist doubles as the visited marker.",
      code: {
        cpp: `int shortestPath(const vector<string>& g, pair<int,int> s, pair<int,int> t) {
    int n = g.size(), m = g[0].size();
    vector<vector<int>> dist(n, vector<int>(m, -1));
    queue<pair<int,int>> q;
    dist[s.first][s.second] = 0; q.push(s);

    int dr[] = {0, 1, 0, -1}, dc[] = {1, 0, -1, 0};
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop();
        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr < 0 || nr >= n || nc < 0 || nc >= m) continue;
            if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[r][c] + 1;
            q.push({nr, nc});
        }
    }
    return dist[t.first][t.second];                    // -1 if unreachable
}`,
        python: `from collections import deque

def shortest_path(g, start, target):
    n, m = len(g), len(g[0])
    dist = [[-1] * m for _ in range(n)]
    dist[start[0]][start[1]] = 0
    q = deque([start])

    while q:
        r, c = q.popleft()
        for nr, nc in ((r, c + 1), (r + 1, c), (r, c - 1), (r - 1, c)):
            if not (0 <= nr < n and 0 <= nc < m):
                continue
            if g[nr][nc] == "#" or dist[nr][nc] != -1:
                continue
            dist[nr][nc] = dist[r][c] + 1
            q.append((nr, nc))
    return dist[target[0]][target[1]]      # -1 if unreachable`,
      },
    },
    complexity: "O(n + m) — every vertex and edge is touched a constant number of times.",
    pitfalls: [
      "Marking visited when popping instead of when pushing, which lets a vertex enter the queue many times.",
      "Recursive DFS blowing the stack at depth 1e5 — use an explicit stack or an iterative BFS.",
      "Using DFS for shortest paths. It finds a path, not the shortest one.",
    ],
  },
  {
    tag: "trees",
    blurb: "A connected graph with no cycles — which means unique paths and clean recursion.",
    idea: [
      "In a tree there is exactly one path between any two vertices, and removing an edge splits it in two. That rigidity is what makes tree problems tractable: almost everything is a DFS that combines children's answers into a parent's.",
      "Standard machinery: rooting the tree, subtree sizes, depths, lowest common ancestor by binary lifting, tree dp, rerooting when the answer is needed for every vertex as the root.",
    ],
    spot: [
      "n vertices and exactly n-1 edges, stated as connected.",
      "'Path between u and v', 'subtree of v', 'remove an edge and …'.",
      "A hierarchy in the story: managers, folders, family.",
    ],
    example: {
      title: "Subtree sizes and tree dp",
      explain:
        "One post-order DFS: a vertex's answer is assembled after its children return. Here it computes subtree sizes and the largest independent-set style choice at the same time, which is the shape most tree dps take.",
      code: {
        cpp: `vector<int> sz;
vector<vector<int>> adj;

void dfs(int u, int parent) {
    sz[u] = 1;
    for (int v : adj[u]) {
        if (v == parent) continue;                     // no visited array needed in a tree
        dfs(v, u);
        sz[u] += sz[v];
    }
}`,
        python: `import sys
sys.setrecursionlimit(300000)              # or write it iteratively

def dfs(u, parent, adj, sz):
    sz[u] = 1
    for v in adj[u]:
        if v == parent:
            continue                       # no visited set needed in a tree
        dfs(v, u, adj, sz)
        sz[u] += sz[v]`,
      },
    },
    complexity: "O(n) per DFS; binary-lifting LCA costs O(n log n) to build, O(log n) per query.",
    pitfalls: [
      "Recursing back into the parent — the one line that turns a tree walk into an infinite loop.",
      "Stack overflow on a path-shaped tree with n = 2e5.",
      "Assuming vertex 1 is the root when the problem never says so.",
    ],
  },
  {
    tag: "number theory",
    blurb: "Divisibility, primes, modular arithmetic — the integers and how they factor.",
    idea: [
      "Number theory problems turn on the multiplicative structure of the integers: gcd, prime factorisation, divisors, modular inverses, Euler's totient, Fermat's little theorem.",
      "Two workhorses cover most of it. A sieve gives every prime (or smallest prime factor) up to 1e7, and modular exponentiation gives powers and inverses in logarithmic time.",
    ],
    spot: [
      "Divisibility, coprimality, or 'modulo 998244353' in the output line.",
      "Counting divisors, or anything about gcd of a set.",
      "Values up to 1e6 with a per-value precomputation implied.",
    ],
    example: {
      title: "Linear sieve and modular inverse",
      explain:
        "The sieve records each number's smallest prime factor, which factorises any value below the limit in O(log n) afterwards. The inverse uses Fermat's little theorem, valid because a competitive modulus is prime.",
      code: {
        cpp: `vector<int> spf;                                   // smallest prime factor

void sieve(int n) {
    spf.assign(n + 1, 0);
    for (int i = 2; i <= n; ++i)
        if (!spf[i])
            for (long long j = i; j <= n; j += i)
                if (!spf[j]) spf[j] = i;
}

long long power(long long b, long long e, long long m) {
    long long r = 1;
    for (b %= m; e; e >>= 1, b = b * b % m)
        if (e & 1) r = r * b % m;
    return r;
}

long long inverse(long long a, long long p) { return power(a, p - 2, p); }   // p prime`,
        python: `def sieve(n):
    spf = [0] * (n + 1)                    # smallest prime factor
    for i in range(2, n + 1):
        if not spf[i]:
            for j in range(i, n + 1, i):
                if not spf[j]:
                    spf[j] = i
    return spf

def inverse(a, p):
    return pow(a, p - 2, p)                # p prime; pow() is the fast one`,
      },
    },
    complexity: "Sieve O(n log log n); power and inverse O(log e).",
    pitfalls: [
      "Using Fermat's inverse with a composite modulus — it is simply wrong there.",
      "a * b overflowing before the % when both are near 1e9; keep everything long long.",
      "Trial division to 1e9 per query when a sieve up to sqrt would do.",
    ],
  },
  {
    tag: "combinatorics",
    blurb: "Counting without enumerating: binomials, inclusion–exclusion, and bijections.",
    idea: [
      "Combinatorics problems ask how many objects satisfy something, usually modulo a prime. The tools are factorials with modular inverses for binomial coefficients, inclusion–exclusion for overlapping conditions, and bijections that turn an awkward set into one you can already count.",
      "Stars and bars, Catalan numbers, and derangements recur often enough to be worth recognising on sight.",
    ],
    spot: [
      "'Count the number of ways', answer 'modulo 1e9+7'.",
      "Arrangements, selections, or paths in a grid.",
      "Answers in the samples that look like 1, 2, 5, 14, 42 — Catalan.",
    ],
    example: {
      title: "Binomial coefficients modulo a prime",
      explain:
        "Precompute factorials and their inverses once. Building the inverse factorials backwards costs one modular exponentiation total rather than one per index.",
      code: {
        cpp: `vector<long long> fact, inv;

void initBinomials(int n, long long p) {
    fact.resize(n + 1); inv.resize(n + 1);
    fact[0] = 1;
    for (int i = 1; i <= n; ++i) fact[i] = fact[i - 1] * i % p;
    inv[n] = power(fact[n], p - 2, p);                 // one exponentiation
    for (int i = n; i > 0; --i) inv[i - 1] = inv[i] * i % p;
}

long long choose(int n, int k, long long p) {
    if (k < 0 || k > n) return 0;
    return fact[n] * inv[k] % p * inv[n - k] % p;
}`,
        python: `def init_binomials(n, p):
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % p
    inv = [1] * (n + 1)
    inv[n] = pow(fact[n], p - 2, p)        # one exponentiation
    for i in range(n, 0, -1):
        inv[i - 1] = inv[i] * i % p
    return fact, inv

def choose(n, k, fact, inv, p):
    if k < 0 or k > n:
        return 0
    return fact[n] * inv[k] % p * inv[n - k] % p`,
      },
    },
    complexity: "O(n) precomputation, O(1) per binomial coefficient.",
    pitfalls: [
      "Forgetting that C(n, k) is 0 outside the range — an unguarded index reads garbage.",
      "Precomputing to the wrong bound; n + m is often the real maximum.",
      "Double counting in inclusion–exclusion by getting a sign wrong.",
    ],
  },
  {
    tag: "strings",
    blurb: "Text as data: prefixes, substrings, matching, and periodicity.",
    idea: [
      "The string tag spans simple frequency counting through to pattern matching. The single most useful tool is the prefix function (KMP), which for every prefix gives the longest proper border — a prefix that is also a suffix.",
      "Borders answer more than matching: they give a string's period, its repetitions, and the number of occurrences of a pattern in a text in linear time.",
    ],
    spot: [
      "Input is one or more strings with |s| up to 1e5 or more.",
      "'Occurrences of t in s', 'shortest string repeated to make s', 'is it a palindrome'.",
      "Character counts where the alphabet is 26 — often just an array of frequencies.",
    ],
    example: {
      title: "Prefix function (KMP)",
      explain:
        "pi[i] is the length of the longest proper border of s[0..i]. On a mismatch you fall back to a shorter border instead of restarting, which keeps the whole scan linear.",
      code: {
        cpp: `vector<int> prefixFunction(const string& s) {
    vector<int> pi(s.size(), 0);
    for (size_t i = 1; i < s.size(); ++i) {
        int j = pi[i - 1];
        while (j > 0 && s[i] != s[j]) j = pi[j - 1];    // fall back to a shorter border
        if (s[i] == s[j]) ++j;
        pi[i] = j;
    }
    return pi;
}

// Occurrences of pattern in text: run this on pattern + '#' + text
// and count positions where pi equals pattern.size().`,
        python: `def prefix_function(s):
    pi = [0] * len(s)
    for i in range(1, len(s)):
        j = pi[i - 1]
        while j > 0 and s[i] != s[j]:
            j = pi[j - 1]                  # fall back to a shorter border
        if s[i] == s[j]:
            j += 1
        pi[i] = j
    return pi

# Occurrences of pattern in text: run this on pattern + "#" + text
# and count positions where pi equals len(pattern).`,
      },
    },
    complexity: "O(|s|) time and memory.",
    pitfalls: [
      "Omitting the separator when concatenating pattern and text, letting a border straddle the join.",
      "Quadratic substring comparison hidden inside a loop — s.substr copies.",
      "Assuming the alphabet is lowercase when the statement allows any printable character.",
    ],
  },
  {
    tag: "bitmasks",
    blurb: "A small set as an integer: subsets become numbers, and dp gets a new dimension.",
    idea: [
      "When n is at most about 20, a subset of n items fits in one integer, and set operations become single instructions: union is |, intersection is &, membership is a shift and a test.",
      "This unlocks subset dp: dp over 2^n states where a state describes which items are already used. Travelling salesman, assignment problems and 'cover everything' problems all take this form.",
    ],
    spot: [
      "n ≤ 20 to 24, often with a matrix of pairwise costs.",
      "'Assign each of n tasks to n workers', 'visit every city once'.",
      "Talk of subsets, coverings, or flipping switches.",
    ],
    example: {
      title: "Assignment problem by subset dp",
      explain:
        "dp[mask] is the best cost of assigning the first popcount(mask) workers to exactly the task set mask. The worker index is implied by the popcount, so no second dimension is needed.",
      code: {
        cpp: `int assign(const vector<vector<int>>& cost) {      // cost[worker][task]
    int n = cost.size();
    vector<int> dp(1 << n, INT_MAX);
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        if (dp[mask] == INT_MAX) continue;
        int w = __builtin_popcount(mask);              // next worker to place
        if (w == n) continue;
        for (int t = 0; t < n; ++t)
            if (!(mask >> t & 1))
                dp[mask | 1 << t] = min(dp[mask | 1 << t], dp[mask] + cost[w][t]);
    }
    return dp[(1 << n) - 1];
}`,
        python: `def assign(cost):                          # cost[worker][task]
    n = len(cost)
    INF = float("inf")
    dp = [INF] * (1 << n)
    dp[0] = 0
    for mask in range(1 << n):
        if dp[mask] == INF:
            continue
        w = bin(mask).count("1")           # next worker to place
        if w == n:
            continue
        for t in range(n):
            if not (mask >> t & 1):
                nxt = mask | 1 << t
                dp[nxt] = min(dp[nxt], dp[mask] + cost[w][t])
    return dp[(1 << n) - 1]`,
      },
    },
    complexity: "O(2^n * n) time, O(2^n) memory.",
    pitfalls: [
      "1 << n overflowing int for n ≥ 31 — write 1LL << n.",
      "Operator precedence: mask & 1 << t parses the way you want, mask >> t & 1 does too, but mixing in == does not.",
      "Iterating all submasks without the standard sub = (sub - 1) & mask trick, and getting 4^n.",
    ],
  },
  {
    tag: "two pointers",
    blurb: "Two indices sweeping in one direction, turning a quadratic scan into a linear one.",
    idea: [
      "When a window's validity is monotone — extending the right end can only make it worse, shrinking the left can only make it better — you never need to restart the left pointer. Both indices move forward only, so the total work is linear.",
      "The same idea powers merging two sorted arrays, finding pairs summing to a target in a sorted array, and counting subarrays with a bounded sum.",
    ],
    spot: [
      "'Longest subarray such that …', 'count pairs with sum ≤ x'.",
      "The array is sorted, or sorting it does not change the answer.",
      "n up to 1e6, where even O(n log n) feels generous.",
    ],
    example: {
      title: "Longest subarray with sum at most k",
      explain:
        "Extend right; whenever the window becomes invalid, advance left until it is valid again. Each pointer crosses the array at most once, so the nested loop is still linear overall.",
      code: {
        cpp: `int longestAtMost(const vector<int>& a, long long k) {
    long long sum = 0;
    int best = 0, l = 0;
    for (int r = 0; r < (int)a.size(); ++r) {
        sum += a[r];
        while (sum > k) sum -= a[l++];                 // left never moves backwards
        best = max(best, r - l + 1);
    }
    return best;
}`,
        python: `def longest_at_most(a, k):
    total = best = l = 0
    for r, x in enumerate(a):
        total += x
        while total > k:                   # left never moves backwards
            total -= a[l]
            l += 1
        best = max(best, r - l + 1)
    return best`,
      },
    },
    complexity: "O(n) after any sorting the problem needs.",
    pitfalls: [
      "Using it when validity is not monotone — negative numbers break the window above.",
      "Letting l run past r and reading a negative-length window.",
      "Recomputing the window's aggregate from scratch inside the loop, which restores the quadratic cost.",
    ],
  },
  {
    tag: "geometry",
    blurb: "Points, lines and polygons — and the arithmetic that keeps them exact.",
    idea: [
      "Computational geometry rests on the cross product. Its sign tells you whether a turn is left or right, which decides orientation, segment intersection, point-in-polygon and convex hull. Its magnitude is twice a triangle's area.",
      "The practical rule: keep everything in integers as long as you can. Cross products of integer coordinates are exact; the moment you divide, precision becomes a correctness problem.",
    ],
    spot: [
      "Coordinates in the input, or talk of area, distance, angle, collinearity.",
      "'Convex hull', 'do these segments cross', 'is the point inside'.",
      "Answers with a stated tolerance like 1e-6.",
    ],
    example: {
      title: "Convex hull (Andrew's monotone chain)",
      explain:
        "Sort the points, then build the lower and upper chains, popping any point that would make a non-left turn. The cross product does all the deciding, so integer coordinates stay exact throughout.",
      code: {
        cpp: `struct P { long long x, y; };

long long cross(const P& o, const P& a, const P& b) {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

vector<P> convexHull(vector<P> p) {
    sort(p.begin(), p.end(), [](const P& a, const P& b) {
        return a.x != b.x ? a.x < b.x : a.y < b.y;
    });
    vector<P> h(2 * p.size());
    int k = 0;
    for (size_t i = 0; i < p.size(); ++i) {            // lower hull
        while (k >= 2 && cross(h[k - 2], h[k - 1], p[i]) <= 0) --k;
        h[k++] = p[i];
    }
    for (int i = p.size() - 2, lower = k + 1; i >= 0; --i) {   // upper hull
        while (k >= lower && cross(h[k - 2], h[k - 1], p[i]) <= 0) --k;
        h[k++] = p[i];
    }
    h.resize(k - 1);
    return h;
}`,
        python: `def cross(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def convex_hull(points):
    p = sorted(set(points))
    if len(p) < 3:
        return p

    def half(seq):
        chain = []
        for pt in seq:
            while len(chain) >= 2 and cross(chain[-2], chain[-1], pt) <= 0:
                chain.pop()
            chain.append(pt)
        return chain

    return half(p)[:-1] + half(reversed(p))[:-1]   # lower + upper`,
      },
    },
    complexity: "O(n log n), dominated by the sort.",
    pitfalls: [
      "Comparing doubles with ==; use an epsilon, or avoid doubles entirely.",
      "Cross products overflowing: coordinates up to 1e9 give products up to 1e18, which only just fits.",
      "Collinear points on the hull — whether <= or < is right depends on whether the problem wants them.",
    ],
  },
  {
    tag: "dsu",
    blurb: "Disjoint set union: merge groups and ask whether two things are already together.",
    idea: [
      "A DSU maintains a partition under two operations: find the representative of an element's set, and union two sets. With path compression and union by size both cost effectively constant time.",
      "It is the natural fit for incremental connectivity, Kruskal's minimum spanning tree, cycle detection while adding edges, and any 'these two are the same' constraint system.",
    ],
    spot: [
      "Edges or equalities arriving one at a time, with questions in between.",
      "'How many groups remain', 'are u and v connected'.",
      "Minimum spanning tree.",
    ],
    example: {
      title: "DSU with path compression and union by size",
      explain:
        "parent[] doubles as the size store: a negative value marks a root and holds minus the set size. union returns false when both ends are already together, which is exactly the cycle test Kruskal needs.",
      code: {
        cpp: `struct DSU {
    vector<int> p;                                     // negative = root, value = -size
    explicit DSU(int n) : p(n, -1) {}

    int find(int x) { return p[x] < 0 ? x : p[x] = find(p[x]); }

    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;                      // already connected: this edge is a cycle
        if (-p[a] < -p[b]) swap(a, b);                 // attach smaller under larger
        p[a] += p[b];
        p[b] = a;
        return true;
    }
    int size(int x) { return -p[find(x)]; }
};`,
        python: `class DSU:
    def __init__(self, n):
        self.p = [-1] * n                  # negative = root, value = -size

    def find(self, x):
        while self.p[x] >= 0:
            if self.p[self.p[x]] >= 0:
                self.p[x] = self.p[self.p[x]]   # path halving
            x = self.p[x]
        return x

    def unite(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False                   # already connected: this edge is a cycle
        if -self.p[a] < -self.p[b]:
            a, b = b, a                    # attach smaller under larger
        self.p[a] += self.p[b]
        self.p[b] = a
        return True

    def size(self, x):
        return -self.p[self.find(x)]`,
      },
    },
    complexity: "Effectively O(1) amortised per operation (inverse Ackermann).",
    pitfalls: [
      "Comparing p[a] == p[b] instead of find(a) == find(b).",
      "Union without size or rank, which degrades to a linked list and O(n) finds.",
      "Trying to delete edges — a plain DSU cannot undo a merge.",
    ],
  },
  {
    tag: "divide and conquer",
    blurb: "Split in half, solve both halves, and pay attention to what crosses the middle.",
    idea: [
      "Divide and conquer splits a problem into independent halves, solves them recursively, and then handles the interaction across the boundary. The cross-boundary step is where the real work lives.",
      "Merge sort counting inversions is the canonical example; closest pair of points, the divide-and-conquer dp optimisation, and CDQ divide and conquer for offline queries are the same shape.",
    ],
    spot: [
      "An operation over all pairs (i, j) with i < j, where sorted order helps.",
      "Recursive structure in the statement, or a natural midpoint.",
      "An O(n log n) target where no data structure presents itself.",
    ],
    example: {
      title: "Counting inversions while merging",
      explain:
        "When the right half supplies the next smallest element, it is smaller than every element still waiting in the left half — so it forms that many inversions at once. Counting them is the boundary step.",
      code: {
        cpp: `long long sortCount(vector<int>& a, int l, int r) {   // [l, r)
    if (r - l < 2) return 0;
    int m = (l + r) / 2;
    long long inv = sortCount(a, l, m) + sortCount(a, m, r);

    vector<int> buf;
    int i = l, j = m;
    while (i < m && j < r) {
        if (a[i] <= a[j]) buf.push_back(a[i++]);
        else { inv += m - i; buf.push_back(a[j++]); }  // a[j] beats all of a[i..m)
    }
    while (i < m) buf.push_back(a[i++]);
    while (j < r) buf.push_back(a[j++]);
    copy(buf.begin(), buf.end(), a.begin() + l);
    return inv;
}`,
        python: `def sort_count(a, l, r):                   # [l, r)
    if r - l < 2:
        return 0
    m = (l + r) // 2
    inv = sort_count(a, l, m) + sort_count(a, m, r)

    buf = []
    i, j = l, m
    while i < m and j < r:
        if a[i] <= a[j]:
            buf.append(a[i]); i += 1
        else:
            inv += m - i                   # a[j] beats all of a[i:m]
            buf.append(a[j]); j += 1
    buf.extend(a[i:m])
    buf.extend(a[j:r])
    a[l:r] = buf
    return inv`,
      },
    },
    complexity: "O(n log n) by the master theorem: T(n) = 2T(n/2) + O(n).",
    pitfalls: [
      "Inversion counts overflowing int — the maximum is about n^2/2.",
      "Allocating the merge buffer inside the recursion when n is large.",
      "A cross-boundary step that is itself quadratic, which undoes the split entirely.",
    ],
  },
  {
    tag: "games",
    blurb: "Two players, perfect information, optimal play — who wins from this position?",
    idea: [
      "Impartial games are analysed by positions rather than moves. A position is losing (for the player to move) if every move leads to a winning position, and winning if some move leads to a losing one. That recursion is the whole theory for a single game.",
      "For sums of independent games, Sprague–Grundy applies: each game has a Grundy number (the mex of its moves' Grundy numbers), and the sum is losing exactly when the xor of all of them is zero. Nim is the special case where a pile of size k has Grundy number k.",
    ],
    spot: [
      "'Alice and Bob take turns', 'both play optimally', 'who wins'.",
      "Piles, stones, or a token moving on a graph.",
      "Output is a name or 'First'/'Second', not a number.",
    ],
    example: {
      title: "Grundy numbers by brute force",
      explain:
        "Compute the mex — the smallest non-negative integer missing from the set of reachable Grundy values. Once you have the table, the winner of a sum of games is decided by xoring their values.",
      code: {
        cpp: `vector<int> grundy(int n, const vector<int>& moves) {   // subtract any move from a pile
    vector<int> g(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        set<int> reachable;
        for (int m : moves)
            if (i - m >= 0) reachable.insert(g[i - m]);
        int mex = 0;
        while (reachable.count(mex)) ++mex;
        g[i] = mex;
    }
    return g;                                          // xor over piles; 0 means the mover loses
}`,
        python: `def grundy(n, moves):                      # subtract any move from a pile
    g = [0] * (n + 1)
    for i in range(1, n + 1):
        reachable = {g[i - m] for m in moves if i - m >= 0}
        mex = 0
        while mex in reachable:
            mex += 1
        g[i] = mex
    return g                               # xor over piles; 0 means the mover loses`,
      },
    },
    complexity: "O(n * |moves| log) for the table; O(1) per position afterwards.",
    pitfalls: [
      "Applying Grundy theory to a partisan game, where the two players have different move sets.",
      "Not printing the table for small n — the pattern is usually periodic and that is the intended insight.",
      "Confusing 'the position is winning' with 'the first player wins the whole game' when several games are summed.",
    ],
  },
  {
    tag: "interactive",
    blurb: "Your program talks to the judge, asks queries, and must flush after every one.",
    idea: [
      "An interactive problem gives you a query budget instead of a fixed input. You print a question, read the answer, and adapt. The budget is the specification: roughly log2(n) queries means binary search, roughly 2n means something linear and clever.",
      "The judge is adaptive in many problems — it may choose an answer consistent with everything it has said so far, so strategies that rely on a fixed hidden value can fail.",
    ],
    spot: [
      "The statement has an Interaction section and no sample input in the usual sense.",
      "'You may ask at most k queries'.",
      "Explicit instructions to flush the output.",
    ],
    example: {
      title: "Guessing a hidden number within the budget",
      explain:
        "Binary search over the query responses. The one non-algorithmic requirement is flushing: without it your query sits in a buffer, the judge never sees it, and the verdict is idleness limit exceeded.",
      code: {
        cpp: `int ask(int x) {
    cout << "? " << x << endl;                         // endl flushes; that is the point
    int r; cin >> r;
    if (r == -1) exit(0);                              // judge signalled an invalid query
    return r;
}

int findHidden(int n) {
    int lo = 1, hi = n;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (ask(mid) >= 0) hi = mid; else lo = mid + 1;
    }
    cout << "! " << lo << endl;
    return lo;
}`,
        python: `import sys

def ask(x):
    print("?", x, flush=True)              # flush, or the judge never sees it
    r = int(input())
    if r == -1:
        sys.exit(0)                        # judge signalled an invalid query
    return r

def find_hidden(n):
    lo, hi = 1, n
    while lo < hi:
        mid = (lo + hi) // 2
        if ask(mid) >= 0:
            hi = mid
        else:
            lo = mid + 1
    print("!", lo, flush=True)
    return lo`,
      },
    },
    complexity: "Measured in queries, not operations — here ⌈log2 n⌉.",
    pitfalls: [
      "Forgetting to flush. Use endl, or cout << flush, or fflush(stdout).",
      "Exceeding the budget by one because the loop asks after already knowing the answer.",
      "Ignoring a -1 response, which means the judge has already failed you and everything after is noise.",
    ],
  },
  {
    tag: "shortest paths",
    blurb:
      "Cheapest route through a weighted graph — Dijkstra, Bellman–Ford, Floyd–Warshall, 0-1 BFS.",
    idea: [
      "Choose by the weights. Non-negative weights: Dijkstra with a priority queue. Negative weights: Bellman–Ford, which also detects negative cycles. All pairs with small n: Floyd–Warshall. Weights of only 0 and 1: a deque instead of a heap.",
      "Many problems are shortest paths in disguise, over a graph whose vertices are states rather than places — (position, fuel), (cell, number of walls broken), (node, parity).",
    ],
    spot: [
      "Weighted edges and a question about cost, time or distance between two points.",
      "A grid where moves have different costs.",
      "n up to 500 with all-pairs questions — that is Floyd–Warshall's exact range.",
    ],
    example: {
      title: "Dijkstra with a priority queue",
      explain:
        "Pop the cheapest unfinished vertex, relax its edges. The stale-entry check is what lets you skip a decrease-key operation: outdated copies are simply discarded when popped.",
      code: {
        cpp: `vector<long long> dijkstra(int n, const vector<vector<pair<int,int>>>& adj, int src) {
    const long long INF = LLONG_MAX / 4;
    vector<long long> dist(n, INF);
    priority_queue<pair<long long,int>, vector<pair<long long,int>>,
                   greater<>> pq;                      // min-heap
    dist[src] = 0; pq.push({0, src});

    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d != dist[u]) continue;                    // stale entry
        for (auto [v, w] : adj[u])
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
    }
    return dist;
}`,
        python: `import heapq

def dijkstra(n, adj, src):                 # adj[u] = [(v, w), ...]
    INF = float("inf")
    dist = [INF] * n
    dist[src] = 0
    pq = [(0, src)]

    while pq:
        d, u = heapq.heappop(pq)
        if d != dist[u]:
            continue                       # stale entry
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(pq, (dist[v], v))
    return dist`,
      },
    },
    complexity: "Dijkstra O(m log n); Bellman–Ford O(n * m); Floyd–Warshall O(n^3).",
    pitfalls: [
      "Dijkstra with negative edges. It gives a wrong answer silently.",
      "Distances overflowing int when n and the weights are both large.",
      "A max-heap by default — greater<> or negated keys, pick one.",
    ],
  },
  {
    tag: "probabilities",
    blurb: "Expected values and chances — usually a dp over states, computed modulo a prime.",
    idea: [
      "Almost every probability problem here is really linearity of expectation: the expected total is the sum of per-item probabilities, even when the items are dependent. That single fact collapses most statements into a one-line sum.",
      "When it does not, you write a dp over states where the value is an expectation, and solve backwards from the absorbing states. Probabilities are represented as p * q^-1 modulo a prime, not as doubles.",
    ],
    spot: [
      "'Expected value', 'probability that …', with an answer 'modulo 1e9+7'.",
      "Random choices described in the process.",
      "A statement about repeated trials until something happens.",
    ],
    example: {
      title: "Expected value by linearity",
      explain:
        "Expected number of fixed points in a random permutation: each position is fixed with probability 1/n, and expectation adds regardless of dependence, so the total is exactly 1. The modular version stores that fraction as an inverse.",
      code: {
        cpp: `long long expectedFixedPoints(int n, long long p) {
    long long total = 0;
    for (int i = 0; i < n; ++i)
        total = (total + inverse(n, p)) % p;           // 1/n per position, summed
    return total;                                      // equals 1
}`,
        python: `def expected_fixed_points(n, p):
    total = 0
    for _ in range(n):
        total = (total + pow(n, p - 2, p)) % p   # 1/n per position, summed
    return total                                 # equals 1`,
      },
    },
    complexity: "Depends on the state space; the modular inverse costs O(log p).",
    pitfalls: [
      "Using doubles when the answer must be exact modulo a prime.",
      "Assuming independence where linearity of expectation would have worked anyway.",
      "A dp over expectations with a cyclic dependency — that needs solving a linear system, not a traversal.",
    ],
  },
  {
    tag: "hashing",
    blurb: "Compress a string or a set into a number so comparisons become O(1).",
    idea: [
      "A polynomial hash treats a string as a number in base b modulo a large prime. Precompute prefix hashes and any substring's hash is a subtraction and a multiplication — so equality of two substrings is a constant-time check.",
      "It is probabilistic. Collisions are unlikely with a large random modulus, and vanishingly unlikely with two independent moduli, which is what you use when a problem is known to be hack-prone.",
    ],
    spot: [
      "Many substring equality comparisons, or comparing pieces of different strings.",
      "'Count distinct substrings of length k'.",
      "A problem where suffix structures would work but are overkill.",
    ],
    example: {
      title: "Prefix hashes and substring comparison",
      explain:
        "h[i] is the hash of the first i characters. Subtracting the shifted prefix leaves exactly the substring's contribution, so any two substrings can be compared in constant time.",
      code: {
        cpp: `struct Hash {
    static const long long B = 131, M = (1LL << 61) - 1;
    vector<long long> h, pw;

    explicit Hash(const string& s) : h(s.size() + 1, 0), pw(s.size() + 1, 1) {
        for (size_t i = 0; i < s.size(); ++i) {
            h[i + 1] = (h[i] * B + s[i]) % M;
            pw[i + 1] = pw[i] * B % M;
        }
    }
    long long get(int l, int len) const {              // hash of s[l .. l+len)
        return ((h[l + len] - h[l] * pw[len]) % M + M) % M;
    }
};`,
        python: `class Hash:
    B, M = 131, (1 << 61) - 1

    def __init__(self, s):
        self.h = [0] * (len(s) + 1)
        self.pw = [1] * (len(s) + 1)
        for i, ch in enumerate(s):
            self.h[i + 1] = (self.h[i] * self.B + ord(ch)) % self.M
            self.pw[i + 1] = self.pw[i] * self.B % self.M

    def get(self, l, length):              # hash of s[l : l + length]
        return (self.h[l + length] - self.h[l] * self.pw[length]) % self.M`,
      },
    },
    complexity: "O(n) precomputation, O(1) per substring hash.",
    pitfalls: [
      "A small or fixed modulus — anti-hash tests exist and will find it.",
      "Hashing with base smaller than the alphabet, which makes distinct strings collide by construction.",
      "Multiplication overflow with a 61-bit modulus; use __int128 or a 32-bit modulus pair.",
    ],
  },
  {
    tag: "flows",
    blurb:
      "Push as much as possible through a capacitated network — and read the answer off the cut.",
    idea: [
      "Maximum flow sends as much as possible from a source to a sink without exceeding edge capacities. The max-flow min-cut theorem says the maximum equals the cheapest set of edges whose removal disconnects them, which is how flow solves problems that never mention flow.",
      "Dinic's algorithm is the practical choice: a BFS builds a level graph, then DFS pushes blocking flows along it. It is fast enough for the unit-capacity and bipartite cases that dominate contests.",
    ],
    spot: [
      "Capacities, throughput, or 'each machine can handle at most k jobs'.",
      "A minimum number of items to remove to separate two things.",
      "Bipartite structure with capacities, which is matching with multiplicities.",
    ],
    example: {
      title: "Dinic's algorithm — edge storage and the level graph",
      explain:
        "Edges are stored in pairs so the reverse edge of index i is i ^ 1, which is what makes flow cancellable. The BFS assigns levels; the DFS then only advances to the next level, which bounds the number of phases.",
      code: {
        cpp: `struct Dinic {
    struct E { int to; long long cap; };
    vector<E> e;
    vector<vector<int>> g;
    vector<int> level, iter;

    explicit Dinic(int n) : g(n), level(n), iter(n) {}

    void addEdge(int a, int b, long long cap) {
        g[a].push_back(e.size()); e.push_back({b, cap});
        g[b].push_back(e.size()); e.push_back({a, 0});  // reverse edge is i ^ 1
    }

    bool bfs(int s, int t) {
        fill(level.begin(), level.end(), -1);
        queue<int> q; level[s] = 0; q.push(s);
        while (!q.empty()) {
            int u = q.front(); q.pop();
            for (int id : g[u])
                if (e[id].cap > 0 && level[e[id].to] < 0) {
                    level[e[id].to] = level[u] + 1;
                    q.push(e[id].to);
                }
        }
        return level[t] >= 0;
    }
};`,
        python: `from collections import deque

class Dinic:
    def __init__(self, n):
        self.e = []                        # [to, cap]; reverse of i is i ^ 1
        self.g = [[] for _ in range(n)]
        self.level = [0] * n

    def add_edge(self, a, b, cap):
        self.g[a].append(len(self.e)); self.e.append([b, cap])
        self.g[b].append(len(self.e)); self.e.append([a, 0])

    def bfs(self, s, t):
        self.level = [-1] * len(self.g)
        self.level[s] = 0
        q = deque([s])
        while q:
            u = q.popleft()
            for i in self.g[u]:
                to, cap = self.e[i]
                if cap > 0 and self.level[to] < 0:
                    self.level[to] = self.level[u] + 1
                    q.append(to)
        return self.level[t] >= 0`,
      },
    },
    complexity: "Dinic O(V^2 * E) in general, O(E * sqrt(V)) on unit capacities.",
    pitfalls: [
      "Forgetting the reverse edge, which makes the flow uncancellable and the answer too small.",
      "Capacities overflowing int when many edges carry 1e9.",
      "Modelling vertex capacities as edge capacities without splitting the vertex in two.",
    ],
  },
  {
    tag: "matrices",
    blurb: "Linear algebra over a grid of numbers — usually to exponentiate a recurrence.",
    idea: [
      "If a sequence's next term is a fixed linear combination of the previous k, one step is a matrix multiplication. Then n steps are that matrix to the n-th power, computable by binary exponentiation in logarithmic time.",
      "The tag also covers Gaussian elimination over the rationals or over GF(2), where xor-based linear bases solve 'maximum xor of a subset' style problems.",
    ],
    spot: [
      "A linear recurrence with n up to 1e18.",
      "Counting walks of length exactly n in a small graph.",
      "Systems of equations, or xor bases.",
    ],
    example: {
      title: "Fibonacci by matrix power",
      explain:
        "The 2x2 transition matrix advances the pair (F(n), F(n-1)) by one step. Raising it to the n-th power by repeated squaring gets F(n) in logarithmic time regardless of how large n is.",
      code: {
        cpp: `using Mat = array<array<long long, 2>, 2>;

Mat mul(const Mat& a, const Mat& b, long long m) {
    Mat c{};
    for (int i = 0; i < 2; ++i)
        for (int k = 0; k < 2; ++k)
            for (int j = 0; j < 2; ++j)
                c[i][j] = (c[i][j] + a[i][k] * b[k][j]) % m;
    return c;
}

long long fib(long long n, long long m) {
    Mat r{{{1, 0}, {0, 1}}}, b{{{1, 1}, {1, 0}}};      // identity, transition
    for (; n; n >>= 1, b = mul(b, b, m))
        if (n & 1) r = mul(r, b, m);
    return r[0][1];
}`,
        python: `def mul(a, b, m):
    n = len(a)
    return [[sum(a[i][k] * b[k][j] for k in range(n)) % m for j in range(n)]
            for i in range(n)]

def fib(n, m):
    r = [[1, 0], [0, 1]]                   # identity
    b = [[1, 1], [1, 0]]                   # transition
    while n:
        if n & 1:
            r = mul(r, b, m)
        b = mul(b, b, m)
        n >>= 1
    return r[0][1]`,
      },
    },
    complexity: "O(k^3 log n) for a k-term recurrence.",
    pitfalls: [
      "Matrix multiplication is not commutative — squaring and multiplying must keep their order.",
      "The k^3 factor: a 100x100 matrix exponentiation is 6e7 per power and there are 60 of them.",
      "Forgetting to reduce modulo m inside the inner loop, which overflows quickly.",
    ],
  },
  {
    tag: "graph matchings",
    blurb: "Pair things up across two sides without reusing anyone.",
    idea: [
      "A matching is a set of edges with no shared endpoints. In a bipartite graph the maximum matching is found by repeatedly looking for an augmenting path — a path that alternates between unused and used edges and starts and ends free; flipping it grows the matching by one.",
      "König's theorem links it to covers: in a bipartite graph the maximum matching equals the minimum vertex cover, and the maximum independent set is n minus that. Many problems ask for one and are solved by computing another.",
    ],
    spot: [
      "Two distinct kinds of object with a compatibility relation between them.",
      "'Assign each worker at most one task', 'maximum pairs that can be formed'.",
      "Minimum vertex cover or maximum independent set on a bipartite graph.",
    ],
    example: {
      title: "Kuhn's algorithm",
      explain:
        "For each left vertex, try to find an augmenting path by DFS; a right vertex can be stolen if its current partner can be rehomed. The used[] array keeps each DFS from revisiting a right vertex, which bounds one search at O(E).",
      code: {
        cpp: `vector<int> matchOf;                               // right vertex -> left vertex, or -1
vector<char> used;
vector<vector<int>> adj;                           // left -> rights

bool tryKuhn(int u) {
    for (int v : adj[u]) {
        if (used[v]) continue;
        used[v] = 1;
        if (matchOf[v] == -1 || tryKuhn(matchOf[v])) {   // free, or its partner can move
            matchOf[v] = u;
            return true;
        }
    }
    return false;
}

int maxMatching(int leftN, int rightN) {
    matchOf.assign(rightN, -1);
    int total = 0;
    for (int u = 0; u < leftN; ++u) {
        used.assign(rightN, 0);
        total += tryKuhn(u);
    }
    return total;
}`,
        python: `def try_kuhn(u, adj, match_of, used):
    for v in adj[u]:
        if used[v]:
            continue
        used[v] = True
        if match_of[v] == -1 or try_kuhn(match_of[v], adj, match_of, used):
            match_of[v] = u                # free, or its partner can move
            return True
    return False

def max_matching(left_n, right_n, adj):
    match_of = [-1] * right_n
    total = 0
    for u in range(left_n):
        used = [False] * right_n           # reset once per left vertex
        total += try_kuhn(u, adj, match_of, used)
    return total`,
      },
    },
    complexity: "Kuhn O(V * E); Hopcroft–Karp O(E * sqrt(V)) when that is not enough.",
    pitfalls: [
      "Resetting used[] inside the DFS instead of once per left vertex.",
      "Using Kuhn on a general (non-bipartite) graph, which needs blossom contraction instead.",
      "Building the bipartition wrong — check the graph really is bipartite first.",
    ],
  },
  {
    tag: "fft",
    blurb: "Multiply polynomials — and therefore convolve sequences — in n log n.",
    idea: [
      "The Fast Fourier Transform evaluates a polynomial at the roots of unity, where multiplication is pointwise, then interpolates back. Any convolution — the product of two polynomials, counting pairs summing to each value, string matching with wildcards — becomes n log n instead of n^2.",
      "In competitive programming the modular variant (NTT) is preferred when the answer is taken modulo a friendly prime like 998244353, because it is exact where floating-point FFT is not.",
    ],
    spot: [
      "'For each s, count pairs (i, j) with a_i + b_j = s'.",
      "Polynomial multiplication with degrees up to 1e5 or more.",
      "The modulus is 998244353 rather than 1e9+7 — that prime exists for NTT.",
    ],
    example: {
      title: "Iterative FFT",
      explain:
        "Bit-reversal reorders the input so the butterfly passes can run in place. Each pass doubles the block length; there are log n of them, which is where the speedup comes from.",
      code: {
        cpp: `void fft(vector<complex<double>>& a, bool invert) {
    int n = a.size();
    for (int i = 1, j = 0; i < n; ++i) {               // bit-reversal permutation
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    for (int len = 2; len <= n; len <<= 1) {
        double ang = 2 * M_PI / len * (invert ? -1 : 1);
        complex<double> wl(cos(ang), sin(ang));
        for (int i = 0; i < n; i += len) {
            complex<double> w(1);
            for (int j = 0; j < len / 2; ++j) {
                auto u = a[i + j], v = a[i + j + len / 2] * w;
                a[i + j] = u + v;
                a[i + j + len / 2] = u - v;
                w *= wl;
            }
        }
    }
    if (invert) for (auto& x : a) x /= n;
}`,
        python: `import cmath

def fft(a, invert):
    n = len(a)
    j = 0
    for i in range(1, n):                  # bit-reversal permutation
        bit = n >> 1
        while j & bit:
            j ^= bit
            bit >>= 1
        j ^= bit
        if i < j:
            a[i], a[j] = a[j], a[i]

    length = 2
    while length <= n:
        ang = 2 * cmath.pi / length * (-1 if invert else 1)
        wl = cmath.exp(1j * ang)
        for i in range(0, n, length):
            w = 1 + 0j
            for k in range(length // 2):
                u, v = a[i + k], a[i + k + length // 2] * w
                a[i + k] = u + v
                a[i + k + length // 2] = u - v
                w *= wl
        length <<= 1
    if invert:
        for i in range(n):
            a[i] /= n`,
      },
    },
    complexity: "O(n log n), with n rounded up to a power of two.",
    pitfalls: [
      "Not padding to a power of two at least as large as the sum of the degrees.",
      "Floating-point error on large coefficients — round to the nearest integer, or switch to NTT.",
      "Using NTT with a modulus that has no suitable root of unity.",
    ],
  },
  {
    tag: "string suffix structures",
    blurb: "Suffix arrays, automata and tries — every substring, organised.",
    idea: [
      "A suffix array is the sorted order of a string's suffixes; paired with the LCP array (longest common prefix of adjacent suffixes) it answers questions about all substrings at once — distinct substring counts, longest repeated substring, longest common substring of two strings.",
      "A suffix automaton is the other standard tool: a DAG whose paths are exactly the substrings, built in linear time, which makes occurrence counting and substring queries straightforward.",
    ],
    spot: [
      "'Number of distinct substrings', 'longest substring appearing twice'.",
      "|s| up to 1e5 or 1e6 with substring-wide questions that hashing would only approximate.",
      "Multiple pattern matching against one text.",
    ],
    example: {
      title: "Distinct substrings from a suffix array",
      explain:
        "Each suffix contributes its length minus its LCP with the previous suffix in sorted order — those are exactly the prefixes of it not already seen. Summing gives the number of distinct substrings.",
      code: {
        cpp: `long long distinctSubstrings(const string& s,
                             const vector<int>& sa,    // suffix array
                             const vector<int>& lcp) { // lcp[i] = lcp(sa[i-1], sa[i])
    long long n = s.size(), total = 0;
    for (size_t i = 0; i < sa.size(); ++i)
        total += (n - sa[i]) - (i ? lcp[i] : 0);       // new prefixes of this suffix
    return total;
}`,
        python: `def distinct_substrings(s, sa, lcp):
    # sa: suffix array, lcp[i] = lcp(sa[i - 1], sa[i])
    n = len(s)
    return sum((n - sa[i]) - (lcp[i] if i else 0)   # new prefixes of this suffix
               for i in range(len(sa)))`,
      },
    },
    complexity: "Suffix array O(n log n); suffix automaton O(n); LCP by Kasai O(n).",
    pitfalls: [
      "Off-by-one in the LCP indexing convention — pick one and write it in a comment.",
      "Reaching for a suffix structure when hashing plus binary search is a tenth of the code.",
      "Forgetting the sentinel character when a construction assumes one.",
    ],
  },
  {
    tag: "ternary search",
    blurb: "Find the peak of a unimodal function by shrinking the interval from both ends.",
    idea: [
      "When a function decreases then increases (or rises then falls) with a single turning point, comparing two interior points tells you which third of the interval cannot contain the optimum. Repeating shrinks the range geometrically.",
      "It works over reals with a fixed iteration count, and over integers by shrinking until a handful of candidates remain and checking them directly.",
    ],
    spot: [
      "'Minimise f(x)' where f is a sum of a decreasing and an increasing term.",
      "Physical setups: choose a meeting point, a speed, a split ratio.",
      "A convex cost that binary search cannot handle because there is no monotone predicate.",
    ],
    example: {
      title: "Ternary search over the reals",
      explain:
        "A fixed 200 iterations shrink the interval by (2/3)^200, far past double precision, so no epsilon comparison is needed — which is what makes the loop safe.",
      code: {
        cpp: `double minimise(function<double(double)> f, double lo, double hi) {
    for (int it = 0; it < 200; ++it) {                 // fixed count beats an epsilon test
        double m1 = lo + (hi - lo) / 3;
        double m2 = hi - (hi - lo) / 3;
        if (f(m1) < f(m2)) hi = m2; else lo = m1;
    }
    return f(lo);
}`,
        python: `def minimise(f, lo, hi):
    for _ in range(200):                   # fixed count beats an epsilon test
        m1 = lo + (hi - lo) / 3
        m2 = hi - (hi - lo) / 3
        if f(m1) < f(m2):
            hi = m2
        else:
            lo = m1
    return f(lo)`,
      },
    },
    complexity: "O(iterations * cost of f); each iteration cuts the range to two thirds.",
    pitfalls: [
      "Applying it to a function that is not unimodal — a flat plateau breaks the comparison.",
      "Integer ternary search looping forever when hi - lo gets small; stop at a few candidates and scan them.",
      "An expensive f, which makes 200 iterations the bottleneck.",
    ],
  },
  {
    tag: "meet-in-the-middle",
    blurb:
      "Split the input in half, enumerate both halves, and join them — 2^(n/2) instead of 2^n.",
    idea: [
      "When n is around 40, enumerating all 2^n subsets is impossible but 2^20 per half is trivial. Enumerate each half separately, sort one side, and for each entry on the other side binary search the partner you need.",
      "The technique needs the objective to decompose additively across the split, which is why it shows up for subset sums, counting pairs with a target value, and bounded knapsacks with huge capacity.",
    ],
    spot: [
      "n between roughly 30 and 45 — too big for 2^n, too small for dp over the value.",
      "Subset sums where the values themselves are up to 1e9.",
      "'Choose a subset whose sum is closest to S'.",
    ],
    example: {
      title: "Subset sum closest to a target",
      explain:
        "Build every subset sum of each half, sort the second, and for each first-half sum binary search the best complement. The two halves never interact except through that lookup.",
      code: {
        cpp: `vector<long long> allSums(const vector<long long>& a) {
    vector<long long> out{0};
    for (long long x : a) {
        vector<long long> next = out;
        for (long long s : out) next.push_back(s + x);
        out = move(next);
    }
    return out;
}

long long closestSubsetSum(const vector<long long>& a, long long target) {
    int h = a.size() / 2;
    auto lo = allSums({a.begin(), a.begin() + h});
    auto hi = allSums({a.begin() + h, a.end()});
    sort(hi.begin(), hi.end());

    long long best = 0;
    for (long long s : lo) {
        auto it = upper_bound(hi.begin(), hi.end(), target - s);
        if (it != hi.begin()) best = max(best, s + *prev(it));
    }
    return best;
}`,
        python: `from bisect import bisect_right

def all_sums(a):
    out = [0]
    for x in a:
        out += [s + x for s in out]
    return out

def closest_subset_sum(a, target):
    h = len(a) // 2
    lo = all_sums(a[:h])
    hi = sorted(all_sums(a[h:]))

    best = 0
    for s in lo:
        i = bisect_right(hi, target - s)
        if i:
            best = max(best, s + hi[i - 1])
    return best`,
      },
    },
    complexity: "O(2^(n/2) * n/2) time and O(2^(n/2)) memory.",
    pitfalls: [
      "Memory: 2^22 long longs is already 32 MB.",
      "Splitting unevenly, which wastes the whole benefit.",
      "An objective that does not decompose across the halves — then the join is not a lookup.",
    ],
  },
  {
    tag: "2-sat",
    blurb:
      "Boolean constraints with two literals per clause — solvable in linear time via implications.",
    idea: [
      "Every clause (a ∨ b) is equivalent to two implications: ¬a ⇒ b and ¬b ⇒ a. Build the implication graph over 2n literals, find its strongly connected components, and the formula is satisfiable exactly when no variable shares a component with its own negation.",
      "An assignment falls out of the SCC condensation for free: set each variable true when its positive literal's component comes later in reverse topological order.",
    ],
    spot: [
      "Each item has exactly two options and constraints relate pairs of items.",
      "'Either A or B must be chosen', 'if X then Y'.",
      "Constraints stated as forbidden combinations.",
    ],
    example: {
      title: "Building the implication graph",
      explain:
        "Literal encoding: variable i true is 2i, false is 2i+1, so negation is xor 1. Each clause adds the two contrapositive edges; after that the whole problem is one SCC computation.",
      code: {
        cpp: `struct TwoSat {
    int n;
    vector<vector<int>> g;                             // 2n literals: 2i = x_i, 2i^1 = !x_i
    explicit TwoSat(int n) : n(n), g(2 * n) {}

    void addClause(int a, bool va, int b, bool vb) {   // (a==va) OR (b==vb)
        int la = 2 * a + !va, lb = 2 * b + !vb;
        g[la ^ 1].push_back(lb);                       // !a implies b
        g[lb ^ 1].push_back(la);                       // !b implies a
    }
    // Satisfiable iff comp[2i] != comp[2i^1] for every i;
    // then x_i = comp[2i] > comp[2i^1] in Tarjan's reverse-topological numbering.
};`,
        python: `class TwoSat:
    def __init__(self, n):
        self.n = n
        self.g = [[] for _ in range(2 * n)]   # 2i = x_i, 2i ^ 1 = not x_i

    def add_clause(self, a, va, b, vb):       # (a == va) or (b == vb)
        la, lb = 2 * a + (not va), 2 * b + (not vb)
        self.g[la ^ 1].append(lb)             # not a implies b
        self.g[lb ^ 1].append(la)             # not b implies a

    # Satisfiable iff comp[2i] != comp[2i ^ 1] for every i;
    # then x_i = comp[2i] > comp[2i ^ 1] in reverse-topological numbering.`,
      },
    },
    complexity: "O(n + m) — one SCC pass over the implication graph.",
    pitfalls: [
      "Adding only one of the two implications per clause.",
      "Getting the comparison direction wrong when reading the assignment out of the condensation.",
      "Trying to force a variable true by a unary clause without expressing it as (x ∨ x).",
    ],
  },
  {
    tag: "expression parsing",
    blurb: "Turn a string of operators and brackets into a value or a tree.",
    idea: [
      "Parsing is a grammar problem. The two standard approaches are recursive descent, where one function per precedence level calls the next, and the shunting-yard algorithm, which uses an operator stack to convert infix to postfix.",
      "Recursive descent is usually shorter to write under time pressure because the precedence table becomes the call structure, and it handles brackets by recursing on the sub-expression.",
    ],
    spot: [
      "Input is an arithmetic or boolean expression as a string.",
      "Nested brackets with an operation applied to the contents.",
      "A compressed-string format like 3[ab]2[c].",
    ],
    example: {
      title: "Recursive descent",
      explain:
        "One function per precedence level: expr handles + and -, term handles * and /, factor handles numbers and brackets. The grammar's shape is the call graph, which is why no explicit stack is needed.",
      code: {
        cpp: `string s; size_t pos;

long long expr();                                      // + and -

long long factor() {
    if (s[pos] == '(') { ++pos; long long v = expr(); ++pos; return v; }
    long long v = 0;
    while (pos < s.size() && isdigit(s[pos])) v = v * 10 + (s[pos++] - '0');
    return v;
}

long long term() {                                     // * and /
    long long v = factor();
    while (pos < s.size() && (s[pos] == '*' || s[pos] == '/'))
        if (s[pos++] == '*') v *= factor(); else v /= factor();
    return v;
}

long long expr() {
    long long v = term();
    while (pos < s.size() && (s[pos] == '+' || s[pos] == '-'))
        if (s[pos++] == '+') v += term(); else v -= term();
    return v;
}`,
        python: `def evaluate(s):
    s = s.replace(" ", "")
    pos = 0

    def factor():
        nonlocal pos
        if s[pos] == "(":
            pos += 1
            v = expr()
            pos += 1                       # closing bracket
            return v
        start = pos
        while pos < len(s) and s[pos].isdigit():
            pos += 1
        return int(s[start:pos])

    def term():                            # * and /
        nonlocal pos
        v = factor()
        while pos < len(s) and s[pos] in "*/":
            op = s[pos]; pos += 1
            v = v * factor() if op == "*" else v // factor()
        return v

    def expr():                            # + and -
        nonlocal pos
        v = term()
        while pos < len(s) and s[pos] in "+-":
            op = s[pos]; pos += 1
            v = v + term() if op == "+" else v - term()
        return v

    return expr()`,
      },
    },
    complexity: "O(|s|) — each character is consumed once.",
    pitfalls: [
      "Whitespace in the input; strip it before parsing rather than handling it everywhere.",
      "Unary minus, which needs its own case in factor.",
      "Left versus right associativity — the loop above is left-associative, which is what subtraction needs.",
    ],
  },
  {
    tag: "chinese remainder theorem",
    blurb: "Reassemble a number from its remainders modulo several coprime bases.",
    idea: [
      "Given x ≡ a1 (mod m1) and x ≡ a2 (mod m2) with m1 and m2 coprime, there is exactly one solution modulo m1 * m2, and it is constructible with the extended Euclidean algorithm.",
      "The general version drops coprimality: the system is solvable iff a1 ≡ a2 modulo gcd(m1, m2), and the combined modulus is the lcm. Contest problems usually need this general form.",
    ],
    spot: [
      "Several congruence conditions on one unknown.",
      "Periodic events that must coincide.",
      "Working modulo a composite by splitting it into prime powers.",
    ],
    example: {
      title: "Combining two congruences",
      explain:
        "Extended gcd gives the Bézout coefficients; the solvability test is whether the difference of the residues is divisible by the gcd. The result is expressed modulo the lcm.",
      code: {
        cpp: `long long extgcd(long long a, long long b, long long& x, long long& y) {
    if (!b) { x = 1; y = 0; return a; }
    long long x1, y1, g = extgcd(b, a % b, x1, y1);
    x = y1; y = x1 - (a / b) * y1;
    return g;
}

// Returns {value, modulus}, or {-1, -1} when the system has no solution.
pair<long long, long long> crt(long long a1, long long m1, long long a2, long long m2) {
    long long p, q, g = extgcd(m1, m2, p, q);
    if ((a2 - a1) % g) return {-1, -1};
    long long lcm = m1 / g * m2;
    long long r = (__int128)(a2 - a1) / g % (m2 / g) * p % (m2 / g);
    long long x = ((__int128)a1 + (__int128)r * m1) % lcm;
    return {(x % lcm + lcm) % lcm, lcm};
}`,
        python: `def extgcd(a, b):
    if not b:
        return a, 1, 0
    g, x1, y1 = extgcd(b, a % b)
    return g, y1, x1 - (a // b) * y1

def crt(a1, m1, a2, m2):
    # Returns (value, modulus), or None when the system has no solution.
    g, p, _ = extgcd(m1, m2)
    if (a2 - a1) % g:
        return None
    lcm = m1 // g * m2
    r = (a2 - a1) // g * p % (m2 // g)
    return (a1 + r * m1) % lcm, lcm`,
      },
    },
    complexity: "O(log min(m1, m2)) per combination.",
    pitfalls: [
      "Overflow: the intermediate products reach the size of the lcm squared, so __int128 is not optional.",
      "Skipping the solvability check in the non-coprime case and returning a confident wrong number.",
      "Negative residues from the subtraction; normalise at the end.",
    ],
  },
  {
    tag: "schedules",
    blurb: "Order jobs in time under deadlines, durations and machine limits.",
    idea: [
      "Scheduling problems assign tasks to time slots subject to release times, deadlines and capacities. The classic results are greedy: earliest deadline first minimises lateness, and shortest processing time first minimises average completion time.",
      "When penalties are involved the usual pattern is a greedy sweep in deadline order backed by a heap: take everything, and when you overrun, drop the least valuable job taken so far.",
    ],
    spot: [
      "Jobs with durations and deadlines, or machines with capacities.",
      "'Maximum number of tasks completed on time', 'minimum total penalty'.",
      "A timeline in the story: classes, shifts, trains.",
    ],
    example: {
      title: "Maximise jobs finished before their deadlines",
      explain:
        "Process in deadline order, taking every job; when the running time exceeds the current deadline, discard the longest job taken so far. The heap makes that regret step cheap and keeps the selection optimal.",
      code: {
        cpp: `int maxOnTime(vector<pair<int,int>> jobs) {        // {deadline, duration}
    sort(jobs.begin(), jobs.end());
    priority_queue<int> taken;                         // durations, longest on top
    long long time = 0;
    for (auto& [deadline, duration] : jobs) {
        time += duration;
        taken.push(duration);
        if (time > deadline) {                         // undo the worst decision so far
            time -= taken.top();
            taken.pop();
        }
    }
    return taken.size();
}`,
        python: `import heapq

def max_on_time(jobs):                     # [(deadline, duration), ...]
    jobs.sort()
    taken = []                             # min-heap of negated durations
    time = 0
    for deadline, duration in jobs:
        time += duration
        heapq.heappush(taken, -duration)
        if time > deadline:                # undo the worst decision so far
            time += heapq.heappop(taken)   # popped value is negative
    return len(taken)`,
      },
    },
    complexity: "O(n log n) — sort plus one heap operation per job.",
    pitfalls: [
      "Sorting by duration instead of deadline, which breaks the exchange argument.",
      "Idle time: some variants let you wait, and the greedy above assumes you never need to.",
      "Time overflowing int when durations sum past 2e9.",
    ],
  },
  {
    tag: "communication",
    blurb:
      "Rare Codeforces tag: protocol problems where two parties must agree with limited information.",
    idea: [
      "Communication problems ask how much information must be exchanged for two parties, each holding part of the input, to compute something jointly. On Codeforces the tag is vanishingly rare — fewer than a dozen problems carry it.",
      "In practice these appear as encode/decode pairs: one program turns the input into a bounded message, another reconstructs the answer from it alone. The design work is an encoding argument, close in spirit to constructive algorithms.",
    ],
    spot: [
      "Two programs, or two phases, with a strict bound on what passes between them.",
      "'Encode the array into k bits so the answer can be recovered'.",
      "A limit expressed in bits or messages rather than in time.",
    ],
    example: {
      title: "Encoding a value into a bounded message",
      explain:
        "Parity-style encodings are the common trick: choose a message whose xor with what the decoder already knows reveals the hidden value. Here the decoder knows the set and needs the missing element.",
      code: {
        cpp: `int encode(const vector<int>& all, const vector<int>& shown) {
    int x = 0;
    for (int v : all) x ^= v;
    for (int v : shown) x ^= v;
    return x;                                          // exactly the missing element
}

int decode(const vector<int>& shown, int message) {
    int x = message;
    for (int v : shown) x ^= v;                        // undoes the encoder's second loop
    return x;
}`,
        python: `from functools import reduce
from operator import xor

def encode(all_values, shown):
    return reduce(xor, all_values, 0) ^ reduce(xor, shown, 0)   # the missing element

def decode(shown, message):
    return reduce(xor, shown, message)     # undoes the encoder's second term`,
      },
    },
    complexity: "Measured in bits transmitted, not in running time.",
    pitfalls: [
      "Assuming shared randomness or shared state the problem does not grant.",
      "An encoding that is one bit over the budget — the bound is the whole problem.",
      "Forgetting the decoder cannot see the encoder's input, only the message.",
    ],
  },
];

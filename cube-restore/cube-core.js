(function (root) {
  const FACES = ["U", "R", "F", "D", "L", "B"];
  const FACE_NAME = {
    U: "上面",
    R: "右面",
    F: "前面",
    D: "下面",
    L: "左面",
    B: "背面",
  };
  const COLORS = {
    r: { name: "红", hex: "#d62828" },
    o: { name: "橙", hex: "#f0771a" },
    y: { name: "黄", hex: "#f0c400" },
    g: { name: "绿", hex: "#1f9d4a" },
    b: { name: "蓝", hex: "#1d5fd0" },
    w: { name: "白", hex: "#f4f1ea" },
  };
  const COLOR_IDS = ["r", "o", "y", "g", "b", "w"];

  // 目标：两个黄心相对，蓝心和绿心相对。
  // 黄心在下，绿心在前，左红右橙，背面纯蓝，上面是乱色面。
  // 乱色面朝上、绿面朝前时，暂用原先记下的排列，等实物照片确认后再改：
  // 红 绿 红
  // 蓝 黄 蓝
  // 橙 白 橙
  const TARGET = [
    "r", "g", "r",
    "b", "y", "b",
    "o", "w", "o",
    "o", "o", "o",
    "o", "o", "o",
    "o", "o", "o",
    "g", "g", "g",
    "g", "g", "g",
    "g", "g", "g",
    "y", "y", "y",
    "y", "y", "y",
    "y", "y", "y",
    "r", "r", "r",
    "r", "r", "r",
    "r", "r", "r",
    "b", "b", "b",
    "b", "b", "b",
    "b", "b", "b",
  ];

  const CORNERS = [
    [8, 9, 20],
    [6, 18, 38],
    [0, 36, 47],
    [2, 45, 11],
    [29, 26, 15],
    [27, 44, 24],
    [33, 53, 42],
    [35, 17, 51],
  ];
  const EDGES = [
    [5, 10],
    [7, 19],
    [3, 37],
    [1, 46],
    [32, 16],
    [28, 25],
    [30, 43],
    [34, 52],
    [23, 12],
    [21, 41],
    [50, 39],
    [48, 14],
  ];

  function clone(state) {
    return state.slice();
  }

  function targetState() {
    return TARGET.slice();
  }

  function stickerPose(index) {
    const face = Math.floor(index / 9);
    const i = index % 9;
    const row = Math.floor(i / 3);
    const col = i % 3;
    if (face === 0) return { x: col - 1, y: 1, z: row - 1, n: [0, 1, 0] };
    if (face === 1) return { x: 1, y: 1 - row, z: 1 - col, n: [1, 0, 0] };
    if (face === 2) return { x: col - 1, y: 1 - row, z: 1, n: [0, 0, 1] };
    if (face === 3) return { x: col - 1, y: -1, z: 1 - row, n: [0, -1, 0] };
    if (face === 4) return { x: -1, y: 1 - row, z: col - 1, n: [-1, 0, 0] };
    return { x: 1 - col, y: 1 - row, z: -1, n: [0, 0, -1] };
  }

  function poseIndex(x, y, z, n) {
    const [nx, ny, nz] = n;
    if (ny === 1) return (z + 1) * 3 + (x + 1);
    if (ny === -1) return 27 + (1 - z) * 3 + (x + 1);
    if (nx === 1) return 9 + (1 - y) * 3 + (1 - z);
    if (nx === -1) return 36 + (1 - y) * 3 + (z + 1);
    if (nz === 1) return 18 + (1 - y) * 3 + (x + 1);
    return 45 + (1 - y) * 3 + (1 - x);
  }

  const TURN = {
    U: ([x, y, z]) => [-z, y, x],
    D: ([x, y, z]) => [z, y, -x],
    F: ([x, y, z]) => [y, -x, z],
    B: ([x, y, z]) => [-y, x, z],
    R: ([x, y, z]) => [x, z, -y],
    L: ([x, y, z]) => [x, -z, y],
  };

  const LAYER = {
    U: (p) => p.y === 1,
    D: (p) => p.y === -1,
    F: (p) => p.z === 1,
    B: (p) => p.z === -1,
    R: (p) => p.x === 1,
    L: (p) => p.x === -1,
  };

  function rotateOnce(state, face) {
    const next = new Array(54);
    for (let i = 0; i < 54; i++) {
      const pose = stickerPose(i);
      if (!LAYER[face](pose)) {
        next[i] = state[i];
        continue;
      }
      const p = TURN[face]([pose.x, pose.y, pose.z]);
      const n = TURN[face](pose.n);
      next[poseIndex(p[0], p[1], p[2], n)] = state[i];
    }
    return next;
  }

  function move(state, face, turns) {
    const count = ((turns % 4) + 4) % 4;
    let next = state;
    for (let i = 0; i < count; i++) next = rotateOnce(next, face);
    return next;
  }

  function parseAlg(alg) {
    if (!alg || !alg.trim()) return [];
    return alg.trim().split(/\s+/).map((token) => {
      const face = token[0];
      if (!FACES.includes(face)) throw new Error("无法识别的步骤：" + token);
      let turns = 1;
      if (token.endsWith("2")) turns = 2;
      else if (token.endsWith("'")) turns = 3;
      return { face, turns, token };
    });
  }

  function applyAlg(state, alg) {
    return parseAlg(alg).reduce((cur, step) => move(cur, step.face, step.turns), state);
  }

  function invertAlg(alg) {
    return parseAlg(alg)
      .slice()
      .reverse()
      .map((step) => {
        if (step.turns === 1) return step.face + "'";
        if (step.turns === 3) return step.face;
        return step.face + "2";
      })
      .join(" ");
  }

  function moveLabel(token) {
    const face = FACE_NAME[token[0]];
    if (token.endsWith("2")) return face + "转 180 度";
    if (token.endsWith("'")) return face + "逆时针转 90 度";
    return face + "顺时针转 90 度";
  }

  const WHOLE = {
    x: ([x, y, z]) => [x, -z, y],
    y: ([x, y, z]) => [z, y, -x],
    z: ([x, y, z]) => [-y, x, z],
  };

  function rotateWhole(state, axis) {
    const next = new Array(54);
    for (let i = 0; i < 54; i++) {
      const pose = stickerPose(i);
      const p = WHOLE[axis]([pose.x, pose.y, pose.z]);
      const n = WHOLE[axis](pose.n);
      next[poseIndex(p[0], p[1], p[2], n)] = state[i];
    }
    return next;
  }

  function centersOf(state) {
    return FACES.map((_, i) => state[i * 9 + 4]);
  }

  function canonicalCenters(centers) {
    return (
      centers[0] === "y" &&
      centers[1] === "o" &&
      centers[2] === "g" &&
      centers[3] === "y" &&
      centers[4] === "r" &&
      centers[5] === "b"
    );
  }

  function orientCanonical(state) {
    const seen = new Set();
    const queue = [{ state: state.slice(), path: [] }];
    seen.add(centersOf(state).join(""));
    while (queue.length) {
      const cur = queue.shift();
      if (canonicalCenters(centersOf(cur.state))) return cur;
      for (const axis of ["x", "y", "z"]) {
        const nextState = rotateWhole(cur.state, axis);
        const key = centersOf(nextState).join("") + "|" + nextState.join("");
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ state: nextState, path: cur.path.concat(axis) });
      }
    }
    return null;
  }

  function colorKey(colors) {
    return colors.slice().sort().join("");
  }

  function targetPieces() {
    const corners = CORNERS.map((idx) => idx.map((i) => TARGET[i]));
    const edges = EDGES.map((idx) => idx.map((i) => TARGET[i]));
    return { corners, edges };
  }

  function readPiece(state, idx) {
    return idx.map((i) => state[i]);
  }

  function sameMultiset(a, b) {
    return colorKey(a) === colorKey(b);
  }

  function assignPieces(state, slots, targets) {
    const assigned = [];
    const groups = new Map();
    for (let slot = 0; slot < slots.length; slot++) {
      const colors = readPiece(state, slots[slot]);
      if (colors.some((c) => !COLORS[c])) {
        return { error: "还有格子没有涂色。" };
      }
      const key = colorKey(colors);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ slot, colors });
    }
    const targetGroups = new Map();
    targets.forEach((colors, target) => {
      const key = colorKey(colors);
      if (!targetGroups.has(key)) targetGroups.set(key, []);
      targetGroups.get(key).push(target);
    });
    for (const [key, pieces] of groups) {
      const ids = targetGroups.get(key) || [];
      if (ids.length !== pieces.length) {
        return {
          error:
            "有一块的颜色组合对不上目标状态：" +
            pieces[0].colors.map((c) => COLORS[c].name).join("、") +
            "。",
        };
      }
    }
    for (const [key, ids] of targetGroups) {
      if (!groups.has(key)) {
        return { error: "缺少一种块，涂色和目标状态对不上。" };
      }
    }

    function permutations(items) {
      if (items.length <= 1) return [items.slice()];
      const out = [];
      items.forEach((item, index) => {
        const rest = items.slice(0, index).concat(items.slice(index + 1));
        for (const perm of permutations(rest)) out.push([item].concat(perm));
      });
      return out;
    }

    const choices = [];
    for (const [key, pieces] of groups) {
      choices.push({ pieces, options: permutations(targetGroups.get(key)) });
    }

    function walk(index, current) {
      if (index === choices.length) return [current.slice()];
      const out = [];
      const choice = choices[index];
      for (const option of choice.options) {
        const next = current.concat(
          choice.pieces.map((piece, i) => ({ slot: piece.slot, target: option[i], colors: piece.colors }))
        );
        out.push(...walk(index + 1, next));
      }
      return out;
    }

    return { assignments: walk(0, []) };
  }

  function orientCorner(colors, targetColors) {
    for (let ori = 0; ori < 3; ori++) {
      let ok = true;
      for (let n = 0; n < 3; n++) {
        if (colors[(n + ori) % 3] !== targetColors[n]) ok = false;
      }
      if (ok) return ori;
    }
    // 两块同色贴纸对调后外观不变，任选一种能对上的朝向。
    for (let ori = 0; ori < 3; ori++) {
      const rotated = [0, 1, 2].map((n) => colors[(n + ori) % 3]);
      if (sameMultiset(rotated, targetColors)) {
        const used = [false, false, false];
        let match = true;
        for (let n = 0; n < 3; n++) {
          const want = targetColors[n];
          let hit = -1;
          for (let k = 0; k < 3; k++) {
            if (!used[k] && rotated[k] === want) {
              hit = k;
              break;
            }
          }
          if (hit < 0) match = false;
          else used[hit] = true;
        }
        if (match) return ori;
      }
    }
    return -1;
  }

  function orientEdge(colors, targetColors) {
    if (colors[0] === targetColors[0] && colors[1] === targetColors[1]) return 0;
    if (colors[0] === targetColors[1] && colors[1] === targetColors[0]) return 1;
    if (colors[0] === colors[1]) return 0;
    return -1;
  }

  function permutationParity(perm) {
    const seen = new Array(perm.length).fill(false);
    let swaps = 0;
    for (let i = 0; i < perm.length; i++) {
      if (seen[i]) continue;
      let j = i;
      let len = 0;
      while (!seen[j]) {
        seen[j] = true;
        j = perm[j];
        len++;
      }
      swaps += len - 1;
    }
    return swaps % 2;
  }

  function toLogical(state) {
    const centers = centersOf(state);
    if (!canonicalCenters(centers)) {
      return { error: "六个中心的颜色和这个魔术魔方对不上。" };
    }
    const targets = targetPieces();
    const cornerAssign = assignPieces(state, CORNERS, targets.corners);
    if (cornerAssign.error) return cornerAssign;
    const edgeAssign = assignPieces(state, EDGES, targets.edges);
    if (edgeAssign.error) return edgeAssign;

    let lastError = "涂色无法转换成可还原的状态。";
    for (const corners of cornerAssign.assignments) {
      for (const edges of edgeAssign.assignments) {
        const built = buildLogical(corners, edges, targets);
        if (!built.error) return built;
        lastError = built.error;
      }
    }
    return { error: lastError };
  }

  function buildLogical(cornerItems, edgeItems, targets) {
    const logical = new Array(54);
    FACES.forEach((face, i) => {
      logical[i * 9 + 4] = face;
    });

    const cp = [];
    const co = [];
    for (const item of cornerItems) {
      const ori = orientCorner(item.colors, targets.corners[item.target]);
      if (ori < 0) return { error: "有一个角块的朝向无法识别。" };
      cp[item.slot] = item.target;
      co[item.slot] = ori;
      const letters = ["U", "R", "F", "D", "L", "B"];
      const targetLetters = CORNERS[item.target].map((index) => letters[Math.floor(index / 9)]);
      for (let n = 0; n < 3; n++) {
        logical[CORNERS[item.slot][(n + ori) % 3]] = targetLetters[n];
      }
    }

    const ep = [];
    const eo = [];
    for (const item of edgeItems) {
      const ori = orientEdge(item.colors, targets.edges[item.target]);
      if (ori < 0) return { error: "有一条棱的朝向无法识别。" };
      ep[item.slot] = item.target;
      eo[item.slot] = ori;
      const letters = ["U", "R", "F", "D", "L", "B"];
      const targetLetters = EDGES[item.target].map((index) => letters[Math.floor(index / 9)]);
      for (let n = 0; n < 2; n++) {
        logical[EDGES[item.slot][(n + ori) % 2]] = targetLetters[n];
      }
    }

    if (logical.some((v) => !v)) return { error: "涂色无法转换成可还原的状态。" };

    const cornerTwist = co.reduce((sum, v) => sum + v, 0) % 3;
    const edgeFlip = eo.reduce((sum, v) => sum + v, 0) % 2;
    if (cornerTwist !== 0) return { error: "角块朝向互相矛盾，这个涂色转不出来。" };
    if (edgeFlip !== 0) return { error: "棱块朝向互相矛盾，这个涂色转不出来。" };
    if (permutationParity(cp) !== permutationParity(ep)) {
      return { error: "块的位置互相矛盾，这个涂色转不出来。" };
    }

    return { logical: logical.join(""), cp, ep };
  }

  function scramble(length) {
    const faces = FACES;
    const moves = [];
    let prev = "";
    for (let i = 0; i < length; i++) {
      let face = faces[Math.floor(Math.random() * faces.length)];
      while (face === prev) face = faces[Math.floor(Math.random() * faces.length)];
      prev = face;
      const turns = 1 + Math.floor(Math.random() * 3);
      moves.push(face + (turns === 1 ? "" : turns === 2 ? "2" : "'"));
    }
    return moves.join(" ");
  }

  function statesEqual(a, b) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }

  const api = {
    FACES,
    FACE_NAME,
    COLORS,
    COLOR_IDS,
    TARGET,
    clone,
    targetState,
    move,
    parseAlg,
    applyAlg,
    invertAlg,
    moveLabel,
    rotateWhole,
    orientCanonical,
    toLogical,
    scramble,
    statesEqual,
    centersOf,
  };
  root.CubeCore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

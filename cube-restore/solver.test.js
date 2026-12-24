const Cube = require("cubejs");
const CubeCore = require("./cube-core.js");
const core = { CubeCore };
const solver = require("./solver-entry.js");

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function standardState() {
  const faces = { U: "U", R: "R", F: "F", D: "D", L: "L", B: "B" };
  const state = [];
  for (const face of ["U", "R", "F", "D", "L", "B"]) {
    for (let i = 0; i < 9; i++) state.push(faces[face]);
  }
  return state;
}

function testMovesMatchCubejs() {
  const names = ["U", "R", "F", "D", "L", "B"];
  for (const face of names) {
    for (const suffix of ["", "'", "2"]) {
      const token = face + suffix;
      const cube = new Cube();
      cube.move(token);
      const expected = cube.asString().split("");
      const turns = suffix === "2" ? 2 : suffix === "'" ? 3 : 1;
      const actual = core.CubeCore.move(standardState(), face, turns);
      assert(
        actual.join("") === expected.join(""),
        "转动方向和求解器不一致: " + token + "\n" + actual.join("") + "\n" + expected.join("")
      );
    }
  }
}

function testFourTurns() {
  let state = core.CubeCore.targetState();
  for (const face of core.CubeCore.FACES) {
    let cur = state;
    for (let i = 0; i < 4; i++) cur = core.CubeCore.move(cur, face, 1);
    assert(core.CubeCore.statesEqual(cur, state), face + " 转四次没有回到原样");
  }
}

function testTargetMapsToSolved() {
  const mapped = core.CubeCore.toLogical(core.CubeCore.targetState());
  assert(!mapped.error, mapped.error);
  assert(mapped.logical === "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB", mapped.logical);
}

function testSolveScramble(alg) {
  const scrambled = core.CubeCore.applyAlg(core.CubeCore.targetState(), alg);
  const oriented = core.CubeCore.orientCanonical(scrambled);
  assert(oriented, "打乱后找不到标准朝向: " + alg);
  const mapped = core.CubeCore.toLogical(oriented.state);
  assert(!mapped.error, mapped.error + " / " + alg);
  const solution = solver.solveLogical(mapped.logical);
  const restored = core.CubeCore.applyAlg(oriented.state, solution);
  assert(core.CubeCore.statesEqual(restored, core.CubeCore.targetState()), "还原失败: " + alg + " => " + solution);
  return solution;
}

function testReorient() {
  let state = core.CubeCore.applyAlg(core.CubeCore.targetState(), "R U F2 L'");
  state = core.CubeCore.rotateWhole(state, "x");
  state = core.CubeCore.rotateWhole(state, "y");
  const oriented = core.CubeCore.orientCanonical(state);
  assert(oriented, "旋转后的魔方无法摆正");
  const mapped = core.CubeCore.toLogical(oriented.state);
  assert(!mapped.error, mapped.error);
  const solution = solver.solveLogical(mapped.logical);
  const restored = core.CubeCore.applyAlg(oriented.state, solution);
  assert(core.CubeCore.statesEqual(restored, core.CubeCore.targetState()), "摆正后还原失败");
}

function testRandomScrambles() {
  for (let i = 0; i < 12; i++) {
    const alg = core.CubeCore.scramble(18);
    testSolveScramble(alg);
  }
}

solver.ensureSolver();
testMovesMatchCubejs();
testFourTurns();
testTargetMapsToSolved();
testSolveScramble("R U R' U'");
testSolveScramble("F R U R' U' F'");
testReorient();
testRandomScrambles();
console.log("all tests passed");

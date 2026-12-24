const Cube = require("cubejs");

let ready = false;

function ensureSolver() {
  if (!ready) {
    Cube.initSolver();
    ready = true;
  }
}

function solveLogical(logical) {
  ensureSolver();
  const cube = Cube.fromString(logical);
  const solution = cube.solve(22);
  if (typeof solution !== "string") {
    throw new Error("求解失败");
  }
  return solution.trim();
}

const api = { ensureSolver, solveLogical };

if (typeof window !== "undefined") {
  window.CubeSolver = api;
}

module.exports = api;

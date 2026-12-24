(function () {
  const core = window.CubeCore;
  const state = {
    facelets: core.targetState(),
    mode: "paint",
    color: "r",
    solution: [],
    step: 0,
    playing: false,
    rotX: -24,
    rotY: -36,
  };

  const cubeEl = document.getElementById("cube");
  const netEl = document.getElementById("net");
  const paletteEl = document.getElementById("palette");
  const countsEl = document.getElementById("counts");
  const statusEl = document.getElementById("status");
  const stepsEl = document.getElementById("steps");
  const turnPad = document.getElementById("turnPad");
  const miniTarget = document.getElementById("miniTarget");

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function colorHex(id) {
    return core.COLORS[id] ? core.COLORS[id].hex : "#8d847a";
  }

  function renderCube() {
    cubeEl.innerHTML = "";
    core.FACES.forEach((face, faceIndex) => {
      const faceEl = document.createElement("div");
      faceEl.className = "face";
      faceEl.dataset.face = face;
      for (let i = 0; i < 9; i++) {
        const sticker = document.createElement("button");
        sticker.type = "button";
        sticker.className = "sticker";
        sticker.dataset.index = String(faceIndex * 9 + i);
        sticker.style.background = colorHex(state.facelets[faceIndex * 9 + i]);
        sticker.setAttribute("aria-label", face + " 第 " + (i + 1) + " 格");
        faceEl.appendChild(sticker);
      }
      cubeEl.appendChild(faceEl);
    });
    cubeEl.style.transform = "rotateX(" + state.rotX + "deg) rotateY(" + state.rotY + "deg)";
  }

  function renderNet() {
    netEl.innerHTML = "";
    core.FACES.forEach((face, faceIndex) => {
      const faceEl = document.createElement("div");
      faceEl.className = "net-face";
      faceEl.dataset.face = face;
      for (let i = 0; i < 9; i++) {
        const sticker = document.createElement("button");
        sticker.type = "button";
        sticker.className = "net-sticker";
        sticker.dataset.index = String(faceIndex * 9 + i);
        sticker.style.background = colorHex(state.facelets[faceIndex * 9 + i]);
        faceEl.appendChild(sticker);
      }
      netEl.appendChild(faceEl);
    });
  }

  function renderPalette() {
    paletteEl.innerHTML = "";
    core.COLOR_IDS.forEach((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swatch" + (state.color === id ? " active" : "");
      button.style.background = core.COLORS[id].hex;
      button.title = core.COLORS[id].name;
      button.dataset.color = id;
      paletteEl.appendChild(button);
    });
  }

  function renderCounts() {
    const counts = {};
    core.COLOR_IDS.forEach((id) => {
      counts[id] = 0;
    });
    state.facelets.forEach((id) => {
      if (counts[id] != null) counts[id] += 1;
    });
    countsEl.innerHTML = core.COLOR_IDS.map(
      (id) => "<span>" + core.COLORS[id].name + " " + counts[id] + "</span>"
    ).join("");
  }

  function renderMini() {
    miniTarget.innerHTML = core.TARGET.slice(0, 9)
      .map((id) => '<span style="background:' + colorHex(id) + '"></span>')
      .join("");
  }

  function renderSteps() {
    stepsEl.innerHTML = state.solution
      .map((token, index) => {
        const current = index === state.step ? " current" : "";
        return '<li class="' + current + '">' + core.moveLabel(token) + "</li>";
      })
      .join("");
    document.getElementById("stepBtn").disabled = state.step >= state.solution.length;
    document.getElementById("playBtn").disabled = state.solution.length === 0 || state.playing;
  }

  function render() {
    renderCube();
    renderNet();
    renderPalette();
    renderCounts();
    renderSteps();
  }

  function clearSolution() {
    state.solution = [];
    state.step = 0;
    state.playing = false;
  }

  function paint(index) {
    if (state.mode !== "paint" || state.playing) return;
    state.facelets[index] = state.color;
    clearSolution();
    setStatus("已涂色。涂完后点还原。");
    render();
  }

  function turn(face, turns) {
    if (state.playing) return;
    state.facelets = core.move(state.facelets, face, turns);
    clearSolution();
    setStatus(core.FACE_NAME[face] + (turns === 3 ? "逆时针转了 90 度。" : "顺时针转了 90 度。"));
    render();
  }

  function buildTurnPad() {
    turnPad.innerHTML = "";
    core.FACES.forEach((face) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = core.FACE_NAME[face];
      button.dataset.face = face;
      turnPad.appendChild(button);
    });
  }

  function solve() {
    if (!window.CubeSolver) {
      setStatus("求解器还没准备好。");
      return;
    }
    const oriented = core.orientCanonical(state.facelets);
    if (!oriented) {
      setStatus("六个中心对不上。需要两个黄心，并且蓝心对面是其中一个黄心，绿心对面是另一个黄心。");
      return;
    }
    const mapped = core.toLogical(oriented.state);
    if (mapped.error) {
      setStatus(mapped.error);
      return;
    }
    setStatus("正在计算还原步骤…");
    window.setTimeout(() => {
      try {
        const solution = window.CubeSolver.solveLogical(mapped.logical);
        state.facelets = oriented.state;
        state.solution = solution ? solution.split(/\s+/) : [];
        state.step = 0;
        if (state.solution.length === 0) {
          setStatus("已经是还原状态。");
        } else {
          setStatus("已摆成蓝心朝下、绿心朝前。共 " + state.solution.length + " 步。");
        }
        render();
      } catch (error) {
        setStatus("这个涂色还原不了，请检查每一格的颜色。");
      }
    }, 20);
  }

  function applyNextStep() {
    if (state.step >= state.solution.length) return;
    const token = state.solution[state.step];
    const parsed = core.parseAlg(token)[0];
    state.facelets = core.move(state.facelets, parsed.face, parsed.turns);
    state.step += 1;
    if (state.step >= state.solution.length) {
      state.playing = false;
      const done = core.statesEqual(state.facelets, core.targetState());
      setStatus(done ? "还原完成。上面是乱色面，其余五面是纯色。" : "步骤走完了，但还没回到目标，请再检查涂色。");
    } else {
      setStatus("正在还原，第 " + state.step + " / " + state.solution.length + " 步。");
    }
    render();
  }

  function play() {
    if (state.playing || state.step >= state.solution.length) return;
    state.playing = true;
    renderSteps();
    const tick = () => {
      if (!state.playing) return;
      applyNextStep();
      if (state.playing && state.step < state.solution.length) {
        window.setTimeout(tick, 280);
      }
    };
    tick();
  }

  document.querySelectorAll(".mode").forEach((button) => {
    button.addEventListener("click", () => {
      state.mode = button.dataset.mode;
      document.querySelectorAll(".mode").forEach((item) => item.classList.toggle("active", item === button));
      setStatus(state.mode === "paint" ? "涂色模式：先选颜色，再点贴纸。" : "转动模式：点一个面，顺时针转 90 度。");
    });
  });

  paletteEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-color]");
    if (!button) return;
    state.color = button.dataset.color;
    renderPalette();
  });

  function onStickerClick(event) {
    const sticker = event.target.closest("[data-index]");
    if (!sticker) return;
    const index = Number(sticker.dataset.index);
    if (state.mode === "paint") paint(index);
    else turn(core.FACES[Math.floor(index / 9)], 1);
  }

  cubeEl.addEventListener("click", onStickerClick);
  netEl.addEventListener("click", onStickerClick);

  turnPad.addEventListener("click", (event) => {
    const button = event.target.closest("[data-face]");
    if (!button) return;
    turn(button.dataset.face, 1);
  });

  turnPad.addEventListener("contextmenu", (event) => {
    const button = event.target.closest("[data-face]");
    if (!button) return;
    event.preventDefault();
    turn(button.dataset.face, 3);
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    state.facelets = core.targetState();
    clearSolution();
    setStatus("已恢复到目标状态。");
    render();
  });

  document.getElementById("scrambleBtn").addEventListener("click", () => {
    const alg = core.scramble(16);
    state.facelets = core.applyAlg(core.targetState(), alg);
    clearSolution();
    setStatus("已打乱。可以点还原，看它转回去。");
    render();
  });

  document.getElementById("solveBtn").addEventListener("click", solve);
  document.getElementById("stepBtn").addEventListener("click", applyNextStep);
  document.getElementById("playBtn").addEventListener("click", play);

  const stage = document.getElementById("stage");
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  stage.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".sticker")) return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    state.rotY += event.clientX - lastX;
    state.rotX -= event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    cubeEl.style.transform = "rotateX(" + state.rotX + "deg) rotateY(" + state.rotY + "deg)";
  });
  stage.addEventListener("pointerup", () => {
    dragging = false;
  });

  buildTurnPad();
  renderMini();
  render();

  try {
    window.CubeSolver.ensureSolver();
    setStatus("可以涂色，或先打乱再还原。");
  } catch (error) {
    setStatus("求解器加载失败。");
  }
})();

(() => {
  "use strict";

  // ==================== DOM References ====================
  const inputKeyEl = document.getElementById("input-key");
  const btnInsert = document.getElementById("btn-insert");
  const btnDelete = document.getElementById("btn-delete");
  const btnStart = document.getElementById("btn-start");
  const btnReset = document.getElementById("btn-reset");
  const btnClear = document.getElementById("btn-clear");
  const btnExit = document.getElementById("btn-exit");
  const btnResume = document.getElementById("btn-resume");
  const exitOverlay = document.getElementById("exit-overlay");

  const dataTypeRadios = Array.from(document.querySelectorAll('input[name="dataType"]'));
  const speedRadios = Array.from(document.querySelectorAll('input[name="speed"]'));

  const statusTextEl = document.getElementById("status-text");
  const sceneViewportEl = document.getElementById("scene-3d-viewport");
  const sceneWorldEl = document.getElementById("scene-3d-world");
  const btn3dOrbit = document.getElementById("btn-3d-orbit");
  const btn3dIso = document.getElementById("btn-3d-iso");
  const btn3dFront = document.getElementById("btn-3d-front");
  const btn3dZoomOut = document.getElementById("btn-3d-zoom-out");
  const btn3dZoomIn = document.getElementById("btn-3d-zoom-in");
  const btn3dReset = document.getElementById("btn-3d-reset");
  const array3DStageEl = document.getElementById("array-3d-stage");
  const arrayGridEl = document.getElementById("array-grid");
  const swapLayerEl = document.getElementById("swap-layer");
  const tree3DSectionEl = document.getElementById("tree-3d-section");
  const tree3DStageEl = document.getElementById("tree-3d-stage");
  const tree3DLinesEl = document.getElementById("tree-3d-lines");
  const tree3DNodesEl = document.getElementById("tree-3d-nodes");
  const pointerStatusWrapEl = document.getElementById("pointer-status-wrap");
  const partitionSummaryEl = document.getElementById("partition-summary");
  const pivotBadgeEl = document.getElementById("pivot-badge");
  const pivotValueEl = document.getElementById("pivot-value");
  const pointerIValEl = document.getElementById("pointer-i-val");
  const pointerJValEl = document.getElementById("pointer-j-val");

  const pseudocodeItems = Array.from(document.querySelectorAll("#pseudocode-lines li"));
  const inputArrayPanelEl = document.querySelector(".input-array-panel");
  const inputArrayListEl = document.getElementById("input-array-list");

  const complexityPivotTagEl = document.getElementById("complexity-pivot-tag");
  const complexityCaseTagEl = document.getElementById("complexity-case-tag");
  const complexityResultBadgeEl = document.getElementById("complexity-result-badge");
  const complexityResultValueEl = document.getElementById("complexity-result-value");
  const metricNEl = document.getElementById("metric-n");
  const metricComparisonsEl = document.getElementById("metric-comparisons");
  const metricSwapsEl = document.getElementById("metric-swaps");
  const metricOperationsEl = document.getElementById("metric-operations");
  const metricPartitionsEl = document.getElementById("metric-partitions");
  const metricDepthEl = document.getElementById("metric-depth");
  const boundBestEl = document.getElementById("bound-best");
  const boundAvgEl = document.getElementById("bound-avg");
  const boundWorstEl = document.getElementById("bound-worst");
  const complexityStepDetailEl = document.getElementById("complexity-step-detail");

  // ==================== Application State ====================
  const SPEED_CONFIG = {
    slow: { stepMs: 850, swapMs: 950 },
    medium: { stepMs: 380, swapMs: 500 },
    fast: { stepMs: 120, swapMs: 200 },
  };

  const TYPE_LABELS = {
    strings: "Strings",
    integers: "Integers",
    decimals: "Decimals",
  };

  let originalItems = [];
  let workingItems = [];
  let cellStates = []; // 'default' | 'left' | 'right' | 'sorted'
  let dataType = getSelectedDataType();
  let runState = "idle"; // 'idle' | 'running' | 'completed'
  let activeRunToken = 0;

  let pointerI = null;
  let pointerJ = null;
  let pivotDisplay = null;
  let activeLine = null;
  let activeRange = null; // [p, r] for active subarray during Hoare Quicksort
  let swappingIndices = null; // [idx1, idx2] (1-based) during swap animation

  function createEmptyRunStats() {
    return {
      comparisons: 0,
      swaps: 0,
      operations: 0,
      partitions: 0,
      maxDepth: 0,
      splits: [],
      lastStepText: "",
    };
  }

  let runStats = createEmptyRunStats();
  let runInputOrder = { key: "empty", label: "Empty" };
  let runProjectedStats = createEmptyRunStats();
  let liveTreeRoot = null;

  // ==================== 3D Camera & Interactive State ====================
  const DEFAULT_3D = { rx: -10, ry: 12, zoom: 1 };
  let sceneRx = DEFAULT_3D.rx;
  let sceneRy = DEFAULT_3D.ry;
  let sceneZoom = DEFAULT_3D.zoom;
  let autoOrbitEnabled = true;
  let isDraggingScene = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartRx = 0;
  let dragStartRy = 0;
  let orbitPhase = 0;
  let orbitRafId = null;

  class CancelledError extends Error {
    constructor() {
      super("Visualization cancelled");
    }
  }

  // ==================== Helpers ====================
  function getSelectedDataType() {
    const checked = dataTypeRadios.find((r) => r.checked);
    return checked ? checked.value : "strings";
  }

  function getSelectedSpeed() {
    const checked = speedRadios.find((r) => r.checked);
    return checked ? checked.value : "medium";
  }

  function setStatus(message) {
    statusTextEl.textContent = message ? `STATUS: ${message}` : "STATUS:";
  }

  function parseValue(rawInput, type) {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return { ok: false, error: "Please enter a key value." };
    }

    if (type === "strings") {
      if (!/^[A-Za-z\s]+$/.test(trimmed)) {
        return {
          ok: false,
          error: `Invalid String "${trimmed}" — enter letters only (no numbers, decimals, or symbols).`,
        };
      }
      return {
        ok: true,
        item: { raw: trimmed, parsed: trimmed },
      };
    }

    if (type === "integers") {
      if (!/^[+-]?\d+$/.test(trimmed)) {
        return {
          ok: false,
          error: `Invalid Integer "${trimmed}" — enter a whole integer only (e.g., -5, 0, 42; no letters or decimal points).`,
        };
      }
      const num = Number(trimmed);
      if (!Number.isSafeInteger(num)) {
        return {
          ok: false,
          error: `Integer "${trimmed}" is out of safe range.`,
        };
      }
      const normalized = num === 0 ? 0 : num;
      return {
        ok: true,
        item: { raw: String(normalized), parsed: normalized },
      };
    }

    if (type === "decimals") {
      if (!/^[+-]?\d+\.\d+$/.test(trimmed)) {
        return {
          ok: false,
          error: `Invalid Decimal "${trimmed}" — enter a decimal value with a decimal point (e.g., 12.5 or -3.14).`,
        };
      }
      const num = Number(trimmed);
      if (!Number.isFinite(num)) {
        return {
          ok: false,
          error: `Decimal "${trimmed}" is out of range.`,
        };
      }
      const normalized = num === 0 ? 0 : num;
      return {
        ok: true,
        item: { raw: trimmed, parsed: normalized },
      };
    }

    return { ok: false, error: "Unsupported data type." };
  }

  function compareItems(a, b, type) {
    if (type === "integers" || type === "decimals") {
      if (a.parsed < b.parsed) return -1;
      if (a.parsed > b.parsed) return 1;
      return 0;
    }

    // Case-insensitive alphabetical/lexicographical comparison for Strings
    const la = a.parsed.toLowerCase();
    const lb = b.parsed.toLowerCase();
    if (la < lb) return -1;
    if (la > lb) return 1;
    return 0;
  }

  function clearSwapGhosts() {
    swapLayerEl.innerHTML = "";
    swappingIndices = null;
  }

  function sleep(ms, token) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (token !== activeRunToken) {
          reject(new CancelledError());
        } else {
          resolve();
        }
      }, ms);
    });
  }

  async function waitStep(token, multiplier = 1) {
    const speedKey = getSelectedSpeed();
    const ms = Math.max(40, Math.round(SPEED_CONFIG[speedKey].stepMs * multiplier));
    await sleep(ms, token);
  }

  function computeSortProgress(finalizedCount, p, r, iVal, jVal, n) {
    if (n <= 0) return 0;
    const span = r - p + 1;
    const scanned = Math.max(0, (iVal - (p - 1)) + ((r + 1) - jVal));
    const activeFrac = span > 0 ? Math.min(0.9, scanned / span) : 0;
    return Math.min(99, Math.max(0, Math.round(((finalizedCount + activeFrac) / n) * 100)));
  }

  // ==================== Rendering ====================
  function updateControls() {
    const isRunning = runState === "running";
    inputKeyEl.disabled = isRunning;
    btnInsert.disabled = isRunning;
    btnDelete.disabled = isRunning;
    btnStart.disabled = isRunning;
    dataTypeRadios.forEach((radio) => {
      radio.disabled = isRunning;
    });
    inputArrayListEl.querySelectorAll(".input-array-del").forEach((btn) => {
      btn.disabled = isRunning;
    });
  }

  function renderPseudocode() {
    pseudocodeItems.forEach((li) => {
      const lineNum = Number(li.dataset.line);
      li.classList.toggle("active-line", activeLine === lineNum);
    });
  }

  function renderInputArrayList() {
    inputArrayListEl.innerHTML = "";
    originalItems.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "input-array-item";

      const label = document.createElement("span");
      label.textContent = `A[${idx + 1}]=${item.raw}`;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "input-array-del";
      delBtn.textContent = "×";
      delBtn.title = `Delete ${item.raw}`;
      delBtn.setAttribute("aria-label", `Delete A[${idx + 1}] (${item.raw})`);
      delBtn.disabled = runState === "running";
      delBtn.addEventListener("click", () => {
        deleteItemAtOriginalIndex(idx);
      });

      row.appendChild(label);
      row.appendChild(delBtn);
      inputArrayListEl.appendChild(row);
    });
  }

  function createPinArrow(typeClass, label) {
    const pin = document.createElement("div");
    pin.className = `pin-arrow ${typeClass}`;
    pin.setAttribute("aria-label", label);

    const head = document.createElement("span");
    head.className = "pin-head";

    const shaft = document.createElement("span");
    shaft.className = "pin-shaft";

    const tip = document.createElement("span");
    tip.className = "pin-tip";

    pin.appendChild(head);
    pin.appendChild(shaft);
    pin.appendChild(tip);
    return pin;
  }

  function computeGridColumns(n) {
    if (n <= 0) return 1;
    const width = arrayGridEl.clientWidth || 780;
    const maxCols = Math.max(3, Math.min(10, Math.floor(width / 72)));
    if (n <= maxCols) return n;

    const rows = Math.ceil(n / maxCols);
    let cols = Math.ceil(n / rows);
    if (cols > 3 && n % cols === 1 && n % (cols - 1) !== 1) {
      cols -= 1;
    }
    return cols;
  }

  function applyScene3DTransform(rxOffset = 0, ryOffset = 0) {
    if (!sceneWorldEl) return;
    sceneWorldEl.style.setProperty("--scene-rx", `${(sceneRx + rxOffset).toFixed(2)}deg`);
    sceneWorldEl.style.setProperty("--scene-ry", `${(sceneRy + ryOffset).toFixed(2)}deg`);
    sceneWorldEl.style.setProperty("--scene-zoom", String(sceneZoom.toFixed(2)));
  }

  function startAutoOrbitLoop() {
    if (typeof requestAnimationFrame !== "function" || orbitRafId !== null) return;
    let lastTs = null;
    const tick = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (autoOrbitEnabled && !isDraggingScene) {
        orbitPhase += dt * 1.15;
        const floatRx = Math.sin(orbitPhase * 0.85) * 4.5;
        const floatRy = Math.cos(orbitPhase * 0.65) * 7.5;
        applyScene3DTransform(floatRx, floatRy);
      }
      orbitRafId = requestAnimationFrame(tick);
    };
    orbitRafId = requestAnimationFrame(tick);
  }

  function setAutoOrbit(enabled) {
    autoOrbitEnabled = enabled;
    if (btn3dOrbit) {
      btn3dOrbit.classList.toggle("is-active", enabled);
      btn3dOrbit.setAttribute("aria-pressed", enabled ? "true" : "false");
    }
    if (sceneViewportEl) {
      sceneViewportEl.classList.toggle("is-auto-orbit", enabled);
    }
    if (!enabled) {
      applyScene3DTransform(0, 0);
    }
  }

  function attachNode3DTouch(nodeEl, maxTilt = 20, popZ = 24) {
    const updateTilt = (clientX, clientY) => {
      const rect = nodeEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
      const clampedX = Math.max(-1, Math.min(1, nx));
      const clampedY = Math.max(-1, Math.min(1, ny));
      nodeEl.classList.add("is-touched");
      nodeEl.style.setProperty("--node-rx", `${(-clampedY * maxTilt).toFixed(1)}deg`);
      nodeEl.style.setProperty("--node-ry", `${(clampedX * maxTilt).toFixed(1)}deg`);
      nodeEl.style.setProperty("--node-tz", `${popZ}px`);
      nodeEl.style.setProperty("--node-scale", "1.06");
    };

    const resetTilt = () => {
      nodeEl.classList.remove("is-touched");
      nodeEl.style.removeProperty("--node-rx");
      nodeEl.style.removeProperty("--node-ry");
      nodeEl.style.removeProperty("--node-tz");
      nodeEl.style.removeProperty("--node-scale");
    };

    nodeEl.addEventListener("pointerenter", (e) => updateTilt(e.clientX, e.clientY));
    nodeEl.addEventListener("pointermove", (e) => updateTilt(e.clientX, e.clientY));
    nodeEl.addEventListener("pointerleave", resetTilt);
    nodeEl.addEventListener("pointercancel", resetTilt);
    nodeEl.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches && e.touches[0]) {
          updateTilt(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: true }
    );
    nodeEl.addEventListener("touchend", resetTilt, { passive: true });
  }

  function renderArrayGrid() {
    arrayGridEl.innerHTML = "";
    const n = workingItems.length;
    const cols = computeGridColumns(n);
    arrayGridEl.style.setProperty("--array-cols", String(cols));

    workingItems.forEach((item, zeroIdx) => {
      const oneIdx = zeroIdx + 1;
      const slot = document.createElement("div");
      slot.className = "array-slot";
      if (zeroIdx % cols === 0) {
        slot.classList.add("is-row-start");
      }
      slot.dataset.index = String(oneIdx);

      const hasI = pointerI === oneIdx;
      const hasJ = pointerJ === oneIdx;

      if (hasI || hasJ) {
        const pins = document.createElement("div");
        pins.className = "pointer-pins";
        if (hasI) pins.appendChild(createPinArrow("pin-i", `Pointer i at A[${oneIdx}]`));
        if (hasJ) pins.appendChild(createPinArrow("pin-j", `Pointer j at A[${oneIdx}]`));
        slot.appendChild(pins);
      }

      const cellBox = document.createElement("div");
      cellBox.className = "cell-box";
      if (n === 1) {
        cellBox.classList.add("is-single-node");
      }

      const state = cellStates[zeroIdx];
      if (state === "left") cellBox.classList.add("is-left");
      if (state === "right") cellBox.classList.add("is-right");
      if (state === "sorted") cellBox.classList.add("is-sorted");
      if (
        runState === "running" &&
        activeRange &&
        (oneIdx < activeRange[0] || oneIdx > activeRange[1]) &&
        state !== "sorted"
      ) {
        cellBox.classList.add("is-pending-subarray");
      }
      if (hasI) cellBox.classList.add("is-active-i");
      if (hasJ) cellBox.classList.add("is-active-j");
      const pivotIndex = activeRange ? activeRange[0] : 1;
      if (oneIdx === pivotIndex && pivotDisplay !== null) cellBox.classList.add("is-pivot");
      if (swappingIndices && (swappingIndices[0] === oneIdx || swappingIndices[1] === oneIdx)) {
        cellBox.classList.add("is-swap-target", "is-swapping");
      }

      const frontFace = document.createElement("div");
      frontFace.className = "cell-face-front";

      const indexEl = document.createElement("div");
      indexEl.className = "cell-index";
      indexEl.textContent = `A[${oneIdx}]`;

      const valueEl = document.createElement("div");
      valueEl.className = "cell-value";
      valueEl.textContent = item.raw;
      valueEl.title = `A[${oneIdx}] = ${item.raw}`;

      frontFace.appendChild(indexEl);
      frontFace.appendChild(valueEl);

      ["back", "right", "left", "top", "bottom"].forEach((faceName) => {
        const face = document.createElement("div");
        face.className = `cell-face cell-face-${faceName}`;
        cellBox.appendChild(face);
      });

      cellBox.appendChild(frontFace);
      attachNode3DTouch(cellBox, 22, 26);

      slot.appendChild(cellBox);
      arrayGridEl.appendChild(slot);
    });
  }

  function renderPartitionSummary() {
    const isCompleted = runState === "completed" && workingItems.length > 0;
    partitionSummaryEl.classList.toggle("hidden", !isCompleted);

    if (!isCompleted) {
      partitionSummaryEl.innerHTML = "";
      return;
    }

    const n = workingItems.length;
    const orderLabel = dataType === "strings" ? "alphabetical" : "numerical";
    partitionSummaryEl.innerHTML = "";

    const sortedChip = document.createElement("span");
    sortedChip.className = "summary-chip chip-sorted";
    sortedChip.textContent = `Sorted — ${n} ${n === 1 ? "element" : "elements"} in ${orderLabel} order`;

    partitionSummaryEl.appendChild(sortedChip);
  }

  function renderPointerTable() {
    renderPartitionSummary();

    const showStatusWrap =
      runState === "completed" || pointerI !== null || pointerJ !== null || pivotDisplay !== null;
    pointerStatusWrapEl.classList.toggle("hidden", !showStatusWrap);

    const showIJTable = pointerI !== null || pointerJ !== null;
    const ijTableEl = pointerStatusWrapEl.querySelector(".ij-table");
    if (ijTableEl) {
      ijTableEl.classList.toggle("hidden", !showIJTable);
    }

    if (!showStatusWrap) {
      pivotBadgeEl.classList.add("hidden");
      pivotValueEl.textContent = "";
      pointerIValEl.textContent = "-";
      pointerJValEl.textContent = "-";
      return;
    }

    if (pivotDisplay !== null) {
      pivotBadgeEl.classList.remove("hidden");
      pivotValueEl.textContent = pivotDisplay;
    } else {
      pivotBadgeEl.classList.add("hidden");
      pivotValueEl.textContent = "";
    }

    pointerIValEl.textContent = pointerI !== null ? String(pointerI) : "-";
    pointerJValEl.textContent = pointerJ !== null ? String(pointerJ) : "-";
  }

  function detectInputOrder(items, type) {
    const n = items.length;
    if (n === 0) return { key: "empty", label: "Empty" };
    if (n === 1) return { key: "single", label: "Single (n=1)" };

    let hasLess = false;
    let hasGreater = false;
    for (let k = 0; k < n - 1; k += 1) {
      const cmp = compareItems(items[k], items[k + 1], type);
      if (cmp < 0) hasLess = true;
      if (cmp > 0) hasGreater = true;
      if (hasLess && hasGreater) break;
    }

    if (!hasLess && !hasGreater) return { key: "equal", label: "Equal" };
    if (!hasGreater) return { key: "sorted", label: "Sorted" };
    if (!hasLess) return { key: "reversed", label: "Reverse Sorted" };
    return { key: "mixed", label: "Mixed" };
  }

  function simulateHoareQuicksortStats(items, type) {
    const arr = items.map((item) => ({ ...item }));
    const n = arr.length;
    const stats = createEmptyRunStats();
    if (n <= 1) return stats;

    function simPartition(p, r) {
      stats.partitions += 1;
      stats.operations += 1; // Line 1: x <- A[p]
      const x = { ...arr[p - 1] };
      stats.operations += 1; // Line 2: i <- p - 1
      let i = p - 1;
      stats.operations += 1; // Line 3: j <- q + 1
      let j = r + 1;

      while (true) {
        stats.operations += 1; // Line 4: while(TRUE)

        while (true) {
          stats.operations += 1; // Line 5: j <- j - 1
          j -= 1;
          stats.operations += 1; // Line 6: until A[j] <= x
          stats.comparisons += 1;
          if (j <= p || compareItems(arr[j - 1], x, type) <= 0) {
            break;
          }
        }

        while (true) {
          stats.operations += 1; // Line 7: i <- i + 1
          i += 1;
          stats.operations += 1; // Line 8: until A[i] >= x
          stats.comparisons += 1;
          if (i >= r || compareItems(arr[i - 1], x, type) >= 0) {
            break;
          }
        }

        stats.operations += 1; // Line 9: if i < j
        if (i < j) {
          stats.operations += 1; // Line 10: exchange A[i] <-> A[j]
          stats.swaps += 1;
          const tmp = arr[i - 1];
          arr[i - 1] = arr[j - 1];
          arr[j - 1] = tmp;
        } else {
          stats.operations += 1; // Line 11: return j
          const len = r - p + 1;
          const leftLen = j - p + 1;
          const rightLen = r - j;
          stats.splits.push({
            p,
            r,
            splitJ: j,
            len,
            leftLen,
            rightLen,
            balanceRatio: len > 0 ? Math.min(leftLen, rightLen) / len : 0.5,
          });
          return j;
        }
      }
    }

    function simQuicksort(p, r, depth) {
      if (p >= r) return;
      stats.maxDepth = Math.max(stats.maxDepth, depth);
      const splitJ = simPartition(p, r);
      simQuicksort(p, splitJ, depth + 1);
      simQuicksort(splitJ + 1, r, depth + 1);
    }

    simQuicksort(1, n, 1);
    return stats;
  }

  function classifyComplexityFromStats(n, inputOrder, stats) {
    if (n === 0) {
      return {
        bigO: "—",
        caseTier: "Idle",
        badgeClass: "is-idle",
        matchedBound: null,
      };
    }

    if (n === 1) {
      return {
        bigO: "O(1)",
        caseTier: "Base Case",
        badgeClass: "is-optimal",
        matchedBound: "best",
      };
    }

    if (n === 2) {
      return {
        bigO: "O(n log n)",
        caseTier: "Best Case",
        badgeClass: "is-optimal",
        matchedBound: "best",
      };
    }

    if (stats.splits.length === 0) {
      if (inputOrder.key === "sorted" || inputOrder.key === "reversed") {
        return {
          bigO: "O(n²)",
          caseTier: "Worst Case",
          badgeClass: "is-worst",
          matchedBound: "worst",
        };
      }
      if (inputOrder.key === "equal") {
        return {
          bigO: "O(n log n)",
          caseTier: "Best Case",
          badgeClass: "is-optimal",
          matchedBound: "best",
        };
      }
      return {
        bigO: "O(n log n)",
        caseTier: "Average Case",
        badgeClass: "is-average",
        matchedBound: "avg",
      };
    }

    const totalBalance = stats.splits.reduce((acc, s) => acc + s.balanceRatio, 0);
    const avgBalance = totalBalance / stats.splits.length;
    const idealDepth = Math.max(1, Math.ceil(Math.log2(n)));

    if (
      inputOrder.key === "sorted" ||
      inputOrder.key === "reversed" ||
      stats.maxDepth >= n - 1 ||
      (n >= 6 && (avgBalance <= 0.22 || stats.maxDepth >= Math.max(idealDepth + 2, Math.floor(0.8 * (n - 1)))))
    ) {
      return {
        bigO: "O(n²)",
        caseTier: "Worst Case",
        badgeClass: "is-worst",
        matchedBound: "worst",
      };
    }

    if (inputOrder.key === "equal" || (stats.maxDepth <= idealDepth + 1 && avgBalance >= 0.34)) {
      return {
        bigO: "O(n log n)",
        caseTier: "Best Case",
        badgeClass: "is-optimal",
        matchedBound: "best",
      };
    }

    return {
      bigO: "O(n log n)",
      caseTier: "Average Case",
      badgeClass: "is-average",
      matchedBound: "avg",
    };
  }

  function renderComplexityPanel() {
    const activeItems = runState === "idle" ? originalItems : workingItems;
    const n = activeItems.length;

    let inputOrder;
    let displayStats;
    let evalStats;

    if (runState === "idle") {
      inputOrder = detectInputOrder(originalItems, dataType);
      evalStats = simulateHoareQuicksortStats(originalItems, dataType);
      displayStats = createEmptyRunStats();
    } else {
      inputOrder = runInputOrder;
      displayStats = runStats;
      evalStats = runStats.splits.length > 0 ? runStats : runProjectedStats;
    }

    const classification = classifyComplexityFromStats(n, inputOrder, evalStats);

    complexityPivotTagEl.textContent =
      pivotDisplay !== null ? `Pivot: x = ${pivotDisplay}` : "Pivot: A[p]";
    complexityCaseTagEl.textContent = `Input: ${inputOrder.label}`;

    complexityResultBadgeEl.className = `complexity-result-badge ${classification.badgeClass}`;
    complexityResultValueEl.textContent =
      n === 0 ? "—" : `${classification.caseTier} · ${classification.bigO}`;

    metricNEl.textContent = String(n);
    metricComparisonsEl.textContent = String(displayStats.comparisons);
    metricSwapsEl.textContent = String(displayStats.swaps);
    metricOperationsEl.textContent = String(displayStats.operations);
    metricPartitionsEl.textContent = String(displayStats.partitions);
    metricDepthEl.textContent = String(displayStats.maxDepth);

    boundBestEl.classList.toggle("is-matched-best", classification.matchedBound === "best");
    boundAvgEl.classList.toggle("is-matched-avg", classification.matchedBound === "avg");
    boundWorstEl.classList.toggle("is-matched-worst", classification.matchedBound === "worst");

    const showStepDetail = runState === "running" && Boolean(displayStats.lastStepText);
    complexityStepDetailEl.classList.toggle("hidden", !showStepDetail);
    complexityStepDetailEl.textContent = showStepDetail ? displayStats.lastStepText : "";
  }

  function buildPreviewTree(items, type) {
    const arr = items.map((item) => ({ ...item }));
    const n = arr.length;
    if (n === 0) return null;

    function simBuild(p, r, depth) {
      const node = {
        p,
        r,
        depth,
        pivotVal: arr[p - 1].raw,
        splitJ: null,
        state: "preview",
        itemsSnapshot: arr.slice(p - 1, r).map((it) => it.raw),
        left: null,
        right: null,
      };
      if (p >= r) return node;

      const x = { ...arr[p - 1] };
      let i = p - 1;
      let j = r + 1;
      while (true) {
        while (true) {
          j -= 1;
          if (j <= p || compareItems(arr[j - 1], x, type) <= 0) break;
        }
        while (true) {
          i += 1;
          if (i >= r || compareItems(arr[i - 1], x, type) >= 0) break;
        }
        if (i < j) {
          const tmp = arr[i - 1];
          arr[i - 1] = arr[j - 1];
          arr[j - 1] = tmp;
        } else {
          node.splitJ = j;
          break;
        }
      }

      node.left = simBuild(p, node.splitJ, depth + 1);
      node.right = simBuild(node.splitJ + 1, r, depth + 1);
      return node;
    }

    return simBuild(1, n, 1);
  }

  function renderRecursionTree3D() {
    if (!tree3DNodesEl || !tree3DLinesEl || !tree3DStageEl) return;

    const activeItems = runState === "idle" ? originalItems : workingItems;
    const n = activeItems.length;

    tree3DNodesEl.innerHTML = "";
    tree3DLinesEl.innerHTML = "";

    if (tree3DSectionEl) {
      tree3DSectionEl.classList.toggle("hidden", n === 0);
    }

    if (n === 0) {
      tree3DLinesEl.style.width = "0px";
      tree3DLinesEl.style.height = "0px";
      tree3DNodesEl.style.width = "auto";
      tree3DNodesEl.style.height = "auto";
      tree3DNodesEl.style.transform = "";
      tree3DStageEl.style.height = "0px";
      return;
    }

    const root = runState === "idle" ? buildPreviewTree(originalItems, dataType) : liveTreeRoot;
    if (!root) return;

    const allNodes = [];
    let leafSlot = 0;
    let maxTreeDepth = 1;

    function assignLayout(node) {
      if (!node) return;
      maxTreeDepth = Math.max(maxTreeDepth, node.depth);
      if (!node.left && !node.right) {
        node._col = leafSlot;
        leafSlot += 1;
      } else {
        assignLayout(node.left);
        assignLayout(node.right);
        if (node.left && node.right) {
          node._col = (node.left._col + node.right._col) / 2;
        } else if (node.left) {
          node._col = node.left._col;
        } else {
          node._col = node.right._col;
        }
      }
      allNodes.push(node);
    }

    assignLayout(root);

    const totalCols = Math.max(1, leafSlot);
    const nodeW = 94;
    const slotW = 108;
    const rowH = 68;
    const nodeH = 44;
    const treeW = Math.max(220, totalCols * slotW);
    const treeH = maxTreeDepth * rowH + 14;
    const availW = (tree3DStageEl.clientWidth || 720) - 12;
    const fitScale = Math.min(1, Math.max(0.48, availW / treeW));

    const layoutTransform = `scale(${fitScale.toFixed(3)})`;
    tree3DNodesEl.style.width = `${treeW}px`;
    tree3DNodesEl.style.height = `${treeH}px`;
    tree3DNodesEl.style.transformOrigin = "top center";
    tree3DNodesEl.style.transform = layoutTransform;

    tree3DLinesEl.setAttribute("viewBox", `0 0 ${treeW} ${treeH}`);
    tree3DLinesEl.style.width = `${treeW}px`;
    tree3DLinesEl.style.height = `${treeH}px`;
    tree3DLinesEl.style.left = "50%";
    tree3DLinesEl.style.transformOrigin = "top center";
    tree3DLinesEl.style.transform = `translateX(-50%) ${layoutTransform}`;
    tree3DStageEl.style.height = `${Math.max(90, Math.ceil(treeH * fitScale) + 12)}px`;

    allNodes.forEach((node) => {
      node._x = (node._col + 0.5) * slotW;
      node._y = (node.depth - 1) * rowH + 6;
    });

    const svgNS = "http://www.w3.org/2000/svg";
    if (typeof document.createElementNS === "function") {
      allNodes.forEach((node) => {
        [node.left, node.right].forEach((child) => {
          if (!child) return;
          const x1 = node._x;
          const y1 = node._y + nodeH;
          const x2 = child._x;
          const y2 = child._y;
          const midY = (y1 + y2) / 2;

          const path = document.createElementNS(svgNS, "path");
          path.setAttribute("d", `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`);
          path.setAttribute("fill", "none");
          path.setAttribute(
            "stroke",
            child.state === "sorted"
              ? "#2e7d32"
              : child.state === "active"
                ? "#cc0000"
                : "#5a728a"
          );
          path.setAttribute("stroke-width", child.state === "active" ? "2.4" : "1.8");
          if (child.state === "preview") {
            path.setAttribute("stroke-dasharray", "4 3");
          }
          tree3DLinesEl.appendChild(path);
        });
      });
    }

    allNodes.forEach((node) => {
      const card = document.createElement("div");
      card.className = `tree-node-card state-${node.state || "preview"}`;
      card.style.left = `${node._x}px`;
      card.style.top = `${node._y}px`;
      card.style.width = `${nodeW}px`;

      const front = document.createElement("div");
      front.className = "tree-node-front";

      const head = document.createElement("div");
      head.className = "tree-node-head";
      const rangeSpan = document.createElement("span");
      rangeSpan.textContent = node.p === node.r ? `A[${node.p}]` : `A[${node.p}..${node.r}]`;
      const depthSpan = document.createElement("span");
      depthSpan.textContent = `d${node.depth}`;
      head.appendChild(rangeSpan);
      head.appendChild(depthSpan);

      const body = document.createElement("div");
      body.className = "tree-node-body";
      const vals = node.itemsSnapshot || [];
      const previewVals = vals.length <= 3 ? vals.join(", ") : `${vals[0]}, ${vals[1]}…${vals[vals.length - 1]}`;
      const valLine = document.createElement("div");
      valLine.textContent = `[${previewVals}]`;
      const metaLine = document.createElement("div");
      metaLine.className = "tree-node-meta";
      if (node.p === node.r) {
        metaLine.textContent = node.state === "sorted" ? "Base · Sorted" : "Leaf";
      } else if (node.splitJ !== null) {
        metaLine.textContent = `x=${node.pivotVal} | j=${node.splitJ}`;
      } else {
        metaLine.textContent = `Pivot x=${node.pivotVal}`;
      }
      body.appendChild(valLine);
      body.appendChild(metaLine);

      front.appendChild(head);
      front.appendChild(body);

      const sideRight = document.createElement("div");
      sideRight.className = "tree-node-side-right";
      const sideBottom = document.createElement("div");
      sideBottom.className = "tree-node-side-bottom";

      card.appendChild(sideRight);
      card.appendChild(sideBottom);
      card.appendChild(front);
      attachNode3DTouch(card, 22, 30);

      tree3DNodesEl.appendChild(card);
    });
  }

  function renderAll() {
    renderArrayGrid();
    renderRecursionTree3D();
    renderPointerTable();
    renderPseudocode();
    renderInputArrayList();
    renderComplexityPanel();
    updateControls();
  }

  // ==================== 3D Arc Swap Animation ====================
  function getLocalOffset(el, ancestor) {
    let x = 0;
    let y = 0;
    let curr = el;
    while (curr && curr !== ancestor) {
      x += curr.offsetLeft || 0;
      y += curr.offsetTop || 0;
      curr = curr.offsetParent;
    }
    return {
      x,
      y,
      width: el.offsetWidth || 68,
      height: el.offsetHeight || 58,
    };
  }

  async function animateSwap(idx1, idx2, token) {
    if (idx1 === idx2) return;

    const slot1 = arrayGridEl.querySelector(`.array-slot[data-index="${idx1}"] .cell-box`);
    const slot2 = arrayGridEl.querySelector(`.array-slot[data-index="${idx2}"] .cell-box`);

    if (!slot1 || !slot2 || !array3DStageEl) {
      const temp = workingItems[idx1 - 1];
      workingItems[idx1 - 1] = workingItems[idx2 - 1];
      workingItems[idx2 - 1] = temp;
      return;
    }

    const pos1 = getLocalOffset(slot1, array3DStageEl);
    const pos2 = getLocalOffset(slot2, array3DStageEl);

    const text1 = workingItems[idx1 - 1].raw;
    const text2 = workingItems[idx2 - 1].raw;

    swappingIndices = [idx1, idx2];
    renderArrayGrid();

    const createGhost = (pos, label) => {
      const ghost = document.createElement("div");
      ghost.className = "swap-ghost";
      ghost.style.left = `${pos.x}px`;
      ghost.style.top = `${pos.y}px`;
      ghost.style.width = `${pos.width}px`;
      ghost.style.height = `${pos.height}px`;

      const side = document.createElement("div");
      side.className = "swap-ghost-side";
      const bottom = document.createElement("div");
      bottom.className = "swap-ghost-bottom";
      const front = document.createElement("div");
      front.className = "swap-ghost-front";
      front.textContent = label;

      ghost.appendChild(side);
      ghost.appendChild(bottom);
      ghost.appendChild(front);
      swapLayerEl.appendChild(ghost);
      return ghost;
    };

    const ghost1 = createGhost(pos1, text1);
    const ghost2 = createGhost(pos2, text2);

    const speedKey = getSelectedSpeed();
    const swapMs = SPEED_CONFIG[speedKey].swapMs;
    const halfMs = Math.max(80, Math.round(swapMs * 0.5));

    void ghost1.offsetWidth;

    const dx = pos2.x - pos1.x;
    const dy = pos2.y - pos1.y;

    ghost1.style.transition = `transform ${halfMs}ms ease-out`;
    ghost2.style.transition = `transform ${halfMs}ms ease-out`;
    ghost1.style.transform = `translate3d(${(dx * 0.5).toFixed(1)}px, ${(dy * 0.5 - 12).toFixed(1)}px, 46px) rotateY(14deg)`;
    ghost2.style.transform = `translate3d(${(-dx * 0.5).toFixed(1)}px, ${(-dy * 0.5 + 10).toFixed(1)}px, 22px) rotateY(-14deg)`;

    try {
      await sleep(halfMs, token);
      ghost1.style.transition = `transform ${halfMs}ms ease-in`;
      ghost2.style.transition = `transform ${halfMs}ms ease-in`;
      ghost1.style.transform = `translate3d(${dx}px, ${dy}px, 0px) rotateY(0deg)`;
      ghost2.style.transform = `translate3d(${-dx}px, ${-dy}px, 0px) rotateY(0deg)`;
      await sleep(halfMs, token);
    } finally {
      if (token === activeRunToken) {
        clearSwapGhosts();
      }
    }

    const temp = workingItems[idx1 - 1];
    workingItems[idx1 - 1] = workingItems[idx2 - 1];
    workingItems[idx2 - 1] = temp;
    cellStates[idx1 - 1] = "left";
    cellStates[idx2 - 1] = "right";
    renderArrayGrid();
  }

  // ==================== Visualization Reset Helpers ====================
  function resetVisualizationState() {
    activeRunToken += 1;
    clearSwapGhosts();
    runState = "idle";
    workingItems = originalItems.map((item) => ({ ...item }));
    cellStates = workingItems.map(() => "default");
    pointerI = null;
    pointerJ = null;
    pivotDisplay = null;
    activeLine = null;
    activeRange = null;
    runStats = createEmptyRunStats();
    runInputOrder = detectInputOrder(originalItems, dataType);
    runProjectedStats = simulateHoareQuicksortStats(originalItems, dataType);
    liveTreeRoot = null;
  }

  // ==================== Hoare Partition & Quicksort ====================
  async function hoarePartition(p, r, token, finalizedSet) {
    const n = workingItems.length;

    // Line 1: x <- A[p]
    activeLine = 1;
    activeRange = [p, r];
    for (let k = p; k <= r; k += 1) {
      if (!finalizedSet.has(k)) {
        cellStates[k - 1] = "default";
      }
    }
    const x = { ...workingItems[p - 1] };
    pivotDisplay = x.raw;
    runStats.partitions += 1;
    runStats.operations += 1;
    runStats.lastStepText = `Pivot x ← A[${p}] (${x.raw}) for A[${p}..${r}]`;
    setStatus(
      `${computeSortProgress(finalizedSet.size, p, r, p - 1, r + 1, n)}% Partitioning A[${p}..${r}] (Pivot x = ${x.raw})`
    );
    renderAll();
    await waitStep(token, 0.85);

    // Line 2: i <- p - 1
    activeLine = 2;
    pointerI = p - 1;
    runStats.operations += 1;
    runStats.lastStepText = `Initialize i ← ${pointerI}`;
    renderAll();
    await waitStep(token, 0.7);

    // Line 3: j <- q + 1 (subarray upper bound r + 1)
    activeLine = 3;
    pointerJ = r + 1;
    runStats.operations += 1;
    runStats.lastStepText = `Initialize j ← ${pointerJ}`;
    renderAll();
    await waitStep(token, 0.7);

    // Line 4: while(TRUE)
    while (true) {
      activeLine = 4;
      runStats.operations += 1;
      runStats.lastStepText = `Loop partition A[${p}..${r}] (pivot x = ${x.raw})`;
      renderAll();
      await waitStep(token, 0.45);

      // Lines 5-6: do repeat j <- j - 1 until A[j] <= x
      while (true) {
        activeLine = 5;
        pointerJ -= 1;
        runStats.operations += 1;
        runStats.lastStepText = `Move j ← ${pointerJ}`;
        renderAll();
        await waitStep(token, 0.65);

        activeLine = 6;
        const jItem = workingItems[pointerJ - 1];
        const jAtBound = pointerJ <= p;
        const stopJ = jAtBound || compareItems(jItem, x, dataType) <= 0;
        runStats.operations += 1;
        runStats.comparisons += 1;
        runStats.lastStepText = `Compare A[${pointerJ}] (${jItem.raw}) ≤ ${x.raw} → ${stopJ ? "true" : "false"}`;
        renderAll();
        await waitStep(token, 0.7);

        if (stopJ) {
          break;
        }

        cellStates[pointerJ - 1] = "right";
        setStatus(
          `${computeSortProgress(finalizedSet.size, p, r, pointerI, pointerJ, n)}% Partitioning A[${p}..${r}] (Pivot x = ${x.raw})`
        );
        renderArrayGrid();
      }

      // Lines 7-8: repeat i <- i + 1 until A[i] >= x
      while (true) {
        activeLine = 7;
        pointerI += 1;
        runStats.operations += 1;
        runStats.lastStepText = `Move i ← ${pointerI}`;
        renderAll();
        await waitStep(token, 0.65);

        activeLine = 8;
        const iItem = workingItems[pointerI - 1];
        const iAtBound = pointerI >= r;
        const stopI = iAtBound || compareItems(iItem, x, dataType) >= 0;
        runStats.operations += 1;
        runStats.comparisons += 1;
        runStats.lastStepText = `Compare A[${pointerI}] (${iItem.raw}) ≥ ${x.raw} → ${stopI ? "true" : "false"}`;
        renderAll();
        await waitStep(token, 0.7);

        if (stopI) {
          break;
        }

        cellStates[pointerI - 1] = "left";
        setStatus(
          `${computeSortProgress(finalizedSet.size, p, r, pointerI, pointerJ, n)}% Partitioning A[${p}..${r}] (Pivot x = ${x.raw})`
        );
        renderArrayGrid();
      }

      // Line 9: if i < j
      activeLine = 9;
      runStats.operations += 1;
      runStats.lastStepText = `Check i < j (${pointerI} < ${pointerJ}) → ${pointerI < pointerJ ? "true" : "false"}`;
      renderAll();
      await waitStep(token, 0.6);

      if (pointerI < pointerJ) {
        // Line 10: then exchange A[i] <-> A[j]
        activeLine = 10;
        runStats.operations += 1;
        runStats.swaps += 1;
        runStats.lastStepText = `Swap A[${pointerI}] (${workingItems[pointerI - 1].raw}) ↔ A[${pointerJ}] (${workingItems[pointerJ - 1].raw})`;
        setStatus(
          `${computeSortProgress(finalizedSet.size, p, r, pointerI, pointerJ, n)}% Exchanging A[${pointerI}] ↔ A[${pointerJ}] in A[${p}..${r}]`
        );
        renderAll();
        await animateSwap(pointerI, pointerJ, token);
        await waitStep(token, 0.4);
      } else {
        // Line 11: else return j
        activeLine = 11;
        const splitJ = pointerJ;
        const len = r - p + 1;
        const leftLen = splitJ - p + 1;
        const rightLen = r - splitJ;
        runStats.operations += 1;
        runStats.splits.push({
          p,
          r,
          splitJ,
          len,
          leftLen,
          rightLen,
          balanceRatio: len > 0 ? Math.min(leftLen, rightLen) / len : 0.5,
        });
        runStats.lastStepText = `Return split j = ${splitJ} → [${p}..${splitJ}] & [${splitJ + 1}..${r}]`;
        renderAll();
        await waitStep(token, 0.6);
        return splitJ;
      }
    }
  }

  async function hoareQuicksort(p, r, token, finalizedSet, depth = 1, treeNode = null) {
    if (p > r) return;
    if (p === r) {
      finalizedSet.add(p);
      cellStates[p - 1] = "sorted";
      if (treeNode) {
        treeNode.state = "sorted";
        treeNode.itemsSnapshot = [workingItems[p - 1].raw];
      }
      renderArrayGrid();
      renderRecursionTree3D();
      return;
    }

    runStats.maxDepth = Math.max(runStats.maxDepth, depth);
    if (treeNode) {
      treeNode.state = "active";
      treeNode.pivotVal = workingItems[p - 1].raw;
      treeNode.itemsSnapshot = workingItems.slice(p - 1, r).map((it) => it.raw);
      renderRecursionTree3D();
    }

    const splitJ = await hoarePartition(p, r, token, finalizedSet);

    if (treeNode) {
      treeNode.splitJ = splitJ;
      treeNode.state = "partitioned";
      treeNode.itemsSnapshot = workingItems.slice(p - 1, r).map((it) => it.raw);
      treeNode.left = {
        p,
        r: splitJ,
        depth: depth + 1,
        pivotVal: workingItems[p - 1].raw,
        splitJ: null,
        state: "preview",
        itemsSnapshot: workingItems.slice(p - 1, splitJ).map((it) => it.raw),
        left: null,
        right: null,
      };
      treeNode.right = {
        p: splitJ + 1,
        r,
        depth: depth + 1,
        pivotVal: workingItems[splitJ].raw,
        splitJ: null,
        state: "preview",
        itemsSnapshot: workingItems.slice(splitJ, r).map((it) => it.raw),
        left: null,
        right: null,
      };
      renderRecursionTree3D();
    }

    await hoareQuicksort(p, splitJ, token, finalizedSet, depth + 1, treeNode ? treeNode.left : null);
    await hoareQuicksort(splitJ + 1, r, token, finalizedSet, depth + 1, treeNode ? treeNode.right : null);

    if (treeNode) {
      treeNode.state = "sorted";
      treeNode.itemsSnapshot = workingItems.slice(p - 1, r).map((it) => it.raw);
      renderRecursionTree3D();
    }
  }

  async function runHoareSort(options = {}) {
    if (runState === "running") return;

    const { fromCurrentWorking = false } = options;

    if (originalItems.length === 0) {
      setStatus("Please insert at least one key before starting.");
      inputKeyEl.focus();
      return;
    }

    if (fromCurrentWorking) {
      activeRunToken += 1;
      clearSwapGhosts();
      cellStates = workingItems.map(() => "default");
      pointerI = null;
      pointerJ = null;
      pivotDisplay = null;
      activeLine = null;
      activeRange = null;
      runStats = createEmptyRunStats();
      runInputOrder = detectInputOrder(workingItems, dataType);
      runProjectedStats = simulateHoareQuicksortStats(workingItems, dataType);
    } else {
      resetVisualizationState();
    }

    const token = activeRunToken;
    const n = workingItems.length;
    liveTreeRoot = {
      p: 1,
      r: n,
      depth: 1,
      pivotVal: workingItems[0].raw,
      splitJ: null,
      state: n === 1 ? "sorted" : "active",
      itemsSnapshot: workingItems.map((it) => it.raw),
      left: null,
      right: null,
    };
    runState = "running";
    renderAll();

    const finalizedSet = new Set();

    try {
      await hoareQuicksort(1, n, token, finalizedSet, 1, liveTreeRoot);

      for (let idx = 0; idx < n; idx += 1) {
        cellStates[idx] = "sorted";
      }
      pointerI = null;
      pointerJ = null;
      pivotDisplay = null;
      activeLine = null;
      activeRange = null;
      runState = "completed";
      renderAll();

      const orderLabel = dataType === "strings" ? "alphabetical" : "numerical";
      setStatus(
        `100% Sorting completed — Array is Sorted (${n} ${n === 1 ? "item" : "items"} in ${orderLabel} order)`
      );
      if (fromCurrentWorking && exitOverlay.classList.contains("hidden")) {
        inputKeyEl.focus();
      }
    } catch (err) {
      if (!(err instanceof CancelledError)) {
        throw err;
      }
    }
  }

  function findMatchingIndex(items, targetItem) {
    const exactIdx = items.findIndex((item) => item.raw === targetItem.raw);
    if (exactIdx !== -1) return exactIdx;
    return items.findIndex((item) => compareItems(item, targetItem, dataType) === 0);
  }

  function deleteItemAtOriginalIndex(origIdx) {
    if (runState === "running" || origIdx < 0 || origIdx >= originalItems.length) return;

    const wasCompleted = runState === "completed";
    const [removed] = originalItems.splice(origIdx, 1);

    const workIdx = findMatchingIndex(workingItems, removed);
    if (workIdx !== -1) {
      workingItems.splice(workIdx, 1);
    }

    inputKeyEl.value = "";
    inputKeyEl.classList.remove("is-invalid");
    inputKeyEl.removeAttribute("aria-invalid");

    if (originalItems.length === 0) {
      resetVisualizationState();
      renderAll();
      setStatus(`Deleted "${removed.raw}" — array is now empty.`);
      inputKeyEl.focus();
      return;
    }

    if (wasCompleted) {
      renderAll();
      runHoareSort({ fromCurrentWorking: true });
      return;
    }

    cellStates = workingItems.map(() => "default");
    renderAll();
    setStatus(
      `Deleted "${removed.raw}" (${originalItems.length} ${originalItems.length === 1 ? "key" : "keys"} remaining)`
    );
    inputKeyEl.focus();
  }

  // ==================== Event Handlers ====================
  function handleInsert() {
    if (runState === "running") return;

    const result = parseValue(inputKeyEl.value, dataType);
    if (!result.ok) {
      inputKeyEl.classList.add("is-invalid");
      inputKeyEl.setAttribute("aria-invalid", "true");
      setStatus(result.error);
      inputKeyEl.focus();
      inputKeyEl.select();
      return;
    }

    inputKeyEl.classList.remove("is-invalid");
    inputKeyEl.removeAttribute("aria-invalid");

    const wasCompleted = runState === "completed";

    originalItems.push(result.item);
    workingItems.push({ ...result.item });
    cellStates.push("default");

    inputKeyEl.value = "";
    renderAll();

    // Auto-scroll Input Array list to reveal latest entry
    inputArrayPanelEl.scrollTop = inputArrayPanelEl.scrollHeight;

    if (wasCompleted) {
      runHoareSort({ fromCurrentWorking: true });
      return;
    }

    setStatus(`Inserted "${result.item.raw}" (${originalItems.length} ${originalItems.length === 1 ? "key" : "keys"})`);
    inputKeyEl.focus();
  }

  function handleDelete() {
    if (runState === "running") return;

    if (originalItems.length === 0) {
      setStatus("Array is empty — nothing to delete.");
      inputKeyEl.focus();
      return;
    }

    const result = parseValue(inputKeyEl.value, dataType);
    if (!result.ok) {
      inputKeyEl.classList.add("is-invalid");
      inputKeyEl.setAttribute("aria-invalid", "true");
      setStatus(result.error);
      inputKeyEl.focus();
      inputKeyEl.select();
      return;
    }

    const origIdx = findMatchingIndex(originalItems, result.item);
    if (origIdx === -1) {
      inputKeyEl.classList.add("is-invalid");
      inputKeyEl.setAttribute("aria-invalid", "true");
      setStatus(`Key "${result.item.raw}" not found in the array.`);
      inputKeyEl.focus();
      inputKeyEl.select();
      return;
    }

    deleteItemAtOriginalIndex(origIdx);
  }

  function handleReset() {
    inputKeyEl.classList.remove("is-invalid");
    inputKeyEl.removeAttribute("aria-invalid");
    if (originalItems.length === 0) {
      resetVisualizationState();
      renderAll();
      setStatus("");
      inputKeyEl.focus();
      return;
    }

    resetVisualizationState();
    renderAll();
    setStatus(`Reset complete (${originalItems.length} ${originalItems.length === 1 ? "key" : "keys"} ready)`);
    inputKeyEl.focus();
  }

  function handleClear() {
    activeRunToken += 1;
    clearSwapGhosts();
    originalItems = [];
    workingItems = [];
    cellStates = [];
    runState = "idle";
    pointerI = null;
    pointerJ = null;
    pivotDisplay = null;
    activeLine = null;
    activeRange = null;
    runStats = createEmptyRunStats();
    runInputOrder = { key: "empty", label: "Empty" };
    runProjectedStats = createEmptyRunStats();
    liveTreeRoot = null;
    inputKeyEl.value = "";
    inputKeyEl.classList.remove("is-invalid");
    inputKeyEl.removeAttribute("aria-invalid");

    renderAll();
    setStatus("");
    inputKeyEl.focus();
  }

  function handleDataTypeChange(nextType) {
    if (runState === "running") return;

    dataType = nextType;
    if (originalItems.length === 0) {
      setStatus(`Data Type set to ${TYPE_LABELS[dataType]}`);
      inputKeyEl.focus();
      return;
    }

    const converted = [];
    let allValid = true;

    for (const item of originalItems) {
      const check = parseValue(item.raw, dataType);
      if (!check.ok) {
        allValid = false;
        break;
      }
      converted.push(check.item);
    }

    if (allValid) {
      originalItems = converted;
      resetVisualizationState();
      renderAll();
      setStatus(`Data Type set to ${TYPE_LABELS[dataType]} (${originalItems.length} ${originalItems.length === 1 ? "key" : "keys"} ready)`);
    } else {
      originalItems = [];
      resetVisualizationState();
      renderAll();
      setStatus(`Switched to ${TYPE_LABELS[dataType]} — incompatible entries cleared.`);
    }

    inputKeyEl.focus();
  }

  function handleExit() {
    activeRunToken += 1;
    clearSwapGhosts();
    if (runState === "running") {
      runState = "idle";
      activeLine = null;
      activeRange = null;
      renderAll();
    }

    setStatus("Session exited");
    exitOverlay.classList.remove("hidden");
    btnResume.focus();
  }

  // ==================== Wire Listeners ====================
  btnInsert.addEventListener("click", handleInsert);
  btnDelete.addEventListener("click", handleDelete);
  btnStart.addEventListener("click", () => runHoareSort());
  btnReset.addEventListener("click", handleReset);
  btnClear.addEventListener("click", handleClear);
  btnExit.addEventListener("click", handleExit);

  btnResume.addEventListener("click", () => {
    exitOverlay.classList.add("hidden");
    handleClear();
  });

  inputKeyEl.addEventListener("input", () => {
    inputKeyEl.classList.remove("is-invalid");
    inputKeyEl.removeAttribute("aria-invalid");
  });

  inputKeyEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleInsert();
    }
  });

  window.addEventListener("resize", () => {
    if (workingItems.length > 0 && runState !== "running") {
      renderArrayGrid();
      renderRecursionTree3D();
    }
  });

  // ==================== 3D Viewport Orbit & Controls ====================
  if (sceneViewportEl) {
    sceneViewportEl.classList.toggle("is-auto-orbit", autoOrbitEnabled);

    sceneViewportEl.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      isDraggingScene = true;
      dragStartX = event.clientX;
      dragStartY = event.clientY;
      dragStartRx = sceneRx;
      dragStartRy = sceneRy;
      sceneViewportEl.classList.add("is-dragging");
      if (typeof sceneViewportEl.setPointerCapture === "function") {
        try {
          sceneViewportEl.setPointerCapture(event.pointerId);
        } catch (_) {
          // Ignore if pointer capture is unsupported
        }
      }
    });

    sceneViewportEl.addEventListener("pointermove", (event) => {
      if (!isDraggingScene) return;
      const dx = event.clientX - dragStartX;
      const dy = event.clientY - dragStartY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        if (autoOrbitEnabled) setAutoOrbit(false);
        sceneRy = Math.max(-75, Math.min(75, dragStartRy + dx * 0.35));
        sceneRx = Math.max(-55, Math.min(55, dragStartRx - dy * 0.35));
        applyScene3DTransform(0, 0);
      }
    });

    const stopDrag = () => {
      if (!isDraggingScene) return;
      isDraggingScene = false;
      sceneViewportEl.classList.remove("is-dragging");
    };

    sceneViewportEl.addEventListener("pointerup", stopDrag);
    sceneViewportEl.addEventListener("pointercancel", stopDrag);

    sceneViewportEl.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const delta = event.deltaY < 0 ? 0.08 : -0.08;
        sceneZoom = Math.max(0.6, Math.min(1.45, sceneZoom + delta));
        applyScene3DTransform(0, 0);
      },
      { passive: false }
    );
  }

  if (btn3dOrbit) {
    btn3dOrbit.addEventListener("click", () => {
      setAutoOrbit(!autoOrbitEnabled);
    });
  }

  if (btn3dIso) {
    btn3dIso.addEventListener("click", () => {
      sceneRx = -16;
      sceneRy = 18;
      applyScene3DTransform(0, 0);
    });
  }

  if (btn3dFront) {
    btn3dFront.addEventListener("click", () => {
      setAutoOrbit(false);
      sceneRx = 0;
      sceneRy = 0;
      applyScene3DTransform(0, 0);
    });
  }

  if (btn3dZoomIn) {
    btn3dZoomIn.addEventListener("click", () => {
      sceneZoom = Math.min(1.45, sceneZoom + 0.1);
      applyScene3DTransform(0, 0);
    });
  }

  if (btn3dZoomOut) {
    btn3dZoomOut.addEventListener("click", () => {
      sceneZoom = Math.max(0.6, sceneZoom - 0.1);
      applyScene3DTransform(0, 0);
    });
  }

  if (btn3dReset) {
    btn3dReset.addEventListener("click", () => {
      sceneRx = DEFAULT_3D.rx;
      sceneRy = DEFAULT_3D.ry;
      sceneZoom = DEFAULT_3D.zoom;
      setAutoOrbit(true);
      applyScene3DTransform(0, 0);
    });
  }

  dataTypeRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        handleDataTypeChange(radio.value);
      }
    });
  });

  // ==================== Initial Clean Empty Render ====================
  applyScene3DTransform(0, 0);
  startAutoOrbitLoop();
  setStatus("");
  renderAll();
})();

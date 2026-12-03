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
  const arrayGridEl = document.getElementById("array-grid");
  const swapLayerEl = document.getElementById("swap-layer");
  const pointerStatusWrapEl = document.getElementById("pointer-status-wrap");
  const partitionSummaryEl = document.getElementById("partition-summary");
  const pivotBadgeEl = document.getElementById("pivot-badge");
  const pivotValueEl = document.getElementById("pivot-value");
  const pointerIValEl = document.getElementById("pointer-i-val");
  const pointerJValEl = document.getElementById("pointer-j-val");

  const pseudocodeItems = Array.from(document.querySelectorAll("#pseudocode-lines li"));
  const inputArrayPanelEl = document.querySelector(".input-array-panel");
  const inputArrayListEl = document.getElementById("input-array-list");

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

      const indexEl = document.createElement("div");
      indexEl.className = "cell-index";
      indexEl.textContent = `A[${oneIdx}]`;

      const valueEl = document.createElement("div");
      valueEl.className = "cell-value";
      valueEl.textContent = item.raw;
      valueEl.title = `A[${oneIdx}] = ${item.raw}`;

      cellBox.appendChild(indexEl);
      cellBox.appendChild(valueEl);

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

  function renderAll() {
    renderArrayGrid();
    renderPointerTable();
    renderPseudocode();
    renderInputArrayList();
    updateControls();
  }

  // ==================== Swap Animation ====================
  async function animateSwap(idx1, idx2, token) {
    if (idx1 === idx2) return;

    const slot1 = arrayGridEl.querySelector(`.array-slot[data-index="${idx1}"] .cell-value`);
    const slot2 = arrayGridEl.querySelector(`.array-slot[data-index="${idx2}"] .cell-value`);

    if (!slot1 || !slot2) {
      const temp = workingItems[idx1 - 1];
      workingItems[idx1 - 1] = workingItems[idx2 - 1];
      workingItems[idx2 - 1] = temp;
      return;
    }

    const rect1 = slot1.getBoundingClientRect();
    const rect2 = slot2.getBoundingClientRect();

    const text1 = workingItems[idx1 - 1].raw;
    const text2 = workingItems[idx2 - 1].raw;

    swappingIndices = [idx1, idx2];
    renderArrayGrid();

    const createGhost = (rect, label) => {
      const ghost = document.createElement("div");
      ghost.className = "swap-ghost";
      ghost.textContent = label;
      ghost.style.left = `${rect.left}px`;
      ghost.style.top = `${rect.top}px`;
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      swapLayerEl.appendChild(ghost);
      return ghost;
    };

    const ghost1 = createGhost(rect1, text1);
    const ghost2 = createGhost(rect2, text2);

    const speedKey = getSelectedSpeed();
    const swapMs = SPEED_CONFIG[speedKey].swapMs;

    // Force layout before applying transitions
    void ghost1.offsetWidth;

    ghost1.style.transition = `transform ${swapMs}ms ease-in-out`;
    ghost2.style.transition = `transform ${swapMs}ms ease-in-out`;

    const dx = rect2.left - rect1.left;
    const dy = rect2.top - rect1.top;

    ghost1.style.transform = `translate(${dx}px, ${dy}px)`;
    ghost2.style.transform = `translate(${-dx}px, ${-dy}px)`;

    try {
      await sleep(swapMs, token);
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
    setStatus(
      `${computeSortProgress(finalizedSet.size, p, r, p - 1, r + 1, n)}% Partitioning A[${p}..${r}] (Pivot x = ${x.raw})`
    );
    renderAll();
    await waitStep(token, 0.85);

    // Line 2: i <- p - 1
    activeLine = 2;
    pointerI = p - 1;
    renderAll();
    await waitStep(token, 0.7);

    // Line 3: j <- q + 1 (subarray upper bound r + 1)
    activeLine = 3;
    pointerJ = r + 1;
    renderAll();
    await waitStep(token, 0.7);

    // Line 4: while(TRUE)
    while (true) {
      activeLine = 4;
      renderAll();
      await waitStep(token, 0.45);

      // Lines 5-6: do repeat j <- j - 1 until A[j] <= x
      while (true) {
        activeLine = 5;
        pointerJ -= 1;
        renderAll();
        await waitStep(token, 0.65);

        activeLine = 6;
        renderAll();
        await waitStep(token, 0.7);

        if (pointerJ <= p || compareItems(workingItems[pointerJ - 1], x, dataType) <= 0) {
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
        renderAll();
        await waitStep(token, 0.65);

        activeLine = 8;
        renderAll();
        await waitStep(token, 0.7);

        if (pointerI >= r || compareItems(workingItems[pointerI - 1], x, dataType) >= 0) {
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
      renderAll();
      await waitStep(token, 0.6);

      if (pointerI < pointerJ) {
        // Line 10: then exchange A[i] <-> A[j]
        activeLine = 10;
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
        renderAll();
        await waitStep(token, 0.6);
        return splitJ;
      }
    }
  }

  async function hoareQuicksort(p, r, token, finalizedSet) {
    if (p > r) return;
    if (p === r) {
      finalizedSet.add(p);
      cellStates[p - 1] = "sorted";
      renderArrayGrid();
      return;
    }

    const splitJ = await hoarePartition(p, r, token, finalizedSet);
    await hoareQuicksort(p, splitJ, token, finalizedSet);
    await hoareQuicksort(splitJ + 1, r, token, finalizedSet);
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
    } else {
      resetVisualizationState();
    }

    const token = activeRunToken;
    runState = "running";
    renderAll();

    const n = workingItems.length;
    const finalizedSet = new Set();

    try {
      await hoareQuicksort(1, n, token, finalizedSet);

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
    }
  });

  dataTypeRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        handleDataTypeChange(radio.value);
      }
    });
  });

  // ==================== Initial Clean Empty Render ====================
  setStatus("");
  renderAll();
})();

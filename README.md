# Quick Sort Analysis — Visualization of Hoare Partitioning Algorithm

An offline-capable, browser-based interactive visualizer for the **Hoare Partitioning & Quick Sort Algorithm**, built with plain HTML, CSS, and JavaScript. No backend, database, or external network dependencies are required—simply open `index.html` locally in any modern browser.

## Features

- **Clean Empty Initial State**: Starts completely blank with no pre-loaded dummy data, an empty `Input Key` field, an empty array canvas, and an empty `INPUT ARRAY` panel.
- **Strict Data Type Support & Validation**:
  - **Strings**: Accepts alphabetic characters and spaces (`/^[A-Za-z\s]+$/`); rejects numbers, decimals, and symbols, and sorts in case-insensitive alphabetical order.
  - **Integers**: Accepts whole integers only (`/^[+-]?\d+$/`); rejects letters and decimals, and sorts numerically.
  - **Decimals**: Accepts floating-point values containing a decimal point (`/^[+-]?\d+\.\d+$/`, e.g., `12.5`, `-3.14`); rejects letters and plain integers without a decimal point, and sorts numerically.
- **Interactive Controls**:
  - **INSERT / Enter Key**: Validates and adds keys to the array, clears the input box, and keeps focus ready for rapid keyboard entry.
  - **DELETE / Row `×` Button**: Removes a matching key via the `DELETE` button or directly from the `INPUT ARRAY` list.
  - **START**: Runs recursive Hoare-partition-based Quick Sort step-by-step with `i` and `j` pointer pins, live `i`/`j` index table, animated swaps, and a green **Sorted** completion state.
  - **Post-Completion Auto-Sort**: Once sorting has completed, inserting or deleting a key automatically re-triggers sorting on the updated dataset without needing to click `START` again.
  - **Visualization Speed**: Switch between `Slow`, `Medium`, and `Fast` (including dynamically mid-run).
  - **RESET**: Stops any active run and restores the unstarted entered keys.
  - **CLEAR**: Stops any active run and clears all keys, canvas cells, pointers, pseudocode highlights, and status text back to the blank initial state.
  - **Exit / Rejoin Session**: Halts any running animation and opens an in-app Congratulations screen with a **Rejoin Session** button instead of closing the browser tab.
- **Live Pseudocode & Input Array Panels**:
  - **HOARE-PARTITION( A, p, q )** (lines 1–11) highlights the currently executing line in red.
  - **INPUT ARRAY** displays dynamically updated `A[1]=...`, `A[2]=...` entries.

## Project Structure

```text
Quick Sort Analysis/
├── index.html   # Application layout, controls, pseudocode panel, and exit modal
├── styles.css   # Reference palette styling, responsive balanced grid, and swap/sorted states
├── app.js       # Validation, Hoare Partitioning / Quick Sort engine, animations, and event handlers
└── README.md    # Project documentation
```

## How to Run Locally

1. Clone or download this repository:
   ```bash
   git clone https://github.com/manahilrehman/Quick-Sort-Analysis.git
   ```
2. Open `index.html` directly in your web browser (works 100% offline).

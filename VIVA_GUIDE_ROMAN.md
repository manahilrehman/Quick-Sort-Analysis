# Quick Sort (Hoare Partitioning) 3D Visualizer — Complete Roman English Viva & Code Guide

Ye guide bilkul simple Roman English mein likhi gayi hai taake aap **poora project, Time Complexity formulas, 3D design, aur JavaScript logic** aasani se samajh sakein aur Sir ke kisi bhi viva question ka confident jawab de sakein.

---

## 1. Ye Project Kya Karta Hai? (Simple Overview)

Ye ek **3D Interactive Algorithm Visualizer** hai jo **Analysis of Algorithms** course ke liye banaya gaya hai. Ismein:
1. User apni marzi ka data (**Strings**, **Integers**, ya **Decimals**) enter kar sakta hai.
2. Array ka har element ek **3D Cube/Prism node** ki shakal mein nazar aata hai (agar **ek single node** bhi ho to wo bhi 3D mein float aur touch/hover par 3D tilt karta hai!).
3. **3D Quick Sort Recursion & Partition Tree** bhi saath show hota hai — poori 3D scene (array + tree) ko aap mouse/touch se **drag karke 3D mein ghuma (rotate)** sakte hain, zoom kar sakte hain, aur kisi bhi node par haath/mouse rakhne par wo node 3D mein bahar aakar tilt hota hai.
4. **Hoare Partitioning Algorithm** (`HOARE-PARTITION(A, p, q)`) line-by-line execute hota hai, pointers **`i`** aur **`j`** move karte hain, swaps **3D arc** mein animate hote hain, aur **Time Complexity** live calculate hoti hai.

---

## 2. Hoare Partition Algorithm Ki Logic (Line 1 se Line 11)

Hamare algorithm mein **1-based indexing** (`A[1] ... A[n]`) use hui hai jaise textbooks (CLRS) mein hoti hai:

```text
HOARE-PARTITION(A, p, q)
1.  x <- A[p]              // Pehla element Pivot (x) banaya
2.  i <- p - 1             // Left pointer subarray ke bahar left pe rakha
3.  j <- q + 1             // Right pointer subarray ke bahar right pe rakha
4.  while (TRUE)           // Jab tak i aur j cross na karein loop chalao
5.      do repeat j <- j - 1
6.          until A[j] <= x    // j ko left le jao jab tak Pivot se chhota/barabar element na mile
7.      repeat i <- i + 1
8.          until A[i] >= x    // i ko right le jao jab tak Pivot se bara/barabar element na mile
9.      if i < j
10.         then exchange A[i] <-> A[j]  // Galat side wale elements swap karo
11.         else return j                // Jab i >= j ho jaye to split index j wapas karo
```

### Quick Sort Function (`hoareQuicksort(p, r)`):
1. Agar `p >= r` ho (sirf 1 element bacha ya empty range), to wo element already sorted hai — base case return!
2. Warna `splitJ = hoarePartition(p, r)` call karo.
3. Ab array 2 hisson mein divide ho gaya:
   - **Left part:** `A[p .. splitJ]` (is mein saare elements `<=` right part hain)
   - **Right part:** `A[splitJ + 1 .. r]`
4. Dono hisson par recursively `hoareQuicksort` dobara call hota hai jab tak poora array green (`Sorted`) na ho jaye.

> **Important Viva Point (Hoare vs Lomuto):**
> Hoare partition mein `splitJ` par pivot fix nahi hota balke `A[p..splitJ]` aur `A[splitJ+1..r]` do non-empty parts bante hain (isliye recursive call `splitJ` tak jaati hai, `splitJ - 1` tak nahi). Aur Hoare partition Lomuto se **3x kam swaps** karta hai aur **all-equal elements** par bhi balanced `50/50` split deta hai!

---

## 3. Time Complexity Formulas (Sir Ka Sabse Important Question!)

Agar Sir puchein: *"Ye Time Complexity kaise aa rahi hai aur iske peeche kya formula use kiya hai?"* — to aap ye **do hisson** mein jawab dein:

### Part A: Theoretical Recurrence Formulas (Book / Course Theory)

Quick Sort ki recurrence equation hoti hai:
$$T(n) = T(k) + T(n - k) + \Theta(n)$$
Jahan `k` left partition ka size hai, `n - k` right partition ka size hai, aur $\Theta(n)$ ek `HOARE-PARTITION` pass ke comparisons ki cost hai.

1. **Best Case — $O(n \log n)$**:
   - **Kab aata hai?** Jab har partition array ko **roughly aadha-aadha (50/50)** split kare ($k \approx n/2$).
   - **Formula:**
     $$T(n) = 2T\left(\frac{n}{2}\right) + cn$$
     Master Theorem (Case 2) se:
     - Recursion tree ki depth = $\log_2 n$
     - Har level par total work = $cn$
     - Total Time = $cn \times \log_2 n = \mathbf{O(n \log n)}$

2. **Average Case — $O(n \log n)$**:
   - **Kab aata hai?** Jab input random/mixed order mein ho (jaise `[4, 2, 6, 1, 3, 5, 7]` ya random numbers). Kuch splits uneven hote hain aur kuch balanced, lekin expected recursion depth $\approx 1.39 \log_2 n$ rehti hai, isliye complexity **$O(n \log n)$** rehti hai.

3. **Worst Case — $O(n^2)$**:
   - **Kab aata hai?** Kyunke hamara pivot **First Element `x = A[p]`** hai, agar input **pehle se Sorted (`[1,2,3,4,5]`)** ya **Reverse Sorted (`[5,4,3,2,1]`)** ho, to har baar split **`1` aur `n - 1`** ka banta hai (ek side sirf 1 element, doosri side `n - 1` elements).
   - **Formula:**
     $$T(n) = T(n - 1) + \Theta(n)$$
     Expand karne par:
     $$T(n) = n + (n - 1) + (n - 2) + \dots + 2 = \frac{n(n + 1)}{2} - 1 = \mathbf{O(n^2)}$$
   - **Example (`n = 5` sorted `[1, 2, 3, 4, 5]`):**
     - Partition 1 (`1..5`): `j` 5 se 1 tak jata hai (5 comparisons) + `i` 1 comparison = `6` comparisons
     - Partition 2 (`2..5`): `4 + 1 = 5` comparisons
     - Partition 3 (`3..5`): `3 + 1 = 4` comparisons
     - Partition 4 (`4..5`): `2 + 1 = 3` comparisons
     - Total = `6 + 5 + 4 + 3 = 18` comparisons, `0` swaps, `4` partitions, max depth = `4` (`n - 1`) -> **Worst Case $O(n^2)$**!

4. **Base Case (`n = 1`) — $O(1)$**:
   - Sirf 1 element ho to koi partition ya comparison nahi hota -> constant time `O(1)`.

---

### Part B: Hamare Code (`app.js`) Mein Exact Calculation & Formula

Code sirf guess nahi karta, balke **2 cheezein** calculate karta hai:

#### 1. Actual Step-by-Step Operation Counters:
Code mein `runStats` object har exact step ginta hai:
- **`comparisons`**: Jitni baar **Line 6** (`A[j] <= x`) aur **Line 8** (`A[i] >= x`) check hoti hai, counter `+1` hota hai.
- **`swaps`**: Jitni baar **Line 10** (`exchange A[i] <-> A[j]`) chalti hai, counter `+1` hota hai.
- **`operations` (Step Ops)**: Pseudocode ki Lines 1 se 11 tak har executed step `+1` hota hai (pivot pick, `i` init, `j` init, `while`, pointer moves, comparisons, `if i < j`, swap, `return j`).
- **`partitions`**: Jitni baar `hoarePartition()` call hota hai.
- **`maxDepth`**: Recursion tree ki sabse gehri (deepest) branch ki depth (`1` se start hoti hai).

#### 2. Split Balance Ratio & Complexity Classification Formula (`classifyComplexityFromStats`):
Har partition jab `splitJ` return karta hai, code uska **balance ratio** nikalta hai:
```text
len        = r - p + 1
leftLen    = splitJ - p + 1
rightLen   = r - splitJ
balanceRatio = min(leftLen, rightLen) / len
```
- Agar split bilkul aadha-aadha (50/50) ho: `balanceRatio = 0.50`
- Agar split worst (`1 : n-1`) ho for `n = 5`: `balanceRatio = 1 / 5 = 0.20`

Phir code check karta hai:
- `idealDepth = ceil(log2(n))`  *(Best case tree height)*
- `avgBalance = sum(balanceRatio) / totalSplits`
- **Decision Rules:**
  1. Agar `inputOrder` **Sorted** ya **Reverse Sorted** hai, YA `maxDepth >= n - 1` (linear chain ban gayi), YA (`n >= 6` aur `avgBalance <= 0.22` ya depth `0.8 * (n - 1)` se zyada hai)
     $\implies$ **Worst Case · `O(n²)`**
  2. Agar `inputOrder` **All Equal** hai (Hoare all-equal ko 50/50 split karta hai!), YA (`maxDepth <= idealDepth + 1` aur `avgBalance >= 0.34`)
     $\implies$ **Best Case · `O(n log n)`**
  3. Baqi sab mixed/random cases:
     $\implies$ **Average Case · `O(n log n)`**

> **Dry-Run Pre-Analysis (`simulateHoareQuicksortStats`):**
> Jab aap keys insert karte hain (even `START` dabane se pehle!), code array ki ek copy par background mein microseconds mein ek fast dry-run chala kar **exact projected comparisons, swaps, step ops, aur max depth** nikal kar Complexity Panel aur Preview 3D Tree mein dikha deta hai. Jab `START` chalta hai to live animation counters exact usi projected total par jaakar rukte hain!

---

## 4. Poori JavaScript (`app.js`) Logic — Function by Function (Bilkul Asaan Alfaaz Mein)

`app.js` ek IIFE `(() => { ... })()` ke andar likhi hai taake variables global scope mein leak na hon. Iske main hisse ye hain:

### A. State Variables (Memory Jo App Yaad Rakhti Hai)
- `originalItems`: User ne jo original order mein keys insert ki hain (Reset dabane par yahi wapas aati hain).
- `workingItems`: Jo array abhi sort ho raha hai.
- `cellStates`: Har element ka color state (`"default"`, `"left"` green, `"right"` magenta, `"sorted"` bright green).
- `runState`: App abhi kis haalat mein hai — `"idle"` (shuru se pehle), `"running"` (sort chal raha hai), ya `"completed"` (sort khatam).
- `activeRunToken`: Ek counter number. Jab bhi `RESET`, `CLEAR`, ya `EXIT` dabate hain, ye number `+1` ho jata hai taake purani chalti hui animation `CancelledError` throw karke foran ruk jaye.
- `runStats`: Live counters (`comparisons`, `swaps`, `operations`, `partitions`, `maxDepth`, `splits`, `lastStepText`).
- `liveTreeRoot`: Current 3D Recursion Tree ka root object.
- `sceneRx`, `sceneRy`, `sceneZoom`, `autoOrbitEnabled`: 3D camera ke angles (`rotateX`, `rotateY`), zoom level, aur auto-float status.

### B. Input Validation & Comparison
1. **`parseValue(rawInput, type)`**:
   - Check karta hai ke input empty na ho.
   - **Strings:** Sirf letters aur spaces (`/^[A-Za-z\s]+$/`) allow karta hai.
   - **Integers:** Sirf whole numbers (`/^[+-]?\d+$/`) allow karta hai.
   - **Decimals:** Point wale numbers (`/^[+-]?\d+\.\d+$/`) allow karta hai.
2. **`compareItems(a, b, type)`**:
   - Numbers ke liye direct `<` / `>` compare karta hai (`-1`, `0`, `1`).
   - Strings ke liye `.toLowerCase()` karke alphabetical order check karta hai.

### C. Complexity Analysis Functions
1. **`detectInputOrder(items, type)`**:
   - Consecutive elements ko compare karke batata hai ke array `Empty`, `Single Element`, `All Equal`, `Sorted (Ascending)`, `Reverse Sorted (Descending)`, ya `Unsorted / Mixed` hai.
2. **`simulateHoareQuicksortStats(items, type)`**:
   - Bina delay/animation ke fast synchronous Hoare Quick Sort chalata hai taake input dete hi projected comparisons, swaps, step ops, depth, aur split balance mil jaye.
3. **`classifyComplexityFromStats(n, inputOrder, stats)`**:
   - Upar wale Balance Ratio + Max Depth formulas laga kar decide karta hai ke case `O(1)`, `Best Case O(n log n)`, `Average Case O(n log n)`, ya `Worst Case O(n²)` hai.
4. **`renderComplexityPanel()`**:
   - Complexity section ke tags, Big-O badge, 6 metric cards, matching theoretical Big-O pill, aur step-by-step detail line ko update karta hai.

### D. 3D Scene, 3D Nodes & 3D Recursion Tree Functions
1. **`applyScene3DTransform(rxOffset, ryOffset)`**:
   - CSS variables `--scene-rx`, `--scene-ry`, aur `--scene-zoom` ko `#scene-3d-world` par lagata hai. Isi se **poora array aur poora tree ek saath 3D mein ghoomte hain**.
2. **`startAutoOrbitLoop()`**:
   - `requestAnimationFrame` loop chalata hai jo `sin()` aur `cos()` waves se 3D scene ko smoothly halka-sa float karwata hai jab tak user drag na kare.
3. **`attachNode3DTouch(nodeEl, maxTilt, popZ)`**:
   - Har 3D array node aur har 3D tree node par lagta hai. Jab mouse ya ungli node par aati hai, ye cursor ki position `(nx, ny)` calculate karta hai aur us node par `--node-rx`, `--node-ry`, aur `--node-tz` set karta hai — jis se **wo akela node bhi 3D mein bahar nikal kar tilt hota hai!**
4. **`renderArrayGrid()`**:
   - Har element ke liye ek `.cell-box` 3D prism banata hai jisme 6 faces hote hain (`front`, `back`, `left`, `right`, `top`, `bottom`).
   - Agar `n === 1` ho to `is-single-node` class lagti hai jo akelay node ko bhi 3D mein continuously float karwati hai.
   - `i` aur `j` pointers ki floating 3D pins bhi attach karta hai.
5. **`animateSwap(idx1, idx2, token)`**:
   - `getLocalOffset()` se dono swapping nodes ki exact local `(x, y)` position nikalta hai (taake 3D rotation ke bawajood coordinates sahi rahein).
   - 2 temporary 3D prism ghosts banata hai aur 2 steps mein **3D arc** chalata hai: ek ghost aage (`translateZ(46px)`) upar se guzarta hai aur doosra (`translateZ(22px)`) neeche se cross karke target slot par land karta hai.
6. **`buildPreviewTree(items, type)` & `renderRecursionTree3D()`**:
   - Jab sort shuru nahi hua (`idle`), `buildPreviewTree` poora projected tree structure bana deta hai.
   - Jab sort chalta hai (`running`), `hoareQuicksort` live `treeNode` objects banata aur update karta hai (`active` -> `partitioned` -> `sorted`).
   - `renderRecursionTree3D()` pehle DFS se har leaf ko horizontal column slot deta hai (`parent._col = (left._col + right._col) / 2`) taake **koi do nodes kabhi overlap na hon**, phir SVG `<path>` curves se parent-child lines draw karta hai, aur har tree node ko ek 3D extruded card bana kar `attachNode3DTouch` lagata hai.

### E. Hoare Quick Sort Execution Functions
1. **`hoarePartition(p, r, token, finalizedSet)`**:
   - Lines 1 to 11 ko `await waitStep(token)` ke saath step-by-step chalata hai, pseudocode mein red line highlight karta hai, `runStats` counters (`comparisons`, `swaps`, `operations`, `lastStepText`) update karta hai, aur `splitJ` return karta hai.
2. **`hoareQuicksort(p, r, token, finalizedSet, depth, treeNode)`**:
   - Base case (`p === r`) par node ko green `sorted` mark karta hai aur 3D tree update karta hai.
   - Recursive case mein `hoarePartition` call karke Left (`p..splitJ`) aur Right (`splitJ+1..r`) subtrees par recursion chalata hai.
3. **`runHoareSort(options)`**:
   - `START` click hone par (ya sort complete hone ke baad nayi key insert/delete karne par auto-sort ke liye) `hoareQuicksort(1, n)` start karta hai aur end mein sab elements ko `Sorted` green mark karta hai.

### F. User Controls (`handleInsert`, `handleDelete`, `handleReset`, `handleClear`, `handleExit`)
- `INSERT`: Key validate karke array mein add karta hai; complexity aur 3D tree foran update hote hain.
- `DELETE` / `×`: Key remove karke dubara analyze/sort karta hai.
- `RESET`: Unstarted original keys wapas lata hai.
- `CLEAR`: Sab kuch blank initial state mein le jata hai.
- `Exit`: Running sort rok kar Congratulations / Rejoin modal kholta hai.

---

## 5. HTML & CSS 3D Logic Kaise Kaam Karti Hai?

Humne kisi external library (jaise Three.js) ke baghair **Pure CSS 3D Transforms** use kiye hain taake project **100% offline** chale aur text bilkul crisp rahe:
1. **`perspective: 1150px` (`.scene-3d-viewport`)**: Ye browser ko batata hai ke camera screen se `1150px` door hai, jis se door wali cheez chhoti aur paas wali bari/3D dikhti hai.
2. **`transform-style: preserve-3d` (`.scene-3d-world`, `.cell-box`, `.tree-node-card`)**: Ye child elements ko flat hone se rokta hai taake har node ki apni 3D depth (`Z-axis`) zinda rahe.
3. **6-Face 3D Cube Geometry**:
   - Front face: `translateZ(+11px)`
   - Back face: `rotateY(180deg) translateZ(+11px)`
   - Right face: `rotateY(90deg)` (side wall)
   - Left face: `rotateY(-90deg)` (side wall)
   - Top face: `rotateX(90deg)` (chhat)
   - Bottom face: `rotateX(-90deg)` (neeche ka base)

---

## 6. Sir Ke Expected Viva Questions & Ready Answers

**Q1: Aapne ye 3D kaise banaya hai? Koi library use ki hai?**
> **Answer:** "Sir, ye 100% pure HTML5, CSS3 3D Transforms (`perspective`, `transform-style: preserve-3d`, `rotateX`, `rotateY`, `translateZ`) aur Vanilla JavaScript se banaya hai — koi external CDN ya heavy library nahi lagayi taake ye kisi bhi browser mein 100% offline chal sake. Har array element aur tree node ek 6-faced 3D prism hai, aur poori 3D scene (array + recursion tree) ko mouse/touch se drag karke rotate aur zoom kar sakte hain."

**Q2: Agar sirf ek single node ho to wo 3D mein kaise move karta hai?**
> **Answer:** "Sir, single node par bhi 6-face 3D cube geometry aur CSS `singleNodeFloat3D` keyframe animation lagi hai jis se wo 3D space mein float karta rehta hai, aur jab uspe hover ya touch karein to `attachNode3DTouch` pointer position ke hisaab se usko `rotateX`, `rotateY` aur `translateZ(26px)` par tilt aur pop-out karta hai. Iske ilawa poori 3D stage ko drag karke bhi usay har angle se dekha ja sakta hai."

**Q3: Time complexity dynamically kaise calculate ho rahi hai? Formula kya hai?**
> **Answer:** "Sir, hum theoretical recurrence ke saath-saath actual step-by-step operations count karte hain. Code mein `comparisons` (Line 6 `A[j] <= x` aur Line 8 `A[i] >= x`), `swaps` (Line 10), `operations` (Lines 1–11), `partitions`, aur recursion `maxDepth` live count hote hain. Har partition ke split ka **Balance Ratio** `min(leftLen, rightLen) / len` aur `maxDepth` ko `idealDepth = ceil(log2(n))` aur `n - 1` se compare kiya jata hai. Agar split `1 : (n-1)` ke qareeb ho ya depth `n - 1` ho (jaise sorted/reverse-sorted array with `A[p]` pivot), to recurrence $T(n) = T(n-1) + \Theta(n)$ ke mutabiq **Worst Case $O(n^2)$** show hota hai; aur agar splits balanced hon to $T(n) = 2T(n/2) + \Theta(n)$ ke mutabiq **Best/Average Case $O(n \log n)$** show hota hai."

**Q4: Sorted array par `O(n²)` kyun aa raha hai?**
> **Answer:** "Kyunke Hoare Partition mein Line 1 par pivot hamesha pehla element `x = A[p]` liya jata hai. Jab array pehle se sorted hota hai (e.g. `1, 2, 3, 4, 5`), to `A[p]` sabse chhota element hota hai. Pointer `j` aakhir se shuru tak wapas `p` par aata hai aur `1 : (n-1)` ka unbalanced split banta hai. Is wajah se `n - 1` levels bante hain aur comparisons $\approx \frac{n(n+1)}{2}$ yaani $O(n^2)$ ho jate hain."

**Q5: Agar saare elements barabar (`[5, 5, 5, 5, 5]`) hon to Hoare Partition mein `O(n log n)` kyun aata hai?**
> **Answer:** "Sir, ye Hoare Partition ki khaas property hai (Lomuto ke muqable mein). Jab saare elements equal hon to `A[j] <= x` aur `A[i] >= x` dono pehli hi condition par ruk kar elements ko swap karte hain aur pointers bilkul beech (middle) mein cross hote hain. Is se array `50/50` split hota hai aur recursion depth $\log_2 n$ rehti hai — isliye all-equal array par bhi **Best Case $O(n \log n)$** milta hai!"

**Q6: `START` dabane se pehle hi complexity aur projected counts kaise aa jate hain?**
> **Answer:** "Jab user input deta hai to `simulateHoareQuicksortStats()` function array ki ek copy par background mein microseconds mein ek dry-run chala kar exact comparisons, swaps, step ops, depth aur preview recursion tree calculate kar leta hai. Aur jab `START` click hota hai to real-time animation step-by-step chal kar bilkul unhi exact counts par finish hoti hai."

**Q7: Swap animation 3D perspective mein accurate kaise rehti hai?**
> **Answer:** "`getLocalOffset()` function CSS 3D rotation se mutasir hue baghair `.array-3d-stage` ke andar dono cells ke exact local `(x, y)` coordinates nikalta hai, aur phir swapping ghost prisms ko `+Z` axis (`translateZ(46px)` aur `22px`) par 3D arc mein rotate karke swap karwata hai."

**Q8: `activeRunToken` aur `CancelledError` kis kaam aate hain?**
> **Answer:** "Chunke visualization `async/await` aur `setTimeout` par chalti hai, agar user beech mein `RESET`, `CLEAR`, ya `Exit` daba de to `activeRunToken` increment ho jata hai. `sleep()` check karta hai ke token match nahi ho raha, to `CancelledError` throw karke purani running loop ko safely band kar deta hai taake purani aur nayi animation aapas mein mix na hon."

---

**Best of luck for your Viva!** Aap browser mein `index.html` khol kar `[1, 2, 3, 4, 5]` (Worst Case `O(n²)`) aur `[4, 2, 6, 1, 3, 5, 7]` (Best Case `O(n log n)`) dono chala kar, 3D scene drag karke aur nodes par hover/touch karke Sir ko live demo dikha sakte hain.

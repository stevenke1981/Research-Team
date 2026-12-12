# MIT 6.042J Mathematics for Computer Science — 教科書完整分析報告

---

## 專案基本資訊

| 項目 | 內容 |
|------|------|
| **教科書名稱** | Mathematics for Computer Science |
| **課程編號** | MIT 6.042J / 18.062J |
| **作者** | Eric Lehman (Google Inc.), F. Thomson Leighton (MIT Math & CSAIL, Akamai), Albert R. Meyer (MIT EECS & CSAIL) |
| **版本** | 2015 年 5 月 18 日修訂版 |
| **總頁數** | 920 頁 |
| **檔案大小** | ~5.5 MB |
| **授權** | Creative Commons Attribution-NonCommercial-ShareAlike 3.0 |
| **來源** | MIT OpenCourseWare |
| **下載連結** | https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/mit6_042js15_textbook.pdf |

---

## 一、書籍概述

本書是 MIT 經典課程 **6.042J Mathematics for Computer Science** 的官方教科書，以「離散數學」為核心，涵蓋五大主題模組：

1. **Part I：Proofs（證明）** — 邏輯基礎、證明方法、數學歸納法與無限集合
2. **Part II：Structures（結構）** — 數論、圖論、偏序集、通訊網路
3. **Part III：Counting（計數）** — 求和與漸近、組合計數、生成函數
4. **Part IV：Probability（機率）** — 事件空間、條件機率、隨機變數、大數法則、隨機漫步
5. **Part V：Recurrences（遞迴）** — 遞迴關係式與分治法

本書的特色是**將數學概念緊密連結到電腦科學的實際應用**，包括密碼學（RSA）、網頁排序（PageRank）、演算法分析、網路通訊、機器學習等。

---

## 二、Part I：Proofs（證明）— 第 1–7 章

### Part I 導論（第 1 頁）

證明不僅是數學的核心，在電腦科學中的角色也日益重要——用於驗證軟體與硬體的正確性。本章討論了不同類型的「真理」：法律真理、權威真理、科學真理、統計真理與哲學真理，並指出數學證明提供的是最高層級的確定性。

---

### 第 1 章：What is a Proof?（什麼是證明？）

| 小節 | 內容 |
|------|------|
| 1.1 | Propositions（命題）— 真值明確的陳述 |
| 1.2 | Predicates（謂詞）— 真值依變數而定的陳述 |
| 1.3 | The Axiomatic Method（公理方法）— 歐幾里得方法論 |
| 1.4 | Our Axioms（我們的公理） |
| 1.5 | Proving an Implication（證明蘊含） |
| 1.6 | Proving an "If and Only If"（證明若且唯若） |
| 1.7 | Proof by Cases（分類證明） |
| 1.8 | Proof by Contradiction（矛盾證明） |
| 1.9 | Good Proofs in Practice（良好證明的實務） |

**核心概念：**
- **命題（Proposition）**：要麼為真要麼為假的陳述
- **謂詞（Predicate）**：真值依變數而定的命題
- **∀（for all）** 與 **∃（there exists）** 量詞
- **WWD（equal by definition）** 符號
- **定理（Theorem）、引理（Lemma）、推論（Corollary）** 的區別

**著名範例：**
- `n² + n + 41` 對 n=0..39 都是質數，但 n=40 時為 41×41，證明**不能以有限個例子證明對所有整數成立的命題**
- 尤拉猜想（Euler's Conjecture）、歌德巴赫猜想（Goldbach's Conjecture）、四色定理（Four Color Theorem）

---

### 第 2 章：The Well Ordering Principle（良序原理）

| 小節 | 內容 |
|------|------|
| 2.1 | Well Ordering Proofs（良序證明） |
| 2.2 | Template for Well Ordering Proofs（證明模板） |
| 2.3 | Factoring into Primes（質因數分解） |
| 2.4 | Well Ordered Sets（良序集合） |

**核心概念：**
- **良序原理（Well Ordering Principle）**：每個非空的非負整數集合都有一個最小元素
- 反證法模板：假設存在反例集合 C → C 非空 → 取最小元素 c → 導出矛盾
- 用良序證明 **√2 是無理數**、**質因數分解定理**（Theorem 2.3.1）
- 良序集合：每個非空子集都有最小元素的集合

---

### 第 3 章：Logical Formulas（邏輯公式）

| 小節 | 內容 |
|------|------|
| 3.1 | Propositions from Propositions（命題組合） |
| 3.2 | Propositional Logic in Computer Programs（程式中的命題邏輯） |
| 3.3 | Equivalence and Validity（等價與有效性） |
| 3.4 | The Algebra of Propositions（命題代數） |
| 3.5 | The SAT Problem（SAT 問題） |
| 3.6 | Predicate Formulas（謂詞公式） |

**核心概念：**
- **邏輯連接詞**：NOT(¬)、AND(∧)、OR(∨)、XOR(⊕)、IMPLIES(→)、IFF(↔)
- **真值表（Truth Tables）** 的建立與分析
- **IMPLIES 的空真（Vacuously True）**：前提為假時蘊含式為真
- **IFF（若且唯若）**：兩命題真值相同
- **De Morgan 定律**、**分配律**、**對偶律**
- **SAT 問題**：判定一個命題公式是否存在使其為真的賦值
- 應用：Java/C/C++ 的條件表達式 (`&&`, `||`)

---

### 第 4 章：Mathematical Data Types（數學資料類型）

| 小節 | 內容 |
|------|------|
| 4.1 | Sets（集合） |
| 4.2 | Sequences（序列） |
| 4.3 | Functions（函數） |
| 4.4 | Binary Relations（二元關係） |
| 4.5 | Finite Cardinality（有限基數） |

**核心概念：**
- **集合建構式**：`{n ∈ N | n is prime}`
- **冪集合（Power Set）**：`pow(A)`，若 |A| = n 則有 2ⁿ 個元素
- **集合的分配律**：`A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C)`
- **集合的 De Morgan 定律**：`A ∩ B = A ∪ B`
- **映射規則（Mapping Rule）** 與 **對射原則（Bijection Principle）**
- 函數的像（image）與原像（inverse image）

---

### 第 5 章：Induction（歸納法）

| 小節 | 內容 |
|------|------|
| 5.1 | Ordinary Induction（普通歸納法） |
| 5.2 | Strong Induction（強歸納法） |
| 5.3 | Strong Induction vs. Induction vs. Well Ordering（比較） |
| 5.4 | State Machines（狀態機） |

**核心概念：**
- **歸納法原理**：P(0) ∧ [∀n P(n) ⇒ P(n+1)] ⇒ ∀m P(m)
- 模板：**基礎案例（Base Case）** → **歸納假設（Induction Hypothesis）** → **歸納步驟（Inductive Step）**
- **強歸納法（Strong Induction）**：假設 P(0) 到 P(n) 都成立，證明 P(n+1)
- **不變量原則（Invariant Principle）**：用於狀態機推理
- **應用**：Stata Center 瓷磚拼貼問題、Die Hard 水壺問題、堆疊遊戲分數（n(n-1)/2）

---

### 第 6 章：Recursive Data Types（遞迴資料類型）

| 小節 | 內容 |
|------|------|
| 6.1 | Recursive Definitions and Structural Induction（遞迴定義與結構歸納） |
| 6.2 | Strings of Matched Brackets（匹配括號字串） |
| 6.3 | Recursive Functions on Nonnegative Integers（非負整數的遞迴函數） |
| 6.4 | Arithmetic Expressions（算術表達式） |
| 6.5 | Induction in Computer Science（電腦科學中的歸納法） |

**核心概念：**
- **遞迴資料類型**：基礎案例（Base Case） + 建構案例（Constructor Case）
- **結構歸納法（Structural Induction）**：證明遞迴類型的所有元素都具有某性質
- 字串 `A*` 的遞迴定義、長度、串接
- **匹配括號字串**（平衡括號）
- **阿克曼函數（Ackermann's Function）**
- 算術表達式的遞迴定義

---

### 第 7 章：Infinite Sets（無限集合）

| 小節 | 內容 |
|------|------|
| 7.1 | Infinite Cardinality（無限基數） |
| 7.2 | The Halting Problem（停機問題） |
| 7.3 | The Logic of Sets（集合邏輯） |
| 7.4 | Does All This Really Work?（這真的有用嗎？）|

**核心概念：**
- **康托爾（Cantor）理論**：兩無限集合大小相同 ⇔ 存在對射
- **Schröder-Bernstein 定理**：若 A surj B 且 B surj A，則 A bij B
- **可數集合（Countable）**：N 與 C 之間存在對射
- **不可數集合（Uncountable）**：實數 R 是不可數的
- **康托爾對角線論證法（Cantor's Diagonal Argument）**
- **停機問題（Halting Problem）**：不存在一個程式能判定任意程式是否會停機
- **ZFC 公理系統**

---

## 三、Part II：Structures（結構）— 第 8–12 章

### Part II 導論（第 241 頁）

整數集合的性質是數論的研究主題，而數論在電腦科學中有多重應用——尤其是現代資料加密方法。結構化物件在電腦科學中更是基礎：無論寫程式、解最佳化問題或設計網路，都在處理結構。圖論（Graph Theory）是電腦科學中的基本結構。

---

### 第 8 章：Number Theory（數論）

| 小節 | 內容 |
|------|------|
| 8.1 | Divisibility（整除性） |
| 8.2 | The Greatest Common Divisor（最大公因數） |
| 8.3 | Prime Mysteries（質數之謎） |
| 8.4 | The Fundamental Theorem of Arithmetic（算術基本定理） |
| 8.5 | Alan Turing（艾倫·圖靈） |
| 8.6 | Modular Arithmetic（模算術） |
| 8.7 | Remainder Arithmetic（餘數算術） |
| 8.8 | Turing's Code (Version 2.0)（圖靈密碼） |
| 8.9 | Multiplicative Inverses and Cancelling（乘法逆元與消去） |
| 8.10 | Euler's Theorem（尤拉定理） |
| 8.11 | RSA Public Key Encryption（RSA 公開金鑰加密） |

**核心概念：**
- **整除**：`a|b` ⇔ ∃k: ak = b
- **除法定理**：n = q·d + r, 0 ≤ r < d
- **線性組合**與 **gcd（最大公因數）**
- **歐幾里得演算法（Euclid's Algorithm）**
- **算術基本定理**：每個整數有唯一的質因數分解
- **同餘算術（Modular Arithmetic）**：a ≡ b (mod n)
- **乘法逆元**：若 gcd(a, n) = 1，則存在 a⁻¹ (mod n)
- **尤拉定理（Euler's Theorem）**：a^φ(n) ≡ 1 (mod n)
- **RSA 加密系統**：基於大數分解困難性的公開金鑰密碼系統
- **圖靈密碼（Turing's Code）** 的歷史

**著名應用**：Amazon 等電子商務的安全交易、完美數（Perfect Numbers）、奇完美數未解難題

---

### 第 9 章：Directed Graphs & Partial Orders（有向圖與偏序）

| 小節 | 內容 |
|------|------|
| 9.1 | Vertex Degrees（頂點度數） |
| 9.2 | Walks and Paths（漫步與路徑） |
| 9.3 | Adjacency Matrices（鄰接矩陣） |
| 9.4 | Walk Relations（漫步關係） |
| 9.5 | Directed Acyclic Graphs & Scheduling（DAG 與排程） |
| 9.6 | Partial Orders（偏序） |
| 9.7 | Representing Partial Orders by Set Containment（用集合包含表示偏序） |
| 9.8 | Linear Orders（全序） |
| 9.9 | Product Orders（積序） |
| 9.10 | Equivalence Relations（等價關係） |

**核心概念：**
- **有向圖（Digraph）**：頂點 + 有向邊（箭頭）
- **入度（in-degree）**、**出度（out-degree）**，總和 = |E|
- **漫步（Walk）**、**路徑（Path）**、**迴圈（Cycle）**
- **DAG（有向無環圖）** 與拓樸排序
- **偏序（Partial Order）**：自反性、反對稱性、傳遞性
- **Hasse 圖**
- **Dilworth 定理**：width = 最小鏈分解
- **應用**：Larry Page 與 Sergey Brin 的 PageRank（網頁連結圖分析）

---

### 第 10 章：Communication Networks（通訊網路）

| 小節 | 內容 |
|------|------|
| 10.1 | Complete Binary Tree（完全二元樹） |
| 10.2 | Routing Problems（路由問題） |
| 10.3 | Network Diameter（網路直徑） |
| 10.4 | Switch Count（交換器數量） |
| 10.5 | Network Latency（網路延遲） |
| 10.6 | Congestion（擁塞） |
| 10.7 | 2-D Array（二維陣列） |
| 10.8 | Butterfly（蝴蝶網路） |
| 10.9 | Benes Network（Benes 網路） |

**核心概念：**
- **完全二元樹網路**：直徑 = 2 log N + 2，2N-1 個交換器，擁塞度 = N
- **路由問題**：由排列（permutation）定義
- **網路直徑**：輸入到輸出的最大最短路徑
- **延遲**：路由中的最長路徑
- **擁塞度**：通過單一交換器的最大路徑數
- **二維陣列**：擁塞度 = 2，直徑 = 2N
- 各種網路拓樸的**權衡取捨**

---

### 第 11 章：Simple Graphs（簡單圖）

| 小節 | 內容 |
|------|------|
| 11.1 | Vertex Adjacency and Degrees（頂點鄰接與度數） |
| 11.2 | Sexual Demographics in America（美國性別統計學） |
| 11.3 | Some Common Graphs（常見圖形） |
| 11.4 | Isomorphism（同構） |
| 11.5 | Bipartite Graphs & Matchings（二分圖與匹配） |
| 11.6 | The Stable Marriage Problem（穩定婚姻問題） |
| 11.7 | Coloring（著色） |
| 11.8 | Simple Walks（簡單漫步） |
| 11.9 | Connectivity（連通性） |
| 11.10 | Forests & Trees（森林與樹） |

**核心概念：**
- **簡單圖**：無向邊、無自環、無多重邊
- **度數（Degree）**、**握手引理（Handshaking Lemma）**：Σdeg(v) = 2|E|
- **完全圖 Kₙ**、**空圖**、**二分圖（Bipartite Graph）**
- **圖同構（Graph Isomorphism）**
- **二分圖匹配（Matching）**
- **圖著色**：色數（Chromatic Number）
- **穩定婚姻問題**：Gale-Shapley 演算法

**著名應用**：用圖論證明男性與女性平均伴侶數相差的調查數據不可能同時正確（握手引理）

---

### 第 12 章：Planar Graphs（平面圖）

| 小節 | 內容 |
|------|------|
| 12.1 | Drawing Graphs in the Plane（在平面上畫圖） |
| 12.2 | Definitions of Planar Graphs（平面圖定義） |
| 12.3 | Euler's Formula（尤拉公式） |
| 12.4 | Bounding the Number of Edges（邊數上界） |
| 12.5 | Returning to K₅ and K₃,₃（回到 K₅ 與 K₃,₃） |
| 12.6 | Coloring Planar Graphs（平面圖著色） |
| 12.7 | Classifying Polyhedra（多面體分類） |
| 12.8 | Another Characterization for Planar Graphs（另一種刻劃） |

**核心概念：**
- **平面圖（Planar Graph）**：可在平面上繪製而不交錯邊的圖
- **面（Face）**：連續區域與離散區域
- **K₅** 和 **K₃,₃** 是非平面圖
- **尤拉公式（Euler's Formula）**：v - e + f = 2（連通平面圖）
- **Kuratowski 定理**：圖非平面 ⇔ 包含 K₅ 或 K₃,₃ 作為 minor
- **四色定理（Four Color Theorem）**：每個平面圖可用四色著色

**應用**：電路板佈局、Apple II 磁碟機設計（Wozniak）

---

## 四、Part III：Counting（計數）— 第 13–15 章

### Part III 導論（第 501 頁）

計數問題的例子：選擇一打甜甜圈（5 種口味）的方法數 = 16-bit 數字中恰有 4 個 1 的個數 = 1820。計數在電腦科學中至關重要——確定演算法的時間與儲存需求、密碼安全強度、機率論的基礎。

---

### 第 13 章：Sums and Asymptotics（求和與漸近）

| 小節 | 內容 |
|------|------|
| 13.1 | The Value of an Annuity（年金的價值） |
| 13.2 | Sums of Powers（冪次和） |
| 13.3 | Approximating Sums（近似求和） |
| 13.4 | Hanging Out Over the Edge（超出邊緣） |
| 13.5 | Products（乘積） |
| 13.6 | Double Trouble（雙重麻煩） |
| 13.7 | Asymptotic Notation（漸近記號） |

**核心概念：**
- **封閉形式（Closed Form）**：Σi = n(n+1)/2，Σxⁱ = (1-xⁿ⁺¹)/(1-x)
- **擾動法（Perturbation Method）**：S - xS = 1 - xⁿ⁺¹
- **無窮等比級數**：Σxⁱ = 1/(1-x) 當 |x|<1
- **年金估值**：V = m(1+p)/p(1 - 1/(1+p)ⁿ)
- **漸近記號**：**大 O（Big O）**、**大 Ω（Big Ω）**、**大 Θ（Big Θ）**、**~**
- **Stirling 公式**：n! ∼ √(2πn)(n/e)ⁿ

---

### 第 14 章：Cardinality Rules（基數規則）

| 小節 | 內容 |
|------|------|
| 14.1 | Counting One Thing by Counting Another（數一樣東西等於數另一樣） |
| 14.2 | Counting Sequences（計數序列） |
| 14.3 | The Generalized Product Rule（廣義乘積法則） |
| 14.4 | The Division Rule（除法法則） |
| 14.5 | Counting Subsets（計數子集） |
| 14.6 | Sequences with Repetitions（可重複序列） |
| 14.7 | Counting Practice: Poker Hands（實戰：撲克牌手） |
| 14.8 | The Pigeonhole Principle（鴿籠原理） |
| 14.9 | Inclusion-Exclusion（排容原理） |
| 14.10 | Combinatorial Proofs（組合證明） |

**核心概念：**
- **對射法則（Bijection Rule）**：|A| = |B| 若存在對射
- **乘積法則（Product Rule）**：|P₁×...×Pₙ| = |P₁|·...·|Pₙ|
- **求和法則（Sum Rule）**：不交聯集的基數
- **廣義乘積法則**：n 個選擇，然後 n-1 個，依此類推
- **除法法則**：計數對稱物件
- **排容原理（Inclusion-Exclusion）**：重疊集合的計數
- **鴿籠原理（Pigeonhole Principle）**：n 個物品放入 m 個盒子，n > m ⇒ 某盒有 ≥ 2 個
- **n 選 k**：C(n,k) = n!/(k!(n-k)!)
- 應用：甜甜圈選擇 ↔ 位元字串的對射

---

### 第 15 章：Generating Functions（生成函數）

| 小節 | 內容 |
|------|------|
| 15.1 | Infinite Series（無窮級數） |
| 15.2 | Counting with Generating Functions（用生成函數計數） |
| 15.3 | Partial Fractions（部分分式） |
| 15.4 | Solving Linear Recurrences（解線性遞迴） |
| 15.5 | Formal Power Series（形式冪級數） |

**核心概念：**
- **生成函數（Generating Function）**：F(x) = Σ fₙxⁿ
- **幾何級數**：G(x) = 1/(1-x)
- **乘積法則（卷積）**：xⁿ 在 A(x)B(x) 中的係數 = Σ aₖbₙ₋ₖ
- **卷積規則**：聯集的生成函數 = 各生成函數的乘積
- **部分分式分解**提取係數
- 用生成函數解遞迴關係
- **形式冪級數（Formal Power Series）**——不收斂亦可

---

## 五、Part IV：Probability（機率）— 第 16–20 章

### Part IV 導論（第 665 頁）

機率是科學中最重要的學科之一，也是最容易被誤解的學科之一。機率在電腦科學中尤其重要——出現在演算法設計、賽局理論、資訊理論、訊號處理、密碼學、數位版權管理等幾乎所有領域。由於「常識直覺」在處理隨機事件時顯然不可靠，本章旨在提供系統化的工具。

---

### 第 16 章：Events and Probability Spaces（事件與機率空間）

| 小節 | 內容 |
|------|------|
| 16.1 | Let's Make a Deal（蒙提霍爾問題） |
| 16.2 | The Four Step Method（四步法） |
| 16.3 | Strange Dice（奇怪的骰子） |
| 16.4 | The Birthday Principle（生日原理） |
| 16.5 | Set Theory and Probability（集合論與機率） |

**核心概念：**
- **蒙提霍爾問題（Monty Hall Problem）**：更換選擇的獲勝機率為 2/3
- **四步法**：(1) 找出樣本空間 (2) 定義事件 (3) 分配機率 (4) 計算
- **樹狀圖（Tree Diagrams）** 分析機率
- **樣本空間（Sample Space）**、**事件（Event）**、**機率函數（Probability Function）**
- **獨立性（Independence）**：Pr[A∩B] = Pr[A]·Pr[B]
- **非遞移骰子（Non-transitive Dice）**

---

### 第 17 章：Conditional Probability（條件機率）

| 小節 | 內容 |
|------|------|
| 17.1 | Monty Hall Confusion（蒙提霍爾的困惑） |
| 17.2 | Definition and Notation（定義與記號） |
| 17.3 | The Four-Step Method for Conditional Probability（條件機率的四步法） |
| 17.4 | Why Tree Diagrams Work（樹狀圖為什麼有效） |
| 17.5 | The Law of Total Probability（全機率定律） |
| 17.6 | Simpson's Paradox（辛普森悖論） |
| 17.7 | Independence（獨立性） |
| 17.8 | Mutual Independence（相互獨立） |

**核心概念：**
- **條件機率**：Pr[X|Y] = Pr[X∩Y] / Pr[Y]
- **貝氏定理（Bayes' Theorem）**：Pr[A|B] = Pr[B|A]·Pr[A] / Pr[B]
- **全機率定律（Law of Total Probability）**
- 常見錯誤：對錯誤事件做條件化
- **辛普森悖論（Simpson's Paradox）**
- 應用：Monty Hall、O.J. Simpson 案（家暴→謀殺機率）、醫療檢測

---

### 第 18 章：Random Variables（隨機變數）

| 小節 | 內容 |
|------|------|
| 18.1 | Random Variable Examples（隨機變數範例） |
| 18.2 | Independence（獨立性） |
| 18.3 | Distribution Functions（分布函數） |
| 18.4 | Great Expectations（期望值） |
| 18.5 | Linearity of Expectation（期望值的線性性質） |

**核心概念：**
- **隨機變數（Random Variable）**：從樣本空間映射到實數的總函數
- **指示變數（Indicator Random Variable）**：Bernoulli 分布
- **機率密度函數（PDF）** 與 **累積分布函數（CDF）**
- **期望值（Expected Value）**：E[R] = Σ x·Pr[R=x]
- **期望值的線性性質（Linearity of Expectation）**：E[R+S] = E[R] + E[S]
- 應用：帽子檢查問題（Hat-check Problem）、中式開胃菜問題

---

### 第 19 章：Deviation from the Mean（偏離平均值）

| 小節 | 內容 |
|------|------|
| 19.1 | Markov's Theorem（馬可夫定理） |
| 19.2 | Chebyshev's Theorem（柴比雪夫定理） |
| 19.3 | Properties of Variance（變異數的性質） |
| 19.4 | Estimation by Random Sampling（隨機抽樣估計） |
| 19.5 | Confidence versus Probability（信賴區間 vs 機率） |
| 19.6 | Sums of Random Variables（隨機變數的和） |
| 19.7 | Really Great Expectations（真正的大期望） |

**核心概念：**
- **馬可夫定理（Markov's Theorem）**：對非負隨機變數 R，Pr[R ≥ x] ≤ E[R]/x
- **變異數（Variance）**：Var[R] = E[(R-E[R])²]
- **柴比雪夫定理（Chebyshev's Theorem）**：Pr[|R-E[R]| ≥ x] ≤ Var[R]/x²
- **大數法則（Law of Large Numbers）**：樣本均值收斂到期望值
- 應用：IQ 分布、賭博、品質管制、保險準備金

---

### 第 20 章：Random Walks（隨機漫步）

| 小節 | 內容 |
|------|------|
| 20.1 | Gambler's Ruin（賭徒破產） |
| 20.2 | Random Walks on Graphs（圖上的隨機漫步） |

**核心概念：**
- **賭徒破產問題（Gambler's Ruin）**：達到目標 T 而非 0 的機率
  - 公平賭局 (p=1/2)：wₙ = n/T
  - 不公平賭局 (p≠1/2)：wₙ = (rⁿ-1)/(rᵀ-1), r = q/p
- **遞迴方法**：wₙ = p·wₙ₊₁ + q·wₙ₋₁
- **Pascal 籌碼方法**
- **PageRank**：在網頁圖上的隨機漫步
- 反直覺結果：即使是非常小的賭場優勢（如 1%），無論起始資金多少，破產幾乎是必然

---

## 六、Part V：Recurrences（遞迴關係式）— 第 21 章

### Part V 導論（第 865 頁）

遞迴關係式以序列描述數字：早期項明確指定，後續項表示為前驅項的函數。遞迴是用於分析遞迴演算法效能的強大工具，也在結構列舉和隨機過程分析中有應用。核心目標是「求解」遞迴——即找到第 n 項的封閉形式表達式。

---

### 第 21 章：Recurrences（遞迴）

| 小節 | 內容 |
|------|------|
| 21.1 | The Towers of Hanoi（河內塔） |
| 21.2 | Merge Sort（合併排序） |
| 21.3 | Linear Recurrences（線性遞迴） |
| 21.4 | Divide-and-Conquer Recurrences（分治法遞迴） |
| 21.5 | A Feel for Recurrences（遞迴的直覺） |

**核心概念：**
- **河內塔（Towers of Hanoi）**：Tₙ = 2Tₙ₋₁ + 1，解為 Tₙ = 2ⁿ - 1
- **猜測驗證法（Guess-and-Verify）**：猜封閉形式，用歸納法證明
- **展開代入法（Plug-and-Chug）**：展開遞迴直到出現規律
- **合併排序（Merge Sort）**：Tₙ = 2Tₙ/₂ + (n-1), T₁ = 0，解 ∼ n log n
- **線性遞迴**：齊次解 + 特解
- **分治法遞迴**（**Master Theorem** 模式）
- 應用：演算法分析、排序

---

## 七、本書的教學方法論特色

### 1. 直覺先於形式
每一章都以具體、直覺化的例子開場（如糖果棒說明歸納法、遊戲節目說明機率），再引入形式化定義。

### 2. 四步法（Four-Step Method）
機率部分的統一方法論：(1) 樣本空間 (2) 事件定義 (3) 機率分配 (4) 計算，提供系統化的解題框架。

### 3. 遞迴模板（Template-Based Proofs）
良序歸納法、歸納法、強歸納法都提供明確的證明模板，降低入門門檻。

### 4. 真實世界應用貫穿全書
- 密碼學：RSA、圖靈密碼
- 網路：PageRank、通訊網路拓樸
- 演算法：Merge Sort、河內塔
- 排程：圖著色、DAG 拓樸排序
- 社會科學：性別統計學、穩定婚姻問題

### 5. 練習題與問題集
每章末有大量練習題（Problems），包括標示難度等級的問題和「Class Problems」（課堂問題）。書末附有參考書目（Bibliography）、符號表（Glossary of Symbols）與索引（Index）。

---

## 八、全書內容統計

| 部分 | 章節範圍 | 主題 | 頁數範圍 |
|------|---------|------|---------|
| Part I: Proofs | Ch1–7 | 邏輯、良序、歸納法、遞迴資料類型、無限集合 | 1–240 |
| Part II: Structures | Ch8–12 | 數論、有向圖、通訊網路、簡單圖、平面圖 | 241–500 |
| Part III: Counting | Ch13–15 | 求和與漸近、組合計數、生成函數 | 501–664 |
| Part IV: Probability | Ch16–20 | 機率空間、條件機率、隨機變數、偏差、隨機漫步 | 665–864 |
| Part V: Recurrences | Ch21 | 遞迴關係式 | 865–902 |
| 附錄 | — | 參考書目、符號表、索引 | 895–920 |

---

## 九、關鍵貢獻與重要性

1. **電腦科學的數學基石**：本書是世界上最廣泛使用的離散數學教材之一，奠定了電腦科學教育的數學基礎。

2. **橋接理論與實務**：有別於傳統純數學教材，本書的每個概念都連結到具體的電腦科學應用。

3. **機率論的獨特教學法**：四步法和樹狀圖方法使原本直覺上困難的機率問題變得系統化。

4. **證明技巧的完整訓練**：從命題邏輯到無限集合的對角線論證法，提供完整的數學證明訓練。

5. **當代應用涵蓋範圍廣**：從 RSA 密碼學（1977）到 PageRank（1998），收錄了改變世界的重要電腦科學貢獻。

---

## 十、結論

**MIT 6.042J Mathematics for Computer Science** 是一部 920 頁的經典離散數學教材，由 Eric Lehman、F. Thomson Leighton 與 Albert R. Meyer 三位 MIT 教授撰寫。全書以「證明 → 結構 → 計數 → 機率 → 遞迴」五大模組構成完整的離散數學體系，並將每個數學概念與電腦科學的真實應用緊密結合。

本書不僅適合 MIT 的正式課程使用，也因為採用 Creative Commons 授權而廣泛被全球自學者與教育機構採用。其最大的特色在於：
- 將抽象數學概念**落地到具體應用**
- 提供**系統化的解題模板**
- 在嚴謹性與可讀性之間取得**絕佳平衡**

對於任何希望在電腦科學領域建立堅實數學基礎的學習者而言，這是一本不可或缺的經典教材。

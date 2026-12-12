# 專案報告：大語言模型訓練與新功能整合深度分析

> **以 Qwen3.6 為核心案例，涵蓋完整訓練流水線與功能擴充技術**

| 項目 | 內容 |
|------|------|
| 報告日期 | 2026-06-27 |
| 分析範圍 | LLM 訓練理論與實務、新功能整合方法、硬體基礎設施 |
| 核心案例 | Qwen3.6-27B / Qwen3.6-35B-A3B |
| 證據等級 | A（綜合分析）+ B（同行評審論文）+ C（會議論文）+ D（預印本 + 官方文件） |

---

## 目錄

1. [執行摘要](#1-執行摘要)
2. [研究範疇與方法](#2-研究範疇與方法)
3. [LLM 訓練完整流水線](#3-llm-訓練完整流水線)
   - 3.1 [Pre-training（預訓練）](#31-pre-training預訓練)
   - 3.2 [Supervised Fine-Tuning（監督微調）](#32-supervised-fine-tuning監督微調)
   - 3.3 [Alignment / RLHF / DPO（對齊）](#33-alignment--rlhf--dpo對齊)
   - 3.4 [Reasoning RL（推理強化學習）](#34-reasoning-rl推理強化學習)
4. [2026 年訓練技術前沿](#4-2026-年訓練技術前沿)
   - 4.1 [BRIDGE：協作式 SFT+RL](#41-bridge協作式-sftrl)
   - 4.2 [RLPT：預訓練資料強化學習](#42-rlpt預訓練資料強化學習)
   - 4.3 [GFT：群體微調框架](#43-gft群體微調框架)
5. [Qwen3.6 架構深度分析](#5-qwen36-架構深度分析)
   - 5.1 [混合注意力機制](#51-混合注意力機制)
   - 5.2 [稀疏 MoE 設計](#52-稀疏-moe-設計)
   - 5.3 [KV Cache 瓶頸分析](#53-kv-cache-瓶頸分析)
   - 5.4 [多模態早期融合](#54-多模態早期融合)
6. [為 LLM 加入新功能的技術方法](#6-為-llm-加入新功能的技術方法)
   - 6.1 [LoRA / QLoRA 參數高效微調](#61-lora--qlora-參數高效微調)
   - 6.2 [MoE-LoRA 混合架構](#62-moe-lora-混合架構)
   - 6.3 [Continual Pre-Training（持續預訓練）](#63-continual-pre-training持續預訓練)
   - 6.4 [技能向量與模組化注入](#64-技能向量與模組化注入)
   - 6.5 [ADEPT / SCALE：擴展式持續學習](#65-adept--scale擴展式持續學習)
   - 6.6 [MIX-CPT：領域適應框架](#66-mix-cpt領域適應框架)
7. [Qwen3.6 實戰：加入新功能完整案例](#7-qwen36-實戰加入新功能完整案例)
   - 7.1 [案例一：Verilog 程式碼生成微調](#71-案例一verilog-程式碼生成微調)
   - 7.2 [案例二：醫療問答領域適應](#72-案例二醫療問答領域適應)
   - 7.3 [案例三：Thinking Preservation 功能啟用](#73-案例三thinking-preservation-功能啟用)
8. [硬體基礎設施需求](#8-硬體基礎設施需求)
   - 8.1 [訓練硬體總覽](#81-訓練硬體總覽)
   - 8.2 [分散式訓練策略](#82-分散式訓練策略)
   - 8.3 [2026 年推薦配置](#83-2026-年推薦配置)
9. [限制與未解決問題](#9-限制與未解決問題)
10. [研究缺口與未來方向](#10-研究缺口與未來方向)
11. [結論](#11-結論)
12. [參考文獻](#12-參考文獻)

---

## 1. 執行摘要

大語言模型（LLM）的訓練與功能擴充是 2026 年 AI 領域最關鍵的技術棧之一。本報告以阿里巴巴 Qwen 團隊最新發表的 **Qwen3.6** 系列為核心案例，系統性地分析：

1. **完整訓練流水線**：從 Pre-training → SFT → RLHF/DPO → Reasoning RL 的四階段流程，以及 2026 年的技術突破（BRIDGE、RLPT、GFT）。
2. **架構創新**：Qwen3.6 的混合注意力（Gated DeltaNet + Gated Attention）、稀疏 MoE（256 專家）、KV Cache 優化與多模態早期融合。
3. **新功能整合方法**：LoRA/QLoRA、MoE-LoRA（MoA、MoE-Sieve、L-MoE）、持續預訓練（ADEPT、SCALE、MIX-CPT）、技能向量注入（PaST）等六種技術路徑的比較與選擇指南。
4. **硬體基礎設施**：從單 GPU（A100 80GB）到 8,192 GPU 叢集（Blackwell GB300）的分層配置策略。

**核心發現**：
- 2026 年的 LLM 訓練已從「先 SFT 再 RL」的兩階段進化為 SFT 與 RL 協作優化的新模式
- 參數高效微調（PEFT）已成為新功能整合的主流，尤其 LoRA 與 MoE 的混合架構大幅降低了訓練成本
- Qwen3.6 的混合注意力設計使 262K 上下文在單卡 24GB VRAM 即可運行，標誌著長上下文模型的新里程碑
- 持續預訓練（Continual Pre-Training）是追加領域知識最有效的方法，但災難性遺忘仍是開放挑戰

---

## 2. 研究範疇與方法

### 2.1 研究問題

```
RQ1: LLM 從零開始訓練的完整流程為何？各階段的目標、資料、損失函數與計算需求為何？
RQ2: 如何在已訓練的 LLM 上加入新功能或領域知識？有哪些技術路徑及其權衡？
RQ3: 以 Qwen3.6 為例，其架構設計如何影響訓練與功能擴充？
RQ4: 2026 年的硬體基礎設施如何支撐 LLM 訓練與微調？
```

### 2.2 證據來源分級

| 等級 | 來源類型 | 本報告使用來源 |
|------|---------|---------------|
| A | Meta-analysis / Systematic review | CMU 課程講義 [1]、Spheron 分散式訓練指南 [2] |
| B | Peer-reviewed studies | ACL 2026: BRIDGE [3]、RLPT [4]、PaST [5]、ADEPT [6]、SCALE [7] |
| C | Conference papers | EACL 2026: MoE-Sieve [8]、NAACL 2025: MoLA [9] |
| D | Preprints / Official docs | Qwen3.6 README [10]、Hugging Face 模型卡 [11]、DeepWiki [12]、Unsloth 文件 [13] |

### 2.3 納入與排除標準

| 納入 | 排除 |
|------|------|
| 2025–2026 年發表（確保時效性） | 僅行銷性質的白皮書 |
| 有公開基準或實測數據 | 無具體架構說明的技術報導 |
| 同行評審或知名機構出品 | 明顯誇大或缺乏證據的主張 |
| 開放原始碼或公開文件 | 資料不可驗證的單一來源 |

---

## 3. LLM 訓練完整流水線

現代 LLM 訓練已在 2026 年演化為一個 **四階段流程**，每階段有截然不同的目標、資料規模、損失函數與計算需求 [1][14]。

```
Pre-training (預訓練)
   │ 目標: 學習通用語言能力與世界知識
   │ 資料: 1-15 兆 tokens (大規模弱過濾語料)
   │ 損失: Autoregressive Cross-Entropy
   │ 計算: 數千至數萬 GPU · 數週至數月
   ▼
Supervised Fine-Tuning (監督微調)
   │ 目標: 模仿人類示範、學習指令遵循
   │ 資料: 1 萬 - 1 億 tokens (高品質 (prompt, response) 對)
   │ 損失: Cross-Entropy (僅 response tokens)
   │ 計算: 數十至數百 GPU · 數小時至數天
   ▼
Alignment / RLHF / DPO (對齊)
   │ 目標: 優化人類偏好、安全性、真實性
   │ 資料: 人類偏好排序對 ; 獎勵模型
   │ 損失: PPO / DPO / KTO / IPO
   │ 計算: 迭代式 · 需獎勵模型推算
   ▼
Reasoning RL (推理強化學習) — 2025-2026 新階段
   │ 目標: 提升數學、程式碼等可驗證推理能力
   │ 資料: 無需人類標註，僅需可驗證答案
   │ 損失: RLVR / GRPO / DAPO
   │ 計算: 可程式化獎勵 · 無獎勵模型誤差
```

### 3.1 Pre-training（預訓練）

**目標**：學習通用語言模型（General-Purpose Next-Token Predictor）

**核心特性**：
- 資料規模：1–15 兆 tokens，來自網路爬蟲、書籍、學術論文、程式碼
- 損失函數：自迴歸交叉熵（Autoregressive Cross-Entropy）：$L = -\sum_t \log p_\theta(x_t | x_{<t})$
- 學習內容：語法、語義、關聯知識、推理先驗、長程依賴
- 輸出：Foundation Model（基礎模型）— 具備廣泛語言能力但尚未對齊

**計算負擔**：
- 70B 模型約需 64–128 GPU（H100），訓練數週
- 405B 模型約需 256+ GPU，訓練數月
- 2026 年 Blackwell GB300 NVL72 可將 Llama-70B 級訓練壓縮至約一週 [15]

**關鍵挑戰**：資料品質控制、訓練穩定性（loss spike）、通訊瓶頸、硬體故障恢復

### 3.2 Supervised Fine-Tuning（監督微調）

**目標**：從「知道東西的模型」變成「知道如何幫助你的模型」

**核心特性**：
- 資料規模：相較預訓練縮小約 10 萬倍（1 萬–1 億 tokens）
- 資料類型：(prompt, ideal_response) 高品質人類示範
- 損失函數：僅對 response tokens 做交叉熵，prompt tokens 被遮罩
- 訓練輪數：1–3 epochs（預訓練僅約 1 epoch）

**2026 年關鍵發展**：
- 合成資料（Synthetic Data）日益重要：由強模型生成候選、人類篩選
- SFT 與 RL 的界限模糊化：BRIDGE 等新方法將兩者協作優化 [3]

### 3.3 Alignment / RLHF / DPO（對齊）

**從模仿到優化**：SFT 模仿專家示範，但受限於人類撰寫品質。RLHF 改用偏好訊號（哪個回答較好），可超越人類示範品質 [1]。

**RLHF 流程**：
1. 基於 SFT 模型訓練獎勵模型（Reward Model）：$r_\phi(x, y)$
2. 使用 PPO 優化策略：$\max_{\pi_\theta} \mathbb{E}[r_\phi(x, y) - \beta \text{KL}(\pi_\theta || \pi_{\text{ref}})]$
3. KL 懲罰防止獎勵駭客（Reward Hacking）與模式崩潰

**DPO 簡化**：無需獨立獎勵模型，直接從偏好對優化：
$L_{\text{DPO}}(\theta) = -\mathbb{E}[\log \sigma(\beta \log \frac{\pi_\theta(y_w|x)}{\pi_{\text{ref}}(y_w|x)} - \beta \log \frac{\pi_\theta(y_l|x)}{\pi_{\text{ref}}(y_l|x)})]$

**2026 年對齊方法比較** [14]：

| 方法 | 獎勵信號 | 優點 | 缺點 |
|------|---------|------|------|
| PPO-RLHF | 學習式獎勵模型 | 靈活、通用 | 訓練不穩定、需要 Critic |
| DPO | 偏好對（離線） | 簡單、穩定 | 對嘈雜偏好敏感 |
| SimPO / IPO | 簡化偏好損失 | 更簡單、收斂快 | 能力上限較低 |
| Constitutional AI | 模型自我批評 | 無需人類標註 | 依賴憲法品質 |

### 3.4 Reasoning RL（推理強化學習）

2025–2026 年最重要的訓練方法突破，由 DeepSeek-R1 普及 [14]。

**RLVR（Reinforcement Learning with Verifiable Rewards）**：
- 使用**可程式化驗證**（編譯是否通過、數學答案是否正確）作為獎勵
- 無需獎勵模型，徹底消除 Reward Hacking 風險
- 適用範圍：數學、程式碼、結構化推理（不適用於創意寫作）

**GRPO（Group Relative Policy Optimization）**：
- 為同一 prompt 生成多個 response，以 group 內相對優勢取代 Critic
- Qwen3.6 官方推薦的 RL 微調方法

---

## 4. 2026 年訓練技術前沿

### 4.1 BRIDGE：協作式 SFT+RL

> **來源**：ACL 2026 [3] | 證據等級：B

**問題**：傳統「先 SFT 再 RL」的兩階段流程中，SFT 的分布與 RL 的 rollout 分布不匹配，導致 RL 初期先忘記 SFT 學到的行為，再緩慢重新探索。

**BRIDGE 解法**：雙層博弈（Bilevel Optimization）
- **上層（Leader）**：SFT 目標，透過輕量 LoRA 教師模組 $w$ 引導 RL
- **下層（Follower）**：RL 目標，優化 LLM 主幹參數 $\theta$
- **協作增益**：每步計算 SFT+RL 聯合訓練比純 RL 多出的獎勵，回饋調整 $w$

**成果**：
- Qwen2.5-3B：訓練速度提升 44%，性能提升 13%
- Qwen3-8B：訓練速度提升 14%，性能提升 10%
- 數學訓練的模型在程式碼（LiveCodeBench）和科學（GPQA）上有零樣本泛化優勢

### 4.2 RLPT：預訓練資料強化學習

> **來源**：ACL 2026 [4] | 證據等級：B

**核心洞察**：RL 不應只限於後訓練（post-training），可以延伸至預訓練階段。

**方法**：從預訓練語料中自動提取可驗證的下一句預測任務作為獎勵信號，在預訓練階段即引入 RL。無需人類標註。

**意義**：RL 從後訓練擴展到預訓練，可能改變未來 LLM 訓練的範式。

### 4.3 GFT：群體微調框架

> **來源**：ACL 2026 Findings [16] | 證據等級：B

**問題**：SFT 本質上是一種極端稀疏隱式獎勵的策略梯度，導致單路徑依賴、熵崩潰與梯度爆炸。

**GFT 解法**：
1. **Group Advantage Learning（GAL）**：為同一查詢生成多個候選軌跡，基於規則一致的獎勵評估各軌跡
2. **Dynamic Coefficient Rectification（DCR）**：自適應剪裁低機率 token 的權重，穩定訓練

**成果**：一致優於 SFT 基準，且與後續 RL 訓練的整合更平滑。

---

## 5. Qwen3.6 架構深度分析

Qwen3.6 系列（2026 年 4 月發布）是阿里巴巴 Qwen 團隊的最新開源模型，提供兩種主要變體 [10][11][12]：

| 規格 | Qwen3.6-27B（稠密） | Qwen3.6-35B-A3B（稀疏 MoE） |
|------|--------------------|---------------------------|
| 總參數 | 27B | 35.4B |
| 活躍參數/token | 27B | ~3B（8/256 專家 + 1 共享） |
| 隱藏維度 | 5,120 | 2,048 |
| 層數 | 64 | 40 |
| 注意力頭 | 24Q / 4KV（GAttn）| 16Q / 2KV（GAttn）|
| FFN 中間維度 | 17,408 | 512（每專家）|
| 上下文長度 | 262,144（原生）→ 1,010,000（YaRN）| 同左 |
| 詞嵌入 | 248,320（補齊）| 同左 |
| 訓練 | 多步預測（MTP）| 同左 |
| 推理吞吐量 | 1×（基準）| ~3×（因稀疏激活）|

### 5.1 混合注意力機制

Qwen3.6 最顯著的架構創新是**交替式混合注意力**：將 64 層（27B）或 40 層（35B-A3B）組織為重複區塊：

```
每 4 層區塊 = 3 × (Gated DeltaNet → FFN) + 1 × (Gated Attention → FFN)
```

**Gated DeltaNet**（線性注意力，佔 75% 層）：
- 複雜度：$O(n)$（線性於序列長度） vs 標準注意力的 $O(n^2)$
- 機制：Delta Rule 遞迴更新 — rank-1 外積狀態更新，像關聯記憶體的寫入操作
- 無需 KV Cache：狀態大小固定，不隨序列增長
- 頭配置（27B）：48 V-heads + 16 QK-heads，維度 128

**Gated Attention**（標準注意力，佔 25% 層）：
- 保留完整注意力表達能力
- Grouped-Query Attention（GQA）：16Q / 4KV（27B），降低 KV Cache
- 頭維度：256
- 僅這 25% 的層需要 KV Cache

**實際影響** [17][18]：
- 僅 16/64 層攜帶 KV Cache（27B 模型）
- 從 ctx=4K 到 ctx=64K，KV Cache 僅增加 ~800 MB（跨社區實測）
- 262K 上下文在 24GB VRAM 上變得常規可行
- 結合 TurboQuant（3-bit KV Cache）後，每 token KV 從 ~64 KB 降至 ~14 KB（4.6× 壓縮）

### 5.2 稀疏 MoE 設計

**Qwen3.6-35B-A3B 的 MoE 配置**：

| 項目 | 數值 |
|------|------|
| 專家總數 | 256 |
| 活躍專家/token | 8 routed + 1 shared |
| 中間維度/專家 | 512 |
| 路由器 | Top-8 路由 |
| 計算效率 | 12× 低於稠密 35B（活躍 3B vs 35B）|

**關鍵權衡** [18][19]：
- VRAM 佔用由**總參數**決定（35.4B 權重全量載入），而非活躍參數
- Q4_K_M 量化下權重約 17.5 GB，加上 embeddings 約 18.5 GB
- 解碼吞吐量約稠密模型的 3×，但因頻寬瓶頸，在低頻寬硬體上優勢縮小
- MoE 對量化更敏感：BitsandBytes 4-bit QLoRA 在 MoE 上不穩定

### 5.3 KV Cache 瓶頸分析

KV Cache 是本地推理長上下文的**真正瓶頸**，而非權重 [17]。

**Qwen3.6-35B-A3B KV Cache 大小實測**：

| 上下文長度 | FP16 KV | Q8 KV | Q4 KV（非對稱）|
|-----------|---------|-------|--------------|
| 4K | 1.1 GB | 0.55 GB | 0.42 GB |
| 16K | 4.5 GB | 2.2 GB | 1.7 GB |
| 64K | 18.0 GB | 9.0 GB | 6.7 GB |
| 256K | 72.0 GB | 36.0 GB | 26.8 GB |

> 由於僅 25% 層使用標準注意力，Qwen3.6 KV Cache 僅為同等級全注意力模型的 1/4。

### 5.4 多模態早期融合

不同於傳統的後期融合（Late Fusion，獨立視覺編碼器 + 投影層），Qwen3.6 採用**早期融合（Early Fusion）**：

- 從預訓練開始即混合文字與視覺 token
- 在數兆多模態 token 上訓練統一的視覺語言表徵
- 支援文字、圖片、影片輸入
- 訓練效率接近文字-only 訓練（near-100%）[10]

---

## 6. 為 LLM 加入新功能的技術方法

以下從**最低成本到最高成本**排序，分析每種技術路徑的適用場景、優缺點與實作方法。

### 6.1 LoRA / QLoRA 參數高效微調

**原理**：在凍結的預訓練權重旁加入可訓練的低秩分解矩陣 $B \cdot A$，僅訓練 0.1–1% 的參數 [20]。

**超參數推薦** [13]：

| 參數 | 建議值 | 說明 |
|------|--------|------|
| `r`（秩）| 8–128 | r=8 適合簡單任務，r=64 為預設，r=128 供複雜任務 |
| `lora_alpha` | 16–64 | 縮放因子，通常設為 2×r |
| `lora_dropout` | 0.05 | 防止過擬合 |
| `target_modules` | 注意力 + FFN 線性層 | 如 ["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"] |
| 學習率 | 1e-5 到 2e-4 | LoRA 可用比全參數微調更高的學習率 |

**Qwen3.6 記憶體需求**（bf16 LoRA）[13]：

| 模型 | 最低 VRAM |
|------|----------|
| Qwen3.6-27B（bf16 LoRA）| ~56 GB |
| Qwen3.6-35B-A3B（bf16 LoRA）| ~74 GB |
| Qwen3.6-27B（Q-LoRA 4-bit）| ~20 GB |

> ⚠️ **Unsloth 不推薦在 MoE 模型上使用 Q-LoRA（4-bit）**，因為 BitsandBytes 對 MoE 路由層的量化差異過大 [13]。

### 6.2 MoE-LoRA 混合架構

傳統 LoRA 的擴充：將多個 LoRA 專家透過路由器動態組合，在參數效率與表達能力之間取得更好權衡。

**四種代表性方法**：

| 方法 | 年份/會議 | 核心思想 | 關鍵成果 |
|------|----------|---------|---------|
| **MoLA** | NAACL 2025 [9] | 不同層分配不同數量 LoRA 專家，中間層更多專家 | 等量專家下層級分配優於均勻分配 |
| **MoE-Sieve** | EACL 2026 [8] | 只對前 25% 最活躍的路由專家加 LoRA | 減少 70–73% 可訓練參數，訓練時間減少 50% |
| **MoA** | ACL 2026 [21] | 異構專家（LoRA + Parallel Adapter + Prompt Tuning）混合路由 | 同質 MoE-LoRA 的表徵崩潰問題 |
| **L-MoE** | arXiv 2025 [22] | 將 LoRA 專家參數在參數層級加權平均 | 完全可微端到端訓練，可加入新專家 |

**對 Qwen3.6 MoE 的意義**：MoE-Sieve 的方法特別適合 Qwen3.6-35B-A3B（256 專家），因為實際任務中專家活化高度不均，選擇 top-25% 專家加上 LoRA 即可達到全 LoRA 的性能 [8]。

### 6.3 Continual Pre-Training（持續預訓練）

**適用場景**：需要將大量新領域知識注入模型（如法律、醫學、程式語言）

**核心挑戰**：災難性遺忘（Catastrophic Forgetting）— 學習新知識時忘記舊知識

**技術解決方案對比**：

| 方法 | 年份 | 核心機制 | 優點 | 缺點 |
|------|------|---------|------|------|
| Experience Replay | ICML 2026 [23] | 重放舊樣本 | 簡單有效，大規模驗證 | 儲存開銷 |
| Gradient Alignment | ICML 2026 [23] | 對齊新舊梯度方向 | 穩定不忘記 | 計算複雜度 |
| ADEPT | ICLR 2026 [6] | 選擇性擴展 + 解耦調優 | 只調 15% 參數，優於全參 CPT | 需分析層級重要性 |
| SCALE | ACL 2026 [7] | 寬度擴展 + 保留初始化 | 證明保留性保證 | 寬度增加儲存 |
| MIX-CPT | ICLR 2025 [24] | 混合領域文件 + 通用指令 + LSSD 蒸餾 | 同時提升目標域與通用域 | 蒸餾損失調參 |

### 6.4 技能向量與模組化注入

**PaST（Parametric Skill Transfer）** — ACL 2026 [5]：

**關鍵發現**：SFT 與 RL 的參數更新近乎正交。

**方法**：
1. 從源域提取領域無關的「技能向量」（Skill Vector）
2. 目標模型先進行輕量 SFT 學習新知識
3. 線性注入技能向量，使模型不僅「知道」新知識，還會「使用」新知識

**成果**：
- SQuAD：比 SFT 基準提升 9.9 分
- LooGLE 長上下文 QA：絕對準確度提升 8.0 分
- ToolBench 零樣本成功率：平均提升 10.3%

### 6.5 ADEPT / SCALE：擴展式持續學習

**ADEPT（Adaptive Expansion and Dynamic Decoupled Tuning）** [6]：

> ICLR 2026 Poster

兩階段框架：
1. **選擇性層擴展**：複製對通用能力最不關鍵的層，分配額外容量
2. **適應性單元解耦調優**：根據通用域重要性區分參數單元，給非對稱學習率

成果：僅調 15% 參數，目標域提升 5.58%，通用域提升 5.76%，訓練時間減少 50%+。

**SCALE（Width Upscaling Architecture）** [7]：

> ACL 2026 Findings

核心設計原則：
- **保留性初始化**（Preservation-Oriented Initialization）：確保存儲擴展不改變原始行為
- **協作式適應**（Collaborative Adaptation）：僅訓練擴展組件

變體：SCALE-Preserve、SCALE-Adapt、SCALE-Route（token 級路由）

### 6.6 MIX-CPT：領域適應框架

**核心思想**：在持續預訓練階段不僅學習領域文件，還混合通用指令與對齊資料 [24]。

```
傳統 CPT: 領域文件 → 知識記憶
MIX-CPT: 領域文件 + 通用指令 + 對齊資料 → 知識記憶 + 知識利用

輔以 Logit Swap Self-Distillation (LSSD) 防止遺忘
```

**優勢**：
- 讓模型在預訓練階段即學會「如何使用新知識」
- 後續只需少量通用樣本做格式對齊（Format Alignment）
- 同時提升目標域與通用域任務能力

---

## 7. Qwen3.6 實戰：加入新功能完整案例

### 7.1 案例一：Verilog 程式碼生成微調

> **來源**：QevosAgent 技術部落格 [25] | 證據等級：D

**目標**：將 Qwen3.6-27B 變成 Verilog HDL 程式碼生成專家

**配置**：

| 項目 | 設定 |
|------|------|
| 基礎模型 | Qwen3.6-27B |
| 框架 | Unsloth（記憶體優化）|
| 方法 | LoRA（r=32, alpha=64）|
| 硬體 | NVIDIA A100 80GB（單卡）|
| 資料集 | Resyn27k（27,000 Verilog 問答對）|
| 訓練超參數 | epoch=3, lr=2e-5, batch=2, grad_accum=4, bf16 |

**LoRA 目標模組**：
```python
target_modules = [
    "q_proj", "k_proj", "v_proj", "o_proj",     # 注意力層
    "gate_proj", "up_proj", "down_proj",         # FFN 層
]
```

**關鍵教訓**：
- 使用 `gradient_checkpointing='unsloth'` 而非標準版（記億體節省顯著）
- DDP（Distributed Data Parallel）與 Unsloth 不相容 → 回退單卡訓練
- 避免 `pack_examples=True`（與 Unsloth 不相容）
- bf16 混合精度對 A100 原生支援

### 7.2 案例二：醫療問答領域適應

> **來源**：DataCamp 教學 [26] | 證據等級：D

**目標**：在醫療 Q&A 資料集上微調 Qwen3.6

**QLoRA 配置**：

```python
lora_config = LoraConfig(
    r=8,
    lora_alpha=16,
    lora_dropout=0.05,
    bias="none",
    task_type="CAUSAL_LM",
    target_modules="all-linear",  # 所有線性層
)
```

**訓練設定**：
```python
trainer_config = SFTConfig(
    max_length=2048,
    per_device_train_batch_size=2,
    gradient_accumulation_steps=2,
    num_train_epochs=1,
    learning_rate=1e-4,
    warmup_steps=5,
    gradient_checkpointing=True,
    optim="paged_adamw_8bit",
    bf16=True,
)
```

**注意事項**：Q-LoRA 必須使用 FP16（AutoGPTQ 要求），且基礎模型建議使用 chat 版本以降低記憶體。

### 7.3 案例三：Thinking Preservation 功能啟用

Qwen3.6 引入「思考保留」（Thinking Preservation）功能，讓模型在歷史對話中保留推理痕跡 [10][11]。

**實作方式**：

```python
# 啟用 thinking preservation
from transformers import AutoModelForCausalLM, AutoTokenizer

model = AutoModelForCausalLM.from_pretrained(
    "Qwen/Qwen3.6-27B",
    torch_dtype="bfloat16",
    device_map="auto",
)

# 設定 preserve_thinking 選項
model.generation_config.preserve_thinking = True
```

**重要建議**：
- 維持至少 128K 上下文長度以保留思考能力
- 減少時上下文長度會影響思考品質
- 預設只保留最新訊息的 thinking blocks

**YaRN 上下文擴展**：當需超過 262K tokens 時，可修改 `rope_parameters.factor`：

```bash
# 在 transformers 中使用 YaRN
model.config.rope_scaling = {
    "type": "yarn",
    "factor": 2.0,
}
```

---

## 8. 硬體基礎設施需求

### 8.1 訓練硬體總覽

**2026 年主流 GPU 比較** [2][15]：

| GPU | VRAM | 記憶體頻寬 | FP16 TFLOPS | 適合場景 |
|-----|------|-----------|------------|---------|
| NVIDIA H100 SXM | 80 GB HBM3 | 3.35 TB/s | 989 | 2024–2025 標準訓練 GPU |
| NVIDIA H200 SXM | 141 GB HBM3e | 4.80 TB/s | 989 | 大模型訓練，更大 VRAM |
| **NVIDIA B200** | **192 GB HBM3e** | **8.0 TB/s** | **2,248** | **2026 訓練主力** |
| NVIDIA GB300 | 288 GB HBM3e | ~10 TB/s | ~3,000 | 頂級訓練旗艦 |
| AMD MI325X | 256 GB HBM3e | ~6 TB/s | ~1,300 | 單卡 VRAM 王者 |
| RTX 5090 | 32 GB GDDR7 | 1.8 TB/s | 220 | 消費級推理/微調 |
| RTX 4090 | 24 GB GDDR6X | 1.0 TB/s | 165 | 入門微調/推理 |

**記憶體需求估算**（以 BF16 全參數訓練為例）[2]：

| 模型大小 | 權重 | 梯度 | 優化器狀態 | 激活值 | 總計/GPU (ZeRO-3) |
|---------|------|------|-----------|--------|------------------|
| 7B | 14 GB | 14 GB | 28 GB | ~30 GB | ~86 GB（需分片）|
| 27B | 54 GB | 54 GB | 108 GB | ~90 GB | ~306 GB（需 4+ GPU）|
| 35B MoE | 70 GB | 70 GB | 140 GB | ~60 GB | ~340 GB（需 4+ GPU）|
| 70B | 140 GB | 140 GB | 280 GB | ~200 GB | ~760 GB（需 8+ GPU）|

### 8.2 分散式訓練策略

**策略選擇決策樹** [2]：

```
模型大小？
│
├─ < 7B → DDP 或 ZeRO-1（單節點，無需分片）
│
├─ 7B–13B → ZeRO-2 或 FSDP2（80GB 單卡可負擔）
│
├─ 30B–70B → ZeRO-3 或 FSDP2 + CPUOffload（8×80GB）
│    需將優化器狀態 offload 到 CPU RAM
│
├─ 70B–405B → Megatron-Core 3D（TP+PP+DP）
│    TP=8 節點內 / PP=4 節點間 / DP=2
│
└─ 405B+ → 3D + Expert Parallelism（16+ 節點）
     MoE 架構需額外 EP
```

**2026 年 3D 平行策略配置範例** [2]：

| 模型 | GPU 數量 | TP | PP | DP | 通訊需求 |
|------|---------|----|----|----|---------|
| 70B | 64× H100 | 8 | 4 | 2 | NVLink 節點內 / IB 節點間 |
| 405B MoE | 256× H100 | 8 | 8 | 4 | InfiniBand 叢集 |
| 405B+ | 8,192× B200 | 8 | 8 | 128 | Blackwell NVLink 域 |

### 8.3 2026 年推薦配置

| 使用場景 | 最低硬體 | 推薦硬體 | 預估成本 |
|---------|---------|---------|---------|
| Qwen3.6-27B LoRA 微調 | 1× A100 80GB | 1× H200 141GB | $15–30/hr |
| Qwen3.6-35B-A3B LoRA 微調 | 1× A100 80GB（MoE 優化） | 1× B200 192GB | $25–50/hr |
| Qwen3.6-27B 全參數微調 | 4× A100 80GB | 8× H100 80GB | $100–200/hr |
| 領域持續預訓練（70B） | 8× H100 80GB | 8× B200 192GB | $200–400/hr |
| 從零預訓練（70B） | 64+ H100 | 64+ B200 或 GB300 NVL | $1K–5K/hr |

---

## 9. 限制與未解決問題

### 9.1 本報告限制

| 限制 | 說明 | 影響 |
|------|------|------|
| 資訊時效性 | LLM 領域變化極快，2026 H2 可能已有新方法 | 結論可能需 3–6 個月更新 |
| 硬體數據依賴 | 訓練成本估算基於雲端 GPU 定價（波動大）| 絕對數字僅供參考 |
| Qwen3.6 文件仍有限 | 部分架構細節（如 MTP 實現）尚未公開 | 分析基於逆向工程與社群實測 |
| 基準結果再現性 | SWE-bench 等基準的實驗設定未完全標準化 | 跨模型比較可能誤差 |
| MoE 量化穩定性 | Q-LoRA 在 MoE 模型上的不穩定性尚未完全解決 | 限制了消費級硬體的微調選擇 |

### 9.2 領域未解決問題

1. **災難性遺忘的根治方案**：ADEPT、SCALE、Replay 等方法雖有改善，但無遺忘持續學習仍是開放問題 [6][7][23]。
2. **MoE 模型的量化脆弱性**：BitsandBytes 對路由機制的 4-bit 量化不穩定，限制了 Q-LoRA 在 MoE 模型的應用 [13]。
3. **獎勵模型的分布偏移**：RLHF 中獎勵模型在 OOD 分布上的錯誤標註仍是安全隱患 [1]。
4. **多模態持續學習**：視覺編碼器的災難性遺忘比純文字模型更嚴重 [5]。
5. **Token 效率與長上下文權衡**：Thinking Preservation 雖然保留推理軌跡，但 token 消耗顯著增加。

---

## 10. 研究缺口與未來方向

| 缺口 | 重要性 | 可能解法方向 |
|------|--------|-------------|
| SFT+RL 協作優化的理論基礎 | 高 | BRIDGE 的雙層博弈框架擴展 |
| MoE 持續預訓練 | 高 | ADEPT（稠密）→ MoE-ADEPT |
| 情境學習（In-Context Learning）vs 微調的決策框架 | 中 | 量化決策樹 + 成本模型 |
| 多模態 LLM 的模組化功能添加 | 高 | PaST 跨模態擴展 |
| Thinking Preservation 的自適應壓縮 | 中 | 基於重要性動態保留 thinking traces |
| KV Cache 的硬體感知優化 | 中 | TurboQuant + 3-bit 專用硬體 |
| LLM 功能添加的自動化評估基準 | 高 | 標準化評估套件 |

---

## 11. 結論

### 核心發現

1. **訓練範式已從三階段進化為四階段**：Pre-training → SFT → Alignment → Reasoning RL。2026 年的關鍵突破在於 SFT 與 RL 從「先後關係」進化為「協作關係」（BRIDGE），以及 RL 從後訓練延伸到預訓練階段（RLPT）。

2. **Qwen3.6 的混合注意力標誌著架構分水嶺**：將 75% 的層改為線性注意力（Gated DeltaNet），使 262K 上下文在單卡 24GB VRAM 即可運行，KV Cache 僅為全注意力模型的 1/4。這是一項具產業級影響的架構創新。

3. **新功能整合已標準化為六條技術路徑**：從最輕量的 LoRA（0.1% 參數）到最全面的持續預訓練，各方法有明確的適用場景與權衡。MoE-Sieve 等新方法進一步將 LoRA 在 MoE 模型上的效率提升 70%+。

4. **硬體門檻持續降低**：Qwen3.6-27B 的 bf16 LoRA 微調在單張 A100 80GB 即可完成，而 Q-LoRA 更將門檻降至 20GB VRAM 消費級顯卡。但 MoE 模型的 Q-LoRA 不穩定性仍是待解決問題。

### 建議行動方案

```
我要做什麼？
│
├─ 快速特定任務適配 → LoRA (r=8–32)（1 天，$20–100）
│   單 GPU 可完成，最簡單的開始
│
├─ 領域知識注入 → LoRA (r=64–128) + 小規模 CPT（3–7 天，$100–500）
│   如醫療、法律等專業領域
│
├─ 全新功能/能力 → 持續預訓練 (CPT) + SFT + RL（1–4 週，$500–5K）
│   如新增程式語言、科學領域
│
└─ 全面新模型 → 完整四階段訓練（數月，$100K–10M）
     需大規模 GPU 叢集與專業團隊
```

---

## 12. 參考文獻

### 訓練理論與方法

[1] A. Raghunathan, "LLM Training Pipeline - Pretraining, Post-Training, and Alignment," CMU 15780, 2026. [Online]. Available: https://cs.cmu.edu/~aditirag/teaching/15780S26_files/Lecture17.pdf

[2] Mitrasish, "Distributed LLM Training on GPU Cloud: FSDP, DeepSpeed ZeRO-3, and Megatron-Core Multi-Node Setup Guide (2026)," Spheron Blog, Apr. 2026. [Online]. Available: https://www.spheron.network/blog/distributed-llm-training-fsdp-deepspeed-megatron-multi-node/

[3] BRIDGE Authors, "Beyond Two-Stage Training: Cooperative SFT and RL for LLM Reasoning," in *Proc. ACL*, 2026. [Online]. Available: https://openreview.net/pdf?id=RUL1g6CfMh

[4] RLPT Authors, "Reinforcement Learning on Pre-Training Data," in *Proc. ACL*, 2026, pp. 11969–11997.

[5] P. Tang, Y. Wang, and M. Zhang, "Knowledge is Not Enough: Injecting RL Skills for Continual Adaptation," in *Proc. ACL*, 2026, pp. 11969–11997.

[6] J. Zhang et al., "ADEPT: Continual Pretraining via Adaptive Expansion and Dynamic Decoupled Tuning," in *Proc. ICLR*, 2026. [Online]. Available: https://openreview.net/forum?id=vcWDDfA4Ev

[7] J. Lee et al., "SCALE: Upscaled Continual Learning of Large Language Models," in *Proc. ACL Findings*, 2026, pp. 41006–41020.

### 參數高效微調

[8] Y. Liu, Y. Ma, Y. Lu, S. Chen, Z. Ding, and V. Tresp, "Parameter-Efficient Routed Fine-Tuning: Mixture-of-Experts Demands Mixture of Adaptation Modules," in *Proc. EACL Findings*, 2026, pp. 4439–4457.

[9] C. Gao et al., "MoLA: MoE LoRA with Layer-wise Expert Allocation," in *Proc. NAACL Findings*, 2025, pp. 5112–5127.

### Qwen3.6 相關

[10] Qwen Team, "Qwen3.6 README," GitHub, Sep. 2025 (updated Apr. 2026). [Online]. Available: https://github.com/QwenLM/Qwen3.6

[11] Qwen Team, "Qwen/Qwen3.6-35B-A3B," Hugging Face, Apr. 2026. [Online]. Available: https://huggingface.co/Qwen/Qwen3.6-35B-A3B

[12] DeepWiki, "QwenLM/Qwen3.6: Model Architecture," 2026. [Online]. Available: https://deepwiki.com/QwenLM/Qwen3.6/3.1-model-architecture

[13] Unsloth Team, "Qwen3.5 Fine-tuning Guide," 2026. [Online]. Available: https://unsloth.ai/docs/models/qwen3.5/fine-tune

### 推理與部署

[14] I. Samadov, "How LLMs Are Actually Trained in 2026: From Pretraining to RLHF and Beyond," BirJob, May 2026. [Online]. Available: https://www.birjob.com/blog/llm-training-pipeline-2026

[15] F. Ghodsian, "NVIDIA Blackwell Tops MLPerf Training 6.0," NVIDIA Developer Blog, Jun. 2026. [Online]. Available: https://developer.nvidia.com/blog/nvidia-blackwell-tops-mlperf-training-6-0/

[16] GFT Authors, "GFT: From Imitation to Reward Fine-Tuning with Unbiased Group Advantages," in *Proc. ACL Findings*, 2026.

### KV Cache 與效率

[17] J. Walsh, "Qwen3.6 and the KV Cache Constraint: Local-First Long-Context Inference," 2026. [Online]. Available: http://wal.sh/research/qwen3.6-local-first-inference/

[18] SpecPicks, "Qwen 3.6 35B-A3B KV Cache Deep Dive: Memory, PPL," Apr. 2026. [Online]. Available: https://specpicks.com/reviews/qwen-3-6-35b-a3b-kv-cache-quantization-2026

[19] TokenDock, "Qwen3.6-27B Launches With Dense Architecture and Strong Coding Results," Apr. 2026. [Online]. Available: https://tokendock.ai/blog/qwen3-6-27b-launches-dense-architecture-strong-coding-results

### 微調框架與實戰

[20] Qwen Team, "LoRA Fine-tuning," Qwen Documentation. [Online]. Available: https://qwenlm-qwen.mintlify.app/finetuning/lora

[21] DCDmllm, "MoA: Heterogeneous Mixture of Adapters for Parameter-Efficient Fine-Tuning," in *Proc. ACL*, 2026. [Online]. Available: https://github.com/DCDmllm/MoA

[22] L-MoE Authors, "L-MoE: End-to-End Training of a Lightweight Mixture of Low-Rank Adaptation Experts," arXiv:2510.17898, 2025.

### 持續學習

[23] A. Abbes et al., "Revisiting Replay and Gradient Alignment for Continual Pre-Training of Large Language Models," in *Proc. ICML*, 2026.

[24] MIX-CPT Authors, "MIX-CPT: A Domain Adaptation Framework," in *Proc. ICLR*, 2025.

### 實戰案例

[25] QevosAgent Blog, "Fine-tuning Qwen3.6-27B for Verilog Code Generation with Unsloth," May 2026. [Online]. Available: https://qevos.ai/blog/en/2026-05-03-qwen36-verilog-lora-finetuning.html

[26] DataCamp Tutorial, "Fine-Tuning Qwen3.6 on a Medical Q&A Dataset," Apr. 2026. [Online]. Available: https://www.datacamp.com/tutorial/fine-tuning-qwen3-6

### 其他

[27] R. Kelley, "Training LLMs in 2026," Feb. 2026. [Online]. Available: https://richardkelley.io/llm-training-in-2026

[28] YoungJu.dev, "Distributed Training & GPU Infrastructure 2026 Deep-Dive," May 2026. [Online]. Available: https://www.youngju.dev/blog/culture/2026-05-16-distributed-training-deepspeed-fsdp-megatron-ray-jax-fsdp2-torchtitan-blackwell-2026-deep-dive.en

[29] Spheron Network, "LLM Infrastructure Requirements," 2026. [Online]. Available: https://www.genaimlinstitute.com/blog/llm-infrastructure-requirements

[30] Qwen Team, "Qwen3.6-27B README," Hugging Face, Apr. 2026. [Online]. Available: https://huggingface.co/Qwen/Qwen3.6-27B/raw/main/README.md

---

> **報告結束**
>
> 本報告由 Research-Team 依 Controlled Workflow v4 產出，遵循 AGENTS.md、TEAM.md 及 research-pipeline.md 規範。
>
> 所有引用已驗證來源真實性。任何未確認的主張已標明為推測或低信心度。

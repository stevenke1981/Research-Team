# 雙卡 / 多卡 LLM 部署實戰指南

> 2026 年最新：從雙 RTX 3090 到混合 GPU 配置，讓 70B+ 模型在消費級硬體上全速運行。

---

## 為什麼需要多卡？

### VRAM 天花板

| 配置 | 總 VRAM | 可跑模型 |
|------|---------|---------|
| 單卡 RTX 4090 | 24 GB | 32B Q4 / 70B Q3（品質妥協） |
| **雙 RTX 3090** | **48 GB** | **70B Q4 / 109B MoE Q4** 🏆 |
| 雙 RTX 5090 | 64 GB | 70B Q8 / 120B Q4 |
| 三卡混合 | 56 GB | 70B Q4 + 大 KV cache |
| 雙 RTX A6000 | 96 GB | 70B Q8 / 120B Q6 |

**多卡的核心目標不是讓 8B 跑更快，而是讓 70B 跑得動。**

---

## 雙 RTX 3090 — 最佳性價比方案

### 為什麼是 3090？

- **24 GB VRAM × 2 = 48 GB**，二手價格約 **$800–1,000/張**
- **NVLink 支援**（但 llama.cpp 用不到）
- 總成本 **$1,600–2,000**，仍遠低於 RTX 5090（$3,900）
- 可跑 Llama 70B Q4_K_M（~42 GB）還有 6 GB 給 KV cache

### 硬體需求

| 元件 | 需求 | 說明 |
|------|------|------|
| 主機板 | **2 個 x16 PCIe 插槽**（至少 x8+x8） | 許多 Z690/Z790 都支援 |
| **電源供應器** | **850W 最低，1000W 推薦** 🔴 | 每張 3090 最高 350W，瞬間功耗可能達 400W+ |
| 機殼 | 全塔式（Full Tower） | 3090 為三槽卡，需足夠空間 |
| CPU | 任何 6 核以上 | 推理不是 CPU 密集型 |
| 系統 RAM | **32 GB 最低，64 GB 推薦** | 大型 context 會用系統 RAM |
| PCIe 排線 | 可選，插槽太近時用 | 改善散熱 |

### 🚫 NVLink 不需要

```
Do NOT buy NVLink bridges for llama.cpp.
```

llama.cpp 使用 PCIe 進行 GPU 間通訊，**NVLink 未被利用**。
vLLM 的 tensor parallelism 用 NVLink 有幫助，但對 llama.cpp 無差。

---

## llama.cpp 多卡設定

### 基本參數

| 參數 | 功能 | 範例 |
|------|------|------|
| `-ngl 99`（或 `999`）| 全部層 offload 到 GPU | `-ngl 99` |
| `--tensor-split` | 各 GPU 分配比例 | `1,1`（各 50%）、`24,24`（各 24 GB）|
| `--split-mode` | 分割模式 | `layer`（管線型）、`tensor`（張量型，實驗性）|
| `--main-gpu` | 主 GPU（放 KV cache） | `--main-gpu 0` |

### `--split-mode` 三種模式

| 模式 | 運作方式 | 適合 |
|------|---------|------|
| **`layer`**（預設）| 管線並行：不同 GPU 負責不同層的計算 | **PCIe 互連的消費級 GPU** 🏆 |
| `tensor`（實驗性）| 張量並行：每層的權重分給多個 GPU，all-reduce 同步 | **NVLink 相連的 GPU** |
| `row` | 已棄用 | 不要用 |

**核心差異**：
- `layer` 模式：GPU 0 算完 Layer 1 → 傳給 GPU 1 算 Layer 2 → ... 類似流水線
- `tensor` 模式：GPU 0 和 GPU 1 一起算同一個 Layer，各算一半權重 → all-reduce 合併
- `tensor` 理論更快但需要高速互連（NVLink），PCIe 下反而可能更慢

### `--tensor-split` 比例計算

```
--tensor-split 的值 = 各 GPU 的可用 VRAM（GB），llama.cpp 會自動正規化成比例
```

**相同 GPU**：
```bash
# 雙 RTX 3090（各 24 GB）
--tensor-split 24,24

# 三張相同卡
--tensor-split 24,24,24
```

**不同 GPU**：
```bash
# RTX 4090 (24 GB) + RTX 3090 (24 GB)
--tensor-split 24,24

# RTX 3090 (24 GB) + RTX 3060 (12 GB) → 留 2 GB 緩衝
--tensor-split 22,10

# RTX 5090 (32 GB) + RTX 5070 Ti (16 GB) + RTX 3070 (8 GB)
--tensor-split 32,16,6    ← 3070 留 2 GB 緩衝
```

### 完整命令範例

**雙 RTX 3090 跑 Llama 70B Q4**：
```bash
./llama-cli \
  -m Llama-3.1-70B-Instruct-Q4_K_M.gguf \
  --n-gpu-layers 99 \
  --tensor-split 24,24 \
  --split-mode layer \
  --main-gpu 0 \
  -c 4096 \
  -b 1024 \
  --flash-attn on \
  --cache-type-k q8_0 --cache-type-v q8_0
```

**預估表現**：
- Prompt 處理：~350 t/s
- Token 生成：**18–22 t/s** 🏆
- VRAM 使用：每張 ~21 GB（共 42 GB）

---

## vLLM 多卡設定（高吞吐伺服器）

> 適合多人同時使用、API 伺服器、高吞吐場景。

vLLM 使用真正的張量並行（tensor parallelism），透過 NCCL 進行 all-reduce 通訊。

```bash
# 雙卡 TP
vllm serve Qwen3-32B-Q4_K_M.gguf \
  --tensor-parallel-size 2 \
  --gpu-memory-utilization 0.95 \
  --max-model-len 8192
```

**vLLM vs llama.cpp 多卡比較**：

| 面向 | llama.cpp | vLLM |
|------|-----------|------|
| 並行模式 | 管線並行（layer split） | 張量並行（tensor parallel） |
| GPU 通訊 | PCIe 即可 | **NVLink 顯著受益** |
| 單使用者延遲 | **較低** 🏆 | 略高（all-reduce 開銷） |
| 多人吞吐 | 較低 | **大幅領先** 🏆 |
| 設定複雜度 | **簡單** 🏆 | 中等 |
| 混合 GPU | ✅ 支援 | ❌ 不建議（需同型號） |

**一句話選擇**：
```
個人互動式使用 → llama.cpp（簡單、延遲低）
多人 API 伺服器 → vLLM（吞吐高、批次處理強）
```

---

## Ollama 多卡設定（最簡單）

Ollama 會**自動偵測所有 GPU**並分配層：

```bash
# 確保所有層都 offload
export OLLAMA_NUM_GPU=999

# 限制可見 GPU（選擇性）
export CUDA_VISIBLE_DEVICES=0,1

ollama run llama3.1:70b-q4_K_M
```

**Ollama 的限制**：
- 不支援手動 `--tensor-split` 比例
- 使用內部啟發式分配（依 VRAM 容量），不保證最佳分配
- 混合 GPU 時效能低於手動調整的 llama.cpp

---

## 多卡速度實測

### 70B Q4_K_M Token 生成速度

| 配置 | VRAM | PCIe 頻寬 | 速度 (t/s) |
|------|------|----------|-----------|
| 🔴 單卡 RTX 4090 無法裝載 | 24 GB | — | ❌ OOM |
| 🟡 單卡 + CPU offload | 24 GB + RAM | PCIe 傳輸 | 2–5 |
| **🟢 雙 RTX 3090** | **48 GB** | PCIe 4.0 x8 | **18–22** 🏆 |
| **🟢 雙 RTX 4090** | **48 GB** | PCIe 4.0 x16 | **20–25** |
| 🟢 雙 RTX 4090 + NVLink | 48 GB | NVLink 600 GB/s | **22–28** |
| **🟢 雙 RTX 5090** | **64 GB** | PCIe 5.0 x16 | **25–35** 🏆 |
| 🟢 雙 RTX 5090 + NVLink | 64 GB | NVLink 900 GB/s | **30–40** |
| 🟢 Strix Halo 128 GB（單 SoC）| 128 GB | 256 GB/s 統一記憶體 | 7.8–11 |

### 關鍵觀察

1. **多卡的加速倍率不是 2×**，而是約 **1.5–1.8×**（管線並行的開銷）
2. PCIe 頻寬是主要限制——x8 與 x16 在 70B 模型上約差 **10–15%**
3. NVLink 在 llama.cpp 無用（vLLM 才有用）
4. **MoE 模型（如 Llama 4 Scout）多卡效益更高**，因為專家可以分散在不同 GPU 上

---

## 混卡配置實戰

### 範例 1：RTX 3090 (24 GB) + RTX 3060 (12 GB)

```bash
./llama-cli \
  -m Qwen3-32B-Q4_K_M.gguf \
  -ngl 99 \
  --tensor-split 22,10 \
  --main-gpu 0 \
  -c 4096 \
  --flash-attn on
```

**注意事項**：
- 3060 的頻寬（192-bit, 360 GB/s）遠低於 3090（384-bit, 936 GB/s）
- 慢卡會拖慢整個管線——**混卡時整體速度由最慢的卡決定**
- 建議在 `--tensor-split` 為慢卡留 VRAM 緩衝（標註為 10 而非 12）

---

### 範例 2：RTX 5090 (32 GB) + RTX 5070 Ti (16 GB) + RTX 3070 (8 GB)

```bash
./llama-cli \
  -m Llama-3.1-70B-Instruct-Q4_K_M.gguf \
  -ngl 99 \
  --tensor-split 32,16,6 \
  --main-gpu 0 \
  --split-mode layer \
  -c 4096 \
  --flash-attn on
```

**分配邏輯**：
- 5090 拿最多的層 + 放 KV cache（main-gpu）
- 5070 Ti 拿中間
- 3070 拿最少層，留 2 GB 緩衝

---

### 混卡速度實測趨勢

```
單 RTX 3090 (24 GB):       8B Q4 → 60-80 t/s
雙 RTX 3090 (48 GB):       70B Q4 → 18-22 t/s  ← 更大的模型
雙 RTX 3090 + 3060 (60 GB): 70B Q4 → 14-18 t/s  ← 被慢卡拖累
```

**混卡唯一的好處是多出來的 VRAM**可以裝更大的模型，速度不是優勢。

---

## 多卡系統建置檢查清單

### 硬體

- [ ] 主機板有兩個 x16 PCIe 插槽，支援 x8/x8 拆分
- [ ] PSU 額定功率 ≥ 1000W（雙 3090）或 ≥ 1200W（雙 4090/5090）
- [ ] 機殼有足夠空間與散熱（3090 的背板 VRAM 很燙）
- [ ] 系統 RAM ≥ 32 GB（64 GB 更安全）
- [ ] PCIe 排線（如有需要）

### 軟體

- [ ] `nvidia-smi` 能看到兩張 GPU
- [ ] llama.cpp 以 CUDA 支援編譯（`cmake -DGGML_CUDA=ON`）
- [ ] 或 LM Studio 最新版（v0.3+ 支援多 GPU）
- [ ] `CUDA_VISIBLE_DEVICES=0,1` 設定正確
- [ ] `--tensor-split` 比例計算正確
- [ ] Flash Attention 啟用

### 電源安全

```
雙 RTX 3090 建議電源注意事項：
- 每張 3090 使用獨立 PCIe 電源線（不要用 pigtail 分接）
- 瞬間功耗可達各 400W+（啟動時）
- 建議 1000W+ 金牌/白金電源
- 使用不同 12V 軌道（如果 PSU 有多軌）
```

---

## 多卡常見問題診斷

### Q: 為什麼兩張卡 VRAM 使用不平均？

```bash
# 檢查
nvidia-smi

# 解決
# 確保 --tensor-split 比例正確
# 檢查 --main-gpu 設定
```

### Q: 為什麼速度沒有兩倍？

```
管線並行的限制：
GPU 0 算 Layer 1-40 → 傳給 GPU 1 → GPU 0 閒置
GPU 1 算 Layer 41-80

GPU 利用率的理論上限約 1.7-1.9×（理想），實測 1.5-1.8×
```

### Q: 第三張卡插上去沒作用？

```bash
# 檢查 PCIe 通道數
# 可能降速到 x4 模式 → 檢查主機板說明書
--tensor-split 需要至少 x8 頻寬才能有效
```

### Q: CUDA OOM 在啟動時？

```bash
# 解決方案（由輕到重）
1. 降低 -c（context window）
2. 降低 -ngl（少 offload 幾層到 CPU）
3. 啟用 --cache-type-k/q8_0（KV cache 砍半）
4. 降低量化等級（Q4 → Q3 → Q2）
```

---

## 多卡配置決策樹

```
你需要多卡嗎？
│
├─ 只想跑 8B–32B 模型 → 單卡就夠
│   （單 RTX 4090/5090 或 Strix Halo）
│
├─ 想跑 70B+ 模型
│   ├─ 預算有限 → 🏆 **雙 RTX 3090 二手** ($1,600-2,000)
│   │    48 GB VRAM，70B Q4 可以 18-22 t/s
│   │
│   ├─ 不想搞多卡設定 → Strix Halo Mini PC ($2,000-2,800)
│   │    單一 SoC 128 GB 統一記憶體，設定最簡單
│   │
│   └─ 追求最快速度 → 雙 RTX 5090 ($5,000+)
│        64 GB VRAM，70B Q8 可跑
│
└─ 你是要多人 API 伺服器？
    ├─ 是 → vLLM + NVLink 連接 + 同型號 GPU
    └─ 否 → llama.cpp --tensor-split（簡單堪用）
```

---

## 一句話結論

> **雙 RTX 3090（總成本 ~$1,900）是 2026 年跑 70B 模型最具 CP 值的方案**——48 GB VRAM 配合 llama.cpp `--tensor-split 24,24`，70B Q4_K_M 可達 18–22 t/s。NVLink 對 llama.cpp 無用，把錢省下來買好 PSU 和散熱。不想搞多卡麻煩就直接上 Strix Halo 128 GB Mini PC。

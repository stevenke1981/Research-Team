# Intel / AMD 統一記憶體 CPU 平台 LLM 部署深度分析

> 2026 年最新：AMD Strix Halo、Intel Lunar Lake / Arrow Lake 等可共享系統記憶體給 GPU 的 x86 平台完整比較。

---

## 什麼是統一記憶體架構？

傳統 PC 中，CPU 使用系統 RAM（DDR4/DDR5），GPU 使用專屬 VRAM（GDDR6/GDDR7）。兩者間透過 PCIe 匯流排傳輸資料，這是 LLM 部署的重大瓶頸：

```
傳統 PC：CPU RAM ↔ PCIe (慢) ↔ GPU VRAM
        模型超過 VRAM → CPU offload → token/s 暴跌 10-30×

統一記憶體 PC：CPU + GPU + NPU 共享單一記憶體池
        無 PCIe 傳輸，GPU 直接存取全部記憶體
        模型可達 70B-120B 仍穩定推理
```

統一記憶體的核心優勢不是「快」，而是**能裝下超大模型**。

---

## 平台完整規格對照

### AMD Strix Halo — 統一記憶體 x86 旗艦

| 項目 | 規格 |
|------|------|
| **晶片代號** | Strix Halo（Ryzen AI Max 系列） |
| **最高型號** | Ryzen AI Max+ 395 |
| **CPU** | 16 核 / 32 緒 Zen 5 |
| **iGPU** | Radeon 8060S（**40 CU**, RDNA 3.5） |
| **NPU** | XDNA 2, 50 TOPS |
| **記憶體** | **最高 128 GB LPDDR5X-8000 統一記憶體** |
| **GPU 可定址** | ~108–115 GB（Linux GTT 配置後） |
| **記憶體頻寬** | **256–273 GB/s**（理論/實測） |
| **功耗** | 55W TDP（可配置 45–120W） |
| **GPU 架構代號** | gfx1151 |
| **OS 支援** | Linux ROCm 最佳 / Windows Vulkan |

### Intel Core Ultra 200V（Lunar Lake）— 極致輕薄 AI PC

| 項目 | 規格 |
|------|------|
| **晶片代號** | Lunar Lake（Core Ultra 200V 系列） |
| **最高型號** | Core Ultra 9 288V |
| **CPU** | 4 P-core + 4 LP E-core |
| **iGPU** | Intel Arc 140V（**8 Xe2 核心**, Battlemage） |
| **NPU** | NPU 4, **48 TOPS** |
| **記憶體** | 最高 **32 GB LPDDR5X-8533 封裝上記憶體** |
| **GPU 可定址** | 與 CPU 共享 32 GB（BIOS 分配） |
| **記憶體頻寬** | **~97–136 GB/s**（取決型號） |
| **功耗** | **17W（基線）**— 極省電！ |
| **OS 支援** | Windows + OpenVINO / Linux Vulkan |

### Intel Core Ultra 200S（Arrow Lake 桌上型）

| 項目 | 規格 |
|------|------|
| **晶片代號** | Arrow Lake（Core Ultra 200S 系列） |
| **CPU** | 8 P-core + 16 E-core |
| **iGPU** | Intel Arc Xe-LPG（基本顯示） |
| **NPU** | NPU 3, 13 TOPS |
| **記憶體** | **最高 192 GB DDR5-5600**（但頻寬極低） |
| **GPU 可定址** | iGPU 共享系統 RAM |
| **記憶體頻寬** | **~89 GB/s（雙通道）** |
| **功耗** | 125W TDP |
| **定位** | 桌機 + 搭配獨立 GPU 最佳 |

---

## LLM 部署實測數據

### AMD Strix Halo（Ryzen AI Max+ 395, 128 GB）

| 模型 | 量化 | 記憶體使用 | t/s | 備註 |
|------|------|----------|-----|------|
| Llama 3.3 70B | Q4_K_M | ~42 GB | **7.8–11** | 可在 iGPU 全速運行 |
| Llama 3.3 70B | Q5_K_M | ~49 GB | 6.4 | 更高品質 |
| Qwen3 32B | Q4_K_M | ~19 GB | **14.3–22** | 🏅 最佳日常選擇 |
| Qwen3 32B | BF16 | ~64 GB | 4.1 | 完整精度 |
| DeepSeek-V3-Distill 27B | Q4_K_M | ~16 GB | **16.2–26** | 程式碼強項 |
| Mistral Small 22B | Q4_K_M | ~13 GB | **19.1** | 通用 |
| Phi-4 14B | Q8_0 | ~14 GB | 22.8 | 近無損 |
| Mixtral 8x7B | Q4_K_M | ~26 GB | 18.6 | MoE 架構 |
| Qwen3.5 35B-A3B MoE | Q4 | ~20 GB | **~48** | 極速 MoE |
| Llama 4 Scout 109B MoE | Q4 | ~60 GB | **~11** | 最大模型 |

### Intel Lunar Lake（Core Ultra 7 258V, 32 GB）

| 模型 | 量化 | t/s | 後端 | 備註 |
|------|------|-----|------|------|
| Llama 3.2 1B | Q4 | **32.2** | Vulkan | 小型模型流暢 |
| Llama 3.1 8B | Q4_K_M | **15–30** | Vulkan/SYCL | 🏅 可接受速度 |
| Qwen2.5 7B | Q4 | 15–25 | Vulkan | 一般聊天 |
| Qwen2.5 14B | Q4 | **5–10** | Vulkan | 很緊，效能有限 |
| Mistral 7B | Q4 | 18–28 | Vulkan | 通用 |
| Phi-4-mini 3.8B | Q8 | 25–35 | Vulkan | 小型極速 |

> **關鍵限制**：32 GB 上限意味 14B 以上模型即使 Q4 也很勉強。Lunar Lake 適合 7B–8B 模型。

### Intel Arrow Lake（搭配 DDR5）

Arrow Lake 的內顯不適合單獨跑 LLM。它真正的價值在於**可搭配獨立 GPU**（RTX 4090/5090）同時使用 NPU 做背景輕量推理。

---

## 記憶體頻寬對比（決定 token/s 速度）

```
RTX 5090 (GDDR7)       ████████████████████████████████████ 1,792 GB/s
Mac Studio M3 Ultra    ██████████████████                  819 GB/s
Mac Studio M4 Max      ████████████                        546 GB/s
RTX 4090               █████████████████████               1,008 GB/s
NVIDIA DGX Spark       ███████                             273 GB/s
AMD Strix Halo         ███████                             256-273 GB/s  ←
Intel Lunar Lake       ████                                97-136 GB/s   ←
Intel Arrow Lake       ███                                 89 GB/s       ←
Apple M4 Pro           ███████                             273 GB/s
```

---

## 品牌機型完整推薦

### 🟢 AMD Strix Halo 機型

| 品牌 | 型號 | 型態 | RAM | 價格 | 上市 |
|------|------|------|-----|------|------|
| **🥇 GMKtec** | **EVO-X2** | Mini PC | **128 GB** | **$2,349** | ✅ 已上市 |
| **🥇 Framework** | **Desktop 13** | Mini PC | 128 GB | $1,999 起 | ✅ 已上市 |
| **Beelink** | **GTR9 Pro** | Mini PC | 128 GB | ~$2,200 | ✅ 已上市 |
| **Bosgame** | **M5 AI Mini Desktop** | Mini PC | 128 GB | ~$2,400 | ✅ 已上市 |
| **ASUS** | **ROG Flow Z13 (2025)** | 電競平板 | 128 GB | $2,499 | ✅ 已上市 |
| **HP** | **ZBook Ultra G1a** | 工作站筆電 | 128 GB | $2,800 | ✅ 已上市 |
| **MINISFORUM** | **790 Pro** | Mini PC | 128 GB | ~$2,099 | ✅ 已上市 |
| **ASUS** | **NIMO** | Mini PC | 128 GB | ~$2,099 | 即將上市 |

### 🟢 Intel Lunar Lake 機型

| 品牌 | 型號 | RAM | 價格 | 備註 |
|------|------|-----|------|------|
| **🥇 ASUS** | **Zenbook S14 (UX5406)** | 32 GB | $1,299 | 最推薦 Lunar Lake |
| **Dell** | **XPS 13 (2025)** | 32 GB | $1,399 | 輕薄旗艦 |
| **HP** | **Spectre x360 14** | 32 GB | $1,449 | 翻轉螢幕 |
| **Lenovo** | **ThinkPad X1 Carbon Gen 13** | 32 GB | $1,599 | 商務首選 |
| **Microsoft** | **Surface Laptop 7** | 32 GB | $1,499 | Copilot+ PC |
| **Acer** | **Swift 14 AI** | 32 GB | $1,199 | CP 最高 |

### 🟢 Intel Arrow Lake 桌機（建議搭配獨立 GPU）

| 品牌 | 型號 | 定價 | 適合搭配 |
|------|------|------|---------|
| ASUS ROG | Maximus Z890 | $600+ | RTX 5090 |
| MSI | MEG Z890 ACE | $500+ | RTX 5090/4090 |
| Gigabyte | Z890 AORUS Master | $450+ | RTX 5090/4090 |
| ASUS | TUF Gaming Z890 | $300+ | RTX 5070 Ti |

---

## 完整比較：三種路線對決

| 面向 | **AMD Strix Halo** | **Intel Lunar Lake** | **NVIDIA RTX 5090 桌機** |
|------|-------------------|---------------------|-------------------------|
| **最大 GPU 記憶體** | **~115 GB**（統一）🏆 | ~24 GB（共享） | 32 GB（專屬 GDDR7） |
| **記憶體頻寬** | 256–273 GB/s | 97–136 GB/s | **1,792 GB/s** 🏆 |
| **最大可跑模型** | **120B+** 🏆 | 13B Q4_K_M | 32B Q8 / 70B Q3 |
| **70B Q4 速度** | **7.8–11 t/s** 🏆 | ❌ 無法裝載 | 28 t/s（Q3 品質妥協） |
| **8B 速度** | 62–90 t/s | 15–30 t/s | **185–215 t/s** 🏆 |
| **價格** | **$2,000–2,800** 🏆 | $1,200–1,600 | $2,500–4,300 |
| **形態** | Mini PC / 筆電 | 極輕薄筆電 | 桌機 |
| **功耗** | 55–120W | **17W** 🏆 | 575W |
| **遊戲能力** | 中等（1440p 低/中） | 輕度（1080p 低） | **頂級** 🏆 |
| **CUDA 支援** | ❌ 無（ROCm） | ❌ 無（OpenVINO） | ✅ **完整 CUDA** 🏆 |
| **OS** | Windows / Linux | Windows | Windows / Linux |
| **適合** | **超大模型唯一選擇** | 隨身 AI 筆電 | **最快速度** |

### vs Apple Silicon

| 面向 | Strix Halo 128GB | Mac Studio M4 Max 128GB | Mac Studio M3 Ultra 192GB |
|------|-----------------|------------------------|--------------------------|
| 價格 | **$2,000–2,800** 🏆 | $3,699–3,999 | $5,599 |
| 頻寬 | 256 GB/s | **546 GB/s** 🏆 | **819 GB/s** 🏆 |
| 70B t/s | 7.8–11 | 12–20 | **20–30** 🏆 |
| 遊戲 | ✅ Windows 遊戲 | ❌ 有限 | ❌ 有限 |
| CUDA | ❌ | ❌ | ❌ |
| ML/AI 生態 | ROCm（改善中） | **MLX/Metal 成熟** 🏆 | **MLX/Metal 成熟** 🏆 |

---

## 品牌機型購買建議

### Strix Halo Mini PC 選購重點

```
GMKtec EVO-X2 → 最推薦，專為 LLM 設計，散熱佳，$2,349
Framework Desktop 13 → 模組化可升級，開源社群活躍，$1,999+
Beelink GTR9 Pro → 穩定可靠，社群支援好，~$2,200
Bosgame M5 AI → 最便宜的 128GB 方案，~$2,400（歐元）
MINISFORUM 790 Pro → 預算選擇，~$2,099
```

**Linux 必設 GRUB 參數**（解鎖 GPU 存取全部 128 GB）：
```bash
amd_iommu=off amdgpu.gttsize=131072 ttm.pages_limit=31457280
```

---

### Lunar Lake 筆電選購重點

```
需要最大 RAM 跑 LLM → ASUS Zenbook S14 (32 GB, $1,299)
必須 14B Q4 模型 → 找 32 GB 版本，但速度僅 5-10 t/s
純 7B-8B 日常使用 → 16 GB 就夠，15-30 t/s 流暢
```

---

## 最終決策樹

```
你想跑多大的模型？
│
├─ < 13B（Qwen 8B / Llama 8B / Mistral 7B）
│   ├─ 要極致輕薄 → Intel Lunar Lake 筆電 ($1,200-1,600)
│   ├─ 要最快速度 → RTX 5090 桌機 ($2,500+)
│   └─ 要最省錢 → 二手 RTX 3060 12GB ($180)
│
├─ 13B–32B（Qwen 32B / DeepSeek 27B / Mistral Medium）
│   ├─ 要預算方案 → AMD Strix Halo Mini PC ($2,000-2,500)
│   ├─ 要最快速度 → RTX 4090/5090 桌機 ($1,500+)
│   └─ 要大記憶體 → Mac Studio M4 Max ($3,699)
│
├─ 32B–70B（Llama 70B / Qwen 72B）
│   ├─ 🏅 **最佳選擇** → AMD Strix Halo 128GB ($2,000-2,800)
│   │    唯一 x86 平台可在 iGPU 全速跑 70B
│   ├─ 要更快速度 → Mac Studio M4 Max 128GB ($3,699)
│   └─ 要最高精度 → 雙 RTX 3090 48GB ($1,900)
│
└─ 70B–120B+（Llama 4 Scout / Nemotron-120B / 405B）
    ├─ 🏅 **最佳預算** → AMD Strix Halo 128GB ($2,000-2,800)
    │    120B Q4 約 11 t/s，CP 值無敵
    ├─ 🏅 **最佳速度** → Mac Studio M3 Ultra 192GB ($5,599)
    │    405B Q4 可跑，819 GB/s 頻寬
    └─ 要 CUDA + 超大模型 → DGX Spark 128GB ($4,699)
```

---

## 一句話結論

> **AMD Strix Halo（Ryzen AI Max+ 395）是 2026 年唯一能在 x86 平台上用 iGPU 全速跑 70B 模型的消費級處理器**，128 GB 統一記憶體 + $2,000 起的價格讓它成為超大模型本地部署的 CP 值冠軍。Intel Lunar Lake 則以 17W 超低功耗佔據輕薄 AI 筆電市場，適合 7B–8B 等級的隨身 AI agent。若你要最快速度而非最大容量，傳統離散 GPU（RTX 5090）仍是王道。

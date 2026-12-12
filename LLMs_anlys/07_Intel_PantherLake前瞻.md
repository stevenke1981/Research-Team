# Intel Panther Lake (Core Ultra Series 3) — LLM 部署前瞻

> Intel 2026 年旗艦 AI PC 平台，首款採用 Intel 18A 製程的客戶端 SoC，Xe3 GPU + 128 GB 統一記憶體支援。

---

## 概覽：Panther Lake 在 LLM 部署的定位

Panther Lake（Core Ultra Series 3）是 Lunar Lake 的正式繼任者，2026 年 1 月於 CES 正式發表，1 月 27 日起全球上市。它補齊了 Intel 路線圖中「Lunar Lake 的省電 + Arrow Lake 的效能」的缺塊——但更重要的是，**它的旗艦規格在統一記憶體容量與頻寬上都大幅超越 Lunar Lake**。

### Panther Lake 對 LLM 部署的意義

| 比較 | Lunar Lake (Ultra 200V) | Panther Lake (Ultra Series 3) | 改善幅度 |
|------|------------------------|------------------------------|---------|
| 最大記憶體 | **32 GB** LPDDR5X-8533 | **128 GB** LPDDR5X-9600 | **4×** 🏆 |
| 最大頻寬 | ~136 GB/s | **~153 GB/s**（12 Xe 旗艦） | +12.5% |
| GPU 核心數 | 8 Xe2 | **12 Xe3** | +50% |
| GPU 架構 | Xe2 (Battlemage) | **Xe3 (Celestial-based)** | 新世代 🏆 |
| NPU | NPU 4, 48 TOPS | **NPU 5, 50 TOPS** | 微幅提升 |
| 總 AI TOPS | ~120 | **~180** | +50% |
| 最大可跑模型 | **13B Q4**（32 GB 上限） | **70B Q4**（128 GB 統一記憶體） | 🏆 |

> **關鍵洞察**：Panther Lake 最大的躍進不是 GPU 核心數或製程，而是**把最大記憶體從 32 GB 拉高到 128 GB**——這讓它從「只能跑 7B–13B」跳到「可跑 70B」的等級，直接與 AMD Strix Halo 對標。

---

## 架構細節

### Intel 18A 製程

- **全球首款採用 GAAFET（Gate-All-Around）RibbonFET + PowerVia 背面供電的客戶端 SoC**
- 15% 效率提升、30% 密度提升 vs Intel 3 製程
- 在美國亞利桑那州 Fab 52 製造
- 同一製程也用於 Xeon 6+（Clearwater Forest）伺服器晶片

### CPU 核心

| 核心類型 | 微架構 | 功能 |
|---------|--------|------|
| P-core（效能核） | **Cougar Cove** | 全新設計，單核大幅提升 |
| E-core（效率核） | **Darkmont** | 取代 Skymont，由 Intel 18A 製程製造 |
| LP E-core（超低功耗核） | Darkmont | 低負載時使用，延長續航 |

三種 SKU 配置：

| SKU | P-core | E-core | LP E-core | 總核心 | 適用場景 |
|-----|--------|--------|-----------|--------|---------|
| 8C 入門 | 4 | 0 | 4 | 8 | 輕薄筆電 |
| 16C 標準 | 4 | 8 | 4 | 16 | 主流筆電 |
| **16C 12Xe 旗艦** | 4 | 8 | 4 | **16** | **AI 工作站/電競筆電** 🏆 |

### Xe3 GPU（Arc B390）— 最大亮點

- **12 Xe3 核心**（Battlemage 世代演進，桌面 Arc 同源）
- **12 光線追蹤單元**
- 最高時脈 **2.5 GHz**
- **基於 Intel 3 製程**（GPU tile）或 TSMC N3E（特定型號）
- 支援 **XeSS 3 幀生成**（Multi-Frame Generation）
- **LLM 推理性能比 Lunar Lake 提升 ~1.9×**（Intel 官方數據）

### 記憶體子系統

| SKU | 記憶體類型 | 最高頻率 | 最大容量 |
|-----|-----------|---------|---------|
| 8C 入門 | LPDDR5X / DDR5 | 6800 MT/s / 6400 MT/s | 64 GB |
| 16C 標準 | LPDDR5X / DDR5 | 8533 MT/s / 7200 MT/s | 96 GB |
| **16C 12Xe 旗艦** | **LPDDR5X** | **9600 MT/s** | **128 GB** 🏆 |

### NPU 5

- 50 TOPS（INT8），與 Lunar Lake NPU 4 接近
- 但搭配 GPU + NPU 協同可達 **~170 TOPS 總 AI 算力**
- Intel 宣稱其 NPU 在 LLM 推理上比 AMD XDNA2 快 **4.3×**

---

## LLM 部署實測預估

> 基於 Intel 官方宣稱的「1.9× LLM 性能提升」與架構參數推算。截至 2026 年 6 月，公開實測數據仍有限。

| 模型 | 量化 | 預估 t/s | 備註 |
|------|------|---------|------|
| Llama 3.1 8B | Q4_K_M | **25–40** | 流暢可日常用 |
| Qwen2.5 7B | Q4_K_M | 22–35 | 一般聊天 |
| **Qwen3 32B** | Q4_K_M | **8–14** | 🏅 128GB 旗艦 SKU 可跑 |
| **Llama 3.3 70B** | Q4_K_M | **4–7** | 🏅 128GB 旗艦 SKU 可跑（頻寬受限） |

**對比 Strix Halo**：
- 70B 速度：Panther Lake ~4–7 t/s vs Strix Halo ~7.8–11 t/s（Strix Halo 頻寬 256 GB/s 接近 2×）
- 32B 速度：Panther Lake ~8–14 t/s vs Strix Halo ~14.3–22 t/s
- **Strix Halo 仍保持 ~1.6–2× 速度優勢**，因為其 256–273 GB/s 頻寬遠超 Panther Lake 的 ~153 GB/s

---

## 品牌機型

Panther Lake 涵蓋超過 **200 款設計**，以下為 LLM 部署重點機型：

### 🏆 旗艦 AI 機型（128 GB / 12 Xe）

| 品牌 | 型號 | 型態 | 預估定價 |
|------|------|------|---------|
| ASUS | ROG Zephyrus G16 (2026) | 電競筆電 | $2,499–2,999 |
| MSI | Stealth 18 AI Studio | 創作者筆電 | $2,299–2,899 |
| Razer | Blade 18 (2026) | 電競旗艦 | $3,199+ |
| Dell | XPS 16 (2026) | 創作者旗艦 | $2,199–2,799 |
| Lenovo | ThinkPad P1 Gen 8 | 工作站筆電 | $2,499+ |
| HP | ZBook Fury G12 | 工作站筆電 | $2,799+ |

### 🟢 主流 AI 機型（64–96 GB / 8 Xe）

| 品牌 | 型號 | 型態 | 預估定價 |
|------|------|------|---------|
| ASUS | Zenbook S16 (2026) | 輕薄筆電 | $1,499–1,899 |
| Dell | XPS 14 (2026) | 輕薄筆電 | $1,399–1,799 |
| HP | Spectre x360 16 (2026) | 翻轉筆電 | $1,499–1,799 |
| Lenovo | Yoga Pro 9i (2026) | 創作者筆電 | $1,599–1,999 |
| Acer | Swift Go 16 AI | 輕薄筆電 | $1,199–1,499 |
| Microsoft | Surface Laptop 8 | Copilot+ PC | $1,499–1,899 |

---

## Panther Lake vs Strix Halo — 終極對決

| 面向 | **AMD Strix Halo** | **Intel Panther Lake (12Xe)** | 勝者 |
|------|-------------------|------------------------------|------|
| **最大 GPU 記憶體** | **128 GB**（統一） | **128 GB**（統一） | 平手 |
| **記憶體頻寬** | **256–273 GB/s** | ~153 GB/s | **Strix Halo** 🏆 |
| **70B Q4 速度** | **7.8–11 t/s** | ~4–7 t/s（預估） | **Strix Halo** 🏆 |
| **GPU 核心數** | 40 CU RDNA 3.5 | 12 Xe3 | 不同架構難直接比 |
| **CPU 核心** | 16 Zen 5 | 18A Cougar Cove + Darkmont | 待實測 |
| **NPU** | XDNA 2, 50 TOPS | NPU 5, 50 TOPS | 平手 |
| **製程** | TSMC N4P | **Intel 18A** 🏆 | **Panther Lake** 🏆 |
| **價格** | **$2,000–2,800** | 預估 $2,500–3,200 | **Strix Halo** 🏆 |
| **上市時間** | ✅ **已上市**（2025 Q3） | ✅ **已上市**（2026 Jan） | 平手 |
| **形態** | Mini PC / 筆電 | 目前僅筆電 | **Strix Halo**（Mini PC 形態）🏆 |

### 一句話結論

> **如果只看 LLM 部署，Strix Halo 仍然是 2026 年統一記憶體 x86 平台的王者**——頻寬 256 GB/s 是 Panther Lake 的 ~1.7 倍，這直接反映在 70B 模型推理速度上。但 Panther Lake 帶來了 Intel 18A 製程、Xe3 GPU 架構和更廣泛的 OEM 支援（200+ 機型），對於需要**筆電形態 + 128 GB 統一記憶體**的使用者是唯一的選擇。

---

## 展望：Nova Lake（2027？）

Panther Lake 的後繼者將是 **Nova Lake**，預計採用更先進的製程與架構。Intel 的客戶端路線圖：

```
Lunar Lake (2024) → Arrow Lake (2024) → Panther Lake (2026) → Nova Lake (2027?)
    17W            125W                    25-125W            TBD
    32GB           192GB+DDR5              128GB LPDDR5X     下一代
    Xe2            Xe-LPG                  Xe3                Xe4?
```

若 Nova Lake 能進一步拉高記憶體頻寬至 200+ GB/s，將真正威脅 Strix Halo 的 LLM 部署王者地位。

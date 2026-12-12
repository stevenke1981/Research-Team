# VoxCPM2-C — 最終交付文件 (Final Delivery)

> 專案全稱: VoxCPM2-C: Pure C Language Inference Engine for VoxCPM2 TTS Model
> 版本: v1.0.0
> 預計釋出: 2026 Q4
> 授權: Apache-2.0

---

## 1. 專案摘要

**VoxCPM2-C** 是 OpenBMB VoxCPM2 TTS 模型的純 C 語言推理引擎實作。

### 核心數據

| 指標 | 數值 |
|------|------|
| 模型參數 | 2B (MiniCPM-4 + AudioVAE V2) |
| 支援語言 | 30 種 |
| 輸出採樣率 | 48kHz |
| 支援量化 | FP32 / FP16 / Q8 / Q4 |
| 最小權重大小 | ~900 MB (Q4) |
| 二進位檔大小 | ~3 MB (不包含權重) |
| CPU RTF 目標 | ≤ 2.0 (Q4) |
| GPU RTF 目標 | ≤ 0.3 (RTX 4090) |

### 功能矩陣

| 功能 | 狀態 | 備註 |
|------|------|------|
| TTS (文字轉語音) | ✅ Phase 2 | 完整 30 語言 |
| Voice Design | ✅ Phase 3 | 自然語言描述生成新語音 |
| Controllable Cloning | ✅ Phase 3 | 參考音檔 + 風格控制 |
| Ultimate Cloning | ✅ Phase 3 | 參考音檔 + 逐字稿 |
| Streaming | ✅ Phase 3 | Chunk-by-chunk callback |
| GPU 加速 (CUDA) | ✅ Phase 4 | Volta+ 架構 |
| Q4 量化推理 | ✅ Phase 4 | 8x 壓縮比 |
| Python Binding | ✅ Phase 5 | ctypes |
| Rust Binding | ✅ Phase 5 | FFI |
| WebAssembly | 🔮 未來 | 透過 emscripten |

---

## 2. 專案目錄結構 (最終)

```
voxcpm2-c/
├── AGENTS.md                 # AI 代理工作指引
├── TEAM-C.md                 # C 語言開發團隊規範
├── spec.md                   # 完整規格書
├── plan.md                   # 實作計劃 (24 週, 6 階段)
├── todos.md                  # 81 項任務清單
├── test.md                   # 詳細測試計劃
├── final.md                  # 本文件
├── CMakeLists.txt            # 建置系統 (CMake 3.20+)
├── Makefile                  # GNU Make 備援
├── .github/workflows/        # CI 設定
│   └── ci.yml
│
├── include/                  # 標頭檔
│   ├── voxcpm.h              # 公開 C API
│   ├── tensor.h              # 張量運算
│   ├── nn.h                  # 神經網路層
│   ├── model.h               # 模型結構
│   ├── audio.h               # 音訊 I/O
│   ├── sampler.h             # 擴散採樣器
│   └── platform.h            # 平台抽象層
│
├── src/                      # 原始碼 (15 個模組)
│   ├── main.c                # CLI 入口 (~500 行)
│   ├── tensor.c              # 張量運算 CPU (~2000 行)
│   ├── tensor_cuda.cu        # CUDA 後端 (~1500 行)
│   ├── nn.c                  # Transformer 層 (~1500 行)
│   ├── model.c               # 模型載入 + 推理管線 (~2000 行)
│   ├── loc_enc.c             # Local Encoder (~300 行)
│   ├── tslm.c                # TSLM (MiniCPM-4, 24 層) (~2000 行)
│   ├── ralm.c                # RALM cross-attention (~500 行)
│   ├── loc_dit.c             # LocDiT 擴散 (~1500 行)
│   ├── audio_vae.c           # AudioVAE V2 (~2000 行)
│   ├── audio.c               # WAV I/O (~400 行)
│   ├── tokenizer.c           # BPE tokenizer (~800 行)
│   ├── sampler.c             # DDIM 採樣器 (~300 行)
│   ├── utils.c               # Arena allocator, math helpers (~500 行)
│   └── platform.c            # 平台抽象 (~300 行)
│
├── tests/                    # 測試 (5+ 測試檔)
│   ├── test_utils.h          # 輕量測試框架
│   ├── test_tensor.c         # 張量運算測試
│   ├── test_nn.c             # 神經網路層測試
│   ├── test_model_loader.c   # 模型載入測試
│   ├── test_tokenizer.c      # Tokenizer 測試
│   ├── test_audio_vae.c      # AudioVAE 測試
│   └── test_data/            # 參考測試資料
│
├── benchmarks/
│   └── bench_rtf.c           # RTF 效能基準
│
├── examples/
│   ├── tts_minimal.c         # 最小 TTS 範例
│   ├── stream_demo.c         # 串流範例
│   └── voice_clone.c         # 語音複製範例
│
├── scripts/                  # 工具腳本
│   ├── convert_weights.py    # 權重轉換
│   ├── quantize.py           # 量化工具
│   ├── download_model.sh     # 模型下載
│   ├── gen_test_data.py      # 測試資料產生
│   └── run_benchmark.sh      # 基準測試執行
│
├── models/                   # 權重檔案
│   └── voxcpm2-q4.vxcpm     # Q4 量化權重 (~900MB)
│
├── python/                   # Python binding
│   └── voxcpm2.py            # ctypes binding
│
├── rust/                     # Rust binding (FFI)
│   ├── Cargo.toml
│   ├── src/lib.rs
│   └── build.rs
│
└── docs/                     # 技術文件
    ├── ARCHITECTURE.md       # 深度架構設計
    ├── WEIGHT_FORMAT.md      # 權重格式規格
    └── ALGORITHMS.md         # 演算法參考
```

---

## 3. 總程式碼估計

| 語言 | 檔案數 | 程式碼行數 (估計) |
|------|--------|------------------|
| C (src/) | 15 | ~16,000 |
| CUDA (src/) | 1 | ~1,500 |
| C Header (include/) | 7 | ~2,500 |
| Python (scripts/) | 5 | ~2,000 |
| Shell | 2 | ~200 |
| Python binding | 1 | ~300 |
| Rust binding | 3 | ~500 |
| Tests | 5+ | ~3,000 |
| **總計** | **~40** | **~26,000** |

對比:
- `llama.c`: ~2,000 行 (單一檔案, 7B transformer only)
- `whisper.cpp`: ~15,000 行 (多檔案, 含 encoder/decoder)
- **VoxCPM2-C**: ~26,000 行 (4 個子模型 + 擴散 + VAE)

---

## 4. 安裝與建置

### 4.1 相依套件

```
必要:
  - C11 編譯器 (GCC ≥ 9, Clang ≥ 12, MSVC ≥ 2019)
  - CMake ≥ 3.20
  - Git LFS (下載權重)

可選:
  - CUDA Toolkit ≥ 12.0 (GPU 加速)
  - OpenMP (多執行緒 CPU)
  - Python ≥ 3.10 (權重轉換腳本)
```

### 4.2 建置步驟

```bash
# 1. 複製專案
git clone https://github.com/your-org/voxcpm2-c.git
cd voxcpm2-c

# 2. 下載權重
bash scripts/download_model.sh

# 3. 轉換權重 (或從 Release 下載 .vxcpm)
pip install -r scripts/requirements.txt
python scripts/convert_weights.py \
    --input openbmb/VoxCPM2 \
    --output models/voxcpm2-q4.vxcpm \
    --quant q4

# 4. 建置 (CPU 版本)
cmake -B build -DCMAKE_BUILD_TYPE=Release -DVOXCPM_CUDA=OFF
cmake --build build -j$(nproc)

# 5. 執行
./build/voxcpm2-c tts -t "Hello world" -o hello.wav
```

### 4.3 GPU 加速建置

```bash
cmake -B build -DCMAKE_BUILD_TYPE=Release -DVOXCPM_CUDA=ON
cmake --build build -j$(nproc)
./build/voxcpm2-c tts --gpu -t "GPU accelerated TTS" -o gpu.wav
```

---

## 5. 效能基準 (預期)

| 後端 | 硬體 | RTF | 50 chars 延遲 | 記憶體 |
|------|------|-----|---------------|--------|
| CPU Q4 | AMD Ryzen 7950X (16C) | ~1.5 | ~5s | ~1.2 GB |
| CPU Q4 | Intel i7-13700 (16C) | ~1.8 | ~6s | ~1.2 GB |
| CPU Q4 | Apple M2 Max | ~1.2 | ~4s | ~1.0 GB |
| CUDA Q4 | RTX 4090 | ~0.25 | ~0.8s | ~6 GB VRAM |
| CUDA Q4 | RTX 3060 12GB | ~0.50 | ~1.6s | ~6 GB VRAM |
| CUDA FP16 | RTX 4090 | ~0.30 | ~1.0s | ~8 GB VRAM |

---

## 6. 已知限制

1. **擴散模型速度**: LocDiT 的 10 步 DDIM 在 CPU 上仍需要 3-5 秒，CUDA 加速對此影響最大
2. **AudioVAE V2 複雜度**: 非對稱 1D 卷積的 Snake 激活函數需要特殊實作，在 CPU 上為瓶頸
3. **記憶體用量**: 即使 Q4 量化，完整模型仍需要 ~1GB RAM + ~6GB 權重 mmap
4. **首次載入**: 若無 mmap，從檔案讀取 ~1GB 權重到記憶體需要數秒
5. **未支援**: 僅實作推理，不包含訓練/fine-tuning 功能
6. **語言覆蓋**: 權重轉換依賴原始 VoxCPM2 safetensors，30 語言全部支援

---

## 7. 未來展望 (v1.x Roadmap)

| 版本 | 功能 | 預計 |
|------|------|------|
| v1.1.0 | **Metal GPU 後端** (Apple Silicon) | Q1 2027 |
| v1.2.0 | **Vulkan GPU 後端** (跨平台) | Q2 2027 |
| v1.3.0 | **WebAssembly 支援** (瀏覽器內執行) | Q2 2027 |
| v1.4.0 | **多 GPU 分散式推理** | Q3 2027 |
| v1.5.0 | **ONNX 匯出支援** (相容性) | Q3 2027 |
| v2.0.0 | **LoRA 熱切換 + adapter 支援** | Q4 2027 |

---

## 8. 授權與法律聲明

```
VoxCPM2-C ── Copyright (c) 2026

本軟體採用 Apache-2.0 授權。

使用的第三方程式碼與模型:
  - VoxCPM2 模型權重: Apache-2.0 (by OpenBMB)
  - xxhash: BSD-2 (採用時需標註)
  - 其餘程式碼: Apache-2.0

倫理使用規範 (遵循 VoxCPM2 原始協議):
  1. 禁止用於詐騙、冒充身份、未經授權的語音複製
  2. 生成的 AI 語音內容建議標註來源
  3. 使用者須確保參考音檔擁有合法使用權利
  4. 遵守所在地法律法規
```

---

## 9. 參考資料

| 資源 | 連結 |
|------|------|
| VoxCPM2 HuggingFace | https://huggingface.co/openbmb/VoxCPM2 |
| VoxCPM2 GitHub | https://github.com/OpenBMB/VoxCPM |
| VoxCPM2 論文 | https://arxiv.org/abs/2509.24650 |
| llama.c (架構參考) | https://github.com/karpathy/llama2.c |
| llama.cpp (ggml 參考) | https://github.com/ggerganov/llama.cpp |
| whisper.cpp | https://github.com/ggerganov/whisper.cpp |
| ggml | https://github.com/ggerganov/ggml |

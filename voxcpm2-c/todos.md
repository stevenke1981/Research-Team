# VoxCPM2-C — 任務清單

> 共 6 階段，66 項任務。狀態：🔴 未開始 🟡 進行中 ✅ 已完成 ❌ 封鎖

---

## Phase 0 — 基礎建設 (Week 1-2)

| ID | 任務 | 檔案 | 時數 | 狀態 |
|----|------|------|------|------|
| **P0-01** | 初始化 CMake + Makefile 建置系統 | `CMakeLists.txt`, `Makefile` | 4h | 🔴 |
| **P0-02** | Tensor 結構與 API 宣告 | `include/tensor.h` | 4h | 🔴 |
| **P0-03** | Tensor create/free/copy/reshape | `src/tensor.c` | 6h | 🔴 |
| **P0-04** | CPU matmul (三重迴圈) | `src/tensor.c` | 4h | 🔴 |
| **P0-05** | Element-wise ops (add, mul, scale, gelu) | `src/tensor.c` | 3h | 🔴 |
| **P0-06** | softmax + layernorm + rmsnorm | `src/tensor.c` | 6h | 🔴 |
| **P0-07** | silu + rotary_embedding | `src/tensor.c` | 4h | 🔴 |
| **P0-08** | nn.h — TransformerBlock 結構定義 | `include/nn.h` | 3h | 🔴 |
| **P0-09** | platform.h — mmap + 執行緒抽象層 | `include/platform.h`, `src/platform.c` | 4h | 🔴 |
| **P0-10** | Arena allocator | `src/utils.c` | 3h | 🔴 |
| **P0-11** | convert_weights.py (最小原型) | `scripts/convert_weights.py` | 8h | 🔴 |
| **P0-12** | Tensor 單元測試 | `tests/test_tensor.c` | 4h | 🔴 |
| **P0-13** | CLI 骨架 (getopt) | `src/main.c` | 4h | 🔴 |
| **P0-14** | model.h — VoxCPMModel 結構定義 | `include/model.h` | 4h | 🔴 |
| **P0-15** | voxcpm.h 公開 API 空殼 | `include/voxcpm.h`, `src/model.c` | 4h | 🔴 |

**小計**: 15 項，65 小時

---

## Phase 1 — 模型載入 (Week 3-6)

| ID | 任務 | 檔案 | 時數 | 狀態 |
|----|------|------|------|------|
| **P1-01** | 分析 VoxCPM2 原始 safetensors 結構 | 研究 | 8h | 🔴 |
| **P1-02** | convert_weights.py 完整版 (所有子模型) | `scripts/convert_weights.py` | 16h | 🔴 |
| **P1-03** | 權重格式文件 | `docs/WEIGHT_FORMAT.md` | 4h | 🔴 |
| **P1-04** | 權重 header 解析器 | `src/model.c` | 6h | 🔴 |
| **P1-05** | mmap 權重載入 | `src/model.c` | 6h | 🔴 |
| **P1-06** | 權重驗證 (magic + checksum) | `src/model.c` | 3h | 🔴 |
| **P1-07** | LocEnc 結構 + forward prototype | `src/loc_enc.c` | 6h | 🔴 |
| **P1-08** | TSLM 結構 (24 Layer) | `src/tslm.c` | 8h | 🔴 |
| **P1-09** | RALM 結構 (4 Layer) | `src/ralm.c` | 6h | 🔴 |
| **P1-10** | LocDiT 結構 | `src/loc_dit.c` | 8h | 🔴 |
| **P1-11** | AudioVAE V2 結構 | `src/audio_vae.c` | 8h | 🔴 |
| **P1-12** | BPE tokenizer | `src/tokenizer.c` | 8h | 🔴 |
| **P1-13** | KV cache 初始化 | `src/tslm.c` | 4h | 🔴 |
| **P1-14** | 模型載入測試 | `tests/test_model_loader.c` | 4h | 🔴 |
| **P1-15** | 權重下載腳本 | `scripts/download_model.sh` | 2h | 🔴 |

**小計**: 15 項，97 小時

---

## Phase 2 — TTS 推理 (Week 7-12)

| ID | 任務 | 檔案 | 時數 | 狀態 |
|----|------|------|------|------|
| **P2-01** | LocEnc forward pass | `src/loc_enc.c` | 8h | 🔴 |
| **P2-02** | TSLM forward (attention + FFN × 24) | `src/tslm.c` | 24h | 🔴 |
| **P2-03** | KV cache append + reuse | `src/tslm.c` | 8h | 🔴 |
| **P2-04** | Autoregressive decoding loop | `src/tslm.c` | 8h | 🔴 |
| **P2-05** | SwiGLU FFN | `src/nn.c` | 4h | 🔴 |
| **P2-06** | RoPE (precompute + apply) | `src/nn.c` | 6h | 🔴 |
| **P2-07** | RALM forward (cross-attention) | `src/ralm.c` | 8h | 🔴 |
| **P2-08** | LocDiT diffusion transformer | `src/loc_dit.c` | 16h | 🔴 |
| **P2-09** | DDIM sampler | `src/sampler.c` | 8h | 🔴 |
| **P2-10** | CFG 實現 | `src/loc_dit.c` | 4h | 🔴 |
| **P2-11** | AudioVAE V2 decoder | `src/audio_vae.c` | 16h | 🔴 |
| **P2-12** | Snake 激活函數 | `src/audio_vae.c` | 2h | 🔴 |
| **P2-13** | WAV I/O | `src/audio.c` | 4h | 🔴 |
| **P2-14** | Post-processing (denoise, normalize) | `src/audio.c` | 4h | 🔴 |
| **P2-15** | 推理管線整合 | `src/model.c` | 8h | 🔴 |
| **P2-16** | TTS 整體驗證 (與 Python 對照) | 測試 | 8h | 🔴 |

**小計**: 16 項，136 小時

---

## Phase 3 — 進階功能 (Week 13-16)

| ID | 任務 | 檔案 | 時數 | 狀態 |
|----|------|------|------|------|
| **P3-01** | AudioVAE V2 encoder (clone 用) | `src/audio_vae.c` | 12h | 🔴 |
| **P3-02** | Reference audio 載入 + preprocess | `src/audio.c` | 4h | 🔴 |
| **P3-03** | Voice design (description 前綴) | `src/model.c` | 4h | 🔴 |
| **P3-04** | Controllable cloning pipeline | `src/model.c`, `src/ralm.c` | 12h | 🔴 |
| **P3-05** | Ultimate cloning (prompt continuation) | `src/model.c`, `src/ralm.c` | 8h | 🔴 |
| **P3-06** | Streaming callback 模式 | `src/model.c` | 8h | 🔴 |
| **P3-07** | CLI clone 子命令 | `src/main.c` | 4h | 🔴 |
| **P3-08** | CLI design 子命令 | `src/main.c` | 2h | 🔴 |
| **P3-09** | CLI stream 子命令 | `src/main.c` | 4h | 🔴 |
| **P3-10** | 進階功能測試 | `tests/` | 8h | 🔴 |

**小計**: 10 項，66 小時

---

## Phase 4 — GPU + 量化 (Week 17-20)

| ID | 任務 | 檔案 | 時數 | 狀態 |
|----|------|------|------|------|
| **P4-01** | GPU/CPU 後端抽象層設計 | `include/tensor.h` | 6h | 🔴 |
| **P4-02** | CUDA matmul kernel | `src/tensor_cuda.cu` | 12h | 🔴 |
| **P4-03** | CUDA element-wise ops | `src/tensor_cuda.cu` | 6h | 🔴 |
| **P4-04** | CUDA softmax + layernorm | `src/tensor_cuda.cu` | 8h | 🔴 |
| **P4-05** | GPU memory pool | `src/tensor_cuda.cu` | 6h | 🔴 |
| **P4-06** | GPU KV cache | `src/tensor_cuda.cu` | 6h | 🔴 |
| **P4-07** | Q4 反量化 (CPU) | `src/tensor.c` | 8h | 🔴 |
| **P4-08** | Q4 反量化 (CUDA) | `src/tensor_cuda.cu` | 6h | 🔴 |
| **P4-09** | quantize.py 量化腳本 | `scripts/quantize.py` | 8h | 🔴 |
| **P4-10** | OpenMP 多執行緒 | `src/tensor.c` | 6h | 🔴 |
| **P4-11** | SIMD 向量化 (AVX2/NEON) | `src/tensor.c` | 8h | 🔴 |
| **P4-12** | 效能基準測試 | `benchmarks/bench_rtf.c` | 4h | 🔴 |
| **P4-13** | GPU 記憶體壓力測試 | `tests/` | 4h | 🔴 |

**小計**: 13 項，88 小時

---

## Phase 5 — 打磨釋出 (Week 21-24)

| ID | 任務 | 檔案 | 時數 | 狀態 |
|----|------|------|------|------|
| **P5-01** | API review + 穩定性測試 | `include/voxcpm.h` | 8h | 🔴 |
| **P5-02** | Python ctypes binding | `python/voxcpm2.py` | 8h | 🔴 |
| **P5-03** | Python binding 測試 | `tests/test_python_binding.py` | 4h | 🔴 |
| **P5-04** | Rust FFI binding | `rust/` | 8h | 🔴 |
| **P5-05** | Windows 支援 (MSVC) | `CMakeLists.txt` | 8h | 🔴 |
| **P5-06** | macOS 支援 | `CMakeLists.txt` | 4h | 🔴 |
| **P5-07** | CI 設定 (GitHub Actions) | `.github/workflows/` | 8h | 🔴 |
| **P5-08** | ASAN + valgrind 檢查 | `tests/` | 4h | 🔴 |
| **P5-09** | 使用者文件 (README, man page) | `docs/` | 8h | 🔴 |
| **P5-10** | 範例程式 | `examples/` | 4h | 🔴 |
| **P5-11** | 壓力測試 | `tests/` | 4h | 🔴 |
| **P5-12** | 版本標記 + changelog | 根目錄 | 2h | 🔴 |

**小計**: 12 項，70 小時

---

## 總計

| 階段 | 任務數 | 總工時 | 週數 |
|------|--------|--------|------|
| Phase 0 | 15 | 65h | 2 |
| Phase 1 | 15 | 97h | 4 |
| Phase 2 | 16 | 136h | 6 |
| Phase 3 | 10 | 66h | 4 |
| Phase 4 | 13 | 88h | 4 |
| Phase 5 | 12 | 70h | 4 |
| **總計** | **81** | **522h** | **24** |

> 一人全職 (40h/週) 約 13 週，2-3 人團隊可壓縮至 24 週（含風險緩衝）。

---

## 里程碑檢查點

| 里程碑 | 檢查命令 | 預期結果 |
|--------|---------|---------|
| **M1** (Week 2) | `cmake --build build && ctest` | 全部測試通過 |
| **M2** (Week 6) | `./voxcpm2-c info -m models/test.bin` | 顯示模型資訊無錯誤 |
| **M3** (Week 12) | `./voxcpm2-c tts -t "Hello" -o /tmp/test.wav` | `ffprobe` 顯示 48kHz WAV |
| **M4** (Week 16) | `./voxcpm2-c clone -t "test" -r ref.wav -o out.wav` | 語音可聽，與參考相似 |
| **M5** (Week 20) | `./voxcpm2-c tts --gpu -t "GPU test" -o gpu.wav` | RTF ≤ 0.5 |
| **M6** (Week 24) | `cargo test` (rust binding) + `pytest` (python binding) | 跨平台綁定測試通過 |

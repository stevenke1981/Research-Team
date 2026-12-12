# VoxCPM2-C — 實作計劃 (Implementation Plan)

> 6 階段，總計 ~24 週（6 個月）。一人全職或 2-3 人團隊。

---

## 階段總覽

```
Phase 0 ─ 基礎建設     (2 週)  建立專案骨架、張量庫最小原型
Phase 1 ─ 模型載入     (4 週)  權重轉換工具、mmap 載入、TTS 基本推理
Phase 2 ─ TTS 推理     (6 週)  TSLM + LocDiT + AudioVAE，可輸出語音
Phase 3 ─ 進階功能     (4 週)  Voice Design、語音複製、串流
Phase 4 ─ GPU + 量化   (4 週)  CUDA 後端、Q4 量化、效能優化
Phase 5 ─ 打磨釋出     (4 週)  API 穩定、綁定、跨平台、文件
```

---

## Phase 0 — 基礎建設 (Week 1-2)

### 目標
- 專案可編譯、可執行
- 張量庫支援基本的 matmul/add/softmax/norm（純 C 正確性優先）
- 可從 Python 權重轉換工具匯出最小測試模型

### 任務

| ID | 任務 | 檔案 | 預計工時 |
|----|------|------|---------|
| P0-01 | 初始化 CMake 建置系統 + Makefile 備援 | `CMakeLists.txt`, `Makefile` | 4h |
| P0-02 | 定義 Tensor 結構與基本操作 API | `include/tensor.h` | 4h |
| P0-03 | 實作 Tensor 建立/釋放/複製/reshape | `src/tensor.c` | 6h |
| P0-04 | 實作 CPU matmul (三重迴圈) | `src/tensor.c` | 4h |
| P0-05 | 實作 element-wise ops (add, mul, scale) | `src/tensor.c` | 3h |
| P0-06 | 實作 softmax + layernorm + rmsnorm | `src/tensor.c` | 6h |
| P0-07 | 實作 silu + rotary_emb | `src/tensor.c` | 4h |
| P0-08 | 定義 `include/nn.h` 神經網路層型別 | `include/nn.h` | 3h |
| P0-09 | 實作 platform.h 平台抽象層 | `include/platform.h`, `src/platform.c` | 4h |
| P0-10 | Arena allocator 實作 | `src/utils.c` | 3h |
| P0-11 | Python 權重轉換腳本 (最小原型) | `scripts/convert_weights.py` | 8h |
| P0-12 | 撰寫 Tensor 測試 | `tests/test_tensor.c` | 4h |
| P0-13 | 撰寫 CLI 骨架 (argparse) | `src/main.c` | 4h |
| P0-14 | 建立 model.h 結構定義 | `include/model.h` | 4h |
| P0-15 | 實作 `voxcpm.h` 公開 API (空殼) | `include/voxcpm.h`, `src/model.c` | 4h |

**Phase 0 檢查點**: `tensor_matmul` 正確性測試通過、weights 可轉換、CLI 可解析參數

---

## Phase 1 — 模型載入 (Week 3-6)

### 目標
- 完整的權重轉換管線 (PyTorch → .vxcpm 二進位)
- mmap 權重載入
- 模型結構可正確建立

### 任務

| ID | 任務 | 檔案 | 預計工時 |
|----|------|------|---------|
| P1-01 | 分析 VoxCPM2 原始 safetensors 結構 | `scripts/` | 8h |
| P1-02 | 完整實作 convert_weights.py (全部子模型) | `scripts/convert_weights.py` | 16h |
| P1-03 | 定義 .vxcpm 二進位權重格式 | `docs/WEIGHT_FORMAT.md` | 4h |
| P1-04 | 實作權重檔案 header 解析 | `src/model.c` | 6h |
| P1-05 | 實作 mmap 權重載入 (platform 包裝) | `src/model.c` | 6h |
| P1-06 | 實作權重驗證 (magic number, checksum) | `src/model.c` | 3h |
| P1-07 | 定義 LocEnc 結構與 forward prototype | `include/model.h`, `src/loc_enc.c` | 6h |
| P1-08 | 定義 TSLM 結構 (24 Layer) | `include/nn.h`, `src/tslm.c` | 8h |
| P1-09 | 定義 RALM 結構 (4 Layer) | `include/model.h`, `src/ralm.c` | 6h |
| P1-10 | 定義 LocDiT 結構 | `include/model.h`, `src/loc_dit.c` | 8h |
| P1-11 | 定義 AudioVAE V2 結構 | `include/model.h`, `src/audio_vae.c` | 8h |
| P1-12 | 實作 tokenizer (BPE) | `include/model.h`, `src/tokenizer.c` | 8h |
| P1-13 | Kv cache 初始化 | `src/tslm.c` | 4h |
| P1-14 | 實作模型載入測試 | `tests/test_model_loader.c` | 4h |
| P1-15 | 權重下載腳本 | `scripts/download_model.sh` | 2h |

**Phase 1 檢查點**: 模型載入成功，所有 layer 權重正確對應

---

## Phase 2 — TTS 推理 (Week 7-12)

### 目標
- 完整 TTS 管線可執行
- 第一次可聽到真實語音輸出
- 與 Python 版本交叉驗證正確性

### 任務

| ID | 任務 | 檔案 | 預計工時 |
|----|------|------|---------|
| P2-01 | 實作 LocEnc forward pass | `src/loc_enc.c` | 8h |
| P2-02 | 實作 TSLM forward (transformer block × 24) | `src/tslm.c` | 24h |
| P2-03 | 實作 KV cache 管理 (append + reuse) | `src/tslm.c` | 8h |
| P2-04 | 實作 autoregressive decoding loop | `src/tslm.c` | 8h |
| P2-05 | 實作 SwiGLU FFN | `src/nn.c` | 4h |
| P2-06 | 實作 RoPE (precompute + apply) | `src/nn.c` | 6h |
| P2-07 | 實作 RALM forward (cross-attention) | `src/ralm.c` | 8h |
| P2-08 | 實作 LocDiT diffusion transformer | `src/loc_dit.c` | 16h |
| P2-09 | 實作 DDIM sampler | `src/sampler.c` | 8h |
| P2-10 | 實作 CFG (classifier-free guidance) | `src/loc_dit.c` | 4h |
| P2-11 | 實作 AudioVAE V2 decoder (1D conv + upsampling) | `src/audio_vae.c` | 16h |
| P2-12 | 實作 Snake 激活函數 | `src/audio_vae.c` | 2h |
| P2-13 | 實作 WAV I/O | `src/audio.c` | 4h |
| P2-14 | 實作 post-processing (denoise, normalize) | `src/audio.c` | 4h |
| P2-15 | 整合推理管線: tokenizer → LocEnc → TSLM → ... → WAV | `src/model.c` | 8h |
| P2-16 | TTS 整體驗證 (與 Python 版本對照) | `tests/` | 8h |

**Phase 2 檢查點**: `voxcpm2-c tts -t "Hello" -o hello.wav` 輸出可聽語音

---

## Phase 3 — 進階功能 (Week 13-16)

### 目標
- Voice Design（語音描述引導）
- Controllable Cloning（參考音檔複製）
- Ultimate Cloning（參考音檔+逐字稿）
- 串流輸出

### 任務

| ID | 任務 | 檔案 | 預計工時 |
|----|------|------|---------|
| P3-01 | 實作 AudioVAE V2 encoder (clone 需要 encode reference) | `src/audio_vae.c` | 12h |
| P3-02 | 實作 reference audio 載入與 preprocess | `src/audio.c` | 4h |
| P3-03 | 實作 voice design (description 前綴處理) | `src/model.c` | 4h |
| P3-04 | 實作 controllable cloning pipeline | `src/model.c`, `src/ralm.c` | 12h |
| P3-05 | 實作 ultimate cloning (prompt continuation) | `src/model.c`, `src/ralm.c` | 8h |
| P3-06 | 實作 streaming 輸出 (callback 模式) | `src/model.c` | 8h |
| P3-07 | CLI clone 子命令 | `src/main.c` | 4h |
| P3-08 | CLI design 子命令 | `src/main.c` | 2h |
| P3-09 | CLI stream 子命令 | `src/main.c` | 4h |
| P3-10 | 進階功能測試 | `tests/` | 8h |

**Phase 3 檢查點**: 語音複製品質與 Python 版本一致

---

## Phase 4 — GPU + 量化 (Week 17-20)

### 目標
- CUDA 後端加速
- Q4 量化推理
- 多執行緒 CPU 加速

### 任務

| ID | 任務 | 檔案 | 預計工時 |
|----|------|------|---------|
| P4-01 | 設計 GPU/CPU 後端抽象層 | `include/tensor.h` | 6h |
| P4-02 | 實作 CUDA matmul kernel | `src/tensor_cuda.cu` | 12h |
| P4-03 | 實作 CUDA element-wise ops | `src/tensor_cuda.cu` | 6h |
| P4-04 | 實作 CUDA softmax + layernorm | `src/tensor_cuda.cu` | 8h |
| P4-05 | 實作 GPU memory pool | `src/tensor_cuda.cu` | 6h |
| P4-06 | 實作 GPU KV cache | `src/tensor_cuda.cu` | 6h |
| P4-07 | 實作 Q4 反量化 (CPU) | `src/tensor.c` | 8h |
| P4-08 | 實作 Q4 反量化 (CUDA) | `src/tensor_cuda.cu` | 6h |
| P4-09 | 量化腳本 | `scripts/quantize.py` | 8h |
| P4-10 | OpenMP 多執行緒加速 | `src/tensor.c` | 6h |
| P4-11 | SIMD 向量化 (AVX2/NEON) | `src/tensor.c` | 8h |
| P4-12 | 效能基準測試 | `benchmarks/bench_rtf.c` | 4h |
| P4-13 | GPU 記憶體壓力測試 | `tests/` | 4h |

**Phase 4 檢查點**: GPU RTF ≤ 0.5, CPU RTF ≤ 2.0

---

## Phase 5 — 打磨釋出 (Week 21-24)

### 目標
- 穩定的公開 C API
- Python/Rust binding
- 跨平台支援
- 完整文件

### 任務

| ID | 任務 | 檔案 | 預計工時 |
|----|------|------|---------|
| P5-01 | API review + 穩定性測試 | `include/voxcpm.h` | 8h |
| P5-02 | Python ctypes binding | `python/voxcpm2.py` | 8h |
| P5-03 | Python binding 測試 | `tests/test_python_binding.py` | 4h |
| P5-04 | Rust FFI binding | `rust/` | 8h |
| P5-05 | Windows 支援 (MSVC 編譯) | `CMakeLists.txt` | 8h |
| P5-06 | macOS 支援 | `CMakeLists.txt` | 4h |
| P5-07 | CI 設定 (GitHub Actions, 3平台) | `.github/workflows/` | 8h |
| P5-08 | 記憶體安全檢查 (ASAN, valgrind) | `tests/` | 4h |
| P5-09 | 撰寫使用者文件 (README, man page) | `docs/` | 8h |
| P5-10 | 範例程式 (minimal, clone, stream) | `examples/` | 4h |
| P5-11 | 壓力測試 (長文字、多輪) | `tests/` | 4h |
| P5-12 | 版本標記 + changelog | 專案根目錄 | 2h |

**Phase 5 檢查點**: v1.0.0 釋出

---

## 里程碑時間線

```
Week 2  M1: 專案可建置 + Tensor ops 正確
        ───────────────────■──────────────────
Week 6  M2: 模型載入成功
        ─────────────────────────■────────────
Week 12 M3: 第一個語音輸出 (TTS 可用)
        ──────────────────────────────────■───
Week 16 M4: Voice Design + Cloning 可用
        ─────────────────────────────────────■
Week 20 M5: GPU 加速 + Q4 量化
        ────────────────────────────────────────■
Week 24 M6: v1.0.0 正式釋出
        ───────────────────────────────────────────■
```

---

## 相依圖

```
scripts/convert_weights.py  ← 來自 Python VoxCPM2
         │
         ▼  .vxcpm binary
    src/model.c (model loader)
         │
    ┌────┴────┬────────┬────────┬────────┐
    ▼         ▼        ▼        ▼        ▼
 loc_enc.c  tslm.c  ralm.c  loc_dit.c  audio_vae.c
    │         │        │        │          │
    └─────────┴────────┴────────┴──────────┘
                        │
                   src/model.c (pipeline)
                        │
                    ┌───┴───┐
                    ▼       ▼
                src/main.c  include/voxcpm.h
                (CLI)       (C API)
                        │
                    ┌───┴───┐
                    ▼       ▼
               python/     rust/
               binding     binding
```

---

## 風險管理

| 風險 | 影響 | 機率 | 緩解 |
|------|------|------|------|
| AudioVAE V2 實作困難 | 高 | 中 | 先簡化為 16kHz 輸出，48kHz 升頻後續優化 |
| 擴散模型收斂不穩 | 高 | 低 | 與 Python 版本每一步對照數值 |
| CUDA kernel 除錯耗時 | 中 | 高 | 先用 CPU 正確性驗證再移植 CUDA |
| 量化品質下降 | 中 | 中 | Q8 作為備援方案，Q4 需要 calibrate |
| 權重格式設計變更 | 中 | 低 | 預留 header version 欄位 |
| 記憶體不足 (32-bit) | 低 | 低 | 支援檔案 mmap 分段載入 |

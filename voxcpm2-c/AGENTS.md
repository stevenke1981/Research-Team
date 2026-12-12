# VoxCPM2-C — Agent 工作指引

> 此文件為 AI 代理工具（Codex/OpenCode/Claude Code 等）的專案操作指南。
> 目標：以純 C 語言重寫 VoxCPM2 TTS 模型推理引擎。

---

## 1. 專案定位

**VoxCPM2-C** 是一個純 C 語言的 VoxCPM2 推理引擎實作，參考 `llama.c` / `whisper.cpp` 的成功模式。
核心價值：無 Python 依賴、單一二進位檔、跨平台 CPU/GPU 支援。

### 專案守則

1. **純 C 優先** — C11 標準，避免 C++ 特性（除非 ggml 後端使用 .cu 檔案）
2. **零外部依賴** — 不依賴 Python / PyTorch / TensorFlow / ONNX Runtime
3. **可移植** — 目標平台：Linux x86_64/aarch64, macOS arm64, Windows x86_64
4. **最小驚奇** — API 設計遵循簡潔、可預測原則
5. **效能意識** — 每個 hot path 都需注意 cache locality 與 SIMD 向量化

---

## 2. 專案結構

```
voxcpm2-c/                # 專案根目錄
├── AGENTS.md             # ← 你正在讀的這份：給 AI 代理的工作指引
├── TEAM-C.md             # C 語言開發團隊協作規則（C 語言特有的 coding style）
├── spec.md               # 完整規格書
├── plan.md               # 實作計劃（6 階段）
├── todos.md              # 任務清單
├── test.md               # 測試計劃
├── final.md              # 最終交付文件
├── CMakeLists.txt        # 建置系統 (CMake)
├── Makefile              # 備援 GNU Make
│
├── include/              # 公開與私用標頭檔
│   ├── voxcpm.h          # 公開 C API（給外部使用）
│   ├── tensor.h          # 張量資料結構與運算
│   ├── nn.h              # 神經網路層
│   ├── model.h           # 模型結構
│   ├── audio.h           # 音訊 I/O
│   ├── sampler.h         # 擴散採樣器
│   └── platform.h        # 平台抽象層
│
├── src/                  # 原始碼
│   ├── main.c            # CLI 入口
│   ├── tensor.c          # 張量運算 (CPU)
│   ├── tensor_cuda.cu    # 張量運算 (CUDA)
│   ├── nn.c              # Transformer、attention、FFN
│   ├── model.c           # 模型載入、推理管線
│   ├── loc_enc.c         # Local Encoder
│   ├── tslm.c            # Text-Speech LM (MiniCPM-4, 24層)
│   ├── ralm.c            # Reference-Aware LM
│   ├── loc_dit.c         # Local Diffusion Transformer
│   ├── audio_vae.c       # AudioVAE V2 解碼器
│   ├── audio.c           # WAV I/O
│   ├── tokenizer.c       # BPE tokenizer
│   ├── sampler.c         # Diffusion sampler
│   └── utils.c           # 通用工具函式
│
├── tests/                # 測試
│   ├── test_tensor.c
│   ├── test_nn.c
│   ├── test_model_loader.c
│   └── test_audio_vae.c
│
├── scripts/              # 工具腳本
│   ├── convert_weights.py  # PyTorch → 二進位權重轉換
│   ├── quantize.py         # 量化工具
│   └── download_model.sh   # 模型下載
│
├── models/               # 權重檔案（轉換後）
│
├── examples/             # 使用範例
│   ├── tts_minimal.c
│   └── voice_clone.c
│
└── docs/                 # 技術文件
    ├── ARCHITECTURE.md
    └── WEIGHT_FORMAT.md
```

---

## 3. 模型架構（給 AI 代理的理解指引）

VoxCPM2 非一般 TTS 模型，而是由 **4 個子模型** 組成的管線：

```
LocEnc (1層) → TSLM (24層) → [RALM (4層)] → LocDiT (擴散) → AudioVAE V2
```

### 3.1 各元件角色

| 元件 | 層數 | 參數量 | 類型 | 角色 |
|------|------|--------|------|------|
| **LocEnc** | 1 | ~10M | Transformer enc | 將文字 token 編碼為局部特徵 |
| **TSLM** | 24 | ~1.8B | Decoder (MiniCPM-4) | 核心語言模型，生成語音潛變量 |
| **RALM** | 4 | ~150M | Cross-attn decoder | 參考音檔的 cross-attention |
| **LocDiT** | 8 | ~200M | Diffusion Transformer | 擴散去噪，細化語音品質 |
| **AudioVAE V2** | — | ~50M | VAE + 1D conv | 16kHz latent → 48kHz 波形 |

### 3.2 關鍵實作注意事項

```c
// 1. KV Cache 是所有模型共用的效能關鍵
//    TSLM 與 RALM 都需要
//    預設 cache 長度: 2048 tokens
//    使用 circular buffer 避免重複配置

// 2. SwiGLU FFN (MiniCPM-4)
//    FFN(x) = (silu(xW1) ⊙ xW3) × W2
//    三個權重矩陣，而非傳統兩個

// 3. RoPE (旋轉位置編碼)
//    需要實作 precompute_freqs_cis()
//    支援動態延展 (NTK-aware scaling)

// 4. Diffusion LoDiT
//    使用 zero-SNR 噪聲調度
//    DDIM 採樣器，預設 10 步即可
//    支援 CFG (Classifier-Free Guidance)

// 5. AudioVAE V2
//    非對稱編解碼架構
//    編碼: 16kHz 輸入
//    解碼: 48kHz 輸出 (內建升頻)
//    使用 Snake 激活函數 (非標準)
```

---

## 4. 張量庫設計策略

由於無外部依賴，必須自行實作張量運算。策略如下：

### 4.1 第一階段：CPU 參考實作

```c
// 直接了當的 CPU 實作，三重迴圈，不優化
// 目標：先用正確性驗證，再談效能
void tensor_matmul_cpu(Tensor* a, Tensor* b, Tensor* out) {
    int M = a->shape[0];
    int K = a->shape[1];
    int N = b->shape[1];

    for (int i = 0; i < M; i++) {
        for (int j = 0; j < N; j++) {
            float sum = 0.0f;
            for (int k = 0; k < K; k++) {
                sum += tensor_get(a, i, k) * tensor_get(b, k, j);
            }
            tensor_set(out, i, j, sum);
        }
    }
}
```

### 4.2 第二階段：純 C 微優化

- 使用 `restrict` 關鍵字告訴編譯器無別名
- 迴圈交換 (loop interchange) 改善 cache
- `#pragma omp parallel for` 多執行緒
- 手動 unroll

### 4.3 第三階段：SIMD 向量化

```c
#if defined(__AVX2__)
    #include <immintrin.h>
    // AVX2 向量化 matmul
#elif defined(__ARM_NEON)
    #include <arm_neon.h>
    // NEON 向量化
#elif defined(__SSE3__)
    #include <pmmintrin.h>
    // SSE3 向量化
#endif
```

### 4.4 第四階段：CUDA

`tensor_cuda.cu` — 使用 CUDA 核心進行 GPU 加速。

---

## 5. 常見 AI 代理開發模式

### 5.1 當被要求新增一個 Layer

```c
// 步驟：
// 1. 在 include/nn.h 定義 layer 結構
// 2. 在 src/nn.c 實作 forward
// 3. 在 src/model.c 註冊到模型初始化流程
// 4. 在 tests/test_nn.c 加入測試
// 5. 在 scripts/convert_weights.py 加入權重轉換
```

### 5.2 當需要除錯

```c
// 使用 VOXCPM_DEBUG 巨集進行條件編譯
#ifdef VOXCPM_DEBUG
    #define DEBUG_PRINT(fmt, ...) \
        fprintf(stderr, "[DEBUG %s:%d] " fmt, __FILE__, __LINE__, ##__VA_ARGS__)
#else
    #define DEBUG_PRINT(fmt, ...) ((void)0)
#endif

// Tensor dump 輔助
void tensor_print_shape(const Tensor* t);
void tensor_print_stats(const Tensor* t);  // min, max, mean, std
```

### 5.3 當處理記憶體

```c
// 所有張量配置使用 arena allocator 統一管理
typedef struct {
    void* pool;          // 預先分配的大塊記憶體
    size_t total_size;
    size_t offset;       // 當前偏移
} Arena;

// 優點：避免記憶體碎片，釋放只需 reset offset
// 缺點：無法個別 free，適合一次 forward 就釋放的場景
void* arena_alloc(Arena* arena, size_t size);
void arena_reset(Arena* arena);  // O(1) 釋放
```

---

## 6. 編譯與執行

```bash
# Debug 建置
cmake -B build -DCMAKE_BUILD_TYPE=Debug -DVOXCPM_CUDA=OFF
cmake --build build -j4

# Release 建置 (CPU)
cmake -B build -DCMAKE_BUILD_TYPE=Release -DVOXCPM_CUDA=OFF
cmake --build build -j4

# Release 建置 (含 CUDA)
cmake -B build -DCMAKE_BUILD_TYPE=Release -DVOXCPM_CUDA=ON
cmake --build build -j4

# 執行
./build/voxcpm2-c tts -t "Hello World" -o hello.wav -m models/voxcpm2-q4.bin
```

---

## 7. 測試

```bash
# 執行所有測試
ctest --test-dir build

# 單個測試
./build/tests/test_tensor
./build/tests/test_nn

# 記憶體檢查
valgrind --tool=memcheck ./build/tests/test_tensor

# 簡單正確性驗證
./build/voxcpm2-c tts -t "Hello" -o /tmp/test.wav && \
    ffprobe /tmp/test.wav 2>&1 | grep -q "48000 Hz" && \
    echo "PASS"
```

---

## 8. 溝通規則

- 回答使用 **繁體中文 (zh-TW)** 為主，技術術語保留英文
- 修改任何 .h 檔時，同時更新對應的 .c 檔
- 新增權重結構時，同時更新 `convert_weights.py`
- 不發明不存在的函式 — 若需新功能，先在對應 .h 宣告，再 .c 實作
- 張量維度錯誤是最常見的 bug — 每次 forward 前檢查 shape 相容性

---

## 9. 參考資源

| 資源 | 連結 |
|------|------|
| VoxCPM2 HuggingFace | https://huggingface.co/openbmb/VoxCPM2 |
| VoxCPM2 GitHub | https://github.com/OpenBMB/VoxCPM |
| VoxCPM2 論文 | https://arxiv.org/abs/2509.24650 |
| llama.c (參考風格) | https://github.com/karpathy/llama2.c |
| llama.cpp (ggml) | https://github.com/ggerganov/llama.cpp |
| whisper.cpp (ggml) | https://github.com/ggerganov/whisper.cpp |
| ggml tensor lib | https://github.com/ggerganov/ggml |

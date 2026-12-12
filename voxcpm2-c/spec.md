# VoxCPM2-C — C 語言完整重寫 TTS 引擎

## 專案規格書 (Specification)

---

### 1. 專案概述

**專案名稱**: VoxCPM2-C
**目標**: 以純 C 語言完整重寫 OpenBMB VoxCPM2 TTS 模型（2B 參數）的推理引擎，實現無 Python 依賴、高效能、跨平台的文字轉語音與語音複製桌面應用。
**設計哲學**: 參考 `llama.c` / `llama.cpp` / `whisper.cpp` 的成功模式 — 單一 C 檔案或精簡模組、無外部框架依賴、CPU/GPU 雙後端、純 C 可編譯。

**核心模型**: VoxCPM2 — Tokenizer-free Diffusion Autoregressive TTS
- 架構: MiniCPM-4 (2B) + AudioVAE V2
- 語言: 30 種
- 輸出: 48kHz
- 授權: Apache-2.0

---

### 2. 功能需求 (Functional Requirements)

| ID | 功能 | 說明 | 優先級 |
|----|------|------|--------|
| F1 | **文字轉語音 (TTS)** | 輸入文字，輸出 48kHz WAV | P0 |
| F2 | **語音設計 (Voice Design)** | 以自然語言描述生成新語音 | P0 |
| F3 | **語音複製 (Controllable Cloning)** | 參考音檔 + 文字 → 複製語音 | P0 |
| F4 | **終極複製 (Ultimate Cloning)** | 參考音檔 + 逐字稿 → 最高保真 | P1 |
| F5 | **串流輸出 (Streaming)** | Chunk-by-chunk 即時生成 | P1 |
| F6 | **C API** | 提供穩定 C API 供其他語言嵌入 | P0 |
| F7 | **Python binding** | 透過 ctypes/cffi 提供 Python 介面 | P1 |
| F8 | **Rust binding** | 透過 FFI 提供 Rust 介面 | P2 |
| F9 | **WebAssembly** | 編譯為 WASM 在瀏覽器執行 | P2 |

---

### 3. 非功能性需求

| ID | 需求 | 目標 |
|----|------|------|
| N1 | **CPU 推理** | RTF ≤ 2.0 on modern x86 CPU (無 GPU) |
| N2 | **GPU 加速** | CUDA 後端, RTF ≤ 0.3 on RTX 4090 |
| N3 | **記憶體** | 模型載入: ≤ 6 GB RAM (Q4) / ≤ 10 GB (FP16) |
| N4 | **二進位檔大小** | ≤ 5 MB (不含權重) |
| N5 | **無外部依賴** | 僅需 C11 編譯器 + CUDA (可選), 無 Python/PyTorch |
| N6 | **跨平台** | Linux (主要) / macOS / Windows |
| N7 | **啟動時間** | 模型載入 ≤ 5 秒 (從 mmap 權重) |
| N8 | **數值精度** | 支援 FP32 / FP16 / Q4 量化推理 |

---

### 4. 系統架構

```
┌──────────────────────────────────────────────────────┐
│                    VoxCPM2-C                          │
│                                                       │
│  ┌──────────────┐   ┌────────────────────────────┐   │
│  │   CLI (main) │   │   C API (voxcpm.h)         │   │
│  │   argp/getopt│   │   voxcpm_create()           │   │
│  │              │   │   voxcpm_generate()          │   │
│  │              │   │   voxcpm_stream()            │   │
│  └──────┬───────┘   └───────────┬────────────────┘   │
│         │                       │                     │
│         └───────────┬───────────┘                     │
│                     │                                 │
│              ┌──────┴──────┐                          │
│              │  Inference  │                          │
│              │  Pipeline   │                          │
│              └──────┬──────┘                          │
│                     │                                 │
│     ┌───────────────┼───────────────┐                 │
│     ▼               ▼               ▼                 │
│  ┌────────┐   ┌────────┐   ┌────────────────┐        │
│  │ Tensor │   │ GGML   │   │ CUDA Kernels   │        │
│  │ Ops    │   │ Backend│   │ (可選)          │        │
│  │ (CPU)  │   │        │   │                │        │
│  └────────┘   └────────┘   └────────────────┘        │
│                                                       │
│  ┌──────────────────────────────────────────────┐    │
│  │           Model Components                    │    │
│  │  ┌────────┐ ┌──────┐ ┌──────┐ ┌──────────┐ │    │
│  │  │LocEnc  │ │TSLM  │ │RALM  │ │ LocDiT   │ │    │
│  │  │(1層)   │ │(24層) │ │(4層)  │ │(擴散)    │ │    │
│  │  └────────┘ └──────┘ └──────┘ └──────────┘ │    │
│  │  ┌────────────────────────┐ ┌────────────┐  │    │
│  │  │ AudioVAE V2 解碼器     │ │ Tokenizer  │  │    │
│  │  │ (16kHz→48kHz 升頻)     │ │ (BPE)      │  │    │
│  │  └────────────────────────┘ └────────────┘  │    │
│  └──────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────┘
```

#### 4.1 目錄結構

```
voxcpm2-c/
├── CMakeLists.txt           # 主建置檔
├── Makefile                 # GNU Make 備援
├── scripts/
│   ├── convert_weights.py   # PyTorch → 自訂 .vxcpm 二進位權重
│   ├── download_model.sh    # 下載原始權重
│   └── quantize.py          # FP16 → Q4 量化工具
├── include/
│   ├── voxcpm.h             # 公開 C API (主標頭)
│   ├── tensor.h             # 張量資料結構 + 運算
│   ├── nn.h                 # 神經網路層 (attention, FFN, norm)
│   ├── model.h              # 模型結構定義
│   ├── audio.h              # 音訊 I/O
│   ├── sampler.h            # 擴散採樣器
│   └── platform.h           # 平台抽象層
├── src/
│   ├── main.c               # CLI 入口
│   ├── tensor.c             # 張量運算實作 (CPU)
│   ├── tensor_cuda.cu       # 張量運算 (CUDA)
│   ├── nn.c                 # Transformer 層實作
│   ├── model.c              # 模型載入 + 推理管線
│   ├── loc_enc.c            # Local Encoder
│   ├── tslm.c               # Text Speech Language Model
│   ├── ralm.c               # Reference-Aware LM
│   ├── loc_dit.c            # Local Diffusion Transformer
│   ├── audio_vae.c          # AudioVAE V2
│   ├── audio.c              # WAV I/O (std C11)
│   ├── tokenizer.c          # BPE tokenizer
│   ├── sampler.c            # DDIM / PNDM 採樣器
│   ├── utils.c              # 通用工具
│   └── platform.c           # 平台相關
├── tests/
│   ├── test_tensor.c
│   ├── test_nn.c
│   ├── test_model_loader.c
│   ├── test_tokenizer.c
│   └── test_audio_vae.c
├── models/                  # 權重檔案 (轉換後)
│   ├── voxcpm2-q4.bin      # Q4 量化權重
│   └── voxcpm2-f16.bin     # FP16 權重
├── examples/
│   ├── tts_minimal.c       # 最小 TTS 範例
│   ├── stream_demo.c       # 串流範例
│   └── voice_clone.c       # 語音複製範例
└── docs/
    ├── ARCHITECTURE.md      # 架構設計
    ├── WEIGHT_FORMAT.md     # 權重格式規格
    └── PORTING_GUIDE.md     # 移植筆記
```

---

### 5. 模型架構實作方案

#### 5.1 張量函式庫 (Tensor Library)

VoxCPM2-C 的核心是輕量張量運算層，支援 CPU 和 GPU：

```c
// include/tensor.h
typedef struct {
    float* data;
    int* shape;      // [N, C, H, W] 或 [batch, seq, dim]
    int ndim;
    int64_t stride[4];
    size_t size;     // 總元素數
    bool is_cuda;    // 是否在 GPU 上
} Tensor;

// 基本運算 (所有後端)
Tensor* tensor_create(int ndim, int* shape);
void tensor_free(Tensor* t);
void tensor_copy(Tensor* dst, Tensor* src);
void tensor_reshape(Tensor* t, int ndim, int* shape);

// 密集運算
void tensor_matmul(Tensor* a, Tensor* b, Tensor* out);
void tensor_add(Tensor* a, Tensor* b, Tensor* out);
void tensor_mul(Tensor* a, Tensor* b, Tensor* out);
void tensor_scale(Tensor* t, float s);
void tensor_softmax(Tensor* t, int axis);
void tensor_layer_norm(Tensor* x, Tensor* weight, Tensor* bias, float eps);
void tensor_rms_norm(Tensor* x, Tensor* weight, float eps);
void tensor_rotary_emb(Tensor* q, Tensor* k, int pos, int dim);
void tensor_silu(Tensor* x);

// 擴散專用
void tensor_ddim_step(Tensor* x_t, Tensor* pred, int t, Tensor* noise, float* alphas);
```

#### 5.2 Transformer 層

```c
// include/nn.h
typedef struct {
    // 注意力權重
    Tensor* wq, *wk, *wv, *wo;
    // FFN 權重 (SwiGLU)
    Tensor* w1, *w2, *w3;
    // LayerNorm 權重
    Tensor* rms_att;
    Tensor* rms_ffn;
    // 超參數
    int d_model;
    int n_heads;
    int n_kv_heads;
    int d_ff;
    float rope_theta;
} TransformerBlock;

void transformer_block_forward(
    TransformerBlock* block,
    Tensor* x,              // [batch, seq, d_model]
    Tensor* cache_k,        // KV cache
    Tensor* cache_v,
    Tensor* mask,           // attention mask
    Tensor* out
);
```

#### 5.3 VoxCPM2 完整模型

```c
// include/model.h
typedef struct {
    // 子模型
    LocEnc* loc_enc;                // Local Encoder
    TSLM* tslm;                     // Text Speech LM (MiniCPM-4 骨幹, 24層)
    RALM* ralm;                     // Reference-Aware LM (4層)
    LocDiT* loc_dit;                // Local Diffusion Transformer
    AudioVAE* audio_vae;            // AudioVAE V2

    // 嵌入層
    Tensor* text_embed;             // 文字嵌入
    Tensor* audio_embed;            // 音頻嵌入 (promt)
    Tensor* pos_embed;              // 位置編碼

    // 超參數
    VoxCPMConfig config;
} VoxCPMModel;

// 推理選項
typedef struct {
    const char* text;
    const char* reference_wav;      // 參考音檔路徑 (可為 NULL)
    const char* prompt_text;        // 參考逐字稿 (可為 NULL)
    const char* voice_design;       // 語音描述 (可為 NULL)
    float cfg_value;                // 2.0
    int inference_timesteps;        // 10
    bool streaming;                 // 串流模式
    int sample_rate;                // 48000
} VoxCPMGenConfig;

// 推理結果
typedef struct {
    float* audio;                   // PCM samples
    int num_samples;
    int sample_rate;
} VoxCPMOutput;
```

---

### 6. 權重轉換流程

```
Python (原始)                              C (推理)
─────────────────                      ──────────────
VoxCPM2 PyTorch    ──convert_weights.py──►  voxcpm2-f16.bin
  (safetensors)                              │
       │                                       ├── 模型結構 (JSON 描述)
       │                                       ├── 權重資料 (binary)
       │                                       │   [header][layer_0]...[layer_N]
       │                                       │  每層: {type, dims, data}
       │                                       │
       ├──quantize.py──►  voxcpm2-q4.bin
                           (Q4 量化, ~4GB)
```

**權重二進位格式**:
```
┌─────────────────────────────┐
│ Magic: "VXCPM2" (8 bytes)  │
│ Version: uint32             │
│ NumLayers: uint32           │
│ Config: JSON string length + data │
│ ┌─────────────────────────┐ │
│ │ Layer 0: header + data  │ │
│ │ Layer 1: header + data  │ │
│ │ ...                     │ │
│ │ Layer N: header + data  │ │
│ └─────────────────────────┘ │
│ AudioVAE V2 weights        │
└─────────────────────────────┘
```

---

### 7. 推理管線細節

#### 7.1 TTS 推理流程

```
text_input
    │
    ▼
┌──────────────┐
│  Tokenizer   │  BPE encoding
│  (C實作)      │
└──────┬───────┘
       │ token_ids: [1, n]
       ▼
┌──────────────┐
│  LocEnc      │  1 層 transformer
│  (位置編碼)   │  → local_features: [1, n, d]
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  TSLM        │  24 層 MiniCPM-4
│  (autoregressive) │  → text_latents: [1, n, d]
│  with KV cache     │
└──────┬───────┘
       │
       ▼
┌──────────────┐  ┌──────────────┐
│  RALM (若參考音檔) │  │  Skip (若無)  │
│  4層 cross-attn │  │              │
└──────┬───────┘  └──────┬───────┘
       │                 │
       ▼                 │
┌──────────────────────┐ │
│  LocDiT              │◄┘
│  Diffusion Transformer│
│  10~50 steps         │
│  (DDIM sampler)      │
└──────┬───────────────┘
       │ latent: [1, T, d_latent]
       ▼
┌──────────────┐
│  AudioVAE V2 │  16kHz latent → 48kHz waveform
│  Decoder     │  Non-causal 1D conv + upsampling
└──────┬───────┘
       │ audio: [1, samples]
       ▼
┌──────────────┐
│  Post-proc   │  Denoise, normalize
└──────┬───────┘
       │
       ▼
   48kHz WAV
```

#### 7.2 Voice Design 路徑

與 TTS 相同，但會在 text 前插入描述前綴：
```
text = "(A young woman, gentle voice)Hello, welcome!"
```
Tokenizer 直接處理，模型自動學習前綴引導。

#### 7.3 語音複製路徑

```
reference_wav ──► AudioVAE V2 ──► ref_latent
                    Encoder           │
                                      ▼
prompt_text ──► Tokenizer ──► TSLM ──► concat with main text
                                      │
                               LocDiT 參考 ref_latent
```

---

### 8. 平台後端

| 後端 | 目地 | 實作狀態 |
|------|------|---------|
| **CPU (參考)** | 純 C, 無外部依賴, 可移植 | ✅ 優先實作 |
| **GGML** | 高效 CPU + 自動向量化 | ⏳ 第二階段 |
| **CUDA** | NVIDIA GPU 加速 | ⏳ 第三階段 |
| **Metal** | Apple GPU (透過 ggml) | 🔮 未來 |
| **Vulkan** | 跨平台 GPU | 🔮 未來 |

---

### 9. 量化方案

| 格式 | 精度 | 模型大小 | 品質影響 |
|------|------|---------|---------|
| FP32 | 32-bit float | ~8 GB | 原始品質 |
| FP16 | 16-bit float | ~4 GB | 可忽略 |
| Q8 | 8-bit integer | ~2 GB | 極小 |
| **Q4** | **4-bit integer** | **~1 GB** | **輕微** |
| Q4_K | 4-bit (改進) | ~1.1 GB | 極輕微 |

> 推薦: Q4 平衡品質與大小，約 1GB 權重

---

### 10. C API 設計

```c
// include/voxcpm.h — 公開 API

#ifndef VOXCPM_H
#define VOXCPM_H

#include <stddef.h>
#include <stdbool.h>

#ifdef __cplusplus
extern "C" {
#endif

// ─── 錯誤碼 ───
typedef enum {
    VOXCPM_SUCCESS = 0,
    VOXCPM_ERR_LOAD_MODEL = -1,
    VOXCPM_ERR_INVALID_TEXT = -2,
    VOXCPM_ERR_INVALID_AUDIO = -3,
    VOXCPM_ERR_OOM = -4,
    VOXCPM_ERR_GPU = -5,
    VOXCPM_ERR_INTERNAL = -6,
} VoxCPMError;

// ─── 模型處理 ───
typedef struct VoxCPMModel VoxCPMModel;

typedef struct {
    const char* model_path;       // 權重檔案路徑
    int n_threads;                // 執行緒數 (CPU)
    bool use_gpu;                 // 啟用 GPU
    int gpu_device;               // GPU 裝置 ID
    const char* quantization;     // "q4", "f16", "f32"
} VoxCPMModelConfig;

// 建立/釋放模型
VoxCPMModel* voxcpm_create(const VoxCPMModelConfig* config, VoxCPMError* err);
void voxcpm_free(VoxCPMModel* model);

// ─── 生成設定 ───
typedef struct {
    const char* text;              // 輸入文字
    const char* reference_wav;     // 參考音檔路徑 (NULL = 不使用)
    const char* prompt_text;       // 參考音檔逐字稿 (NULL = 不使用)
    const char* voice_design;      // 語音描述 (NULL = 不使用)
    float cfg_value;               // CFG 強度 (建議 2.0)
    int inference_timesteps;       // 擴散步數 (建議 10)
    bool denoise;                  // 啟用降噪
    bool normalize;                // 啟用音量正規化
} VoxCPMGenConfig;

// ─── 產生語音 (同步) ───
typedef struct {
    float* samples;               // PCM 樣本 (由呼叫者 free)
    int num_samples;              // 樣本數
    int sample_rate;              // 採樣率 (48000)
} VoxCPMAudio;

VoxCPMError voxcpm_generate(
    VoxCPMModel* model,
    const VoxCPMGenConfig* config,
    VoxCPMAudio* output
);

void voxcpm_audio_free(VoxCPMAudio* audio);

// ─── 串流產生 ───
typedef void (*voxcpm_stream_callback)(float* chunk, int num_samples, void* user_data);

VoxCPMError voxcpm_generate_streaming(
    VoxCPMModel* model,
    const VoxCPMGenConfig* config,
    voxcpm_stream_callback callback,
    void* user_data
);

// ─── 工具函式 ───
const char* voxcpm_version(void);
const char* voxcpm_error_string(VoxCPMError err);
int voxcpm_gpu_available(void);
void voxcpm_set_log_level(int level);  // 0=quiet, 1=error, 2=info, 3=debug

#ifdef __cplusplus
}
#endif

#endif // VOXCPM_H
```

---

### 11. CLI 設計

```bash
voxcpm2-c [command] [options]

命令:
  tts         文字轉語音 (預設)
  clone       語音複製
  design      語音設計
  stream      串流模式
  info        模型/系統資訊
  convert     權重轉換 (呼叫 Python 腳本)

共用選項:
  -m, --model PATH       模型權重路徑 (預設: models/voxcpm2-q4.bin)
  -t, --text TEXT        輸入文字
  -o, --output FILE      輸出音檔路徑 (預設: output.wav)
  -r, --reference FILE   參考音檔 (複製模式)
  -p, --prompt-text TEXT 參考音檔逐字稿 (終極複製)
  -d, --description TEXT 語音描述 (設計模式)
  --cfg FLOAT            CFG 值 (預設: 2.0)
  --steps INT            擴散步數 (預設: 10)
  --cpu                  強制 CPU 模式
  --gpu                  強制 GPU 模式
  --threads INT          執行緒數 (預設: 4)
  --quant TYPE           量化類型 (q4/f16/f32)
  -v, --verbose          詳細輸出
  -q, --quiet            安靜模式

範例:
  voxcpm2-c tts -t "Hello world" -o hello.wav
  voxcpm2-c design -d "young woman, gentle" -t "Welcome" -o design.wav
  voxcpm2-c clone -t "複製語音" -r speaker.wav -o clone.wav
  voxcpm2-c clone -t "續接" -r ref.wav -p "逐字稿" -o ultimate.wav
  voxcpm2-c stream -t "長文字..."  # 即時播放
  voxcpm2-c info                     # 顯示系統狀態
```

---

### 12. Python 綁定 (ctypes)

```python
# voxcpm2.py — Python ctypes binding
import ctypes
import numpy as np

class VoxCPM2:
    def __init__(self, model_path="models/voxcpm2-q4.bin"):
        self.lib = ctypes.CDLL("libvoxcpm2.so")
        self.lib.voxcpm_create.restype = ctypes.c_void_p
        self.lib.voxcpm_create.argtypes = [ctypes.c_void_p, ctypes.c_void_p]

        config = self.lib.voxcpm_config_default()
        config.model_path = ctypes.c_char_p(model_path.encode())
        self.model = self.lib.voxcpm_create(config, None)

    def generate(self, text, output_path):
        config = self.lib.voxcpm_config_default()
        config.text = ctypes.c_char_p(text.encode())
        config.output_path = ctypes.c_char_p(output_path.encode())
        return self.lib.voxcpm_generate(self.model, config)
```

---

### 13. 版本發佈計劃

| 版本 | 功能 | 時間估計 |
|------|------|---------|
| **v0.1.0** | Tensor ops + 模型載入 + TTS 基本推理 (CPU) | 8 週 |
| **v0.2.0** | Voice Design + Controllable Cloning | 12 週 |
| **v0.3.0** | Ultimate Cloning + Streaming | 16 週 |
| **v0.4.0** | CUDA 後端 + 量化 (Q4/Q8) | 20 週 |
| **v1.0.0** | API 穩定 + Python binding + 跨平台 | 24 週 |
| **v1.1.0** | WASM 支援 + 進階優化 | 28 週 |

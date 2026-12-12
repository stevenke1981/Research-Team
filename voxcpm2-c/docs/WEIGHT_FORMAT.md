# VoxCPM2-C — 權重格式規格 (Weight Format Specification)

> 自訂二進位權重格式，副檔名 `.vxcpm`。設計目標：mmap 友善、零拷貝載入、支援多種量化類型。

---

## 1. 檔案格式總覽

```
.vxcpm 檔案結構 (big-endian 欄位標記為 BE，預設為 LE):

┌──────────────────────────────────────────────────────────────────┐
│  HEADER (256 bytes, fixed-size)                                  │
├──────────────────────────────────────────────────────────────────┤
│  LAYER INDEX (可變大小，num_layers + 1 個偏移量)                  │
├──────────────────────────────────────────────────────────────────┤
│  WEIGHT DATA (由 LAYER INDEX 指向的各 layer 權重資料)            │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Layer 0 (TSLM Layer 0)                                 │   │
│  │  ├── wq:    [d_model, d_model]                          │   │
│  │  ├── wk:    [d_model, d_kv * n_kv_heads]               │   │
│  │  ├── wv:    [d_model, d_kv * n_kv_heads]               │   │
│  │  ├── wo:    [d_model, d_model]                          │   │
│  │  ├── w1:    [d_model, d_ff]  (SwiGLU gate)             │   │
│  │  ├── w2:    [d_ff, d_model]  (SwiGLU down)             │   │
│  │  ├── w3:    [d_model, d_ff]  (SwiGLU up)               │   │
│  │  ├── rms_att: [d_model]                                 │   │
│  │  └── rms_ffn: [d_model]                                 │   │
│  ├── Layer 1 ...                                            │   │
│  ├── ...                                                    │   │
│  ├── LocEnc Layer                                           │   │
│  ├── RALM Layers (4)                                        │   │
│  ├── LocDiT Layers (8)                                      │   │
│  └── AudioVAE V2 weights                                    │   │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. Header 格式 (256 bytes)

```c
// 偏移 | 大小  | 欄位              | 說明
// ─────┼──────┼──────────────────┼────────────────────────
// 0    | 8    | magic            │ "VXCPM2\0" (簽名)
// 8    | 4    | version          │ 格式版本 (目前 = 1)
// 12   | 4    | num_layers       │ TSLM 層數 (預設 24)
// 16   | 4    | n_tslm_layers    │ TSLM 層數
// 20   | 4    | n_ralm_layers    │ RALM 層數 (預設 4)
// 24   | 4    | n_dit_layers     │ LocDiT 層數 (預設 8)
// 28   | 4    | d_model          │ 模型維度 (MiniCPM-4)
// 32   | 4    | d_ff             │ FFN 維度
// 36   | 4    | n_heads          │ 注意力頭數
// 40   | 4    | n_kv_heads       │ KV 頭數 (GQA)
// 44   | 4    | head_dim         │ 每頭維度
// 48   | 4    | max_seq_len      │ 最大序列長度 (2048)
// 52   | 4    | vocab_size       │ 詞彙表大小
// 56   | 4    | quant_type       │ 量化類型 (0=FP32,1=FP16,2=Q4,3=Q8)
// 60   | 4    | sample_rate      │ 輸出採樣率 (48000)
// 64   | 4    | audio_vae_dim    │ AudioVAE latent dim
// 68   | 4    | rope_theta       │ RoPE theta (預設 10000.0)
// 72   | 8    | checksum         │ xxhash64 檔案 checksum
// 80   | 4    | n_layer_groups   │ Layer group 數 (權重索引用)
// 84   | 172  | reserved         │ 保留 (填充至 256)
//
// 總計: 256 bytes

#define VOXCPM_MAGIC "VXCPM2\0"
#define VOXCPM_HEADER_SIZE 256

typedef struct {
    char     magic[8];
    uint32_t version;
    uint32_t num_tslm_layers;   // 24
    uint32_t num_ralm_layers;   // 4
    uint32_t num_dit_layers;    // 8
    uint32_t d_model;
    uint32_t d_ff;
    uint32_t n_heads;
    uint32_t n_kv_heads;
    uint32_t head_dim;
    uint32_t max_seq_len;
    uint32_t vocab_size;
    uint32_t quant_type;        // 0=FP32, 1=FP16, 2=Q4, 3=Q8
    uint32_t sample_rate;       // 48000
    uint32_t audio_vae_dim;
    float    rope_theta;
    uint64_t checksum;
    uint32_t num_layer_groups;
    uint8_t  reserved[172];
} __attribute__((packed)) VoxCPMHeader;
```

---

## 3. Layer Index 格式

Header 後緊接 layer index array：

```c
// num_layer_groups + 1 個 uint64_t 偏移量
// 第 i 個 entry 是第 i 個 layer group 的起始偏移
// 最後一個 entry 是檔案總大小
//
// Layer group 順序:
//   0 .. num_tslm_layers-1:       TSLM layers
//   num_tslm_layers:              LocEnc
//   num_tslm_layers+1 .. +4:      RALM layers (4)
//   num_tslm_layers+5 .. +12:     LocDiT layers (8)
//   最後:                          AudioVAE V2

typedef uint64_t LayerOffset;

// Layer index array 在檔案中的位置
// offset = VOXCPM_HEADER_SIZE (256)
// count = num_layer_groups + 1
// size = count * sizeof(uint64_t)
```

---

## 4. Layer Weight 格式

每個 layer group 包含多個 tensor。tensor 格式：

```c
// 每個 tensor:
// ┌──────────────┬─────────────────────────────────────┐
// │ Tensor Header│ Tensor Data                         │
// │ 24 bytes     │ (依 quant_type 而異)                │
// └──────────────┴─────────────────────────────────────┘

typedef struct {
    uint32_t name_hash;    // xxhash32 of tensor name (如 "wq", "wk" 等)
    uint32_t ndim;         // 維度數 (1, 2, 或 3)
    uint32_t dims[3];      // 各維度大小
    uint32_t quant_type;   // 此 tensor 的量化類型 (0=FP32, 1=FP16, 2=Q4)
    // 後接:
    //   quant_type=0 (FP32): ndim 個 dims + float32 data
    //   quant_type=1 (FP16): ndim 個 dims + float16 data
    //   quant_type=2 (Q4):  ndim 個 dims + Q4Block data
} __attribute__((packed)) TensorHeader;

// FP16 格式
typedef uint16_t float16;  // IEEE 754 half-precision

// Q4 格式 (每個 block 包含 32 個 weights)
#define Q4_BLOCK_SIZE 32
typedef struct {
    uint8_t  q4[16];       // 32 個 4-bit values packed in 16 bytes
    float16  scale;        // scale factor (FP16)
    float16  min_val;      // minimum value (FP16)
} __attribute__((packed)) Q4Block;
```

### 4.1 Layer Group 的 tensor 順序

**TSLM Layer i** (每層 9 個 tensors):

```
tensor # | name_hash  | shape                | 說明
─────────┼────────────┼──────────────────────┼────────────────
0        | hash("wq") | [d_model, d_model]    | Q projection
1        | hash("wk") | [d_model, head_dim*n_kv_heads] | K projection
2        | hash("wv") | [d_model, head_dim*n_kv_heads] | V projection
3        | hash("wo") | [d_model, d_model]    | Output projection
4        | hash("w1") | [d_model, d_ff]       | SwiGLU gate
5        | hash("w2") | [d_ff, d_model]       | SwiGLU down
6        | hash("w3") | [d_model, d_ff]       | SwiGLU up
7        | hash("rms_att") | [d_model]        | Attention RMSNorm
8        | hash("rms_ffn") | [d_model]        | FFN RMSNorm
```

**RALM Layer i** (每層 13 個 tensors，多了 cross-attention):

```
tensor # | name_hash            | shape                      | 說明
─────────┼──────────────────────┼────────────────────────────┼────────────────
0-8      | (同 TSLM)            | (同 TSLM)                  |
9        | hash("wq_cross")     | [d_model, d_model]         | Cross-attn Q
10       | hash("wk_cross")     | [d_model, head_dim*n_kv_heads] | Cross-attn K
11       | hash("wv_cross")     | [d_model, head_dim*n_kv_heads] | Cross-attn V
12       | hash("wo_cross")     | [d_model, d_model]         | Cross-attn O
```

**LocDiT Layer i** (每層 11 個 tensors):

```
tensor # | name_hash            | shape                      | 說明
─────────┼──────────────────────┼────────────────────────────┼────────────────
0-8      | (同 TSLM)            | (同 TSLM)                  |
9        | hash("t_embed_w")    | [d_model]                  | Time embed weight
10       | hash("t_embed_b")    | [d_model]                  | Time embed bias
```

**AudioVAE V2** (多個 1D conv 層):

```
tensor # | name_hash                 | shape                    | 說明
─────────┼───────────────────────────┼──────────────────────────┼────────────────
0        | hash("conv_in_w")         | [C_out, C_in, K]         | Input conv weight
1        | hash("conv_in_b")         | [C_out]                  | Input conv bias
2        | hash("snake_alpha_0")     | [C_out]                  | Snake alpha
3        | hash("conv_0_w")          | [C, C, K]                | Residual conv
4        | hash("conv_0_b")          | [C]                      |
...      | ...                       | ...                      |
N-2      | hash("conv_out_w")        | [1, C, K]                | Output conv weight
N-1      | hash("conv_out_b")        | [1]                      | Output conv bias
```

---

## 5. 量化細節

### 5.1 Q4 量化

```c
// 對每個 block (32 個 weights):
//
// 1. 找出 min, max
//    block_min = min(weights)
//    block_max = max(weights)
//    scale = (block_max - block_min) / 15.0
//
// 2. 量化到 4-bit:
//    q = round((w - block_min) / scale)
//    q = clamp(q, 0, 15)
//
// 3. 打包: 每 2 個 4-bit value 塞入 1 byte:
//    byte = (q_even << 4) | q_odd
//
// 4. 儲存: Q4Block { q4[16], scale_f16, min_val_f16 }

// Python 量化腳本 (scripts/quantize.py):
// def quantize_q4(tensor: np.ndarray) -> tuple:
//     """Quantize FP32 tensor to Q4 blocks"""
//     orig_shape = tensor.shape
//     flat = tensor.flatten()
//     n_blocks = (len(flat) + BLOCK_SIZE - 1) // BLOCK_SIZE
//
//     blocks = []
//     for b in range(n_blocks):
//         start = b * BLOCK_SIZE
//         end = min(start + BLOCK_SIZE, len(flat))
//         weights = flat[start:end]
//         w_min = weights.min()
//         w_max = weights.max()
//         scale = (w_max - w_min) / 15.0 if w_max != w_min else 1.0
//
//         q = np.round((weights - w_min) / scale).clip(0, 15).astype(np.uint8)
//
//         # Pack
//         packed = np.zeros(16, dtype=np.uint8)
//         for i in range(0, len(q), 2):
//             packed[i//2] = (q[i] << 4) | (q[i+1] if i+1 < len(q) else 0)
//
//         blocks.append((packed, np.float16(scale), np.float16(w_min)))
//
//     return blocks, orig_shape

// C 端反量化:
void dequant_q4_block(const Q4Block* block, float* output, int count) {
    float scale = float16_to_float32(block->scale);
    float min_val = float16_to_float32(block->min_val);

    for (int i = 0; i < count && i < Q4_BLOCK_SIZE; i++) {
        uint8_t byte = block->q4[i / 2];
        uint8_t nibble = (i % 2 == 0) ? (byte >> 4) : (byte & 0x0F);
        output[i] = (float)nibble * scale + min_val;
    }
}
```

### 5.2 Q8 量化

```c
typedef struct {
    int8_t q8[Q8_BLOCK_SIZE];  // 32 個 8-bit values
    float scale;
    float min_val;
} Q8Block;

// 壓縮比: FP32 → Q8 = 4x, FP32 → Q4 = 8x
// 品質: Q8 幾乎無損, Q4 有輕微損失
```

---

## 6. Checksum 計算

```c
// 使用 xxhash64 (64-bit) 驗證檔案完整性
// 計算範圍: 從 header 開始到檔案結尾
// 但 checksum 欄位本身設為 0

uint64_t compute_checksum(const char* path) {
    // 使用 xxhash library (C 實作)
    // 或內建簡單的 xxhash 實作
    XXH64_hash_t hash = XXH64(0);  // seed = 0

    FILE* fp = fopen(path, "rb");
    uint8_t buffer[65536];
    size_t n;

    // 讀取 header，先將 checksum 欄位置 0
    VoxCPMHeader header;
    fread(&header, sizeof(header), 1, fp);
    header.checksum = 0;
    hash = XXH64_update(hash, &header, sizeof(header));

    // 讀取其餘部分
    while ((n = fread(buffer, 1, sizeof(buffer), fp)) > 0) {
        hash = XXH64_update(hash, buffer, n);
    }

    fclose(fp);
    return XXH64_digest(hash);
}
```

---

## 7. 權重轉換流程

```bash
# 步驟 1: 下載原始 safetensors
python scripts/download_model.sh

# 步驟 2: 轉換為 .vxcpm 格式 (FP32)
python scripts/convert_weights.py \
    --input openbmb/VoxCPM2 \
    --output models/voxcpm2-f32.vxcpm \
    --quant f32

# 步驟 3: 量化 (可選)
python scripts/quantize.py \
    --input models/voxcpm2-f32.vxcpm \
    --output models/voxcpm2-q4.vxcpm \
    --quant q4

# 步驟 4: 驗證
python scripts/verify_weights.py \
    --model models/voxcpm2-q4.vxcpm
```

---

## 8. 模型大小估計

| 量化 | TSLM (24層) | LocEnc | RALM (4層) | LocDiT (8層) | AudioVAE | 總計 |
|------|------------|--------|-----------|-------------|----------|------|
| **FP32** | ~6.4 GB | ~26 MB | ~520 MB | ~104 MB | ~200 MB | **~7.2 GB** |
| **FP16** | ~3.2 GB | ~13 MB | ~260 MB | ~52 MB | ~100 MB | **~3.6 GB** |
| **Q8** | ~1.6 GB | ~6.5 MB | ~130 MB | ~26 MB | ~50 MB | **~1.8 GB** |
| **Q4** | ~800 MB | ~3.3 MB | ~65 MB | ~13 MB | ~25 MB | **~900 MB** |

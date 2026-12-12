# VoxCPM2-C — C 語言開發團隊規範

> 本文件定義 VoxCPM2-C 專案的 C 語言撰寫風格、記憶體管理規則、錯誤處理慣例與程式碼審查標準。

---

## 1. C 語言標準

- **C11**（ISO/IEC 9899:2011）— 主要標準
- 允許使用 GNU C 擴展 (`-std=gnu11`) 但應以 `__GNUC__` 保護
- **不使用** C++、不依賴任何 C++ 編譯器
- `.cu` 檔案使用 CUDA C++，但僅限 GPU 後端

---

## 2. 命名慣例

| 類別 | 風格 | 範例 |
|------|------|------|
| 型別 (`typedef`) | PascalCase | `VoxCPMModel`, `Tensor`, `AudioBuffer` |
| 函式 | snake_case + 前綴 | `tensor_matmul()`, `voxcpm_create()` |
| 全域變數 | snake_case | `g_verbosity`, `g_default_config` |
| 區域變數 | snake_case | `num_samples`, `layer_idx` |
| 列舉 | PascalCase | `VoxCPMError`, `BackendType` |
| 列舉值 | UPPER_SNAKE | `VOXCPM_SUCCESS`, `VOXCPM_ERR_OOM` |
| 巨集 | UPPER_SNAKE | `VOXCPM_MAX_THREADS`, `TENSOR_SHAPE_CHECK()` |
| 標頭守衛 | UPPER_SNAKE | `VOXCPM_H`, `TENSOR_H` |

### 前綴規則

| 前綴 | 使用範圍 |
|------|---------|
| `voxcpm_` | 公開 API（`voxcpm.h` 中宣告） |
| `tensor_` | 張量運算（`tensor.h` 中宣告） |
| `nn_` | 神經網路層（`nn.h` 中宣告） |
| `audio_` | 音訊處理 |
| `_` 開頭 | 內部/私有函式，不應直接呼叫 |

---

## 3. 檔案結構

### 3.1 .h 檔標準佈局

```c
#ifndef MODULE_NAME_H
#define MODULE_NAME_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

// ─── 常數 ───
#define MODULE_MAX_FOO 128

// ─── 型別 ───
typedef struct {
    int x;
    int y;
} FooConfig;

// ─── 函式 ───
FooConfig* foo_create(int x, int y);
void foo_free(FooConfig* cfg);
int foo_process(FooConfig* cfg, const float* input, float* output);

#ifdef __cplusplus
}
#endif

#endif // MODULE_NAME_H
```

### 3.2 .c 檔標準佈局

```c
#include "module_name.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

// ─── 常數 ───
#define INTERNAL_MAX 256

// ─── 內部型別 ───
typedef struct {
    float* data;
    size_t size;
} InternalBuffer;

// ─── 靜態函式 ───
static InternalBuffer* internal_buffer_create(size_t size) {
    // ...
}

// ─── 公開函式 ───
FooConfig* foo_create(int x, int y) {
    // ...
}
```

---

## 4. 記憶體管理規則

### 4.1 Golden Rules

1. **誰 alloc 誰 free** — 函式若回傳 malloc 的指標，文件必須說明
2. **禁止全域 alloc** — 所有動態記憶體需在初始化/呼叫時配置
3. **使用 Arena** — 一次 forward pass 內的所有暫存張量使用 Arena 配置
4. **每次 free 後指標設 NULL**

### 4.2 Arena Allocator

```c
// 避免碎片化與記憶體洩漏的核心機制
typedef struct {
    char* buffer;
    size_t capacity;
    size_t offset;
} Arena;

// 初始化
void arena_init(Arena* arena, size_t capacity);  // 預先 malloc
void arena_free(Arena* arena);                    // 最終 free

// 分配
void* arena_alloc(Arena* arena, size_t size);     // 不保證 alignment
void* arena_alloc_align(Arena* arena, size_t size, size_t align);

// 重置 (O(1) — 一次 forward 後呼叫)
void arena_reset(Arena* arena);

// Template for tensor ops:
//   Arena temp = { .buffer = stack_buffer, .capacity = 65536, .offset = 0 };
//   Tensor* tmp = tensor_create_arena(&temp, dims, shape);
//   ... 用完不用 free ...
//   arena_reset(&temp);
```

### 4.3 Stack Allocation 優先

```c
// 小型暫存張量優先使用 stack
float attention_scores[1024];  // 最大 1024 tokens

// 中型使用可選大小的 stack
float ffn_buffer[4096];  // FFN hidden dim

// 大型才用 heap/arena
float* large_tensor = (float*)arena_alloc(&arena, size * sizeof(float));
```

---

## 5. 錯誤處理慣例

### 5.1 回傳值模式

```c
// 模式 A: 回傳錯誤碼 (推薦)
VoxCPMError tensor_matmul(Tensor* a, Tensor* b, Tensor* out);
// 使用方式:
VoxCPMError err = tensor_matmul(a, b, out);
if (err != VOXCPM_SUCCESS) {
    fprintf(stderr, "matmul failed: %s\n", voxcpm_error_string(err));
    return err;
}

// 模式 B: 回傳 bool + 外部錯誤碼
bool model_load(const char* path, Model* m, VoxCPMError* out_err);
// 使用方式:
VoxCPMError err;
if (!model_load("model.bin", &m, &err)) {
    fprintf(stderr, "load failed: %s\n", voxcpm_error_string(err));
}

// 模式 C: 回傳 NULL 表示失敗 (僅用於建構函式)
Model* model_create(const char* path);
if (!model) { /* 失敗 */ }
```

### 5.2 Assert vs 回傳值

```c
// DEBUG 模式使用 assert（條件不該發生）
#ifdef VOXCPM_DEBUG
    #include <assert.h>
    #define ASSERT_SHAPE(t, dim0, dim1) \
        assert((t)->shape[0] == (dim0) && (t)->shape[1] == (dim1))
#else
    #define ASSERT_SHAPE(t, dim0, dim1) ((void)0)
#endif

// Release 模式回傳錯誤（可能發生）
VoxCPMError tensor_check_shape(const Tensor* t, int dim0, int dim1) {
    if (t->ndim != 2) return VOXCPM_ERR_SHAPE_MISMATCH;
    if (t->shape[0] != dim0 || t->shape[1] != dim1) return VOXCPM_ERR_SHAPE_MISMATCH;
    return VOXCPM_SUCCESS;
}
```

---

## 6. 程式碼格式

### 6.1 縮排與大括號

```c
// 使用 4 個空格縮排（不使用 tab）
// K&R 風格大括號
void foo(void) {
    if (condition) {
        do_something();
    } else {
        do_other();
    }

    for (int i = 0; i < n; i++) {
        process(i);
    }

    while (condition) {
        loop();
    }
}

// 指標星號靠型別
void foo(int* ptr, const float* data);
```

### 6.2 行長限制

- 程式碼: 100 字元
- 註解: 100 字元
- 若超過，在運算子後換行

```c
// 好的換行
float result = tensor_matmul(a, b, tmp) +
               tensor_add(tmp, bias, out);

// 函式參數換行
VoxCPMError model_generate(
    VoxCPMModel* model,
    const VoxCPMGenConfig* config,
    VoxCPMAudio* output
);
```

---

## 7. 註解規範

```c
// ─── 檔案頭註解 ───
// tensor.c — 張量運算實作
// VoxCPM2-C Project
// License: Apache-2.0

// ─── 函式註解 (僅公開 API) ───
// 計算兩個張量的矩陣乘法 C = A × B
// A shape: [M, K], B shape: [K, N], C shape: [M, N]
// 回傳: VOXCPM_SUCCESS 或 VOXCPM_ERR_SHAPE_MISMATCH
VoxCPMError tensor_matmul(const Tensor* A, const Tensor* B, Tensor* C);

// ─── 複雜實作註解 ───
// 此處使用 SwiGLU 激活: silu(x @ W1) * (x @ W3) @ W2
// 參考 MiniCPM-4 論文 Section 3.2

// ─── TODO 註解 ───
// TODO: 加入 AVX2 向量化加速此迴圈
// FIXME: 此處有 edge case 當 seq_len > 2048
// HACK: 暫時繞過 shape 檢查，因上游 shape 未初始化
// OPTME: 此 hot path 佔總時間 40%，應 GPU offload
```

---

## 8. 程式碼審查檢查清單

### 8.1 通用檢查

- [ ] 是否有未初始化的變數？
- [ ] 是否有 buffer overflow 風險？
- [ ] 是否有整數溢位？(`size_t` vs `int`)
- [ ] 所有 `malloc` 是否對應 `free`？
- [ ] 是否使用了 `restrict` 關鍵字標記無別名指標？
- [ ] 陣列索引是否在 bounds 內？
- [ ] 除以零的可能性？
- [ ] `printf`/`scanf` format string 是否與參數型別一致？

### 8.2 Tensor 操作檢查

- [ ] shape 是否正確初始化？
- [ ] stride 是否計算正確？
- [ ] 是否有 out-of-place vs in-place 操作混淆？
- [ ] CUDA memory 是否在正確的 device 上？
- [ ] 是否檢查了 GPU OOM？

### 8.3 效能檢查

- [ ] hot loop 是否可向量化？
- [ ] 是否有不必要的記憶體複製？
- [ ] 是否使用了 cache-friendly 的記憶體佈局？
- [ ] 是否可多執行緒化？
- [ ] 是否過度使用 `float` 而非 `half`？

---

## 9. 建置系統規則

```cmake
# CMakeLists.txt 的最低規範
cmake_minimum_required(VERSION 3.20)
project(voxcpm2-c C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)

# 可選後端
option(VOXCPM_CUDA "Enable CUDA backend" OFF)
option(VOXCPM_GGML "Use GGML tensor library" OFF)
option(VOXCPM_OPENMP "Enable OpenMP parallelization" ON)

# 編譯旗標
if(MSVC)
    add_compile_options(/W4 /utf-8)
else()
    add_compile_options(-Wall -Wextra -Wpedantic -Werror)
endif()
```

---

## 10. 依賴管理

### 10.1 必須依賴 (無)

VoxCPM2-C 被設計為**零外部依賴**。核心推理只需要：
- C11 標準函式庫：`stdlib.h`, `stdio.h`, `string.h`, `math.h`, `stdint.h`, `stdbool.h`
- POSIX 可選：`sys/mman.h`（mmap 權重）

### 10.2 可選依賴

| 依賴 | 用途 | 替代方案 |
|------|------|---------|
| CUDA | GPU 加速 | CPU only |
| OpenMP | 多執行緒 | pthreads / Win32 threads |
| libsndfile | 音訊編碼 | 僅支援 WAV（自製） |
| mman (POSIX) | 權重 mmap | Win32 `MapViewOfFile` |

---

## 11. 可移植性注意事項

```c
// 包裝平台相關程式碼

// ─── platform.h ───

// 記憶體映射
#ifdef _WIN32
    void* platform_mmap(const char* path, size_t* size);
    void platform_munmap(void* addr, size_t size);
#else
    #include <sys/mman.h>
    #include <sys/stat.h>
    #include <fcntl.h>
    #define platform_mmap(path, size) ... // mmap wrapper
    #define platform_munmap(addr, size) munmap(addr, size)
#endif

// 執行緒
#ifdef _OPENMP
    #define PARALLEL_FOR _Pragma("omp parallel for")
#elif defined(_WIN32)
    // Win32 threads 實作
#else
    // pthreads 實作
#endif

// 位元組序 (權重檔案為 little-endian)
#if __BYTE_ORDER__ == __ORDER_BIG_ENDIAN__
    #define htole32(x) __builtin_bswap32(x)
#else
    #define htole32(x) (x)
#endif
```

---

## 12. 與原始 Python 版本的對照

| Python (voxcpm) | C (voxcpm2-c) | 備註 |
|-----------------|---------------|------|
| `torch.Tensor` | `Tensor` (struct) | 自訂簡單張量 |
| `torch.matmul` | `tensor_matmul()` | |
| `torch.nn.LayerNorm` | `nn_layer_norm()` | |
| `torch.nn.functional.silu` | `tensor_silu()` | |
| `transformers.RoPE` | `tensor_rotary_emb()` | |
| `AudioVAE V2` | `audio_vae_decode()` | 最複雜的部份 |
| `soundfile.write` | `audio_write_wav()` | 自製 WAV writer |
| `huggingface_hub` | `scripts/download_model.sh` | 下載腳本 |

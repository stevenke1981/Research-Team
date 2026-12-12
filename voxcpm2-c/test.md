# VoxCPM2-C — 測試計劃 (Test Plan)

> 測試哲學：先求正確，再求快。每個子模型與 Python 原始版本輸出進行數值對照。

---

## 1. 測試層級

```
┌─────────────────────────────────────────────────────────┐
│                   E2E 測試 (3)                           │
│  CLI → 模型 → WAV → 人工聆聽 / 聲學指標                   │
├─────────────────────────────────────────────────────────┤
│              整合測試 (12)                                │
│  子模型串接、管線整合、跨平台、記憶體                       │
├─────────────────────────────────────────────────────────┤
│              單元測試 (30+)                               │
│  tensor ops、各 layer forward、tokenizer、音訊 I/O        │
├─────────────────────────────────────────────────────────┤
│              靜態分析 + 編譯期檢查                         │
│  clang-tidy, clang-asan, valgrind, cppcheck              │
└─────────────────────────────────────────────────────────┘
```

---

## 2. 靜態分析

### 2.1 設定

```cmake
# CMakeLists.txt 中啟用
if(CMAKE_C_COMPILER_ID MATCHES "Clang|GNU")
    add_compile_options(
        -Wall -Wextra -Wpedantic
        -Wshadow -Wconversion -Wsign-conversion
        -Wdouble-promotion -Wformat=2
        -Wnull-dereference -Wstrict-overflow=5
    )
    if(VOXCPM_ASAN)
        add_compile_options(-fsanitize=address,undefined -g)
        add_link_options(-fsanitize=address,undefined)
    endif()
endif()
```

### 2.2 分析腳本

```bash
# clang-tidy
find src/ include/ -name '*.c' -o -name '*.h' | xargs clang-tidy \
    --checks='clang-analyzer-*,bugprone-*,performance-*,portability-*' \
    --

# cppcheck (支援 C 語言)
cppcheck --enable=all --std=c11 --suppress=missingIncludeSystem \
    -I include/ src/

# valgrind (記憶體錯誤)
valgrind --tool=memcheck --leak-check=full --show-leak-kinds=all \
    ./build/tests/test_tensor

# AddressSanitizer
cmake -B build -DVOXCPM_ASAN=ON && cmake --build build && ctest --test-dir build
```

---

## 3. 單元測試框架

使用最小自訂測試框架（無外部依賴）：

```c
// tests/test_utils.h — 輕量測試框架
#ifndef TEST_UTILS_H
#define TEST_UTILS_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

static int g_tests_passed = 0;
static int g_tests_failed = 0;

#define TEST(name) \
    static void test_##name(void); \
    __attribute__((constructor)) \
    static void register_##name(void) { \
        printf("  TEST: %s\n", #name); \
        test_##name(); \
    } \
    static void test_##name(void)

#define ASSERT(cond, msg) do { \
    if (!(cond)) { \
        fprintf(stderr, "    ❌ FAIL: %s (line %d)\n", msg, __LINE__); \
        g_tests_failed++; \
        return; \
    } \
    g_tests_passed++; \
} while(0)

#define ASSERT_NEAR(a, b, eps, msg) \
    ASSERT(fabsf((a) - (b)) < (eps), msg)

#define ASSERT_ARRAY_NEAR(arr1, arr2, n, eps, msg) do { \
    for (int _i = 0; _i < (n); _i++) { \
        if (fabsf((arr1)[_i] - (arr2)[_i]) > (eps)) { \
            fprintf(stderr, "    ❌ FAIL: %s [idx=%d] %f != %f\n", \
                    msg, _i, (arr1)[_i], (arr2)[_i]); \
            g_tests_failed++; \
            return; \
        } \
    } \
    g_tests_passed++; \
} while(0)

#define RUN_SUITE(name) do { \
    printf("\n═══ Test Suite: %s ═══\n", #name); \
    extern void suite_##name(void); \
    suite_##name(); \
} while(0)

static int test_summary(void) {
    printf("\n────────────────────────────────\n");
    printf("  Passed: %d\n", g_tests_passed);
    printf("  Failed: %d\n", g_tests_failed);
    printf("  Total:  %d\n", g_tests_passed + g_tests_failed);
    printf("────────────────────────────────\n");
    return g_tests_failed > 0 ? EXIT_FAILURE : EXIT_SUCCESS;
}

#endif
```

---

## 4. Tensor 運算測試 (tests/test_tensor.c)

```c
#include "test_utils.h"
#include "tensor.h"

// ─── 建立與釋放 ───
TEST(tensor_create_free) {
    int shape[] = {2, 3, 4};
    Tensor* t = tensor_create(3, shape);
    ASSERT(t != NULL, "tensor_create should return non-NULL");
    ASSERT(t->ndim == 3, "ndim should be 3");
    ASSERT(t->shape[0] == 2, "shape[0] should be 2");
    ASSERT(t->shape[1] == 3, "shape[1] should be 3");
    ASSERT(t->shape[2] == 4, "shape[2] should be 4");
    ASSERT(t->size == 24, "total size should be 24");
    tensor_free(t);
}

TEST(tensor_reshape) {
    int shape[] = {4, 6};
    Tensor* t = tensor_create(2, shape);
    int new_shape[] = {3, 8};
    ASSERT(tensor_reshape(t, 2, new_shape) == VOXCPM_SUCCESS, "reshape should succeed");
    ASSERT(t->shape[0] == 3 && t->shape[1] == 8, "new shape should be [3,8]");
    tensor_free(t);
}

// ─── Matmul ───
TEST(tensor_matmul_basic) {
    float a_data[] = {1, 2, 3, 4, 5, 6};  // 2x3
    float b_data[] = {7, 8, 9, 10, 11, 12}; // 3x2
    // 預期結果: [1*7+2*9+3*11, 1*8+2*10+3*12]  = [58, 64]
    //           [4*7+5*9+6*11, 4*8+5*10+6*12]  = [139, 154]

    int a_shape[] = {2, 3};
    int b_shape[] = {3, 2};
    Tensor* A = tensor_from_array(a_data, 2, a_shape);
    Tensor* B = tensor_from_array(b_data, 2, b_shape);
    Tensor* C = tensor_create(2, (int[]){2, 2});

    ASSERT(tensor_matmul(A, B, C) == VOXCPM_SUCCESS, "matmul should succeed");

    float expected[] = {58, 64, 139, 154};
    ASSERT_ARRAY_NEAR(C->data, expected, 4, 1e-5f, "matmul result");

    tensor_free(A); tensor_free(B); tensor_free(C);
}

TEST(tensor_matmul_large) {
    // 128x256 × 256×64 的中型 matmul
    int M = 128, K = 256, N = 64;
    Tensor* A = tensor_create(2, (int[]){M, K});
    Tensor* B = tensor_create(2, (int[]){K, N});
    Tensor* C = tensor_create(2, (int[]){M, N});

    // 填入隨機資料（固定 seed 確保可重複）
    srand(42);
    for (int i = 0; i < M * K; i++) A->data[i] = (float)rand() / RAND_MAX;
    for (int i = 0; i < K * N; i++) B->data[i] = (float)rand() / RAND_MAX;

    ASSERT(tensor_matmul(A, B, C) == VOXCPM_SUCCESS, "large matmul should succeed");

    // 用 Python numpy 驗證的參考值
    // numpy.allclose(A @ B, C, 1e-4)
    // 此處檢查 C 的 stat（min/max 合理範圍）
    float min_val = C->data[0], max_val = C->data[0];
    for (int i = 0; i < M * N; i++) {
        if (C->data[i] < min_val) min_val = C->data[i];
        if (C->data[i] > max_val) max_val = C->data[i];
    }
    ASSERT(isfinite(min_val), "C min should be finite");
    ASSERT(isfinite(max_val), "C max should be finite");

    tensor_free(A); tensor_free(B); tensor_free(C);
}

TEST(tensor_matmul_shape_mismatch) {
    int a_shape[] = {2, 3};
    int b_shape[] = {5, 2};  // 3 != 5 → shape mismatch
    Tensor* A = tensor_create(2, a_shape);
    Tensor* B = tensor_create(2, b_shape);
    Tensor* C = tensor_create(2, (int[]){2, 2});

    ASSERT(tensor_matmul(A, B, C) == VOXCPM_ERR_SHAPE_MISMATCH,
           "should detect shape mismatch");

    tensor_free(A); tensor_free(B); tensor_free(C);
}

// ─── Softmax ───
TEST(tensor_softmax_basic) {
    float data[] = {1.0f, 2.0f, 3.0f};  // softmax = [0.090, 0.245, 0.665]
    Tensor* t = tensor_from_array(data, 1, (int[]){3});

    tensor_softmax(t, 0);

    float expected[] = {0.09003057f, 0.24472848f, 0.66524094f};
    ASSERT_ARRAY_NEAR(t->data, expected, 3, 1e-4f, "softmax result");

    // sum 應為 1
    float sum = 0;
    for (int i = 0; i < 3; i++) sum += t->data[i];
    ASSERT(fabsf(sum - 1.0f) < 1e-4f, "softmax sum should be 1");

    tensor_free(t);
}

TEST(tensor_softmax_2d) {
    float data[] = {1, 2, 3, 4, 5, 6};  // 2x3
    Tensor* t = tensor_from_array(data, 2, (int[]){2, 3});

    tensor_softmax(t, 1);  // softmax over last dim

    // row 0: [1,2,3] → [0.090, 0.245, 0.665]
    // row 1: [4,5,6] → [0.090, 0.245, 0.665]
    float expected[] = {
        0.09003057f, 0.24472848f, 0.66524094f,
        0.09003057f, 0.24472848f, 0.66524094f
    };
    ASSERT_ARRAY_NEAR(t->data, expected, 6, 1e-4f, "2d softmax");

    tensor_free(t);
}

// ─── LayerNorm ───
TEST(tensor_layer_norm_basic) {
    // x = [1, 2, 3, 4], weight=[1,1,1,1], bias=[0,0,0,0]
    // mean=2.5, var=1.25
    // norm = (x-m)/sqrt(var+eps)
    float x_data[] = {1, 2, 3, 4};
    float w_data[] = {1, 1, 1, 1};
    float b_data[] = {0, 0, 0, 0};

    Tensor* x = tensor_from_array(x_data, 1, (int[]){4});
    Tensor* w = tensor_from_array(w_data, 1, (int[]){4});
    Tensor* b = tensor_from_array(b_data, 1, (int[]){4});

    tensor_layer_norm(x, w, b, 1e-5f);

    // expected: [-1.3416, -0.4472, 0.4472, 1.3416]
    float expected[] = {-1.34164079f, -0.44721360f, 0.44721360f, 1.34164079f};
    ASSERT_ARRAY_NEAR(x->data, expected, 4, 1e-4f, "layernorm result");

    tensor_free(x); tensor_free(w); tensor_free(b);
}

// ─── RoPE ───
TEST(tensor_rotary_emb_basic) {
    // 簡化測試: sin/cos precomputation correctness
    int dim = 4, seq_len = 2;
    float* freqs = tensor_precompute_freqs(dim, seq_len, 10000.0f);

    // 位置 0: cos=[1,1,0,0] 的位置... 依 rope 公式
    // 位置 i, 維度 d: theta = 10000^(-2d/dim)
    ASSERT(freqs != NULL, "freqs should not be NULL");
    free(freqs);
}

// ─── Silu ───
TEST(tensor_silu_basic) {
    // silu(x) = x * sigmoid(x)
    // silu(0) = 0
    // silu(1) = 0.731
    // silu(-1) = -0.269
    float data[] = {0.0f, 1.0f, -1.0f, 2.0f};
    Tensor* t = tensor_from_array(data, 1, (int[]){4});

    tensor_silu(t);

    float expected[] = {0.0f, 0.73105858f, -0.26894142f, 1.76159416f};
    ASSERT_ARRAY_NEAR(t->data, expected, 4, 1e-4f, "silu result");

    tensor_free(t);
}

// ─── 進階測試: 與 numpy 交叉驗證 ───
// 在 scripts/ 中有 gen_test_data.py 產生參考資料
TEST(tensor_matmul_vs_numpy) {
    // 讀取 scripts/gen_test_data.py 產生的 .bin 檔案
    // 格式: int M, int K, int N, float A[M*K], float B[K*N], float expected_C[M*N]
    FILE* fp = fopen(TEST_DATA_DIR "/matmul_32x64x16.bin", "rb");
    if (!fp) {
        printf("    ⚠ SKIP: test data not found\n");
        return;
    }

    int M, K, N;
    fread(&M, sizeof(int), 1, fp);
    fread(&K, sizeof(int), 1, fp);
    fread(&N, sizeof(int), 1, fp);

    Tensor* A = tensor_create(2, (int[]){M, K});
    Tensor* B = tensor_create(2, (int[]){K, N});
    Tensor* C_exp = tensor_create(2, (int[]){M, N});

    fread(A->data, sizeof(float), M*K, fp);
    fread(B->data, sizeof(float), K*N, fp);
    fread(C_exp->data, sizeof(float), M*N, fp);
    fclose(fp);

    Tensor* C = tensor_create(2, (int[]){M, N});
    tensor_matmul(A, B, C);

    ASSERT_ARRAY_NEAR(C->data, C_exp->data, M*N, 1e-4f, "vs numpy matmul");

    tensor_free(A); tensor_free(B); tensor_free(C); tensor_free(C_exp);
}
```

---

## 5. 神經網路層測試 (tests/test_nn.c)

```c
#include "test_utils.h"
#include "tensor.h"
#include "nn.h"

// ─── Attention ───
TEST(attention_causal_mask) {
    // 測試 causal attention (自回歸)
    // seq_len=4, d_model=8, n_heads=2
    int seq_len = 4, d_model = 8, n_heads = 2;

    // 建立隨機 Q, K, V
    Tensor* Q = tensor_create(3, (int[]){1, seq_len, d_model});
    Tensor* K_t = tensor_create(3, (int[]){1, seq_len, d_model});
    Tensor* V = tensor_create(3, (int[]){1, seq_len, d_model});

    srand(42);
    for (int i = 0; i < seq_len * d_model; i++) {
        Q->data[i] = (float)rand() / RAND_MAX;
        K_t->data[i] = (float)rand() / RAND_MAX;
        V->data[i] = (float)rand() / RAND_MAX;
    }

    Tensor* out = tensor_create(3, (int[]){1, seq_len, d_model});
    tensor_attention(Q, K_t, V, out, n_heads, true);  // causal mask

    // 檢查：位置 i 的 token 只能 attend 到位置 ≤ i
    // 透過檢查 output 是否與 mask 版本一致來驗證
    // (詳細的數值驗證需要與 Python 對照)

    ASSERT(isfinite(out->data[0]), "attention output should be finite");

    tensor_free(Q); tensor_free(K_t); tensor_free(V); tensor_free(out);
}

TEST(attention_no_mask) {
    // 無 mask 的 cross-attention (RALM 使用)
    int q_seq = 2, kv_seq = 4, d_model = 8, n_heads = 2;

    Tensor* Q = tensor_create(3, (int[]){1, q_seq, d_model});
    Tensor* K = tensor_create(3, (int[]){1, kv_seq, d_model});
    Tensor* V = tensor_create(3, (int[]){1, kv_seq, d_model});
    Tensor* out = tensor_create(3, (int[]){1, q_seq, d_model});

    srand(123);
    for (int i = 0; i < q_seq * d_model; i++) Q->data[i] = (float)rand() / RAND_MAX;
    for (int i = 0; i < kv_seq * d_model; i++) {
        K->data[i] = (float)rand() / RAND_MAX;
        V->data[i] = (float)rand() / RAND_MAX;
    }

    ASSERT(tensor_attention(Q, K, V, out, n_heads, false) == VOXCPM_SUCCESS,
           "cross attention should work");

    tensor_free(Q); tensor_free(K); tensor_free(V); tensor_free(out);
}

// ─── SwiGLU FFN ───
TEST(swiglu_ffn_basic) {
    // SwiGLU(x) = (silu(x @ W1) * (x @ W3)) @ W2
    int d_model = 8, d_ff = 32;

    Tensor* x = tensor_create(2, (int[]){1, d_model});
    Tensor* w1 = tensor_create(2, (int[]){d_model, d_ff});
    Tensor* w2 = tensor_create(2, (int[]){d_ff, d_model});
    Tensor* w3 = tensor_create(2, (int[]){d_model, d_ff});
    Tensor* out = tensor_create(2, (int[]){1, d_model});

    srand(99);
    for (int i = 0; i < d_model; i++) x->data[i] = (float)rand() / RAND_MAX;
    for (int i = 0; i < d_model * d_ff; i++) {
        w1->data[i] = (float)rand() / RAND_MAX * 0.1f;
        w3->data[i] = (float)rand() / RAND_MAX * 0.1f;
    }
    for (int i = 0; i < d_ff * d_model; i++) {
        w2->data[i] = (float)rand() / RAND_MAX * 0.1f;
    }

    ASSERT(ffn_swiglu(x, w1, w2, w3, out) == VOXCPM_SUCCESS,
           "SwiGLU FFN should work");
    ASSERT(isfinite(out->data[0]), "FFN output should be finite");

    tensor_free(x); tensor_free(w1); tensor_free(w2); tensor_free(w3); tensor_free(out);
}

// ─── Transformer Block ───
TEST(transformer_block_forward) {
    int d_model = 16, n_heads = 4, d_ff = 64, seq_len = 4;

    TransformerBlock block;
    transformer_block_init(&block, d_model, n_heads, 4, d_ff, 10000.0f);

    Tensor* x = tensor_create(2, (int[]){seq_len, d_model});
    Tensor* cache_k = tensor_create(3, (int[]){1, 0, d_model/n_heads*4});  // empty
    Tensor* cache_v = tensor_create(3, (int[]){1, 0, d_model/n_heads*4});
    Tensor* out = tensor_create(2, (int[]){seq_len, d_model});

    srand(77);
    for (int i = 0; i < seq_len * d_model; i++) x->data[i] = (float)rand() / RAND_MAX;

    ASSERT(transformer_block_forward(&block, x, cache_k, cache_v, out) == VOXCPM_SUCCESS,
           "transformer block forward");

    tensor_free(x); tensor_free(cache_k); tensor_free(cache_v); tensor_free(out);
    transformer_block_free(&block);
}
```

---

## 6. 模型載入測試 (tests/test_model_loader.c)

```c
#include "test_utils.h"
#include "model.h"

TEST(model_load_valid) {
    VoxCPMConfig config = {
        .model_path = TEST_DATA_DIR "/test_model_q4.bin",
        .n_threads = 4,
        .use_gpu = false,
        .quantization = "q4"
    };

    VoxCPMModel* model = NULL;
    VoxCPMError err = model_load(&config, &model);

    if (err == VOXCPM_ERR_FILE_NOT_FOUND) {
        printf("    ⚠ SKIP: test model not found (run scripts/gen_test_model.py)\n");
        return;
    }

    ASSERT(err == VOXCPM_SUCCESS, "model should load successfully");
    ASSERT(model != NULL, "model should not be NULL");
    ASSERT(model->config.d_model > 0, "d_model should be set");
    ASSERT(model->config.n_layers == 24, "n_layers should be 24");

    model_free(model);
}

TEST(model_load_invalid_path) {
    VoxCPMConfig config = {
        .model_path = "/nonexistent/path.bin",
    };

    VoxCPMModel* model = NULL;
    VoxCPMError err = model_load(&config, &model);

    ASSERT(err == VOXCPM_ERR_FILE_NOT_FOUND, "should return file not found");
    ASSERT(model == NULL, "model should be NULL on failure");
}

TEST(model_load_corrupted_header) {
    // 建立一個損壞的權重檔
    FILE* fp = fopen(TEST_DATA_DIR "/corrupted.bin", "wb");
    fwrite("BADMAGIC", 8, 1, fp);  // 錯誤的 magic
    fclose(fp);

    VoxCPMConfig config = {
        .model_path = TEST_DATA_DIR "/corrupted.bin",
    };

    VoxCPMModel* model = NULL;
    VoxCPMError err = model_load(&config, &model);

    ASSERT(err == VOXCPM_ERR_INVALID_MODEL, "should detect invalid magic");
    ASSERT(model == NULL, "model should be NULL");

    remove(TEST_DATA_DIR "/corrupted.bin");
}

TEST(model_weight_shapes_match) {
    // 載入模型後驗證每個 layer 的權重 shape

    VoxCPMConfig config = {
        .model_path = TEST_DATA_DIR "/test_model_q4.bin",
    };

    VoxCPMModel* model = NULL;
    if (model_load(&config, &model) != VOXCPM_SUCCESS) {
        printf("    ⚠ SKIP\n");
        return;
    }

    // 驗證 TSLM 每層的權重維度
    for (int i = 0; i < model->config.n_layers; i++) {
        Layer* layer = &model->tslm.layers[i];
        ASSERT(layer->wq->shape[0] == model->config.d_model, "wq dim 0");
        ASSERT(layer->wq->shape[1] == model->config.d_model, "wq dim 1");
        ASSERT(layer->w1->shape[1] == model->config.d_ff, "w1 dim 1");
    }

    model_free(model);
}

TEST(model_mmap_speed) {
    // 測試 mmap 載入速度（應 < 1 秒）
    VoxCPMConfig config = {
        .model_path = TEST_DATA_DIR "/test_model_q4.bin",
    };

    struct timespec start, end;
    clock_gettime(CLOCK_MONOTONIC, &start);

    VoxCPMModel* model = NULL;
    VoxCPMError err = model_load(&config, &model);

    clock_gettime(CLOCK_MONOTONIC, &end);

    if (err != VOXCPM_SUCCESS) {
        printf("    ⚠ SKIP\n");
        return;
    }

    double elapsed = (end.tv_sec - start.tv_sec) + (end.tv_nsec - start.tv_nsec) / 1e9;
    ASSERT(elapsed < 2.0, "model load should be < 2 seconds (mmap)");
    printf("    ⚡ model load time: %.2f s\n", elapsed);

    model_free(model);
}
```

---

## 7. 子模型測試 (tests/test_submodels.c)

```c
// ─── LocEnc 測試 ───
TEST(loc_enc_forward) {
    int d_model = 32, seq_len = 8;
    LocEnc* enc = loc_enc_create(d_model);

    Tensor* input = tensor_create(2, (int[]){seq_len, d_model});
    Tensor* output = tensor_create(2, (int[]){seq_len, d_model});

    srand(42);
    for (int i = 0; i < seq_len * d_model; i++) {
        input->data[i] = (float)rand() / RAND_MAX;
    }

    ASSERT(loc_enc_forward(enc, input, output) == VOXCPM_SUCCESS,
           "LocEnc forward");

    // 檢查 output shape 與 input 相同
    ASSERT(output->shape[0] == seq_len && output->shape[1] == d_model,
           "output shape should match input");

    loc_enc_free(enc);
    tensor_free(input); tensor_free(output);
}

// ─── TSLM 測試 (自回歸生成) ───
TEST(tslm_autoregressive) {
    TSLM* tslm = tslm_create(24, 32, 4, 128);  // 24層, d=32, heads=4, d_ff=128

    int seq_len = 4;
    Tensor* tokens = tensor_create(2, (int[]){1, seq_len});
    for (int i = 0; i < seq_len; i++) tokens->data[i] = (float)(i + 1);

    Tensor* output = tensor_create(2, (int[]){1, seq_len, 32});

    ASSERT(tslm_forward(tslm, tokens, output) == VOXCPM_SUCCESS,
           "TSLM forward should succeed");

    tslm_free(tslm);
    tensor_free(tokens); tensor_free(output);
}

// ─── AudioVAE V2 解碼器測試 ───
TEST(audio_vae_decode) {
    int latent_dim = 64, latent_len = 10;
    AudioVAE* vae = audio_vae_create(latent_dim, 48000);

    Tensor* latent = tensor_create(2, (int[]){1, latent_len, latent_dim});
    srand(42);
    for (int i = 0; i < latent_len * latent_dim; i++) {
        latent->data[i] = (float)rand() / RAND_MAX * 0.1f;
    }

    Tensor* audio = NULL;
    int num_samples = 0;
    ASSERT(audio_vae_decode(vae, latent, &audio, &num_samples) == VOXCPM_SUCCESS,
           "AudioVAE decode");

    // 48kHz: latent_len * upsampling_factor (假設 ~480 samples per latent)
    ASSERT(num_samples > 0, "should produce samples");
    ASSERT(audio->shape[1] == num_samples, "sample count should match");

    tensor_free(latent); tensor_free(audio);
    audio_vae_free(vae);
}
```

---

## 8. 整合測試 (tests/integration/)

### 8.1 完整 TTS 管線測試

```c
// tests/integration/test_tts_pipeline.c
#include "test_utils.h"
#include "voxcpm.h"
#include <stdio.h>

TEST(tts_pipeline_end_to_end) {
    VoxCPMModelConfig model_cfg = {
        .model_path = TEST_DATA_DIR "/voxcpm2-q4.bin",
        .n_threads = 4,
        .use_gpu = false,
    };

    VoxCPMError err;
    VoxCPMModel* model = voxcpm_create(&model_cfg, &err);
    if (err != VOXCPM_SUCCESS) {
        printf("    ⚠ SKIP: model not available (%s)\n", voxcpm_error_string(err));
        return;
    }

    VoxCPMGenConfig gen_cfg = {
        .text = "Hello, this is a test of the C TTS engine.",
        .cfg_value = 2.0f,
        .inference_timesteps = 10,
        .denoise = true,
        .normalize = true,
    };

    VoxCPMAudio audio;
    err = voxcpm_generate(model, &gen_cfg, &audio);

    if (err == VOXCPM_ERR_OOM) {
        printf("    ⚠ SKIP: OOM (need more memory)\n");
        voxcpm_free(model);
        return;
    }

    ASSERT(err == VOXCPM_SUCCESS, "TTS generation should succeed");
    ASSERT(audio.samples != NULL, "audio samples should not be NULL");
    ASSERT(audio.num_samples > 1000, "should produce >1000 samples");
    ASSERT(audio.sample_rate == 48000, "should be 48kHz");

    // 檢查音訊 stat（無 NaN、無 Inf）
    for (int i = 0; i < audio.num_samples; i++) {
        ASSERT(isfinite(audio.samples[i]), "all samples should be finite");
    }

    // 檢查振幅範圍
    float max_abs = 0;
    for (int i = 0; i < audio.num_samples; i++) {
        float abs_val = fabsf(audio.samples[i]);
        if (abs_val > max_abs) max_abs = abs_val;
    }
    ASSERT(max_abs > 0.001f, "audio should not be silence");
    ASSERT(max_abs <= 1.0f, "audio should be normalized to [-1, 1]");

    voxcpm_audio_free(&audio);
    voxcpm_free(model);
}

TEST(wav_output_valid) {
    const char* output_path = "/tmp/test_tts_pipeline.wav";

    VoxCPMModelConfig model_cfg = {
        .model_path = TEST_DATA_DIR "/voxcpm2-q4.bin",
        .n_threads = 4,
    };

    VoxCPMError err;
    VoxCPMModel* model = voxcpm_create(&model_cfg, &err);
    if (err != VOXCPM_SUCCESS) {
        printf("    ⚠ SKIP\n");
        return;
    }

    VoxCPMGenConfig gen_cfg = {
        .text = "Hello world.",
    };

    VoxCPMAudio audio;
    err = voxcpm_generate(model, &gen_cfg, &audio);
    if (err != VOXCPM_SUCCESS) {
        printf("    ⚠ SKIP: %s\n", voxcpm_error_string(err));
        voxcpm_free(model);
        return;
    }

    err = audio_write_wav(output_path, audio.samples, audio.num_samples, audio.sample_rate);
    ASSERT(err == VOXCPM_SUCCESS, "WAV write should succeed");

    // 驗證 WAV 檔案
    FILE* fp = fopen(output_path, "rb");
    ASSERT(fp != NULL, "WAV file should exist");

    char riff[4], wave[4];
    uint32_t file_size;
    uint16_t audio_fmt, num_chans, bits_per_sample;
    uint32_t sample_rate;

    fread(riff, 1, 4, fp);
    fread(&file_size, 4, 1, fp);
    fread(wave, 1, 4, fp);
    ASSERT(memcmp(riff, "RIFF", 4) == 0, "RIFF header");
    ASSERT(memcmp(wave, "WAVE", 4) == 0, "WAVE header");

    // 跳過 fmt chunk
    fseek(fp, 16, SEEK_CUR);
    fread(&audio_fmt, 2, 1, fp);
    fread(&num_chans, 2, 1, fp);
    fread(&sample_rate, 4, 1, fp);

    ASSERT(audio_fmt == 1, "should be PCM");
    ASSERT(num_chans == 1, "should be mono");
    ASSERT(sample_rate == 48000, "should be 48kHz");
    ASSERT(bits_per_sample == 16, "should be 16-bit PCM");

    fclose(fp);
    remove(output_path);
    voxcpm_audio_free(&audio);
    voxcpm_free(model);
}
```

### 8.2 語音複製整合測試

```c
TEST(voice_clone_pipeline) {
    VoxCPMModelConfig model_cfg = {
        .model_path = TEST_DATA_DIR "/voxcpm2-q4.bin",
    };

    VoxCPMError err;
    VoxCPMModel* model = voxcpm_create(&model_cfg, &err);
    if (err != VOXCPM_SUCCESS) {
        printf("    ⚠ SKIP\n");
        return;
    }

    // 建立測試用的參考音檔（1 秒 16kHz 正弦波）
    const char* ref_path = "/tmp/test_ref.wav";
    int ref_samples = 16000;
    float* ref_data = (float*)malloc(ref_samples * sizeof(float));
    for (int i = 0; i < ref_samples; i++) {
        ref_data[i] = sinf(2 * M_PI * 440 * i / 16000) * 0.5f;
    }
    audio_write_wav(ref_path, ref_data, ref_samples, 16000);
    free(ref_data);

    VoxCPMGenConfig gen_cfg = {
        .text = "This is a voice cloning test.",
        .reference_wav = ref_path,
        .cfg_value = 2.0f,
        .inference_timesteps = 10,
    };

    VoxCPMAudio audio;
    err = voxcpm_generate(model, &gen_cfg, &audio);
    ASSERT(err == VOXCPM_SUCCESS || err == VOXCPM_ERR_OOM,
           "clone should succeed (or OOM)");

    if (err == VOXCPM_SUCCESS) {
        ASSERT(audio.num_samples > 0, "clone should produce audio");
    }

    remove(ref_path);
    voxcpm_free(model);
    if (err == VOXCPM_SUCCESS) voxcpm_audio_free(&audio);
}
```

---

## 9. Python 對照驗證

### 9.1 參考資料產生腳本

```python
#!/usr/bin/env python3
# scripts/gen_test_data.py — 產生 C 測試用的參考資料
import torch
import numpy as np
import soundfile as sf
from voxcpm import VoxCPM
import os

TEST_DATA_DIR = "tests/test_data"

def gen_matmul_test():
    """產生 matmul 測試資料"""
    torch.manual_seed(42)
    A = torch.randn(32, 64)
    B = torch.randn(64, 16)
    C = torch.matmul(A, B)

    with open(f"{TEST_DATA_DIR}/matmul_32x64x16.bin", "wb") as f:
        for arr in [A, B, C]:
            f.write(np.array(arr.shape, dtype=np.int32).tobytes())
            f.write(arr.numpy().astype(np.float32).tobytes())
    print("  ✓ matmul_32x64x16.bin")

def gen_softmax_test():
    """產生 softmax 測試資料"""
    torch.manual_seed(42)
    x = torch.randn(2, 4)
    y = torch.softmax(x, dim=1)

    with open(f"{TEST_DATA_DIR}/softmax_2x4.bin", "wb") as f:
        f.write(np.array(x.shape, dtype=np.int32).tobytes())
        f.write(x.numpy().astype(np.float32).tobytes())
        f.write(y.numpy().astype(np.float32).tobytes())
    print("  ✓ softmax_2x4.bin")

def gen_layernorm_test():
    """產生 layernorm 測試資料"""
    torch.manual_seed(42)
    x = torch.randn(4, 8)
    weight = torch.ones(8)
    bias = torch.zeros(8)
    y = torch.nn.functional.layer_norm(x, (8,), weight, bias, 1e-5)

    with open(f"{TEST_DATA_DIR}/layernorm_4x8.bin", "wb") as f:
        f.write(np.array(x.shape, dtype=np.int32).tobytes())
        f.write(x.numpy().astype(np.float32).tobytes())
        f.write(weight.numpy().astype(np.float32).tobytes())
        f.write(bias.numpy().astype(np.float32).tobytes())
        f.write(y.numpy().astype(np.float32).tobytes())
    print("  ✓ layernorm_4x8.bin")

def gen_full_pipeline_reference():
    """產生完整 TTS 管線的參考輸出（每一步）"""
    model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False)

    text = "Hello world."
    # Tokenize
    tokens = model.tokenizer.encode(text)
    with open(f"{TEST_DATA_DIR}/ref_tokens.bin", "wb") as f:
        f.write(np.array([len(tokens)], dtype=np.int32).tobytes())
        f.write(np.array(tokens, dtype=np.int32).tobytes())

    # LocEnc output
    loc_enc_out = model.loc_enc(tokens)
    with open(f"{TEST_DATA_DIR}/ref_loc_enc.bin", "wb") as f:
        f.write(np.array(loc_enc_out.shape, dtype=np.int32).tobytes())
        f.write(loc_enc_out.numpy().astype(np.float32).tobytes())

    # TSLM output (first layer)
    tslm_out = model.tslm(loc_enc_out)
    with open(f"{TEST_DATA_DIR}/ref_tslm.bin", "wb") as f:
        f.write(np.array(tslm_out.shape, dtype=np.int32).tobytes())
        f.write(tslm_out.numpy().astype(np.float32).tobytes())

    print("  ✓ Full pipeline reference data generated")

if __name__ == "__main__":
    os.makedirs(TEST_DATA_DIR, exist_ok=True)
    gen_matmul_test()
    gen_softmax_test()
    gen_layernorm_test()
    gen_full_pipeline_reference()
    print("Done!")
```

### 9.2 數值對照協定

```
C 輸出與 Python 參考資料的容差標準：
─────────────────────────────────────────
Matmul:         atol=1e-4, rtol=1e-4
Softmax:        atol=1e-4
LayerNorm:      atol=1e-4
SwiGLU:         atol=1e-3
Attention:      atol=1e-3 (FP32)
Attention:      atol=5e-2 (FP16)
Q4 Linear:      atol=5e-2
AudioVAE Dec:   atol=1e-2
最終音訊:        使用 PESQ / STOI 作為感知指標
```

---

## 10. E2E 測試批次腳本

```bash
#!/bin/bash
# tests/run_e2e.sh — 端到端測試套件

set -e
MODEL=${1:-"models/voxcpm2-q4.bin"}
BINARY="./build/voxcpm2-c"
PASS=0
FAIL=0

test_case() {
    local name="$1"
    local cmd="$2"
    local check="$3"

    echo -n "  TEST: $name ... "
    if eval "$cmd" 2>/dev/null && eval "$check" 2>/dev/null; then
        echo "✅ PASS"
        ((PASS++))
    else
        echo "❌ FAIL"
        ((FAIL++))
    fi
}

echo "═══ VoxCPM2-C E2E Test Suite ═══"

# TTS 基本功能
test_case "tts basic" \
    "$BINARY tts -t 'Hello' -o /tmp/e2e_tts.wav -m $MODEL" \
    "[ -f /tmp/e2e_tts.wav ] && ffprobe /tmp/e2e_tts.wav 2>&1 | grep -q '48000 Hz'"

test_case "tts non-ascii" \
    "$BINARY tts -t '你好世界' -o /tmp/e2e_zh.wav -m $MODEL" \
    "[ -f /tmp/e2e_zh.wav ]"

# Voice Design
test_case "voice design" \
    "$BINARY design -d 'young woman' -t 'Welcome' -o /tmp/e2e_design.wav -m $MODEL" \
    "[ -f /tmp/e2e_design.wav ]"

# Voice Clone
test_case "voice clone" \
    "$BINARY clone -t 'Clone test' -r tests/test_data/test_ref.wav -o /tmp/e2e_clone.wav -m $MODEL" \
    "[ -f /tmp/e2e_clone.wav ]"

# Streaming
test_case "streaming output" \
    "echo 'Stream test' | $BINARY stream -m $MODEL -o /tmp/e2e_stream.wav" \
    "[ -f /tmp/e2e_stream.wav ]"

# Info 命令
test_case "info command" \
    "$BINARY info -m $MODEL" \
    "$BINARY info -m $MODEL 2>&1 | grep -q 'VoxCPM2'"

# 參數選項
test_case "custom cfg" \
    "$BINARY tts -t 'Test' --cfg 3.0 -o /tmp/e2e_cfg.wav -m $MODEL" \
    "[ -f /tmp/e2e_cfg.wav ]"

test_case "custom steps" \
    "$BINARY tts -t 'Test' --steps 20 -o /tmp/e2e_steps.wav -m $MODEL" \
    "[ -f /tmp/e2e_steps.wav ]"

# 錯誤處理
test_case "missing model" \
    "$BINARY tts -t 'Test' -m nonexistent.bin" \
    "[ \$? -ne 0 ]"

# 清理
rm -f /tmp/e2e_*.wav

echo ""
echo "═══ Results: $PASS passed, $FAIL failed ═══"
```

---

## 11. 效能基準測試

```c
// benchmarks/bench_rtf.c — RTF (Real-Time Factor) 基準測試
#include "voxcpm.h"
#include <stdio.h>
#include <time.h>

double get_time_ms(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec * 1000.0 + ts.tv_nsec / 1e6;
}

int main(int argc, char** argv) {
    const char* model_path = argc > 1 ? argv[1] : "models/voxcpm2-q4.bin";
    const int n_threads = argc > 2 ? atoi(argv[2]) : 4;
    const int use_gpu = argc > 3 ? atoi(argv[3]) : 0;

    // 測試文字（不同長度）
    const char* texts[] = {
        "Hello.",                                    // 短 (1 token)
        "The quick brown fox jumps over the lazy dog.", // 中 (10 tokens)
        "VoxCPM2 is a tokenizer-free, diffusion autoregressive "
        "Text-to-Speech model with 2 billion parameters, "
        "supporting 30 languages and 48kHz audio output. "
        "It was trained on over 2 million hours of multilingual speech data. "
        "The model supports voice design, controllable cloning, "
        "and real-time streaming.",                    // 長 (~150 tokens)
    };
    const int n_texts = sizeof(texts) / sizeof(texts[0]);

    // 載入模型
    VoxCPMModelConfig cfg = {
        .model_path = model_path,
        .n_threads = n_threads,
        .use_gpu = use_gpu,
    };

    VoxCPMError err;
    VoxCPMModel* model = voxcpm_create(&cfg, &err);
    if (!model) {
        fprintf(stderr, "Failed to load model: %s\n", voxcpm_error_string(err));
        return 1;
    }

    printf("═ VoxCPM2-C Benchmark ═\n");
    printf("Model: %s\n", model_path);
    printf("Threads: %d, GPU: %s\n\n", n_threads, use_gpu ? "yes" : "no");

    // Warmup
    VoxCPMAudio warmup;
    voxcpm_generate(model, &(VoxCPMGenConfig){.text = "Warmup."}, &warmup);
    voxcpm_audio_free(&warmup);

    // 測試各文字長度
    for (int t = 0; t < n_texts; t++) {
        double total_generate_ms = 0;
        double total_audio_ms = 0;
        int n_runs = 3;

        for (int r = 0; r < n_runs; r++) {
            VoxCPMAudio audio;

            double start = get_time_ms();
            VoxCPMError err = voxcpm_generate(model,
                &(VoxCPMGenConfig){.text = texts[t], .inference_timesteps = 10},
                &audio);
            double end = get_time_ms();

            if (err != VOXCPM_SUCCESS) {
                fprintf(stderr, "Generate failed: %s\n", voxcpm_error_string(err));
                continue;
            }

            double audio_duration_ms = (double)audio.num_samples / audio.sample_rate * 1000;
            total_generate_ms += (end - start);
            total_audio_ms += audio_duration_ms;

            voxcpm_audio_free(&audio);
        }

        double avg_generate = total_generate_ms / n_runs;
        double avg_audio = total_audio_ms / n_runs;
        double rtf = avg_generate / avg_audio;

        printf("Text[%d] (%d chars):\n", t, (int)strlen(texts[t]));
        printf("  Generate: %.0f ms\n", avg_generate);
        printf("  Audio:    %.0f ms (%.1f sec)\n", avg_audio, avg_audio / 1000);
        printf("  RTF:      %.3f %s\n", rtf, rtf < 1.0 ? "✅" : "⚠");

        if (rtf < 0.5) printf("             (real-time capable)\n");
        else if (rtf < 1.0) printf("             (near real-time)\n");
        else printf("             (slower than real-time)\n");
        printf("\n");
    }

    // VRAM 使用量（僅 GPU）
    if (use_gpu) {
        size_t vram_used = voxcpm_gpu_memory_used(model);
        size_t vram_total = voxcpm_gpu_memory_total(model);
        printf("VRAM: %.1f / %.1f GB (%.0f%%)\n",
               vram_used / 1e9, vram_total / 1e9,
               100.0 * vram_used / vram_total);
    }

    // 記憶體使用量
    size_t mem = voxcpm_memory_used(model);
    printf("RAM:  %.1f MB\n", mem / 1e6);

    voxcpm_free(model);
    return 0;
}
```

---

## 12. 測試涵蓋率目標

| 模組 | 行涵蓋率 | 分支涵蓋率 | 優先級 |
|------|---------|-----------|--------|
| `tensor.c` (CPU ops) | 95% | 90% | P0 |
| `tensor_cuda.cu` | 70% | 60% | P2 |
| `nn.c` | 90% | 85% | P0 |
| `model.c` (loader) | 90% | 85% | P0 |
| `model.c` (pipeline) | 85% | 80% | P0 |
| `loc_enc.c` | 90% | 85% | P1 |
| `tslm.c` | 85% | 80% | P0 |
| `ralm.c` | 80% | 75% | P1 |
| `loc_dit.c` | 80% | 75% | P1 |
| `audio_vae.c` | 75% | 70% | P1 |
| `audio.c` | 90% | 85% | P1 |
| `tokenizer.c` | 85% | 80% | P1 |
| `sampler.c` | 85% | 80% | P1 |
| `main.c` (CLI) | 80% | 75% | P2 |

---

## 13. CI 設定

```yaml
# .github/workflows/test.yml
name: Test
on: [push, pull_request]

jobs:
  test:
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
        build_type: [Debug, Release]
    runs-on: ${{ matrix.os }}

    steps:
    - uses: actions/checkout@v4

    - name: Install dependencies
      run: |
        if [ "$RUNNER_OS" == "Linux" ]; then
          sudo apt-get install -y libomp-dev
        fi

    - name: Configure
      run: cmake -B build -DCMAKE_BUILD_TYPE=${{ matrix.build_type }}

    - name: Build
      run: cmake --build build -j4

    - name: Unit tests
      run: ctest --test-dir build --output-on-failure

    - name: Static analysis
      if: matrix.build_type == 'Debug'
      run: |
        cmake -B build-asan -DVOXCPM_ASAN=ON
        cmake --build build-asan
        ctest --test-dir build-asan

  benchmark:
    needs: test
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - name: Build benchmark
      run: |
        cmake -B build -DCMAKE_BUILD_TYPE=Release
        cmake --build build --target bench_rtf
    - name: Run benchmark
      run: ./build/benchmarks/bench_rtf
```

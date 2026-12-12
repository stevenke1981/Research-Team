/**
 * bench_rtf.c — VoxCPM2-C 即時率 (RTF) 基準測試
 *
 * 量測 TTS 推理的 Real-Time Factor，測試不同量化精度與硬體設定。
 *
 * 編譯:
 *   gcc -O3 -march=native -Iinclude benchmarks/bench_rtf.c src/*.c -lm -o build/bench_rtf
 *
 * 使用方式:
 *   ./build/bench_rtf                     # 預設 (Q4, 50 tokens)
 *   ./build/bench_rtf --model models/voxcpm2-f16.vxcpm
 *   ./build/bench_rtf --tokens 100 --warmup 3 --runs 10
 *   ./build/bench_rtf --gpu
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <math.h>

#ifdef _WIN32
    #include <windows.h>
#else
    #include <sys/time.h>
    #include <unistd.h>
#endif

// 假設有 voxcpm.h API
#include "voxcpm.h"

// ═══════════════════════════════════════════════════════════════
// 計時器 (跨平台)
// ═══════════════════════════════════════════════════════════════

#ifdef _WIN32
    static double get_wall_time(void) {
        LARGE_INTEGER freq, counter;
        QueryPerformanceFrequency(&freq);
        QueryPerformanceCounter(&counter);
        return (double)counter.QuadPart / (double)freq.QuadPart;
    }
#else
    static double get_wall_time(void) {
        struct timeval tv;
        gettimeofday(&tv, NULL);
        return (double)tv.tv_sec + (double)tv.tv_usec / 1e6;
    }
#endif

// ═══════════════════════════════════════════════════════════════
// 設定
// ═══════════════════════════════════════════════════════════════

typedef struct {
    const char *model_path;
    int n_tokens;          // 輸入 token 數量
    int warmup_runs;       // warmup 次數
    int benchmark_runs;    // 正式量測次數
    int use_gpu;
    int quant_type;        // 0=f32, 1=f16, 2=q4, 3=q8
    int verbose;
} BenchConfig;

static BenchConfig default_config(void) {
    BenchConfig cfg;
    cfg.model_path = "models/voxcpm2-q4.vxcpm";
    cfg.n_tokens = 50;
    cfg.warmup_runs = 2;
    cfg.benchmark_runs = 5;
    cfg.use_gpu = 0;
    cfg.quant_type = 2;  // Q4
    cfg.verbose = 0;
    return cfg;
}

// ═══════════════════════════════════════════════════════════════
// 解析命令列參數
// ═══════════════════════════════════════════════════════════════

static int parse_args(BenchConfig *cfg, int argc, char **argv) {
    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--model") == 0 && i + 1 < argc) {
            cfg->model_path = argv[++i];
        } else if (strcmp(argv[i], "--tokens") == 0 && i + 1 < argc) {
            cfg->n_tokens = atoi(argv[++i]);
        } else if (strcmp(argv[i], "--warmup") == 0 && i + 1 < argc) {
            cfg->warmup_runs = atoi(argv[++i]);
        } else if (strcmp(argv[i], "--runs") == 0 && i + 1 < argc) {
            cfg->benchmark_runs = atoi(argv[++i]);
        } else if (strcmp(argv[i], "--gpu") == 0) {
            cfg->use_gpu = 1;
        } else if (strcmp(argv[i], "--verbose") == 0 || strcmp(argv[i], "-v") == 0) {
            cfg->verbose = 1;
        } else if (strcmp(argv[i], "--help") == 0 || strcmp(argv[i], "-h") == 0) {
            printf("Usage: %s [options]\n", argv[0]);
            printf("  --model <path>     Model weight path\n");
            printf("  --tokens <n>       Input token count (default: 50)\n");
            printf("  --warmup <n>       Warmup runs (default: 2)\n");
            printf("  --runs <n>         Benchmark runs (default: 5)\n");
            printf("  --gpu              Use CUDA backend\n");
            printf("  --verbose, -v      Verbose output\n");
            printf("  --help, -h         Show this help\n");
            return 1;
        } else {
            fprintf(stderr, "Unknown option: %s\n", argv[i]);
            return -1;
        }
    }
    return 0;
}

// ═══════════════════════════════════════════════════════════════
// 基準測試函式
// ═══════════════════════════════════════════════════════════════

static double run_tts_benchmark(VoxCPMModel *model,
                                 const int *input_tokens,
                                 int n_tokens,
                                 float *output_audio,
                                 int *output_len,
                                 int use_gpu)
{
    double start = get_wall_time();
    
    VoxCPMError err;
    VoxCPMGenerateOptions opts = {
        .input_ids = input_tokens,
        .n_input_ids = n_tokens,
        .output_audio = output_audio,
        .output_len = output_len,
        .use_gpu = use_gpu,
        .max_audio_len = 48000 * 10,  // max 10 seconds
        .temperature = 0.7f,
        .cfg_scale = 1.0f,
        .ddim_steps = 10,
        .seed = 42,
    };
    
    err = voxcpm_generate(model, &opts);
    if (err != VOXCPM_SUCCESS) {
        fprintf(stderr, "Generation error: %s\n", voxcpm_error_string(err));
        return -1.0;
    }
    
    double elapsed = get_wall_time() - start;
    
    // RTF = 處理時間 / 音訊時間
    double audio_duration = (double)(*output_len) / 48000.0;
    double rtf = elapsed / audio_duration;
    
    return rtf;
}

// ═══════════════════════════════════════════════════════════════
// 產生隨機輸入 token（測試用）
// ═══════════════════════════════════════════════════════════════

static int *generate_random_tokens(int n, unsigned int seed) {
    srand(seed);
    int *tokens = (int *)malloc(n * sizeof(int));
    if (!tokens) return NULL;
    
    for (int i = 0; i < n; i++) {
        // 範圍: 4 ~ 50000 (跳過特殊 tokens)
        tokens[i] = (rand() % 49000) + 500;
    }
    return tokens;
}

// ═══════════════════════════════════════════════════════════════
// 系統資訊
// ═══════════════════════════════════════════════════════════════

static void print_system_info(void) {
    printf("  System Info:\n");
    
#ifdef __linux__
    FILE *f;
    char buf[256];
    
    f = fopen("/proc/cpuinfo", "r");
    if (f) {
        while (fgets(buf, sizeof(buf), f)) {
            if (strncmp(buf, "model name", 10) == 0) {
                char *p = strchr(buf, ':');
                if (p) {
                    while (*++p == ' ') ;
                    printf("    CPU: %s", p);
                }
                break;
            }
        }
        fclose(f);
    }
    
    f = fopen("/proc/meminfo", "r");
    if (f) {
        fgets(buf, sizeof(buf), f);  // MemTotal
        printf("    %s", buf);
        fclose(f);
    }
#elif defined(_WIN32)
    SYSTEM_INFO sysinfo;
    GetSystemInfo(&sysinfo);
    printf("    CPU Cores: %d\n", sysinfo.dwNumberOfProcessors);
    
    MEMORYSTATUSEX meminfo;
    meminfo.dwLength = sizeof(meminfo);
    GlobalMemoryStatusEx(&meminfo);
    printf("    RAM: %.1f GB\n",
           (double)meminfo.ullTotalPhys / 1e9);
#endif
    
    printf("    Model: VoxCPM2 (2B params)\n");
    printf("    Backend: %s\n", voxcpm_have_gpu() ? "CUDA available" : "CPU only");
}

// ═══════════════════════════════════════════════════════════════
// 主程式
// ═══════════════════════════════════════════════════════════════

int main(int argc, char **argv) {
    BenchConfig cfg = default_config();
    
    int ret = parse_args(&cfg, argc, argv);
    if (ret != 0) return ret < 0 ? 1 : 0;
    
    printf("════════════════════════════════════════════════════\n");
    printf("  VoxCPM2-C RTF Benchmark\n");
    printf("════════════════════════════════════════════════════\n");
    printf("\n");
    printf("  Model:      %s\n", cfg.model_path);
    printf("  Tokens:     %d\n", cfg.n_tokens);
    printf("  Warmup:     %d\n", cfg.warmup_runs);
    printf("  Runs:       %d\n", cfg.benchmark_runs);
    printf("  GPU:        %s\n", cfg.use_gpu ? "yes" : "no");
    printf("\n");
    
    print_system_info();
    printf("\n");
    
    // ─── 載入模型 ───
    printf("  Loading model...\n");
    
    VoxCPMModelConfig model_cfg = {
        .model_path = cfg.model_path,
        .use_gpu = cfg.use_gpu,
        .num_threads = 0,  // auto
    };
    
    VoxCPMError err;
    VoxCPMModel *model = voxcpm_create(&model_cfg, &err);
    if (!model) {
        fprintf(stderr, "❌ Failed to load model: %s\n", voxcpm_error_string(err));
        return 1;
    }
    
    printf("  ✓ Model loaded (%.2f MB)\n",
           voxcpm_memory_used(model) / 1e6);
    printf("\n");
    
    // ─── 產生測試 token ───
    int *tokens = generate_random_tokens(cfg.n_tokens, 42);
    if (!tokens) {
        fprintf(stderr, "❌ Failed to allocate tokens\n");
        voxcpm_free(model);
        return 1;
    }
    
    // 音訊緩衝區 (10 seconds max)
    float *audio_buf = (float *)malloc(48000 * 10 * sizeof(float));
    if (!audio_buf) {
        fprintf(stderr, "❌ Failed to allocate audio buffer\n");
        free(tokens);
        voxcpm_free(model);
        return 1;
    }
    
    // ─── Warmup ───
    if (cfg.warmup_runs > 0) {
        printf("  Warming up...\n");
        for (int i = 0; i < cfg.warmup_runs; i++) {
            int audio_len;
            double rtf = run_tts_benchmark(model, tokens, cfg.n_tokens,
                                            audio_buf, &audio_len,
                                            cfg.use_gpu);
            if (rtf < 0) {
                fprintf(stderr, "❌ Warmup run %d failed\n", i + 1);
                free(audio_buf);
                free(tokens);
                voxcpm_free(model);
                return 1;
            }
            if (cfg.verbose) {
                printf("    Warmup %d: RTF = %.3f\n", i + 1, rtf);
            }
        }
        printf("  ✓ Warmup complete\n");
        printf("\n");
    }
    
    // ─── 正式測試 ───
    printf("  Benchmarking (%d runs)...\n", cfg.benchmark_runs);
    
    double *rtfs = (double *)malloc(cfg.benchmark_runs * sizeof(double));
    int *audio_lens = (int *)malloc(cfg.benchmark_runs * sizeof(int));
    
    if (!rtfs || !audio_lens) {
        fprintf(stderr, "❌ Memory allocation failed\n");
        free(audio_buf);
        free(tokens);
        voxcpm_free(model);
        return 1;
    }
    
    for (int i = 0; i < cfg.benchmark_runs; i++) {
        int audio_len;
        double rtf = run_tts_benchmark(model, tokens, cfg.n_tokens,
                                        audio_buf, &audio_len,
                                        cfg.use_gpu);
        if (rtf < 0) {
            fprintf(stderr, "❌ Run %d failed\n", i + 1);
            free(audio_lens);
            free(rtfs);
            free(audio_buf);
            free(tokens);
            voxcpm_free(model);
            return 1;
        }
        
        rtfs[i] = rtf;
        audio_lens[i] = audio_len;
        
        printf("    Run %d: RTF = %.3f, audio = %.1fs, tokens/sec = %.0f\n",
               i + 1, rtf,
               (double)audio_len / 48000.0,
               cfg.n_tokens / rtf);
    }
    
    // ─── 統計 ───
    double sum = 0, min = 1e9, max = 0;
    for (int i = 0; i < cfg.benchmark_runs; i++) {
        sum += rtfs[i];
        if (rtfs[i] < min) min = rtfs[i];
        if (rtfs[i] > max) max = rtfs[i];
    }
    double mean = sum / cfg.benchmark_runs;
    
    double var = 0;
    for (int i = 0; i < cfg.benchmark_runs; i++) {
        double diff = rtfs[i] - mean;
        var += diff * diff;
    }
    double stddev = sqrt(var / cfg.benchmark_runs);
    
    printf("\n");
    printf("════════════════════════════════════════════════════\n");
    printf("  Results\n");
    printf("════════════════════════════════════════════════════\n");
    printf("  Mean RTF:     %.4f\n", mean);
    printf("  Min RTF:      %.4f\n", min);
    printf("  Max RTF:      %.4f\n", max);
    printf("  StdDev:       %.4f (%.1f%%)\n", stddev, stddev / mean * 100.0);
    printf("  Avg audio:    %.1f seconds\n",
           (double)(audio_lens[0]) / 48000.0);
    printf("  Throughput:   %.0f tokens/second\n", cfg.n_tokens / mean);
    printf("  RTF Quality:  %s\n",
           mean <= 1.0 ? "✅ Real-time capable" :
           mean <= 2.0 ? "⚠ Acceptable (2x realtime)" :
           "❌ Not real-time capable");
    printf("\n");
    
    // ─── 清理 ───
    free(rtfs);
    free(audio_lens);
    free(audio_buf);
    free(tokens);
    voxcpm_free(model);
    
    return 0;
}

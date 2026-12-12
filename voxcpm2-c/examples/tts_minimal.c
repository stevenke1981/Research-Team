/**
 * tts_minimal.c — VoxCPM2-C 最小 TTS 範例
 *
 * 編譯:
 *   gcc -I../include -L../build tts_minimal.c -lvoxcpm2 -lm -o tts_minimal
 *
 * 執行:
 *   ./tts_minimal ../models/voxcpm2-q4.vxcpm "Hello world" output.wav
 */

#include "voxcpm.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <signal.h>

static volatile bool g_cancelled = false;

void sigint_handler(int sig) {
    (void)sig;
    g_cancelled = true;
    fprintf(stderr, "\n⚠ 收到中斷訊號，正在取消生成...\n");
}

int main(int argc, char** argv) {
    // ─── 解析命令列 ───
    const char* model_path  = argc > 1 ? argv[1] : "models/voxcpm2-q4.vxcpm";
    const char* text        = argc > 2 ? argv[2] : "Hello, this is VoxCPM2 running in pure C.";
    const char* output_path = argc > 3 ? argv[3] : "output.wav";
    
    printf("═ VoxCPM2-C TTS Minimal Example ═\n");
    printf("Model:  %s\n", model_path);
    printf("Text:   %s\n", text);
    printf("Output: %s\n\n", output_path);
    
    // ─── 中斷處理 ───
    signal(SIGINT, sigint_handler);
    
    // ─── 載入模型 ───
    VoxCPMModelConfig cfg = voxcpm_model_config_default();
    cfg.model_path  = model_path;
    cfg.n_threads   = 4;
    cfg.use_gpu     = false;
    
    printf("Loading model...\n");
    VoxCPMError err;
    VoxCPMModel* model = voxcpm_create(&cfg, &err);
    if (!model) {
        fprintf(stderr, "❌ Failed to load model: %s\n", voxcpm_error_string(err));
        return 1;
    }
    printf("✅ Model loaded (%.1f MB RAM)\n\n", voxcpm_memory_used(model) / 1e6);
    
    // ─── 產生語音 ───
    VoxCPMGenConfig gen = voxcpm_gen_config_default();
    gen.text                = text;
    gen.cfg_value           = 2.0f;
    gen.inference_timesteps = 10;
    gen.denoise             = true;
    gen.normalize           = true;
    
    printf("Generating speech...\n");
    printf("  CFG:     %.1f\n", gen.cfg_value);
    printf("  Steps:   %d\n", gen.inference_timesteps);
    
    VoxCPMAudio audio;
    err = voxcpm_generate(model, &gen, &audio);
    if (err != VOXCPM_SUCCESS) {
        fprintf(stderr, "❌ Generation failed: %s\n", voxcpm_error_string(err));
        voxcpm_free(model);
        return 1;
    }
    
    // ─── 顯示結果資訊 ───
    float duration = (float)audio.num_samples / audio.sample_rate;
    printf("✅ Generation complete!\n");
    printf("  Duration:    %.1f seconds\n", duration);
    printf("  Samples:     %d\n", audio.num_samples);
    printf("  Sample rate: %d Hz\n", audio.sample_rate);
    printf("  Max amplitude: %.3f\n", audio.samples[0]);  // placeholder
    
    // 找 max amplitude
    float max_amp = 0.0f;
    for (int i = 0; i < audio.num_samples; i++) {
        float abs_val = audio.samples[i] > 0 ? audio.samples[i] : -audio.samples[i];
        if (abs_val > max_amp) max_amp = abs_val;
    }
    printf("  Max amplitude: %.3f\n", max_amp);
    
    // ─── 儲存 WAV ───
    err = voxcpm_audio_save(&audio, output_path);
    if (err != VOXCPM_SUCCESS) {
        fprintf(stderr, "❌ Failed to save audio: %s\n", voxcpm_error_string(err));
    } else {
        printf("✅ Saved to: %s\n", output_path);
    }
    
    // ─── 清理 ───
    voxcpm_audio_free(&audio);
    voxcpm_free(model);
    
    printf("\nDone!\n");
    return 0;
}

# VoxCPM2-RS — 測試計劃 (Test Plan)

## 1. 測試策略總覽

```
測試金字塔:

    ┌──────────┐
    │    E2E   │  ← 少量端到端測試
    │   Tests  │
    ├──────────┤
    │Integra-  │  ← 中等數量整合測試
    │tion Tests│
    ├──────────┤
    │  Unit    │  ← 大量單元測試
    │  Tests   │
    ├──────────┤
    │ Static   │  ← 編譯期檢查
    │ Analysis │     (cargo clippy, fmt)
    └──────────┘
```

---

## 2. 靜態分析

| 檢查 | 命令 | 自動化 |
|------|------|--------|
| 程式碼格式 | `cargo fmt -- --check` | CI |
| Lint | `cargo clippy --all -- -D warnings` | CI |
| 型別檢查 | `cargo check` | CI |
| Python lint | `ruff check python/` | CI |
| 安全性 audit | `cargo audit` | CI (nightly) |

---

## 3. 單元測試

### 3.1 `src/types.rs` — 型別測試

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_generation_config_defaults() {
        let config = GenerationConfig::default();
        assert_eq!(config.cfg_value, 2.0);
        assert_eq!(config.inference_timesteps, 10);
        assert!(config.normalize);
        assert!(config.denoise);
    }

    #[test]
    fn test_generation_config_custom() {
        let config = GenerationConfig {
            cfg_value: 3.5,
            inference_timesteps: 20,
            reference_wav_path: Some("test.wav".into()),
            ..Default::default()
        };
        assert_eq!(config.cfg_value, 3.5);
        assert_eq!(config.inference_timesteps, 20);
    }

    #[test]
    fn test_engine_info_display() {
        let info = EngineInfo {
            engine_type: "VoxCPM2".into(),
            device: "NVIDIA RTX 4060".into(),
            sample_rate: 48000,
            ..Default::default()
        };
        let display = format!("{}", info);
        assert!(display.contains("VoxCPM2"));
        assert!(display.contains("48000"));
    }
}
```

### 3.2 `src/config.rs` — 設定測試

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_config_load_default() {
        let config = AppConfig::default();
        assert_eq!(config.engine.primary, "voxcpm");
        assert_eq!(config.engine.fallback, "edge-tts");
        assert_eq!(config.audio.sample_rate, 48000);
    }

    #[test]
    fn test_config_serialize_roundtrip() {
        let config = AppConfig::default();
        let toml_str = toml::to_string(&config).unwrap();
        let deserialized: AppConfig = toml::from_str(&toml_str).unwrap();
        assert_eq!(config.engine.primary, deserialized.engine.primary);
    }

    #[test]
    fn test_config_invalid_values() {
        let result: Result<AppConfig, _> = toml::from_str("
            [audio]
            sample_rate = 12345
        ");
        // 非標準 sample rate 應被修正或拒絕
        if let Ok(config) = result {
            assert!(config.audio.sample_rate == 16000 || config.audio.sample_rate == 44100 || config.audio.sample_rate == 48000);
        }
    }
}
```

### 3.3 `src/audio.rs` — 音訊處理測試

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_wav_write_and_read() {
        let samples = vec![0.0f32, 0.5, -0.5, 1.0, -1.0, 0.0];
        let path = "test_output.wav";
        write_wav(path, &samples, 48000).unwrap();
        
        let (read_samples, read_sr) = read_wav(path).unwrap();
        assert_eq!(read_sr, 48000);
        assert!((read_samples[0] - 0.0).abs() < 0.01);
        
        std::fs::remove_file(path).ok();
    }

    #[test]
    fn test_sample_rate_conversion() {
        let samples_16k = vec![0.0f32; 16000];
        let samples_48k = resample(&samples_16k, 16000, 48000);
        assert_eq!(samples_48k.len(), 48000);
    }

    #[test]
    fn test_normalize_audio() {
        let samples = vec![0.0, 0.1, -0.2, 0.5, -0.8, 0.3];
        let normalized = normalize_loudness(&samples, -3.0);
        let max_val = normalized.iter().map(|x| x.abs()).fold(0.0f32, f32::max);
        assert!(max_val > 0.0);
        assert!(max_val <= 1.0);
    }
}
```

### 3.4 `src/engine/mod.rs` — 引擎抽象測試

```rust
#[cfg(test)]
mod tests {
    use super::*;

    struct MockEngine;
    impl TtsEngine for MockEngine {
        fn initialize(&mut self) -> Result<()> { Ok(()) }
        fn generate(&self, _text: &str, _cfg: &GenerationConfig) -> Result<AudioOutput> {
            Ok(AudioOutput { samples: vec![0.0; 16000], sample_rate: 16000, format: AudioFormat::Wav })
        }
        fn generate_streaming(&self, _text: &str, _cfg: &GenerationConfig) -> Result<Box<dyn StreamingIterator>> {
            unimplemented!()
        }
        fn info(&self) -> EngineInfo {
            EngineInfo { engine_type: "mock".into(), device: "cpu".into(), sample_rate: 16000, is_fallback: true, ..Default::default() }
        }
        fn is_available(&self) -> bool { true }
    }

    #[test]
    fn test_mock_engine_generate() {
        let mut engine = MockEngine;
        engine.initialize().unwrap();
        let output = engine.generate("hello", &GenerationConfig::default()).unwrap();
        assert_eq!(output.sample_rate, 16000);
        assert_eq!(output.samples.len(), 16000);
    }
}
```

### 3.5 `src/engine/voxcpm.rs` — PyO3 模擬測試

```rust
#[cfg(test)]
mod tests {
    use super::*;

    /// 使用 mock 而非實際載入 VoxCPM2（測試 PyO3 呼叫框架）
    #[test]
    fn test_voxcpm_engine_creation() {
        let engine = VoxCpmEngine::new();
        assert!(!engine.is_available());
        // 初始化需要實際 GPU，此測試僅驗證結構
    }

    /// 測試 Python 橋接模組語法（不載入模型）
    #[test]
    fn test_python_bridge_syntax() {
        Python::with_gil(|py| {
            let result = py.run("
import sys
sys.path.insert(0, 'python')
from voxcpm_bridge import VoxCPMBridge
# 僅測試 import，不初始化
assert True
", None, None);
            assert!(result.is_ok(), "Python bridge module import failed: {:?}", result);
        });
    }
}
```

---

## 4. 整合測試

### 4.1 CLI 整合測試

```rust
#[cfg(test)]
mod integration {
    use std::process::Command;

    #[test]
    fn test_cli_info_output() {
        let output = Command::new(env!("CARGO_BIN_EXE_voxcpm2-cli"))
            .args(&["info"])
            .output()
            .expect("Failed to run voxcpm2-cli info");
        assert!(output.status.success());
        let stdout = String::from_utf8_lossy(&output.stdout);
        assert!(stdout.contains("Engine") || stdout.contains("GPU") || stdout.contains("Status"));
    }

    #[test]
    fn test_cli_tts_help() {
        let output = Command::new(env!("CARGO_BIN_EXE_voxcpm2-cli"))
            .args(&["tts", "--help"])
            .output()
            .expect("Failed to run voxcpm2-cli tts --help");
        assert!(output.status.success());
        let stdout = String::from_utf8_lossy(&output.stdout);
        assert!(stdout.contains("--text") || stdout.contains("-t"));
    }

    #[test]
    fn test_cli_invalid_args() {
        let output = Command::new(env!("CARGO_BIN_EXE_voxcpm2-cli"))
            .args(&["tts"])  // missing --text
            .output()
            .expect("Failed to run");
        assert!(!output.status.success());
    }
}
```

### 4.2 Engine 整合測試

```rust
/// 需要 GPU + VoxCPM2 已安裝
#[cfg(feature = "integration_tests")]
#[cfg(test)]
mod engine_integration {
    use super::*;

    #[test]
    fn test_voxcpm_engine_initialization() {
        let mut engine = VoxCpmEngine::new();
        let result = engine.initialize();
        assert!(result.is_ok(), "VoxCPM2 init failed: {:?}", result);
        let info = engine.info();
        assert_eq!(info.sample_rate, 48000);
    }

    #[test]
    fn test_voxcpm_engine_generate_short_text() {
        let mut engine = VoxCpmEngine::new();
        engine.initialize().unwrap();
        let output = engine.generate("Hello, this is a test.", &GenerationConfig::default()).unwrap();
        assert!(output.samples.len() > 1000);
        assert_eq!(output.sample_rate, 48000);
    }

    #[test]
    fn test_voxcpm_engine_voice_design() {
        let mut engine = VoxCpmEngine::new();
        engine.initialize().unwrap();
        let config = GenerationConfig {
            description: Some("A young woman, gentle voice".into()),
            ..Default::default()
        };
        let output = engine.generate("Welcome to VoxCPM2.", &config).unwrap();
        assert!(output.samples.len() > 1000);
    }

    #[test]
    fn test_voxcpm_engine_cloning() {
        let mut engine = VoxCpmEngine::new();
        engine.initialize().unwrap();
        let config = GenerationConfig {
            reference_wav_path: Some("tests/fixtures/speaker.wav".into()),
            ..Default::default()
        };
        let output = engine.generate("This is a cloned voice.", &config).unwrap();
        assert!(output.samples.len() > 1000);
    }
}
```

### 4.3 降階引擎測試

```rust
#[cfg(test)]
mod fallback_tests {
    use super::*;

    #[test]
    fn test_edge_tts_available() {
        let result = std::process::Command::new("edge-tts")
            .args(&["--list-voices"])
            .output();
        assert!(result.is_ok(), "edge-tts not installed. Run: pip install edge-tts");
    }

    #[test]
    fn test_fallback_engine_generate() {
        let mut engine = EdgeTtsEngine::new();
        if engine.initialize().is_ok() {
            let output = engine.generate("Hello from fallback.", &GenerationConfig::default()).unwrap();
            assert_eq!(output.sample_rate, 16000);
            assert!(output.samples.len() > 1000);
        }
        // 若 edge-tts 未安裝則跳過
    }
}
```

---

## 5. 端到端測試 (E2E)

### 5.1 CLI E2E

```bash
# 測試 TTS 完整流程
$ voxcpm2-cli tts --text "Hello world" --output /tmp/test_e2e.wav
$ test -f /tmp/test_e2e.wav && echo "PASS: File exists"
$ ffprobe /tmp/test_e2e.wav 2>&1 | grep -q "48000 Hz" && echo "PASS: Sample rate 48kHz"

# 測試語音複製
$ voxcpm2-cli clone --text "Clone test" --reference tests/fixtures/speaker.wav --output /tmp/clone_e2e.wav
$ test -f /tmp/clone_e2e.wav && echo "PASS: Clone file exists"

# 測試 info
$ voxcpm2-cli info | grep -q "VoxCPM2" && echo "PASS: Info shows engine type"
```

### 5.2 GUI E2E (手動)

| 測試案例 | 步驟 | 預期結果 |
|----------|------|----------|
| GUI 啟動 | 執行 `voxcpm2-gui` | 視窗顯示，狀態列顯示引擎資訊 |
| TTS 生成 | 輸入文字 → 點 Generate | 波形顯示，可播放 |
| 語音設計 | 切換 Design 模式 → 輸入描述 + 文字 → Generate | 不同風格語音 |
| 語音複製 | 切換 Clone 模式 → 選 reference → Generate | 語音聽起來與參考相似 |
| 串流播放 | 切換 Stream 模式 → 輸入長文字 → Generate | 即時播放，Playhead 前進 |
| 音檔儲存 | Generate 後點 Save | 檔案寫入指定位置 |
| 深色主題 | 設定 → 切換主題 | UI 即時切換 |
| GPU 降階 | 停用 GPU → 重啟 | 自動切換至 Edge-TTS |

---

## 6. 效能測試

### 6.1 RTF (Real-Time Factor) 基準

```rust
#[cfg(feature = "bench")]
mod bench {
    use super::*;
    use std::time::Instant;

    const BENCH_TEXT: &str = "VoxCPM2 is a tokenizer-free, diffusion autoregressive Text-to-Speech model with 2 billion parameters, supporting 30 languages.";
    
    #[test]
    fn bench_voxcpm_rtf() {
        let mut engine = VoxCpmEngine::new();
        engine.initialize().unwrap();
        
        let start = Instant::now();
        let output = engine.generate(BENCH_TEXT, &GenerationConfig::default()).unwrap();
        let elapsed = start.elapsed();
        
        let audio_duration = output.samples.len() as f64 / output.sample_rate as f64;
        let rtf = elapsed.as_secs_f64() / audio_duration;
        
        println!("RTF: {:.3} (audio: {:.1}s, inference: {:.1}ms)", 
                 rtf, audio_duration, elapsed.as_millis());
        assert!(rtf < 1.0, "RTF > 1.0 is too slow for real-time use");
    }

    #[test]
    fn bench_voxcpm_init_time() {
        let start = Instant::now();
        let mut engine = VoxCpmEngine::new();
        engine.initialize().unwrap();
        let elapsed = start.elapsed();
        println!("Model load time: {:.1}s", elapsed.as_secs_f64());
        // 模型載入通常在 5-15 秒
        assert!(elapsed.as_secs() < 30, "Model loading took too long");
    }
}
```

### 6.2 記憶體測試

| 測試 | 方法 | 目標 |
|------|------|------|
| GPU VRAM 使用量 | `nvidia-smi --query-gpu=memory.used` | < 8 GB |
| Rust 行程 RSS | 系統監控 | < 500 MB |
| 長時間生成記憶體洩漏 | 連續 50 次 generate | RSS 成長 < 10% |

### 6.3 壓力測試

```bash
# 長文字壓力測試（10000 中文字）
$ voxcpm2-cli tts --text "$(python -c "print('測試' * 5000)")" \
    --output stress_long.wav \
    --timeout 120

# 高併發請求（批次模式）
$ for i in {1..10}; do
    voxcpm2-cli tts --text "Concurrent test $i" --output "/tmp/test_$i.wav" &
  done
  wait
```

---

## 7. 降階測試

### 7.1 GPU 不可用情境

```rust
#[cfg(test)]
mod fallback_scenarios {
    #[test]
    fn test_auto_fallback_no_gpu() {
        // 模擬無 GPU 情境
        std::env::set_var("CUDA_VISIBLE_DEVICES", "");
        
        let engine = EngineSelector::select();
        assert!(engine.is_fallback());
        assert_eq!(engine.info().engine_type, "edge-tts (CPU fallback)");
    }

    #[test]
    fn test_fallback_quality_notice() {
        let fallback = EdgeTtsEngine::new();
        let output = fallback.generate("Test", &GenerationConfig::default()).unwrap();
        assert_eq!(output.sample_rate, 16000);
        // edge-tts 輸出為 16kHz，品質較低但可用
    }
}
```

---

## 8. CI 測試矩陣

```yaml
# .github/workflows/ci.yml
jobs:
  test:
    strategy:
      matrix:
        os: [windows-latest, ubuntu-latest, macos-latest]
        rust: [stable, beta]
    steps:
      - uses: actions/checkout@v4
      - uses: actions-rust-lang/setup-rust-toolchain@v1
      - run: cargo fmt -- --check
      - run: cargo clippy --all -- -D warnings
      - run: cargo test --lib  # 不包含需要 GPU 的測試
      - run: cargo build --release
```

---

## 9. 測試涵蓋率目標

| 模組 | 行涵蓋率目標 | 分支涵蓋率目標 |
|------|-------------|---------------|
| `src/types.rs` | 95% | 90% |
| `src/config.rs` | 90% | 85% |
| `src/audio.rs` | 90% | 85% |
| `src/engine/mod.rs` | 85% | 80% |
| `src/engine/voxcpm.rs` | 70%* | 65%* |
| `src/engine/fallback.rs` | 80% | 75% |
| CLI (`main.rs`) | 85% | 80% |
| GUI (`gui.rs`) | 60%** | 50%** |

> *PyO3 層需要 GPU，部分涵蓋率依賴整合測試  
> **GUI 測試主要依賴手動 + snapshot 測試，自動化涵蓋率較低

---

## 10. 測試資料夾結構

```
tests/
├── unit/
│   ├── types.rs
│   ├── config.rs
│   ├── audio.rs
│   └── engine/
│       ├── mod.rs
│       └── fallback.rs
├── integration/
│   ├── cli.rs
│   ├── engine_voxcpm.rs    # 需要 GPU (feature-gated)
│   └── engine_fallback.rs
├── fixtures/
│   ├── speaker.wav         # 測試用參考音檔（3秒，16kHz）
│   ├── speaker.txt         # 對應逐字稿
│   ├── config_valid.toml
│   └── config_invalid.toml
└── e2e/
    ├── cli_e2e.sh
    └── gui_e2e_manual.md   # 手動測試指引
```

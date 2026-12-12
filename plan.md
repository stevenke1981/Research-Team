# VoxCPM2-RS — 實作計劃 (Implementation Plan)

## 1. 階段劃總覽

```
Phase 0 ─ 環境與基礎建設 (Week 1)
Phase 1 ─ PyO3 橋接 + 核心引擎 (Week 2)
Phase 2 ─ CLI 應用 (Week 3)
Phase 3 ─ egui GUI 應用 (Week 4-5)
Phase 4 ─ 進階功能 + 降階 (Week 6)
Phase 5 ─ 測試、優化、打包 (Week 7-8)
```

---

## 2. Phase 0 — 環境與基礎建設

### 2.1 任務

- [ ] 確認 Rust toolchain 安裝 (rustc ≥ 1.80)
- [ ] 確認 Python 3.10+ 安裝 + CUDA 12.x
- [ ] 安裝 PyTorch 2.5+ (CUDA)
- [ ] 安裝 VoxCPM2: `pip install voxcpm`
- [ ] 驗證 VoxCPM2 可正常推理
- [ ] 建立 Cargo 專案骨架
- [ ] 設定 `pyproject.toml` / `requirements.txt`
- [ ] 設定 CI pipeline (GitHub Actions)
- [ ] 建立錯誤代碼表

### 2.2 驗證命令

```powershell
# 驗證 Rust
rustc --version && cargo --version

# 驗證 Python + PyTorch + CUDA
python -c "import torch; print(f'CUDA: {torch.cuda.is_available()}, Device: {torch.cuda.get_device_name(0) if torch.cuda.is_available() else \"N/A\"}')"

# 驗證 VoxCPM2
python -c "from voxcpm import VoxCPM; m = VoxCPM.from_pretrained('openbmb/VoxCPM2'); print('VoxCPM2 loaded OK')"
```

### 2.3 產出

- Cargo workspace 可建構
- Python venv 準備完成
- 模型權重已下載快取

---

## 3. Phase 1 — PyO3 橋接 + 核心引擎

### 3.1 Python 橋接模組 (`python/voxcpm_bridge.py`)

```python
"""
VoxCPM2 PyO3 Bridge — 被 Rust 透過 PyO3 嵌入呼叫
"""
import torch
import numpy as np
from voxcpm import VoxCPM
from typing import Optional, Generator

class BridgeError(Exception):
    pass

class VoxCPMBridge:
    """單例橋接，避免重複載入模型"""
    _instance = None

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def initialize(self, model_name: str = "openbmb/VoxCPM2", device: Optional[str] = None):
        if self._initialized:
            return
        if device is None:
            device = "cuda" if torch.cuda.is_available() else "cpu"
        self.device = device
        self.model = VoxCPM.from_pretrained(model_name)
        if self.device == "cuda":
            self.model = self.model.to("cuda")
        self._initialized = True
        self.sample_rate = self.model.tts_model.sample_rate  # 48000

    def generate(
        self,
        text: str,
        reference_wav_path: Optional[str] = None,
        prompt_text: Optional[str] = None,
        description: Optional[str] = None,
        cfg_value: float = 2.0,
        inference_timesteps: int = 10,
        normalize: bool = True,
        denoise: bool = True,
    ) -> bytes:
        """生成語音，回傳 WAV bytes"""
        final_text = f"({description}){text}" if description else text

        wav = self.model.generate(
            text=final_text,
            reference_wav_path=reference_wav_path,
            prompt_wav_path=reference_wav_path if prompt_text else None,
            prompt_text=prompt_text,
            cfg_value=cfg_value,
            inference_timesteps=inference_timesteps,
            normalize=normalize,
            denoise=denoise,
        )
        # 轉換為 WAV bytes (32-bit float PCM, native sample rate)
        import io
        import soundfile as sf
        buf = io.BytesIO()
        sf.write(buf, wav, self.sample_rate, format="WAV", subtype="PCM_16")
        return buf.getvalue()

    def generate_streaming(self, text: str, **kwargs):
        """串流生成，逐 chunk 回傳 bytes"""
        for chunk in self.model.generate_streaming(text=text, **kwargs):
            yield chunk.tobytes()

    def get_info(self) -> dict:
        return {
            "device": self.device,
            "cuda_available": torch.cuda.is_available(),
            "model": "VoxCPM2",
            "sample_rate": self.sample_rate,
            "languages": 30,
        }
```

### 3.2 Rust Engine Trait (`src/engine/mod.rs`)

```rust
use anyhow::Result;
use crate::types::{GenerationConfig, EngineInfo, AudioOutput};

/// 引擎抽象層 — 所有 TTS 引擎實作此 trait
pub trait TtsEngine: Send {
    /// 初始化引擎（載入模型）
    fn initialize(&mut self) -> Result<()>;
    
    /// 產生語音
    fn generate(&self, text: &str, config: &GenerationConfig) -> Result<AudioOutput>;
    
    /// 串流產生
    fn generate_streaming(&self, text: &str, config: &GenerationConfig) -> Result<Box<dyn StreamingIterator>>;
    
    /// 引擎資訊
    fn info(&self) -> EngineInfo;
    
    /// 是否可用（GPU 已就緒）
    fn is_available(&self) -> bool;
}
```

### 3.3 Rust VoxCPM Engine (`src/engine/voxcpm.rs`)

```rust
use pyo3::prelude::*;
use pyo3::types::PyBytes;
use crate::engine::TtsEngine;
use crate::types::*;
use anyhow::{Result, Context};

pub struct VoxCpmEngine {
    bridge: Option<Py<PyAny>>,
    info: EngineInfo,
}

impl VoxCpmEngine {
    pub fn new() -> Self {
        Self { bridge: None, info: EngineInfo::default() }
    }

    fn call_generate(&self, text: &str, config: &GenerationConfig) -> Result<Vec<u8>> {
        Python::with_gil(|py| {
            let bridge = self.bridge.as_ref().unwrap();
            let kwargs = pyo3::types::PyDict::new(py);
            kwargs.set_item("text", text)?;
            if let Some(ref path) = config.reference_wav_path {
                kwargs.set_item("reference_wav_path", path)?;
            }
            if let Some(ref pt) = config.prompt_text {
                kwargs.set_item("prompt_text", pt)?;
            }
            if let Some(ref desc) = config.description {
                kwargs.set_item("description", desc)?;
            }
            kwargs.set_item("cfg_value", config.cfg_value)?;
            kwargs.set_item("inference_timesteps", config.inference_timesteps)?;
            
            let result: Py<PyBytes> = bridge.call_method(py, "generate", None, Some(kwargs))?
                .extract(py)?;
            let bytes: Vec<u8> = result.extract(py)?;
            Ok(bytes)
        })
    }
}
```

### 3.4 降階引擎 (`src/engine/fallback.rs`)

```rust
/// Edge-TTS 降階引擎 (CPU)
/// 當 VoxCPM2 GPU 不可用時自動啟用
pub struct EdgeTtsEngine { /* ... */ }

impl TtsEngine for EdgeTtsEngine {
    fn initialize(&mut self) -> Result<()> {
        // 檢查 edge-tts 是否在 PATH 中
        // 若不在，提示使用者安裝: pip install edge-tts
    }
    
    fn generate(&self, text: &str, config: &GenerationConfig) -> Result<AudioOutput> {
        // 透過 subprocess 呼叫 edge-tts
        // edge-tts --text "..." --write-media output.wav
        // 回傳 WAV bytes (16kHz, 16-bit PCM)
    }
    
    fn info(&self) -> EngineInfo {
        EngineInfo {
            engine_type: "edge-tts (CPU fallback)",
            sample_rate: 16000,
            languages: vec!["en".into(), "zh".into(), "ja".into(), ...],
            is_fallback: true,
            ..Default::default()
        }
    }
}
```

---

## 4. Phase 2 — CLI 應用

### 4.1 命令結構 (clap)

```
voxcpm2-cli
├── tts           # 文字轉語音
│   ├── --text (-t) TEXT
│   ├── --output (-o) PATH
│   ├── --description (-d) "voice description"
│   ├── --cfg CFG_VALUE
│   ├── --steps INT
│   └── --language LANG (for fallback)
├── clone         # 語音複製
│   ├── --text TEXT
│   ├── --reference (-r) WAV_PATH
│   ├── --prompt-text PTEXT
│   ├── --output PATH
│   └── --style "style description"
├── stream        # 串流播放
│   ├── --text TEXT
│   └── --device AUDIO_DEVICE
├── list-voices   # 列出可用語音 (fallback)
├── info          # GPU/引擎狀態
└── config        # 設定管理
    ├── show
    └── set KEY VALUE
```

### 4.2 輸出範例

```bash
$ voxcpm2-cli info
╭──────────────────────────────────────╮
│ VoxCPM2-RS Engine Status             │
├──────────────────────────────────────┤
│ Engine    : VoxCPM2 (GPU)           │
│ Device    : NVIDIA RTX 4060 (CUDA 12)│
│ VRAM      : 4.2 / 8.0 GB            │
│ SampleRate: 48000 Hz                 │
│ Languages : 30                       │
│ Status    : ✅ Ready                 │
╰──────────────────────────────────────╯

$ voxcpm2-cli tts -t "Hello World" -o hello.wav
✓ Generating... (0.8s)
✓ Saved: hello.wav (48kHz, 16-bit PCM, 3.2s)
```

---

## 5. Phase 3 — egui GUI 應用

### 5.1 視窗架構

```rust
// src/gui.rs — 主進入點
fn main() -> eframe::Result {
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([960.0, 680.0])
            .with_title("VoxCPM2-RS — TTS & Voice Cloning"),
        ..Default::default()
    };
    eframe::run_native("VoxCPM2-RS", options, Box::new(|_cc| Ok(Box::new(VoxCpmApp::new()))))
}
```

### 5.2 UI 元件樹

```
VoxCpmApp
├── TopPanel (menu + status)
│   ├── File menu (Open, Save, Export, Quit)
│   ├── Edit menu (Preferences)
│   ├── Help menu (About, Docs)
│   └── Status indicator (GPU/CPU)
├── CentralPanel
│   ├── ModeSelector (radio: TTS/Design/Clone/Ultimate/Stream)
│   ├── TextInput (egui::TextEdit, multiline)
│   ├── ParameterPanel (collapsible)
│   │   ├── CFG slider (0.5-5.0)
│   │   ├── Steps slider (1-50)
│   │   ├── FilePicker (reference audio)
│   │   ├── VoiceDescription (TextEdit)
│   │   └── Language selector (for fallback)
│   ├── ActionBar
│   │   ├── Generate Button (primary)
│   │   ├── Play/Pause Button
│   │   ├── Save Button
│   │   └── Clear Button
│   └── WaveformView (custom widget)
├── RightPanel (history list)
└── BottomPanel (log/output)
```

### 5.3 波形顯示 Widget

```rust
struct WaveformWidget {
    samples: Vec<f32>,
    playhead: f64,
}

impl Widget for WaveformWidget {
    fn ui(self, ui: &mut egui::Ui) {
        let (rect, response) = ui.allocate_exact_size(
            egui::vec2(ui.available_width(), 120.0),
            egui::Sense::click()
        );
        let painter = ui.painter();

        // 繪製波形
        if !self.samples.is_empty() {
            let n = self.samples.len();
            let w = rect.width();
            let h = rect.height();
            let mid_y = rect.center().y;

            let step = (n as f64 / w as f64).max(1.0);
            let mut points: Vec<egui::Pos2> = Vec::new();
            
            for i in 0..(w as usize) {
                let idx = (i as f64 * step) as usize;
                let sample = self.samples.get(idx).copied().unwrap_or(0.0);
                let y = mid_y - sample as f32 * (h * 0.4);
                points.push(egui::pos2(rect.left() + i as f32, y));
            }
            painter.add(egui::Shape::line(points, egui::Stroke::new(1.5, ui.style().visuals.selection.bg_fill)));
        }
    }
}
```

### 5.4 狀態管理

```rust
enum AppMode {
    Tts,
    VoiceDesign,
    ControllableClone,
    UltimateClone,
    Streaming,
}

struct GenerationState {
    is_generating: bool,
    progress: f32,
    audio: Option<AudioOutput>,
    elapsed: Duration,
    error: Option<String>,
}

struct VoxCpmApp {
    engine: Box<dyn TtsEngine>,
    mode: AppMode,
    text: String,
    config: GenerationConfig,
    state: GenerationState,
    history: Vec<HistoryEntry>,
    settings: AppSettings,
}
```

---

## 6. Phase 4 — 進階功能

### 6.1 串流播放

- 使用 `rodio` 的 `OutputStream` + `Sink`
- 從 Python generator 持續拉取 chunk
- chunck 大小: 4096 samples
- 支援播放/暫停/停止

### 6.2 批次處理

- 從檔案讀取多行文字（每行一段）
- 或從 CSV/JSON 匯入
- 進度條顯示
- 輸出到指定目錄

### 6.3 語音庫管理

- SQLite 儲存語音設定
- 參考音檔管理（複製到專案目錄）
- 標籤與搜尋

---

## 7. Phase 5 — 測試、優化、打包

### 7.1 測試策略 (詳見 test.md)

### 7.2 效能目標

| 指標 | 目標 |
|------|------|
| VoxCPM2 RTF (RTX 4090) | ≤ 0.30 |
| VoxCPM2 RTF (RTX 3060) | ≤ 0.60 |
| 引擎切換延遲 | < 100ms |
| GUI 幀率 | ≥ 30 FPS |
| 模型載入時間 | ≤ 15s (含下載權重) |

### 7.3 打包策略

- **Windows**: NSIS 安裝包 + embedded Python runtime
- **Linux**: AppImage + system Python
- **macOS**: .dmg bundle
- Python 相依性透過 `pip install` 在首次執行時安裝

### 7.4 發布流程

1. `cargo build --release`
2. Python 橋接模組測試
3. 跨平台編譯 (cross / cargo-xwin)
4. 安裝包製作
5. SHA256 checksums
6. GitHub Release

---

## 8. 風險管理

| 風險 | 影響 | 機率 | 緩解措施 |
|------|------|------|----------|
| PyO3 相容性問題 | 高 | 中 | 早點驗證 PyO3 + torch 整合；準備 HTTP 備援方案 |
| GPU VRAM 不足 (RTX 3060 12GB OK) | 中 | 低 | FP16 推論、模型量化 |
| VoxCPM2 Python API 變更 | 中 | 低 | 橋接層隔離變更 |
| PyO3 跨平台編譯 | 高 | 中 | Windows 優先；Linux/macOS 後續 |
| edge-tts 語音品質落差 | 中 | 高 | 在 UI 清楚標示為降階模式 |

---

## 9. 相依圖 (Dependency Graph)

```
lib.rs
 ├── engine/mod.rs (TtsEngine trait)
 │    ├── engine/voxcpm.rs ──── PyO3 ──── python/voxcpm_bridge.py ──── voxcpm (Python)
 │    └── engine/fallback.rs ── subprocess ── edge-tts (Python CLI)
 ├── config.rs ──── serde + toml
 ├── audio.rs ──── hound + rodio + symphonia
 ├── streaming.rs
 └── types.rs
    │
    ├── main.rs (CLI — clap)
    └── gui.rs (GUI — eframe/egui)
```

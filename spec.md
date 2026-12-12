# VoxCPM2-RS — Rust TTS + Voice Cloning Desktop App

## 規格文件 (Specification)

### 1. 專案概述

**專案名稱**: VoxCPM2-RS  
**目標**: 以 Rust 開發一個桌面應用（GUI + CLI），整合 OpenBMB VoxCPM2（Python PyO3 嵌入）實現文字轉語音、語音設計、語音複製與串流輸出。  
**目標使用者**: 內容創作者、語音研究者、需要多語言 TTS 的開發者。

### 2. 核心功能 (Functional Requirements)

| 功能 | 說明 | 優先級 |
|------|------|--------|
| **F1. 文字轉語音 (TTS)** | 輸入文字，輸出 48kHz WAV 音檔 | P0 |
| **F2. 語音設計 (Voice Design)** | 以自然語言描述生成全新語音（年齡、性別、情感等） | P0 |
| **F3. 可控語音複製 (Controllable Cloning)** | 提供參考音檔 + 文字，複製語音並可調整風格 | P0 |
| **F4. 終極語音複製 (Ultimate Cloning)** | 提供參考音檔 + 逐字稿，最高保真度複製 | P1 |
| **F5. 串流輸出 (Streaming)** | 即時生成並播放，支援 chunk-by-chunk 輸出 | P1 |
| **F6. 多語言支援** | 30 種語言，無須語言標記 | P0 |
| **F7. 批次處理 (Batch)** | 一次匯入多段文字，批次產出音檔 | P2 |
| **F8. 語音庫管理** | 管理已儲存的參考語音與生成歷史 | P2 |

### 3. 非功能性需求 (Non-Functional Requirements)

| 需求 | 目標 |
|------|------|
| **N1. GPU 加速** | 主要推論引擎使用 CUDA（VoxCPM2），RTF ≤ 0.3 |
| **N2. CPU 降階** | 當 GPU 不可用時自動降階至 edge-tts（Edge TTS） |
| **N3. 記憶體** | VoxCPM2: ~8GB VRAM；降階模式: <512MB RAM |
| **N4. 延遲** | 首段音訊 ≤ 2 秒（GPU 模式） |
| **N5. 二進位檔大小** | CLI: ≤ 15MB；GUI: ≤ 25MB（不含 Python runtime） |
| **N6. 跨平台** | Windows（主要）+ Linux/macOS（次要） |
| **N7. License 合規** | Apache-2.0（VoxCPM2）+ MIT（Rust crates） |

### 4. 系統架構

```
┌─────────────────────────────────────────────────────┐
│                   VoxCPM2-RS                         │
│                                                      │
│  ┌──────────┐    ┌──────────┐    ┌─────────────────┐ │
│  │ CLI App  │    │ GUI App  │    │ Core Library    │ │
│  │ (clap)   │    │ (egui)   │    │ (lib.rs)        │ │
│  └────┬─────┘    └────┬─────┘    └────────┬────────┘ │
│       │               │                    │          │
│       └───────┬───────┘                    │          │
│               │                            │          │
│        ┌──────┴──────┐                     │          │
│        │ TTS Engine  │◄────────────────────┘          │
│        │ Abstraction │                                │
│        └──────┬──────┘                                │
│               │                                        │
│     ┌─────────┴──────────┐                            │
│     ▼                    ▼                             │
│  ┌────────┐        ┌──────────┐                       │
│  │ PyO3   │        │ Edge-TTS │                       │
│  │ VoxCPM2│        │ Fallback │                       │
│  │ (GPU)  │        │ (CPU)    │                       │
│  └────────┘        └──────────┘                       │
└─────────────────────────────────────────────────────┘
```

#### 4.1 模組結構

```
voxcpm2-rs/
├── Cargo.toml
├── build.rs              # PyO3 build script
├── src/
│   ├── main.rs           # CLI entry point (clap)
│   ├── gui.rs            # egui desktop entry point
│   ├── lib.rs            # Core library
│   ├── engine/
│   │   ├── mod.rs        # Engine trait
│   │   ├── voxcpm.rs     # PyO3 VoxCPM2 binding
│   │   └── fallback.rs   # Edge-TTS CPU fallback
│   ├── config.rs         # Configuration management
│   ├── audio.rs          # Audio I/O (WAV, MP3)
│   ├── streaming.rs      # Streaming playback
│   └── types.rs          # Shared types
├── python/
│   ├── voxcpm_bridge.py  # PyO3 bridge module
│   └── requirements.txt  # Python dependencies
├── tests/
│   ├── integration/
│   └── unit/
└── scripts/
    ├── install.ps1       # Windows install
    └── install.sh        # Linux/macOS install
```

### 5. PyO3 橋接設計

Rust 透過 PyO3 嵌入 Python 直譯器，直接呼叫 `voxcpm` Python 套件。

**核心 Python 橋接模組** (`python/voxcpm_bridge.py`):

```python
import torch
import soundfile as sf
import numpy as np
from voxcpm import VoxCPM
from typing import Optional

class VoxCPMBridge:
    def __init__(self, model_name: str = "openbmb/VoxCPM2", device: str = "cuda"):
        self.device = device if torch.cuda.is_available() else "cpu"
        self.model = VoxCPM.from_pretrained(model_name)
        if self.device == "cuda":
            self.model = self.model.to("cuda")

    def generate(
        self,
        text: str,
        reference_wav: Optional[str] = None,
        prompt_text: Optional[str] = None,
        cfg_value: float = 2.0,
        timesteps: int = 10,
        description: Optional[str] = None,
    ) -> np.ndarray:
        # 組合 text 與 description
        final_text = f"({description}){text}" if description else text
        
        wav = self.model.generate(
            text=final_text,
            reference_wav_path=reference_wav,
            prompt_wav_path=reference_wav if prompt_text else None,
            prompt_text=prompt_text,
            cfg_value=cfg_value,
            inference_timesteps=timesteps,
        )
        return wav

    def generate_streaming(self, text: str):
        for chunk in self.model.generate_streaming(text=text):
            yield chunk
```

### 6. 使用者介面

#### 6.1 CLI 介面 (`voxcpm2-cli`)

```bash
# TTS 基本
voxcpm2-cli tts --text "Hello world" --output hello.wav

# 語音設計
voxcpm2-cli tts --text "歡迎來到 VoxCPM2" \
    --description "年輕女性，溫柔甜美" \
    --output welcome.wav

# 語音複製
voxcpm2-cli clone --text "This is cloned voice" \
    --reference speaker.wav \
    --output clone.wav

# 終極複製
voxcpm2-cli clone --text "續接語音" \
    --reference speaker.wav \
    --prompt-text "原始參考音檔的逐字稿" \
    --output ultimate.wav

# 串流播放
voxcpm2-cli stream --text "Long text for streaming..."

# 列出 GPU 狀態
voxcpm2-cli info
```

#### 6.2 GUI 介面 (egui)

主要視窗佈局：

```
┌─────────────────────────────────────────────────┐
│ VoxCPM2-RS  —  TTS & Voice Cloning              │
├────────────┬────────────────────────────────────┤
│  模式選擇   │  主編輯區                           │
│            │                                     │
│ ○ TTS      │  [文字輸入框 — 多行文字編輯]          │
│ ○ 語音設計  │                                     │
│ ○ 語音複製  │  ┌─────────────────────────────────┐│
│ ○ 終極複製  │  │ 參數面板                         ││
│ ○ 串流      │  │ CFG: [2.0]  Steps: [10]         ││
│            │  │ 參考音檔: [選擇檔案...]            ││
│            │  │ 語音描述: [年輕女性...]            ││
│            │  └─────────────────────────────────┘│
│            │                                     │
│  [生成]  [播放]  [儲存]  [清除]                    │
│            │                                     │
│  波形顯示區域                                     │
│  ╱‾‾╲      ╱╲      ╱‾‾╲     ╱╲                  │
│ ╱    ╲    ╱  ╲    ╱    ╲   ╱  ╲                 │
│            │                                     │
│  狀態列: GPU: RTX 4060 | VRAM: 4.2/8.0 GB        │
├────────────┴────────────────────────────────────┤
│  音檔歷史  ⋮  設定  ⋮  說明                       │
└─────────────────────────────────────────────────┘
```

### 7. 音訊管線

```
文字輸入
    │
    ▼
┌──────────────┐
│ Text Normalization │
└──────┬───────┘
       ▼
┌──────────────┐
│  VoxCPM2     │ ◄── PyO3 call to Python
│  Inference   │
└──────┬───────┘
       ▼
┌──────────────┐
│ AudioVAE V2  │ 16kHz → 48kHz upsampling
└──────┬───────┘
       ▼
┌──────────────┐
│ Post-process │ Denoise, normalize
└──────┬───────┘
       ▼
┌──────────────┐
│ Output       │ WAV / MP3 / Streaming
└──────────────┘
```

### 8. 依賴套件

#### Rust (Cargo.toml)

```toml
[package]
name = "voxcpm2-rs"
version = "0.1.0"
edition = "2021"

[dependencies]
# CLI
clap = { version = "4", features = ["derive"] }

# GUI
eframe = "0.31"          # egui framework
egui-wgpu = "0.31"       # GPU rendering
egui-winit = "0.31"      # Window integration

# Audio
hound = "3"              # WAV I/O
rodio = "0.20"           # Audio playback
symphonia = "0.5"        # Audio decoding (MP3, FLAC)

# Python integration
pyo3 = { version = "0.23", features = ["auto-initialize"] }

# Utilities
anyhow = "1"
serde = { version = "1", features = ["derive"] }
serde_json = "1"
toml = "0.8"
tracing = "0.1"
tracing-subscriber = "0.3"
image = "0.25"           # For waveform rendering
uuid = { version = "1", features = ["v4"] }
chrono = "0.4"

[features]
default = ["gui"]
cli = []
gui = ["eframe", "egui-wgpu", "egui-winit"]
```

#### Python

```
voxcpm>=2.0.0
torch>=2.5.0
soundfile>=0.12
numpy>=1.24
```

### 9. GPU / CPU 降階策略

| 條件 | 引擎 | 說明 |
|------|------|------|
| CUDA available + VRAM ≥ 8GB | VoxCPM2 (PyO3) | 完整功能，48kHz |
| CUDA available + VRAM < 8GB | VoxCPM2 (device="cuda", half precision) | 降低精度執行 |
| CPU only | Edge-TTS (subprocess) | 降階功能，16kHz，僅 30 語言 TTS |
| GPU fallback failure | 自動檢測 + 使用者提示 | 建議安裝 CUDA 或使用雲端 |

### 10. 錯誤處理

- 所有 Python panic 透過 PyO3 `PyErr` 轉換為 Rust `Result`
- 模型載入失敗 → 自動降階 + 使用者通知
- 生成逾時 → 可設定 timeout（預設 60 秒）
- 音檔寫入錯誤 → 明確錯誤訊息 + 路徑檢查

### 11. 安全性與倫理

- 禁止使用於詐騙、冒充、假消息（遵循 VoxCPM2 協議）
- 生成的音檔建議嵌入 AI 生成標記（浮水印）
- 參考音檔需使用者確保擁有合法權利

### 12. 交付物

1. `voxcpm2-cli.exe` — CLI 二進位檔
2. `voxcpm2-gui.exe` — GUI 二進位檔（含 embedded Python 判斷）
3. `python/voxcpm_bridge.py` — Python 橋接模組
4. `scripts/install.ps1` — Windows 安裝腳本
5. `scripts/install.sh` — Linux/macOS 安裝腳本
6. `config/default.toml` — 預設設定檔
7. 原始碼 + 建構說明

### 13. 版本規劃

| 版本 | 功能 |
|------|------|
| v0.1.0-alpha | CLI TTS + PyO3 橋接 + GPU 檢測 |
| v0.2.0-alpha | GUI 基本 TTS + 語音設計 |
| v0.3.0-beta | 語音複製 + 終極複製 |
| v0.4.0-beta | 串流播放 + 音檔歷史 |
| v1.0.0-stable | 降階模式 + 批次處理 + 語音庫管理 |

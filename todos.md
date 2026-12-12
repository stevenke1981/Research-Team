# VoxCPM2-RS — 任務清單 (Task List)

> 狀態: 🔴 未開始 | 🟡 進行中 | ✅ 已完成 | ❌ 封鎖

---

## Phase 0: 環境與基礎建設

| ID | 任務 | 負責 | 預計工時 | 狀態 | 備註 |
|----|------|------|----------|------|------|
| T-001 | 安裝 Rust toolchain 1.80+ | 建置 | 0.5h | 🔴 | `rustup update` |
| T-002 | 建立 Python venv + 安裝 CUDA 12.x + PyTorch 2.5+ | 建置 | 1h | 🔴 | 需確認 GPU driver |
| T-003 | `pip install voxcpm` 並驗證模型下載 | 建置 | 2h | 🔴 | 權重 ~8GB，需良好網路 |
| T-004 | 初始化 Cargo workspace 結構 | 建置 | 1h | 🔴 | `cargo init voxcpm2-rs` |
| T-005 | 設定 `Cargo.toml` 依賴 | 建置 | 0.5h | 🔴 | 參考 spec.md 套件表 |
| T-006 | 建立 `python/voxcpm_bridge.py` 骨架 | 建置 | 1h | 🔴 | 空 class + docstring |
| T-007 | 設定 `build.rs` PyO3 組態 | 建置 | 1h | 🔴 | `pyo3-build-config` |
| T-008 | 建立 `config/default.toml` | 建置 | 0.5h | 🔴 | 預設參數 |
| T-009 | 設定 GitHub CI (Rust build + test) | 建置 | 1h | 🔴 | `.github/workflows/` |
| T-010 | 建立錯誤代碼表 `docs/error-codes.md` | 建置 | 0.5h | 🔴 | |

---

## Phase 1: PyO3 橋接 + 核心引擎

| ID | 任務 | 負責 | 預計工時 | 狀態 | 備註 |
|----|------|------|----------|------|------|
| T-101 | 實作 `python/voxcpm_bridge.py` 完整版 | 後端 | 3h | 🔴 | Singleton + 所有 generate 方法 |
| T-102 | 實作 `src/types.rs` — 共用型別 | 後端 | 1h | 🔴 | EngineInfo, GenerationConfig, AudioOutput |
| T-103 | 實作 `src/engine/mod.rs` — `TtsEngine` trait | 後端 | 1h | 🔴 | 5 個 method signature |
| T-104 | 實作 `src/engine/voxcpm.rs` — PyO3 binding | 後端 | 4h | 🔴 | ⚠️ 核心，需逐步驗證 |
| T-105 | 實作 PyO3 初始化 + 模型載入 | 後端 | 2h | 🔴 | auto-initialize + 錯誤處理 |
| T-106 | 實作 generate() WAV bytes 回傳 | 後端 | 2h | 🔴 | soundfile → BytesIO |
| T-107 | 實作 generate_streaming() generator | 後端 | 2h | 🔴 | Python generator → Rust Iterator |
| T-108 | 實作 `src/engine/fallback.rs` — Edge-TTS | 後端 | 2h | 🔴 | subprocess + 16kHz WAV |
| T-109 | 實作引擎自動選擇邏輯 | 後端 | 1h | 🔴 | GPU check → fallback |
| T-110 | 撰寫引擎單元測試 | 後端 | 2h | 🔴 | mock PyO3 回傳 |
| T-111 | 整合測試: Rust → Python → VoxCPM2 完整流程 | 後端 | 2h | 🔴 | 端到端驗證 |

---

## Phase 2: CLI 應用

| ID | 任務 | 負責 | 預計工時 | 狀態 | 備註 |
|----|------|------|----------|------|------|
| T-201 | 實作 `src/main.rs` — clap 命令列結構 | CLI | 2h | 🔴 | subcommand: tts, clone, stream, info |
| T-202 | 實作 `tts` 子命令 | CLI | 2h | 🔴 | text + output + 參數 |
| T-203 | 實作 `clone` 子命令 | CLI | 2h | 🔴 | text + reference + prompt-text |
| T-204 | 實作 `stream` 子命令 | CLI | 2h | 🔴 | rodio 即時播放 |
| T-205 | 實作 `info` 子命令 | CLI | 1h | 🔴 | GPU/引擎狀態表 |
| T-206 | 實作 `config` 子命令 | CLI | 1h | 🔴 | show / set |
| T-207 | 實作 `list-voices` 子命令 | CLI | 1h | 🔴 | 降階模式語音列表 |
| T-208 | CLI 輸出美化 (tables, colors) | CLI | 1h | 🔴 | `prettytable-rs` 或自訂 |
| T-209 | CLI 錯誤處理 + 使用者訊息 | CLI | 1h | 🔴 | 統一的錯誤格式 |
| T-210 | CLI 整合測試 | CLI | 2h | 🔴 | 模擬完整命令流程 |

---

## Phase 3: egui GUI 應用

| ID | 任務 | 負責 | 預計工時 | 狀態 | 備註 |
|----|------|------|----------|------|------|
| T-301 | 初始化 eframe window | GUI | 1h | 🔴 | 960x680, 主題設定 |
| T-302 | 實作 ModeSelector 元件 | GUI | 1h | 🔴 | TTS/Design/Clone/Ultimate/Stream |
| T-303 | 實作 TextInput 多行編輯器 | GUI | 1h | 🔴 | egui::TextEdit |
| T-304 | 實作 ParameterPanel (CFG/Steps/檔案選擇) | GUI | 2h | 🔴 | Slider + FileDialog |
| T-305 | 實作 ActionBar (Generate/Play/Save/Clear) | GUI | 1h | 🔴 | 按鈕 + 快捷鍵 |
| T-306 | 實作 WaveformView 自訂元件 | GUI | 3h | 🔴 | ⚠️ 需繪製波形 + playhead |
| T-307 | 實作 HistoryPanel (右側音檔歷史) | GUI | 2h | 🔴 | 列表 + 點擊播放 |
| T-308 | 實作 TopMenu + StatusBar | GUI | 1h | 🔴 | GPU 狀態、當前引擎 |
| T-309 | 實作底部 LogPanel | GUI | 1h | 🔴 | 滾動日誌 |
| T-310 | 串流模式 UI (播放進度 + 控制) | GUI | 2h | 🔴 | 播放/暫停/停止 |
| T-311 | 設定對話框 (Preferences) | GUI | 1h | 🔴 | 引擎選擇、語言、主題 |
| T-312 | 主題切換 (淺色/深色) | GUI | 1h | 🔴 | egui 內建支援 |
| T-313 | 檔案拖曳支援 (drop reference audio) | GUI | 1h | 🔴 | `egui::DragAndDrop` |
| T-314 | GUI 整合測試 | GUI | 2h | 🔴 | 模擬使用者操作 |

---

## Phase 4: 進階功能

| ID | 任務 | 負責 | 預計工時 | 狀態 | 備註 |
|----|------|------|----------|------|------|
| T-401 | 實作 Ultimate Cloning 完整流程 | 後端 | 2h | 🔴 | prompt_wav + prompt_text |
| T-402 | 實作 Voice Design description parser | 後端 | 1h | 🔴 | 語音描述 → 模型輸入 |
| T-403 | 實作批次處理 (batch TTS) | 後端+CLI | 3h | 🔴 | 從檔案讀取多行 |
| T-404 | 實作音檔匯出 (WAV/MP3/FLAC) | 後端 | 2h | 🔴 | symphonia 編碼 |
| T-405 | 實作語音庫 SQLite 儲存 | 後端 | 3h | 🔴 | `rusqlite` + migrations |
| T-406 | 實作 GPU 記憶體監控 | 後端 | 2h | 🔴 | `nvidia-ml` 或 nvml |
| T-407 | 實作音訊增益自動調整 | 後端 | 1h | 🔴 | loudness normalization |

---

## Phase 5: 測試、優化、打包

| ID | 任務 | 負責 | 預計工時 | 狀態 | 備註 |
|----|------|------|----------|------|------|
| T-501 | Rust 單元測試覆蓋 | QA | 4h | 🔴 | engine, config, audio |
| T-502 | 整合測試: CLI → Engine → Python | QA | 3h | 🔴 | 完整 pipeline |
| T-503 | 效能基準測試 (benchmark) | QA | 2h | 🔴 | RTF, 延遲, 記憶體 |
| T-504 | GPU 降階情境測試 | QA | 1h | 🔴 | 模擬 GPU 不可用 |
| T-505 | 長文字壓力測試 (10k+ chars) | QA | 1h | 🔴 | 記憶體洩漏檢查 |
| T-506 | 跨平台測試 (Win/Linux/macOS) | QA | 4h | 🔴 | CI matrix |
| T-507 | 程式碼審查 + clippy lint | QA | 2h | 🔴 | `cargo clippy --all` |
| T-508 | 效能優化 (如有需要) | 後端 | 4h | 🔴 | 瓶頸分析 |
| T-509 | 建置 NSIS Windows installer | DevOps | 3h | 🔴 | 含 embedded Python |
| T-510 | 建置 Linux AppImage | DevOps | 2h | 🔴 | |
| T-511 | 撰寫使用者文件 | Docs | 4h | 🔴 | README, usage guide |
| T-512 | 產生 SHA256 + GitHub Release | DevOps | 1h | 🔴 | |

---

## 里程碑

| 里程碑 | 相依任務 | 預計完成 |
|--------|----------|----------|
| M1: PyO3 橋接可運作 | T-101 ~ T-111 | Week 2 |
| M2: CLI 完整可用 | T-201 ~ T-210 | Week 3 |
| M3: GUI MVP 可展示 | T-301 ~ T-314 | Week 5 |
| M4: 完整功能 + 降階 | T-401 ~ T-407 | Week 6 |
| M5: v1.0.0 正式發布 | T-501 ~ T-512 | Week 8 |

---

## 任務統計

| 階段 | 任務數 | 預計總工時 |
|------|--------|-----------|
| Phase 0 | 10 | 8h |
| Phase 1 | 11 | 22h |
| Phase 2 | 10 | 15h |
| Phase 3 | 14 | 21h |
| Phase 4 | 7 | 14h |
| Phase 5 | 12 | 31h |
| **總計** | **64** | **~111h** |

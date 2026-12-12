# VoxCPM2-RS 專案文件包

> Rust GUI (egui) + CLI TTS & Voice Cloning Desktop Application  
> 整合 OpenBMB VoxCPM2 (PyO3 嵌入 Python)

## 文件列表

| 檔案 | 說明 |
|------|------|
| [`spec.md`](./spec.md) | 完整專案規格書 — 架構設計、功能需求、系統介面 |
| [`plan.md`](./plan.md) | 實作計劃書 — 5 階段實作細項、風險管理、相依圖 |
| [`todos.md`](./todos.md) | 任務清單 — 64 項任務、里程碑、工時估計 |
| [`test.md`](./test.md) | 測試計劃 — 單元/整合/E2E/效能/壓力測試 |
| [`final.md`](./final.md) | 最終交付文件 — 安裝指引、效能基準、授權聲明 |

## 專案總覽

```
VoxCPM2-RS v1.0.0
├── CLI:  voxcpm2-cli (clap)
├── GUI:  voxcpm2-gui (egui/eframe)
├── Core: TtsEngine trait + PyO3 VoxCPM2 bridge
└── Speaker: Edge-TTS CPU fallback
```

## 快速連結

- [VoxCPM2 HuggingFace](https://huggingface.co/openbmb/VoxCPM2)
- [VoxCPM2 GitHub](https://github.com/OpenBMB/VoxCPM)
- [VoxCPM 文件](https://voxcpm.readthedocs.io/en/latest/)

## 授權

- Rust 原始碼: MIT
- VoxCPM2 模型: Apache-2.0

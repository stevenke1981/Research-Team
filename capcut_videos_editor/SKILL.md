---
name: capcut-videos-editor
description: >
  專業 CapCut 影片自動化編輯技能 — 涵蓋 CapCut Desktop 草稿腳本化（pyCapCut / CapCutAPI / cutcli）、
  FFmpeg 自動剪片與批次處理、AI 語音轉字幕（Whisper / faster-whisper）、背景音樂與音效合成、
  靜音偵測自動剪輯、場景偵測與自動拆條、多平台輸出（YouTube Shorts / TikTok / Instagram Reels）、
  以及 OpenCode / Codex AI Agent 驅動的完整影片產線。
  自動應用於社群短影片製作、影片批次後製、字幕自動生成、無口播靜音影片、影片內容農場等場景。
version: 1.0.0
author: Research Team
license: MIT
tags:
  - capcut
  - jianying
  - 剪映
  - ffmpeg
  - video-editing
  - video-automation
  - subtitles
  - captions
  - whisper
  - speech-to-text
  - background-music
  - audio-mixing
  - auto-edit
  - silence-detection
  - scene-detection
  - youtube-shorts
  - tiktok
  - instagram-reels
  - content-creation
  - batch-processing
  - python
  - pipeline
  - ai-video
  - opencode-skill
  - codex-skill
triggers:
  - auto edit video with CapCut
  - batch process videos with FFmpeg
  - add subtitles to video automatically
  - generate captions with Whisper
  - add background music to video
  - silent vlog maker
  - video automation pipeline
  - CapCut draft scripting
  - CapCut CLI automation
  - 自動剪片
  - 影片自動字幕
  - 剪映自動化
  - 批量處理影片
  - 短影片自動製作
  - YouTube Shorts automation
  - cut video by silence detection
  - scene detection auto cut
  - transcribe video to text
  - burn subtitles into video
  - CapCut API
  - 影片背景音樂
  - remove silent parts from video
  - repurpose long video to shorts
platforms:
  - claude-code
  - codex
  - opencode
  - cursor
  - windsurf
---

# 🎬 CapCut 影片自動化編輯技能（CapCut Videos Editor Skill）

> 一套完整的 CapCut + FFmpeg 影片自動化專業開發體系：
> 從 CapCut Desktop 草稿腳本化、AI 字幕生成、背景音樂合成到全自動剪片產線。
> 讓 AI Agent 具備專業影片編輯工程師的深度判斷力。

---

## 1. 何時使用此技能（When To Use This Skill）

### 必須使用（Must Use）

- 使用 CapCut Desktop / 剪映 進行自動化草稿編輯
- 需要批次產生帶字幕的影片
- 透過 CapCutAPI / pyCapCut / cutcli 腳本化控制 CapCut
- 使用 FFmpeg 進行自動剪片、轉場、合成
- AI 語音辨識自動產生字幕（Whisper / faster-whisper）
- 靜音偵測自動移除空白段落
- 場景變換偵測自動拆條
- 批次為大量影片加入背景音樂
- 將長影片自動重構成 Shorts / Reels / TikTok 短影片
- 無口播的純音樂 / 靜音 Vlog 自動產生

### 建議使用（Recommended）

- 建立社群媒體內容農場（自動化產出 Shorts / Reels）
- 需要一致的影片風格模板與品牌標誌
- 從 Podcast / 直播自動產出精華剪輯
- 影片轉譯與多語言字幕批次添加
- 將教學影片自動轉成附字幕版本
- 與 n8n / Make / Zapier 等自動化平台整合影片產線

### 不需啟用（Skip）

- 純手動影片創意剪輯（應直接使用 CapCut GUI）
- 非影片相關的一般檔案處理
- 僅單次簡單格式轉換（直接使用 FFmpeg CLI）

---

## 2. 核心技術生態（Core Technology Ecosystem）

```mermaid
flowchart TD
    User[使用者需求] --> PL[規劃層: AI Agent<br>OpenCode / Codex]
    PL --> CC[CapCut 自動化層]
    PL --> FF[FFmpeg 引擎層]
    PL --> AI[AI 服務層]

    subgraph CC [CapCut 自動化層]
        CA1[CapCutAPI<br>Python REST API]
        CA2[capcut-mate<br>雲端 API]
        CA3[cutcli<br>單一二進位 CLI]
        CA4[cli-anything-capcut<br>Python CLI]
        CA5[video-autopilot-kit<br>框架式 Python]
    end

    subgraph FF [FFmpeg 引擎層]
        FF1[FFmpeg 核心<br>剪裁/合併/濾鏡]
        FF2[批次處理<br>Shell/Python 迴圈]
        FF3[平行編碼<br>GNU Parallel]
        FF4[靜音偵測<br>silencedetect]
        FF5[場景偵測<br>scene detect]
        FF6[字幕燒錄<br>subtitles/drawtext]
        FF7[音訊混合<br>amix/acrossfade]
    end

    subgraph AI [AI 服務層]
        AI1[Whisper 語音辨識<br>openai-whisper]
        AI2[faster-whisper<br>CTranslate2 加速]
        AI3[edge-tts 語音合成<br>Microsoft TTS]
        AI4[AI 字幕校正<br>LLM 後處理]
    end

    CC --> FF
    AI --> FF
    CC --> AI
```

---

## 3. 工具分類與參考（Tool Categories & References）

### 3.1 CapCut Desktop 自動化工具

#### CapCutAPI — Python REST API 操作 CapCut 草稿

| 屬性 | 說明 |
|------|------|
| 倉庫 | https://github.com/sun-guannan/CapCutAPI |
| 語言 | Python 3.8+ |
| 相依 | FFmpeg（需在 PATH） |
| 授權 | MIT |

**核心功能：**
- 建立/讀取/修改/儲存 CapCut 草稿（.draft 資料夾格式）
- 新增影片、音訊、圖片、文字、貼圖素材
- 套用轉場、濾鏡、遮罩、動畫
- AI 語音辨識自動產生字幕
- RESTful HTTP API（預設埠 9000），支援遠端呼叫
- 同時支援國際版（CapCut）與中國版（剪映）

**快速開始：**
```bash
git clone https://github.com/sun-guannan/CapCutAPI.git
cd CapCutAPI
pip install -r requirements.txt
cp config.json.example config.json
python capcut_server.py   # 啟動 API 服務 (port 9000)
```

**使用範例：**
```python
import requests

# 建立草稿
res = requests.post("http://localhost:9000/create_draft")
draft_id = res.json().get("draft_id")

# 新增影片素材
requests.post("http://localhost:9000/add_video", json={
    "draft_id": draft_id,
    "video_url": "https://example.com/video.mp4",
    "start": 0,
    "end": 10000000,
    "duration": 15000000
})

# 產生 AI 字幕
requests.post("http://localhost:9000/generate_subtitles", json={
    "draft_id": draft_id,
    "language": "zh"
})
```

---

#### capcut-mate — 雲端 API 操作 CapCut 草稿

| 屬性 | 說明 |
|------|------|
| 倉庫 | https://github.com/Hommy-master/capcut-mate |
| 語言 | Python（後端 API） |
| 授權 | 開源 |

**API 端點總覽：**

| 端點 | 功能 |
|------|------|
| `POST /v1/create_draft` | 建立新草稿（寬 x 高） |
| `POST /v1/add_videos` | 批次新增影片（含遮罩、轉場、音量） |
| `POST /v1/add_audios` | 批次新增音訊（背景音樂、音效） |
| `POST /v1/add_captions` | 批次新增字幕（含樣式、關鍵字高亮） |
| `POST /v1/add_images` | 新增圖片素材 |
| `POST /v1/add_text_style` | 建立豐富文字樣式（關鍵字高亮） |
| `POST /v1/add_effects` | 新增影片特效 |
| `POST /v1/add_masks` | 新增遮罩效果（線性/圓形/矩形/愛心/星形） |
| `POST /v1/add_keyframes` | 新增關鍵幀動畫 |
| `POST /v1/add_sticker` | 新增貼圖 |
| `POST /v1/easy_create_material` | 一鍵新增多種素材（影/音/圖/文） |
| `POST /v1/gen_video` | 提交影片生成任務（async） |
| `POST /v1/gen_video_status` | 查詢生成任務狀態 |
| `POST /v1/save_draft` | 儲存草稿 |
| `GET  /v1/get_draft` | 取得草稿檔案列表 |

**使用範例 — 建立含字幕與音樂的影片：**
```bash
# 1. 建立草稿
curl -X POST https://capcut-mate.jcaigc.cn/openapi/capcut-mate/v1/create_draft \
  -H "Content-Type: application/json" \
  -d '{"width": 1080, "height": 1920}'

# 2. 新增字幕
curl -X POST https://capcut-mate.jcaigc.cn/openapi/capcut-mate/v1/add_captions \
  -H "Content-Type: application/json" \
  -d '{
    "draft_url": "YOUR_DRAFT_URL",
    "captions": "[{\"start\":0,\"end\":5000000,\"text\":\"Hello World\"}]",
    "text_color": "#ffffff",
    "font_size": 20,
    "alignment": 1
  }'

# 3. 新增背景音樂
curl -X POST https://capcut-mate.jcaigc.cn/openapi/capcut-mate/v1/add_audios \
  -H "Content-Type: application/json" \
  -d '{
    "draft_url": "YOUR_DRAFT_URL",
    "audio_infos": "[{\"audio_url\":\"https://example.com/bgm.mp3\",\"start\":0,\"end\":10000000,\"duration\":15000000,\"volume\":0.8}]"
  }'

# 4. 生成影片
curl -X POST https://capcut-mate.jcaigc.cn/openapi/capcut-mate/v1/gen_video \
  -H "Content-Type: application/json" \
  -d '{"draft_url": "YOUR_DRAFT_URL"}'
```

---

#### cutcli — 單一二進位 CapCut 草稿腳本 CLI

| 屬性 | 說明 |
|------|------|
| 倉庫 | https://github.com/xuliang2024/cutcli-cookbook |
| 文件 | https://docs.cutcli.com |
| 安裝 | `curl -s https://cutcli.com/cli \| bash` |
| 平台 | macOS / Windows / Linux（單一二進位，免 Node） |
| 授權 | MIT |

**核心特性：**
- 直接產生 CapCut 草稿資料夾，桌面版開啟即可編輯
- 完整支援：字幕 / 圖片 / 影片 / 音訊 / 特效 / 濾鏡 / 貼圖 / 關鍵幀 / 遮罩
- 支援 AI Agent 整合（`cutcli setup cursor|claude|opencode|all`）
- 雲端渲染支援（上傳草稿 zip → 提交任務 → 查詢狀態）
- 時間單位：微秒（microseconds）
- 座標系統：歸一化 -1..1

**快速開始：**
```bash
# 安裝
curl -s https://cutcli.com/cli | bash

# 建立帶字幕的草稿
cutcli draft create --name "hello" --width 1080 --height 1920
cutcli captions add --draft "hello" --text "Hello World" --start 0 --duration 5000000
cutcli audios add --draft "hello" --file bgm.mp3 --start 0

# 一鍵設定 AI Agent 整合
cutcli setup opencode
```

**完整範例（圖片幻燈片 + 背景音樂）：**
```bash
# 3 張圖片 + 轉場 + 背景音樂
cutcli draft create --name "slideshow" --width 1080 --height 1920
cutcli images add --draft "slideshow" --file img1.png --start 0 --duration 3000000
cutcli images add --draft "slideshow" --file img2.png --start 3000000 --duration 3000000
cutcli images add --draft "slideshow" --file img3.png --start 6000000 --duration 3000000
cutcli transitions add --draft "slideshow" --type dissolve --duration 500000
cutcli audios add --draft "slideshow" --file bgm.mp3 --start 0
```

---

#### cli-anything-capcut — Python CLI CapCut 草稿腳本

| 屬性 | 說明 |
|------|------|
| 倉庫 | https://github.com/juliang8507/cli-anything-capcut |
| 語言 | Python 3.10+ |
| 相依 | pyCapCut（`pip install pycapcut`），FFmpeg（選用） |
| 授權 | MIT |
| 附 Claude Code Skill | `claude-skill/` 資料夾 |

**核心功能：**
- 完整 CLI 子命令：`project` / `track` / `media` / `text` / `sticker` / `effect` / `keyframe` / `color`
- 高階預設（Presets）：`slideshow` / `lyric-video` / `intro-outro` / `pip`
- 資產管理：`asset bulk-import` / `asset relocate` / `asset transcode`
- 分析工具：`timeline` / `stats` / `gap-detect` / `overlap-detect`
- 配方系統（Recipe）：宣告式 JSON 批次自動化
- 渲染自動化（Windows）：`render -p session.json --resolution 1080P -o output.mp4`
- 中英文別名映射（`vignette → 暗角`、`dissolve → 叠化`）

**使用範例 — 互動式 REPL：**
```bash
cli-anything-capcut repl
# Tab 自動完成，支援歷史紀錄
```

**使用範例 — 配方批次自動化：**
```json
{
  "name": "music-video",
  "width": 1080, "height": 1920, "fps": 30,
  "operations": [
    {"op": "add_track", "args": {"type": "video", "name": "V1"}},
    {"op": "add_track", "args": {"type": "audio", "name": "A1"}},
    {"op": "add_image", "args": {"file": "scene1.png", "track": "V1", "start": "0s", "duration": "5s"}},
    {"op": "add_audio", "args": {"file": "song.wav", "track": "A1", "start": "0s", "duration": "30s"}}
  ]
}
```
```bash
cli-anything-capcut import-recipe -p out.session.json -f recipe.json
```

---

#### video-autopilot-kit — 框架式創作系統

| 屬性 | 說明 |
|------|------|
| 倉庫 | https://github.com/Hao0321/video-autopilot-kit |
| 語言 | Python 3.9+ |
| 授權 | MIT |
| 理念 | 提供骨架（經實戰的結構），使用者填入自有設定 |

**兩條路徑：**
1. **主力路徑（CapCut Desktop）**：透過 AI Assistant + Computer Use 操作 CapCut GUI
   - 草稿 I/O、4 級靜音偵測、花字、AI 字幕校正
   - 交付前 QA：頻閃偵測、死空檔檢查、圖片排版檢查
2. **次要路徑（純 FFmpeg）**：僅用 FFmpeg pipeline 處理無口播靜音 Vlog

**內含知識庫：** `knowledge/` 資料夾有 M1-M103 避坑大全 + 演算法 + SOP。

**快速體驗（60 秒看 pipeline 運作）：**
```bash
python examples/01_vertical_short.py       # 合成素材 → 1080x1920 Short
python examples/02_caption_broll_match.py  # b-roll 自動對位字幕
```

---

### 3.2 FFmpeg 自動剪片引擎

#### 核心 FFmpeg 操作

```bash
# 基本剪裁（精確切割，需重新編碼）
ffmpeg -i input.mp4 -ss 00:01:00 -t 30 -c:v libx264 -crf 23 -c:a aac output.mp4

# 串流複製剪裁（快速，但只從關鍵幀開始）
ffmpeg -ss 00:01:00 -i input.mp4 -t 30 -c copy -avoid_negative_ts 1 output.mp4

# 多段合併（需先建立檔案清單）
# files.txt:
# file 'clip1.mp4'
# file 'clip2.mp4'
ffmpeg -f concat -safe 0 -i files.txt -c copy output.mp4

# 影片縮放 + 裁切（16:9 → 9:16）
ffmpeg -i input.mp4 -vf "crop=ih*9/16:ih,scale=1080:1920" vertical.mp4

# 批次轉換目錄下所有 .mov 為 .mp4
Get-ChildItem *.mov | ForEach-Object {
    ffmpeg -i $_.Name -c:v libx264 -crf 23 -c:a aac "$($_.BaseName).mp4"
}
```

#### 靜音偵測自動剪輯

```bash
# 偵測靜音段落（雜訊閾值 -30dB，最短 2 秒）
ffmpeg -i input.mp4 -af silencedetect=noise=-30dB:d=2 -f null - 2>&1 | Select-String "silence"

# 產出格式：
# [silencedetect @ ...] silence_start: 12.345
# [silencedetect @ ...] silence_end: 15.678 | silence_duration: 3.333

# 自動移除靜音段落（使用 Python 腳本解析輸出並重新編碼拼接）
```

#### 場景偵測自動拆條

```bash
# 偵測場景變換（threshold 0.3 = 中等敏感度）
ffmpeg -i input.mp4 -vf "select='gt(scene,0.3)',showinfo" -vsync vfr -f null - 2>&1 | Select-String "showinfo"

# 根據場景變換時間點自動拆條
```

#### 轉場效果

```bash
# xfade 視訊轉場 + acrossfade 音訊轉場
ffmpeg -i clip1.mp4 -i clip2.mp4 \
  -filter_complex \
  "[0:v][1:v]xfade=transition=fade:duration=0.35:offset=4.65,format=yuv420p[v]; \
   [0:a][1:a]acrossfade=d=0.35:c1=tri:c2=tri[a]" \
  -map "[v]" -map "[a]" -shortest output.mp4
```

#### 平行批次處理

```bash
# GNU Parallel 處理多檔案（4 個平行任務）
# Windows 上可用 PowerShell 平行迴圈：
$files = Get-ChildItem *.mp4
$files | ForEach-Object -Parallel {
    ffmpeg -i $_.Name -c:v libx264 -crf 23 -c:a aac "processed_$($_.Name)"
} -ThrottleLimit 4
```

---

### 3.3 AI 字幕產生（Subtitle Generation）

#### OpenAI Whisper 語音轉字幕

| 模型 | VRAM | 速度 | 準確度 |
|------|------|------|--------|
| tiny | ~1GB | 最快 | 低 |
| base | ~1GB | 快 | 中 |
| small | ~2GB | 中 | 好 |
| medium | ~5GB | 慢 | 高 |
| large-v3 | ~10GB | 最慢 | 最佳 |
| turbo | ~6GB | 快 | 接近最佳 |

**完整自動字幕 Pipeline：**
```python
import subprocess
import whisper

# 步驟 1：提取音訊
subprocess.run([
    "ffmpeg", "-i", "input.mp4",
    "-vn", "-acodec", "pcm_s16le",
    "-ar", "16000", "-ac", "1",
    "audio.wav"
], check=True)

# 步驟 2：Whisper 語音辨識
model = whisper.load_model("turbo")  # 或 "medium"、"large-v3"
result = model.transcribe("audio.wav", language="zh")

# 步驟 3：產生 SRT 字幕
def gen_srt(segments):
    lines = []
    for i, seg in enumerate(segments, 1):
        start = seg["start"]
        end = seg["end"]
        text = seg["text"].strip()
        lines.append(f"{i}")
        lines.append(f"{format_time(start)} --> {format_time(end)}")
        lines.append(f"{text}")
        lines.append("")
    return "\n".join(lines)

def format_time(seconds):
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int((seconds - int(seconds)) * 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

srt_content = gen_srt(result["segments"])
with open("subtitles.srt", "w", encoding="utf-8") as f:
    f.write(srt_content)

# 步驟 4：字幕燒錄回影片
subprocess.run([
    "ffmpeg", "-i", "input.mp4",
    "-vf", f"subtitles=subtitles.srt:force_style='FontName=Arial,FontSize=24,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2'",
    "-c:v", "libx264", "-crf", "20",
    "-c:a", "aac", "-b:a", "192k",
    "output_subtitled.mp4"
], check=True)
```

#### Whisper CLI 直接產生 SRT/VTT

```bash
# 直接從影片產生 SRT
whisper video.mp4 --model large-v3-turbo --language en --output_format srt

# 產生 VTT（網頁用）
whisper video.mp4 --model large-v3-turbo --language en --output_format vtt

# 指定輸出目錄
whisper video.mp4 --model turbo --language zh --output_dir ./subtitles
```

#### faster-whisper（CTranslate2 加速，推薦用於生產環境）

```bash
pip install faster-whisper
```

```python
from faster_whisper import WhisperModel

model = WhisperModel("large-v3", device="cuda", compute_type="float16")
segments, info = model.transcribe("audio.wav", beam_size=5)

for segment in segments:
    print(f"[{segment.start:.2f}s -> {segment.end:.2f}s] {segment.text}")
```

#### 字幕樣式參考（FFmpeg force_style 參數）

| 參數 | 功能 | 範例值 |
|------|------|--------|
| FontName | 字型名稱 | Arial, Noto Sans CJK |
| FontSize | 字體大小（px） | 24, 28, 48 |
| PrimaryColour | 文字顏色（BGR 格式） | `&H00FFFFFF`（白） |
| OutlineColour | 邊框顏色 | `&H00000000`（黑） |
| Outline | 邊框粗細 | 2, 3 |
| Shadow | 陰影距離 | 1 |
| Alignment | 文字位置（數字鍵盤佈局） | 2（下中）、8（上中） |
| MarginV | 垂直邊距（px） | 30, 140 |
| Bold | 粗體 | 1 |

> 注意：FFmpeg 顏色使用 **BGR** 格式（非 RGB）：`&H00BBGGRR`

---

### 3.4 音樂與音訊處理（Music & Audio Processing）

#### 加入背景音樂（BGM）

```bash
# 簡單混合：BGM + 原音
ffmpeg -i video.mp4 -i bgm.mp3 \
  -filter_complex "[1:a]volume=0.3[a1];[0:a][a1]amix=inputs=2:duration=first" \
  -c:v copy -c:a aac -b:a 192k output.mp4

# BGM 自動循環（短 BGM 重複填滿影片長度）
ffmpeg -i video.mp4 -stream_loop -1 -i bgm_short.mp3 \
  -filter_complex "[1:a]volume=0.3[a1];[0:a][a1]amix=inputs=2:duration=first" \
  -c:v copy -shortest -c:a aac output.mp4

# 淡入淡出 BGM
ffmpeg -i video.mp4 -i bgm.mp3 \
  -filter_complex "[1:a]volume=0.3,afade=t=in:d=2,afade=t=out:st=28:d=3[a1];[0:a][a1]amix=inputs=2:duration=first" \
  -c:v copy -c:a aac output.mp4
```

#### 音訊正規化（LUFS）

```bash
# 兩段式 LUFS 正規化（廣播級標準）
ffmpeg -i input.mp4 -af loudnorm=I=-16:LRA=11:TP=-1.5 -c:v copy output.mp4

# 音量統一（批次處理時確保所有影片音量一致）
```

#### 音訊關鍵字過渡（Sidechain Ducking）

```bash
# BGM 在人聲出現時自動降低音量（需先產生人聲頻道）
ffmpeg -i vocals.wav -i bgm.mp3 \
  -filter_complex "[0:a]asplit=2[sc][c];[c]compand=attacks=0.1:decays=0.5:points=-80/-80|-30/-30|-20/-5|0/-3[cl];[1:a][cl]amix=inputs=2:duration=first" \
  output.mp3
```

---

### 3.5 完整自動化產線參考

#### Shorts / Reels 自動產線

```bash
# ── 步驟 1：標準化 ──
ffmpeg -i source.mp4 -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1" \
  -r 30 -c:v libx264 -crf 20 -preset slow -profile:v high -level 4.1 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 normalized.mp4

# ── 步驟 2：擷取音訊 → Whisper 轉錄 ──
ffmpeg -i normalized.mp4 -vn -acodec pcm_s16le -ar 16000 -ac 1 audio.wav
whisper audio.wav --model turbo --output_format srt --output_dir ./

# ── 步驟 3：燒錄字幕 ──
ffmpeg -i normalized.mp4 \
  -vf "subtitles=audio.srt:force_style='FontName=Arial,FontSize=48,PrimaryColour=&HFFFFFF&,OutlineColour=&H000000&,Outline=3,Shadow=1,MarginV=140'" \
  -c:v libx264 -crf 20 -preset slow -profile:v high -level 4.1 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart captioned.mp4

# ── 步驟 4：加入 BGM ──
ffmpeg -i captioned.mp4 -stream_loop -1 -i bgm.mp3 \
  -filter_complex "[1:a]volume=0.25,afade=t=in:d=2,afade=t=out:st=28:d=3[a1];[0:a][a1]amix=inputs=2:duration=first" \
  -c:v copy -shortest -c:a aac final_short.mp4
```

#### 批次影片自動字幕 Pipeline（PowerShell）

```powershell
# 批次處理目錄下所有 MP4 檔案
$inputDir = ".\videos"
$outputDir = ".\output"
$model = "turbo"

if (-not (Test-Path $outputDir)) { New-Item -ItemType Directory -Path $outputDir }

Get-ChildItem "$inputDir\*.mp4" | ForEach-Object {
    $name = $_.BaseName
    Write-Host "Processing: $name"

    # 1. 提取音訊
    ffmpeg -y -i $_.FullName -vn -acodec pcm_s16le -ar 16000 -ac 1 "$env:TEMP\$name.wav"

    # 2. Whisper 轉錄
    whisper "$env:TEMP\$name.wav" --model $model --output_format srt --output_dir $outputDir

    # 3. 字幕燒錄
    ffmpeg -y -i $_.FullName `
        -vf "subtitles='$outputDir\$name.srt':force_style='FontName=Arial,FontSize=24'" `
        -c:v libx264 -crf 22 -c:a copy `
        "$outputDir\$name`_subtitled.mp4"

    # 4. 清理暫存
    Remove-Item "$env:TEMP\$name.wav"
}
```

---

## 4. 通用參考架構（Common Reference Architecture）

### CapCut + FFmpeg 混合產線

```
原始素材
  │
  ├── CapCut 路徑（主要編輯路徑）
  │   ├── CapCutAPI / cutcli / capcut-mate → 建立草稿
  │   ├── 加入影片/圖片/字幕/音樂素材
  │   ├── 套用轉場/濾鏡/動畫/關鍵幀
  │   ├── AI 自動字幕 → Whisper + 校正
  │   ├── 設定導出參數（解析度/幀率/編碼）
  │   └── CapCut Desktop / 雲端渲染 → 原始匯出
  │
  ├── FFmpeg 後製路徑（匯出後處理）
  │   ├── BGM 循環與音量混合（amix）
  │   ├── LUFS 音訊正規化（loudnorm）
  │   ├── 字幕燒錄（subtitles filter）
  │   ├── 多解析度輸出（1080p / 720p / 480p）
  │   ├── Player-safe 重新編碼（faststart）
  │   └── 浮水印疊加（drawtext / overlay）
  │
  └── 純 FFmpeg 路徑（無口播 / 靜音 Vlog）
      ├── 靜音偵測（silencedetect）→ 自動修剪
      ├── 場景偵測（scene detect）→ 自動拆條
      ├── 圖片幻燈片 + 轉場（xfade）
      ├── BGM 自動混合 + 淡入淡出
      └── ASS 字幕（Whisper SRT 轉 ASS 燒錄）
```

### 短影片自動化產線

```
素材來源                    處理步驟                    產出平台
─────────                  ────────                  ────────
長影片 / Podcast ──→ 靜音偵測移除空白          ──→ YouTube Shorts
直播錄影          ──→ 場景偵測拆條              ──→ TikTok
螢幕錄製          ──→ Whisper 語音轉字幕         ──→ Instagram Reels
圖片素材          ──→ BGM 自動混合              ──→ Facebook
文字腳本          ──→ 9:16 裁切 + 縮放
                      ──→ 統一編碼設定
                      ──→ 批次匯出
```

---

## 5. 品質指引（Quality Guidelines）

### 編碼設定參考

| 用途 | CRF | Preset | 備註 |
|------|-----|--------|------|
| 備份/母片 | 15-17 | slow | 接近無損，檔案大 |
| YouTube/Vimeo | 18-20 | medium | 高品質，推薦 |
| 社群媒體 | 21-23 | fast | 好品質，檔案小 |
| 預覽/草稿 | 24-28 | veryfast | 快速產出 |

### 社群平台最佳輸出設定

| 平台 | 解析度 | FPS | 編碼 | Profile |
|------|--------|-----|------|---------|
| YouTube Shorts | 1080x1920 | 30 | H.264 | high, level 4.1 |
| TikTok | 1080x1920 | 30 | H.264 | high, level 4.1 |
| Instagram Reels | 1080x1920 | 30 | H.264 | high, level 4.1 |
| YouTube 橫式 | 1920x1080 | 30 | H.264 | high, level 4.1 |

```bash
# 通用安全輸出參數（faststart 確保串流播放）
-c:v libx264 -crf 20 -preset slow -profile:v high -level 4.1 -pix_fmt yuv420p \
-c:a aac -b:a 192k -ar 48000 -movflags +faststart
```

### 安全區域注意事項

- 9:16 直式影片：重要文字/主體保持在中央 80% 高度內
- 避免被平台 UI 遮蓋（TikTok 底部按鈕、IG 標題區）

---

## 6. 反模式（Anti-Patterns）

### 不要做的事

```bash
# ❌ 錯誤：-c copy 造成定格畫面（從非關鍵幀開始）
ffmpeg -ss 10 -i video.mp4 -t 5 -c copy segment.mp4

# ❌ 錯誤：-to 混用 -ss before -i（-to 是絕對時間非相對）
ffmpeg -ss 10 -i video.mp4 -to 15 ...

# ❌ 錯誤：缺少 timestamp fix flags
ffmpeg ... -c:v libx264 ...   # 缺少 -avoid_negative_ts

# ❌ 錯誤：直接使用使用者原始檔案名（可能有特殊字元）
# 應使用引號包圍："$($_.Name)"

# ❌ 錯誤：批次處理時忽略錯誤處理
# 應使用 try/catch 或 $ErrorActionPreference

# ❌ 錯誤：Whisper 大型影片未先提取音訊
whisper huge_video.mp4 --model large  # 應先 ffmpeg 提取音訊為 wav
```

### 正確做法

```bash
# ✅ 正確：精確切割（重新編碼）
ffmpeg -i video.mp4 -ss 10 -t 5 -c:v libx264 -crf 23 -c:a aac segment.mp4

# ✅ 正確：使用 -copyts 保留原始時間戳
ffmpeg -ss 10 -i video.mp4 -t 5 -c copy -copyts -avoid_negative_ts 1 segment.mp4

# ✅ 正確：先提取音訊再 Whisper
ffmpeg -i video.mp4 -vn -acodec pcm_s16le -ar 16000 -ac 1 audio.wav
whisper audio.wav --model turbo --output_format srt
```

---

## 7. 參考資源（References）

### 開源專案

| 專案 | 網址 | 用途 |
|------|------|------|
| CapCutAPI | https://github.com/sun-guannan/CapCutAPI | CapCut REST API 操作 |
| capcut-mate | https://github.com/Hommy-master/capcut-mate | CapCut 雲端 API 批次編輯 |
| cutcli | https://github.com/xuliang2024/cutcli-cookbook | 單一二進位 CLI 草稿腳本 |
| cli-anything-capcut | https://github.com/juliang8507/cli-anything-capcut | Python CLI CapCut 腳本 + REPL |
| video-autopilot-kit | https://github.com/Hao0321/video-autopilot-kit | CapCut + FFmpeg 框架式系統 |
| capcut-mate-electron | https://github.com/Hommy-master/capcut-mate-electron | capcut-mate 桌面用戶端 |
| capcut-export | https://github.com/emosheeep/capcut-export | 從 CapCut 草稿匯出影片片段 |
| FFMPerative | https://github.com/remyxai/FFMPerative | 對話式影片編輯 |
| video-subtitling-pipeline | https://github.com/Varsha-salimath/video-subtitling-pipeline | Whisper + FFmpeg 自動字幕 |
| ffmpeg-ai | https://hackaday.io/project/205368-ffmpeg-ai | AI → 影片 CLI Pipeline（含字幕） |
| auto-editor | https://github.com/WyattBlue/auto-editor | 自動影片編輯（靜音/場景偵測） |

### 文件與工具

| 資源 | 網址 |
|------|------|
| cutcli 文件 | https://docs.cutcli.com |
| cutcli AI 整合 | https://docs.cutcli.com/guide/ai-integration |
| cutcli Prompts 庫 | https://github.com/xuliang2024/cutcli-cookbook/tree/main/prompts |
| FFmpeg 官方文件 | https://ffmpeg.org/documentation.html |
| FFmpeg 字幕進階指南 | https://github.com/endcycles/ffmpeg-engineering-handbook |
| OpenAI Whisper | https://github.com/openai/whisper |
| faster-whisper | https://github.com/SYSTRAN/faster-whisper |
| edge-tts（免費 TTS） | https://github.com/rany2/edge-tts |

### 相關技能

- `python-llm-professional` — Python LLM 開發體系（Whisper 整合）
- `typeScript-professional` — TypeScript 全流程開發（Remotion 整合）
- `youtube-video-editor` — YouTube 影片自動化編輯（FFmpeg 核心）
- `windows-terminal-professional` — Windows 指令稿與批次處理

---

## 8. 技能檔案結構（Skill File Structure）

```
capcut_videos_editor/
├── SKILL.md              # 本檔案 — 技能入口與核心體系
├── scripts/              # (可選) PowerShell / Python 輔助腳本
│   ├── auto-subtitle.ps1        # 批次自動字幕
│   ├── batch-process.ps1        # 批次影片處理
│   └── silence-cutter.py        # 靜音自動剪輯
├── templates/            # (可選) 常用 CLI 模板 / JSON 配方
│   ├── short-reel-preset.json   # Shorts 匯出預設
│   └── subtitle-style.conf      # 字幕樣式設定
└── examples/             # (可選) 完整範例
    ├── 01-auto-caption/         # 自動字幕範例
    ├── 02-slideshow-bgm/        # 幻燈片 + 音樂範例
    └── 03-silence-cut/          # 靜音自動剪輯範例
```

---

## 9. 技能版本歷史

| 版本 | 日期 | 變更內容 |
|------|------|----------|
| 1.0.0 | 2026-06-30 | 初始版本：涵蓋 CapCut 自動化工具、FFmpeg 引擎、AI 字幕、音樂合成 |

---

> **免責聲明**：CapCut / 剪映 沒有官方公開 API。上述工具（CapCutAPI、pyCapCut、cutcli 等）透過操作草稿資料夾結構實現自動化，可能受 CapCut 版本更新影響。建議鎖定 CapCut Desktop 版本，並定期測試相容性。

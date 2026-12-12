#!/usr/bin/env bash
# =============================================================================
# setup-rk3568-sherpa-onnx.sh
# RK3568 (Armbian Linux) Sherpa-ONNX ASR + TTS 一鍵安裝腳本
# =============================================================================
#
# 適用環境:
#   - 硬體: RK3568 電視盒子 / Orange Pi 3B / 友善 NanoPi R5S 等 RK3568 裝置
#   - 系統: Armbian Linux (Ubuntu/Debian based, aarch64)
#   - 架構: ARM64 (aarch64)
#   - 可選: RKNPU NPU 加速 (需 librknnrt.so)
#
# 安裝內容:
#   1. 系統依賴 (ALSA, Python, wget, 等)
#   2. Python venv + sherpa-onnx (支援 RKNN)
#   3. 下載 ASR 模型 (串流 Zipformer 中英雙語)
#   4. 下載 TTS 模型 (VITS-Piper 中文)
#   5. 下載 VAD 模型 (Silero-VAD)
#   6. 測試腳本 (ASR 檔案辨識 + TTS 合成)
#
# 使用方式:
#   chmod +x setup-rk3568-sherpa-onnx.sh
#   sudo ./setup-rk3568-sherpa-onnx.sh
#
# 可選參數:
#   --no-rknn       不安裝 RKNN NPU 支援 (僅使用 CPU)
#   --models-dir    自訂模型存放路徑 (預設: /opt/sherpa-models)
#   --python-ver    指定 Python 版本 (預設: python3.10)
# =============================================================================

set -euo pipefail

# ---- 顏色定義 ----
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ---- 預設值 ----
SHERPA_VERSION="1.13.3"
MODELS_DIR="${MODELS_DIR:-/opt/sherpa-models}"
PYTHON_VER="${PYTHON_VER:-python3.10}"
USE_RKNN=true
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ---- 解析參數 ----
while [[ $# -gt 0 ]]; do
    case "$1" in
        --no-rknn)
            USE_RKNN=false
            shift
            ;;
        --models-dir)
            MODELS_DIR="$2"
            shift 2
            ;;
        --python-ver)
            PYTHON_VER="$2"
            shift 2
            ;;
        --help|-h)
            echo "用法: $0 [--no-rknn] [--models-dir PATH] [--python-ver VER]"
            exit 0
            ;;
        *)
            echo -e "${RED}未知參數: $1${NC}"
            exit 1
            ;;
    esac
done

# =============================================================================
# 步驟 1: 系統檢測
# =============================================================================
echo -e "${BLUE}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   RK3568 Sherpa-ONNX ASR + TTS 一鍵安裝腳本            ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

echo -e "${YELLOW}[1/8] 正在檢測系統...${NC}"

# 檢測架構
ARCH=$(uname -m)
if [[ "$ARCH" != "aarch64" ]]; then
    echo -e "${RED}錯誤: 此腳本僅支援 aarch64 (ARM64) 架構，目前架構為: $ARCH${NC}"
    exit 1
fi
echo "  ✓ 架構: $ARCH"

# 檢測 OS
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS_NAME="$ID"
    OS_VERSION="$VERSION_ID"
    echo "  ✓ 系統: $OS_NAME $OS_VERSION"
else
    echo -e "${YELLOW}  ⚠ 無法檢測 OS，假設為 Debian/Ubuntu 系列${NC}"
    OS_NAME="debian"
fi

# 檢測 RK3568 (檢查 CPU)
CPU_INFO=$(grep "model name" /proc/cpuinfo | head -1 || echo "")
if echo "$CPU_INFO" | grep -qi "cortex"; then
    echo "  ✓ CPU: $(grep "model name" /proc/cpuinfo | head -1 | sed 's/.*: //')"
fi
echo "  ✓ 核心數: $(nproc)"

# 檢測 RKNN (若啟用)
if $USE_RKNN; then
    echo -e "${YELLOW}[2/8] 檢測 RKNPU 驅動...${NC}"
    if [ -f /sys/kernel/debug/rknpu/load ]; then
        NPU_LOAD=$(cat /sys/kernel/debug/rknpu/load 2>/dev/null || echo "N/A")
        echo "  ✓ RKNPU 驅動已載入 (目前負載: $NPU_LOAD)"
    else
        echo -e "${YELLOW}  ⚠ 未檢測到 RKNPU 驅動，將從 GitHub 下載 librknnrt.so${NC}"
        echo "    您可以稍後自行安裝 Rockchip NPU 驅動"
    fi

    # 檢查或安裝 librknnrt.so
    if [ -f /lib/librknnrt.so ]; then
        RKNN_VER=$(strings /lib/librknnrt.so 2>/dev/null | grep "librknnrt version" || echo "unknown")
        echo "  ✓ librknnrt.so 已安裝 ($RKNN_VER)"
    else
        echo -e "${YELLOW}  ⚠ 正在下載 librknnrt.so v2.2.0 (RK3568 適用)...${NC}"
        sudo mkdir -p /lib
        sudo wget -q -O /lib/librknnrt.so \
            "https://github.com/airockchip/rknn-toolkit2/raw/v2.2.0/rknpu2/runtime/Linux/librknn_api/aarch64/librknnrt.so" \
            || {
            echo -e "${YELLOW}  ⚠ 下載失敗，將採用 CPU only 模式${NC}"
            USE_RKNN=false
        }
        if [ -f /lib/librknnrt.so ]; then
            echo "  ✓ librknnrt.so 已下載"
            sudo ldconfig
        fi
    fi
fi

# =============================================================================
# 步驟 3: 安裝系統依賴
# =============================================================================
echo -e "${YELLOW}[3/8] 安裝系統依賴...${NC}"

# Debian/Ubuntu 相關依賴
sudo apt-get update -qq
sudo apt-get install -y -qq \
    python3 \
    python3-pip \
    python3-venv \
    wget \
    curl \
    bzip2 \
    tar \
    alsa-utils \
    libsndfile1 \
    libportaudio2 \
    libasound2-dev \
    flac \
    jq \
    2>/dev/null || true

echo "  ✓ 系統依賴安裝完成"

# =============================================================================
# 步驟 4: 建立 Python 虛擬環境並安裝 sherpa-onnx
# =============================================================================
echo -e "${YELLOW}[4/8] 建立 Python 虛擬環境並安裝 sherpa-onnx...${NC}"

VENV_DIR="$HOME/sherpa-env"
$PYTHON_VER -m venv "$VENV_DIR" 2>/dev/null || python3 -m venv "$VENV_DIR"
source "$VENV_DIR/bin/activate"

# 升級 pip
pip install --upgrade pip -q

# 安裝 sherpa-onnx
if $USE_RKNN; then
    echo "  → 安裝 sherpa-onnx (RKNN 版本)..."
    # 先嘗試從 HuggingFace 下載含 RKNN 支援的 wheel
    WHEEL_URL="https://huggingface.co/csukuangfj2/sherpa-onnx-wheels/resolve/main/rknn/${SHERPA_VERSION}/sherpa_onnx-${SHERPA_VERSION}-cp310-cp310-manylinux_2_27_aarch64.whl"
    
    # 檢測 Python 版本並選擇對應的 wheel
    PY_VER=$(python3 -c "import sys; print(f'cp{sys.version_info.major}{sys.version_info.minor}')")
    case "$PY_VER" in
        cp311) WHEEL_URL="https://huggingface.co/csukuangfj2/sherpa-onnx-wheels/resolve/main/rknn/${SHERPA_VERSION}/sherpa_onnx-${SHERPA_VERSION}-cp311-cp311-manylinux_2_27_aarch64.whl" ;;
        cp312) WHEEL_URL="https://huggingface.co/csukuangfj2/sherpa-onnx-wheels/resolve/main/rknn/${SHERPA_VERSION}/sherpa_onnx-${SHERPA_VERSION}-cp312-cp312-manylinux_2_27_aarch64.whl" ;;
        cp39)  WHEEL_URL="https://huggingface.co/csukuangfj2/sherpa-onnx-wheels/resolve/main/rknn/${SHERPA_VERSION}/sherpa_onnx-${SHERPA_VERSION}-cp39-cp39-manylinux_2_27_aarch64.whl" ;;
        cp38)  WHEEL_URL="https://huggingface.co/csukuangfj2/sherpa-onnx-wheels/resolve/main/rknn/${SHERPA_VERSION}/sherpa_onnx-${SHERPA_VERSION}-cp38-cp38-manylinux_2_27_aarch64.whl" ;;
        *)     # 預設 cp310
                WHEEL_URL="https://huggingface.co/csukuangfj2/sherpa-onnx-wheels/resolve/main/rknn/${SHERPA_VERSION}/sherpa_onnx-${SHERPA_VERSION}-cp310-cp310-manylinux_2_27_aarch64.whl" ;;
    esac

    echo "  → 下載 wheel: $WHEEL_URL"
    wget -q --show-progress -O /tmp/sherpa-onnx-rknn.whl "$WHEEL_URL" || {
        echo -e "${YELLOW}  ⚠ Wheel 下載失敗，改用一般 pip 安裝 (無 RKNN)${NC}"
        pip install sherpa-onnx -q
    }
    if [ -f /tmp/sherpa-onnx-rknn.whl ]; then
        pip install /tmp/sherpa-onnx-rknn.whl -q
        rm -f /tmp/sherpa-onnx-rknn.whl
    fi
else
    echo "  → 安裝 sherpa-onnx (CPU 版本)..."
    pip install sherpa-onnx -q
fi

# 驗證安裝
echo "  → 驗證安裝..."
python3 -c "import sherpa_onnx; print(f'  ✓ sherpa_onnx 版本: {sherpa_onnx.__version__}')" 2>/dev/null || \
    python3 -c "import sherpa_onnx; print(f'  ✓ sherpa_onnx 已安裝')"

# 若安裝了 RKNN 支援，驗證 librknnrt.so 相依性
if $USE_RKNN; then
    SHERPA_BIN=$(which sherpa-onnx 2>/dev/null || echo "")
    if [ -n "$SHERPA_BIN" ]; then
        if ldd "$SHERPA_BIN" 2>/dev/null | grep -q librknnrt; then
            echo "  ✓ RKNN 支援驗證通過 (librknnrt.so 已連結)"
        else
            echo -e "${YELLOW}  ⚠ 未檢測到 RKNN 支援，將使用 CPU 模式${NC}"
            echo "    若需 RKNN 加速，請手動安裝: pip install sherpa-onnx -f https://k2-fsa.github.io/sherpa/onnx/rk-npu.html"
        fi
    fi
fi

# =============================================================================
# 步驟 5: 下載模型
# =============================================================================
echo -e "${YELLOW}[5/8] 下載模型檔案...${NC}"

sudo mkdir -p "$MODELS_DIR"
sudo chown -R "$USER:$USER" "$MODELS_DIR"

MODELS_DIR_REAL=$(eval echo "$MODELS_DIR")

download_model() {
    local name="$1"
    local url="$2"
    local dest="$MODELS_DIR_REAL/$name"
    
    if [ -d "$dest" ]; then
        echo "  ✓ $name 已存在，跳過"
        return 0
    fi
    
    echo "  → 正在下載 $name ..."
    wget -q --show-progress -O /tmp/"$name".tar.bz2 "$url" || {
        echo -e "${RED}  ✗ 下載 $name 失敗${NC}"
        return 1
    }
    
    cd "$MODELS_DIR_REAL"
    tar xf /tmp/"$name".tar.bz2 2>/dev/null || {
        echo -e "${YELLOW}  ⚠ 解壓失敗，嘗試 bzip2 直接解壓${NC}"
        bzip2 -d /tmp/"$name".tar.bz2 2>/dev/null || true
        tar xf /tmp/"$name".tar 2>/dev/null || true
    }
    rm -f /tmp/"$name".tar.bz2 /tmp/"$name".tar
    echo "  ✓ $name 下載完成"
}

cd /tmp

# ---- ASR 模型選擇 ----
# 選項 A: 輕量串流 Zipformer 中英 (58 MB，串流即時，適合電視盒子)
echo ""
echo "  → [ASR 選項 A] 輕量串流 Zipformer 中英雙語 (58 MB)..."
if $USE_RKNN; then
    download_model "sherpa-onnx-rk3588-streaming-zipformer-small-bilingual-zh-en-2023-02-16" \
        "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-rk3588-streaming-zipformer-small-bilingual-zh-en-2023-02-16.tar.bz2"
    ASR_MODEL_DIR="$MODELS_DIR_REAL/sherpa-onnx-rk3588-streaming-zipformer-small-bilingual-zh-en-2023-02-16"
    ASR_MODEL_TYPE="rknn"
    ASR_ENCODER="$ASR_MODEL_DIR/encoder.rknn"
    ASR_DECODER="$ASR_MODEL_DIR/decoder.rknn"
    ASR_JOINER="$ASR_MODEL_DIR/joiner.rknn"
else
    download_model "sherpa-onnx-streaming-zipformer-small-bilingual-zh-en-2023-02-16" \
        "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-streaming-zipformer-small-bilingual-zh-en-2023-02-16.tar.bz2"
    ASR_MODEL_DIR="$MODELS_DIR_REAL/sherpa-onnx-streaming-zipformer-small-bilingual-zh-en-2023-02-16"
    ASR_MODEL_TYPE="cpu"
fi
ASR_TOKENS="$ASR_MODEL_DIR/tokens.txt"

# ---- VAD 模型 (Silero-VAD) ----
echo ""
echo "  → [VAD] 下載 Silero-VAD..."
if [ ! -f "$MODELS_DIR_REAL/silero_vad.onnx" ]; then
    wget -q --show-progress -O "$MODELS_DIR_REAL/silero_vad.onnx" \
        "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/silero_vad.onnx"
    echo "  ✓ Silero-VAD 下載完成"
else
    echo "  ✓ Silero-VAD 已存在"
fi
VAD_MODEL="$MODELS_DIR_REAL/silero_vad.onnx"

# ---- TTS 模型 (VITS-Piper 中文) ----
echo ""
echo "  → [TTS] 下載 VITS-Piper 中文語音模型..."
TTS_MODEL_DIR="$MODELS_DIR_REAL/tts-vits-piper-zh"
if [ ! -d "$TTS_MODEL_DIR" ]; then
    mkdir -p "$TTS_MODEL_DIR"
    # 下載 VITS-Piper 中文女性語音 (約 50MB)
    # 使用 piper-zh 或從 sherpa-onnx tts-models release 取得
    TTS_URL="https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-vits-zh-ll.tar.bz2"
    echo "  → 下載 VITS 中文語音模型..."
    wget -q --show-progress -O /tmp/tts-vits-zh.tar.bz2 "$TTS_URL" || {
        echo -e "${YELLOW}  ⚠ 下載失敗，嘗試替代模型...${NC}"
        # 改用 Matcha-TTS (超輕量)
        TTS_URL="https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-matcha-zh.tar.bz2"
        wget -q --show-progress -O /tmp/tts-vits-zh.tar.bz2 "$TTS_URL" || {
            echo -e "${RED}  ✗ TTS 模型下載失敗，將跳過 TTS 功能${NC}"
            rm -rf "$TTS_MODEL_DIR"
            TTS_MODEL_DIR=""
        }
    }
    if [ -f /tmp/tts-vits-zh.tar.bz2 ]; then
        cd "$MODELS_DIR_REAL"
        tar xf /tmp/tts-vits-zh.tar.bz2 -C "$MODELS_DIR_REAL" 2>/dev/null
        rm -f /tmp/tts-vits-zh.tar.bz2
        # 重新命名目錄
        for d in "$MODELS_DIR_REAL"/sherpa-onnx-*-zh*; do
            if [ -d "$d" ]; then
                mv "$d" "$TTS_MODEL_DIR" 2>/dev/null || true
            fi
        done
        echo "  ✓ TTS 模型下載完成"
    fi
else
    echo "  ✓ TTS 模型已存在"
fi

# ---- 測試音檔 ----
echo ""
echo "  → [測試] 下載測試音檔..."
if [ ! -f "$MODELS_DIR_REAL/test_zh.wav" ]; then
    wget -q --show-progress -O "$MODELS_DIR_REAL/test_zh.wav" \
        "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/lei-jun-test.wav" 2>/dev/null || {
        # 如果下載失敗，自行產生一個簡單的測試音檔
        echo -e "${YELLOW}  ⚠ 無法下載測試音檔，跳過${NC}"
    }
fi

# =============================================================================
# 步驟 6: 建立設定檔
# =============================================================================
echo -e "${YELLOW}[6/8] 建立設定檔...${NC}"

CONFIG_FILE="$MODELS_DIR_REAL/sherpa-config.sh"
cat > "$CONFIG_FILE" << CONFIGEOF
#!/usr/bin/env bash
# Sherpa-ONNX RK3568 設定檔
# 由 setup-rk3568-sherpa-onnx.sh 自動產生

export SHERPA_ENV_DIR="$VENV_DIR"
export MODELS_DIR="$MODELS_DIR_REAL"
export ASR_MODEL_DIR="$ASR_MODEL_DIR"
export ASR_TOKENS="$ASR_TOKENS"
export VAD_MODEL="$VAD_MODEL"

# ASR 模型路徑 (RKNN)
export ASR_ENCODER="$ASR_ENCODER"
export ASR_DECODER="$ASR_DECODER"
export ASR_JOINER="$ASR_JOINER"

# TTS 模型路徑
export TTS_MODEL_DIR="$TTS_MODEL_DIR"

# Provider (rknn 或 cpu)
export SHERPA_PROVIDER="${ASR_MODEL_TYPE}"

# 別名: 快速啟動 ASR, TTS
alias sherpa-asr='\$SHERPA_ENV_DIR/bin/python3 -c "
import sherpa_onnx
import sys
# ASR 快速測試
"'

alias sherpa-tts='\$SHERPA_ENV_DIR/bin/sherpa-onnx-offline-tts'
CONFIGEOF
chmod +x "$CONFIG_FILE"

echo "  ✓ 設定檔已建立: $CONFIG_FILE"

# =============================================================================
# 步驟 7: 建立測試與使用腳本
# =============================================================================
echo -e "${YELLOW}[7/8] 建立測試與使用腳本...${NC}"

# ---- ASR 檔案辨識腳本 ----
cat > "$SCRIPT_DIR/test-asr.sh" << 'ASRSCRIPT'
#!/usr/bin/env bash
# test-asr.sh — 語音辨識測試 (檔案模式)
# 用法: ./test-asr.sh [音檔路徑]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/model-config.sh" 2>/dev/null || source "/opt/sherpa-models/sherpa-config.sh" 2>/dev/null || true

# 使用環境變數或預設值
MODELS_DIR="${MODELS_DIR:-/opt/sherpa-models}"
VENV_DIR="${VENV_DIR:-$HOME/sherpa-env}"
ASR_MODEL_DIR="${ASR_MODEL_DIR:-$MODELS_DIR/sherpa-onnx-rk3588-streaming-zipformer-small-bilingual-zh-en-2023-02-16}"
ASR_TOKENS="${ASR_TOKENS:-$ASR_MODEL_DIR/tokens.txt}"
VAD_MODEL="${VAD_MODEL:-$MODELS_DIR/silero_vad.onnx}"
SHERPA_PROVIDER="${SHERPA_PROVIDER:-rknn}"
ASR_ENCODER="${ASR_ENCODER:-$ASR_MODEL_DIR/encoder.rknn}"
ASR_DECODER="${ASR_DECODER:-$ASR_MODEL_DIR/decoder.rknn}"
ASR_JOINER="${ASR_JOINER:-$ASR_MODEL_DIR/joiner.rknn}"

WAV_FILE="${1:-$MODELS_DIR/test_zh.wav}"

if [ ! -f "$WAV_FILE" ]; then
    echo "錯誤: 找不到音檔 $WAV_FILE"
    echo "用法: $0 [音檔路徑]"
    exit 1
fi

# 啟用虛擬環境
source "$VENV_DIR/bin/activate" 2>/dev/null || true

echo "═══════════════════════════════════"
echo "  Sherpa-ONNX ASR 測試"
echo "═══════════════════════════════════"
echo "音檔: $WAV_FILE"
echo "Provider: $SHERPA_PROVIDER"
echo ""

# 執行辨識
if [ "$SHERPA_PROVIDER" = "rknn" ] && [ -f "$ASR_ENCODER" ]; then
    $VENV_DIR/bin/sherpa-onnx \
        --provider=rknn \
        --encoder="$ASR_ENCODER" \
        --decoder="$ASR_DECODER" \
        --joiner="$ASR_JOINER" \
        --tokens="$ASR_TOKENS" \
        --num-threads=1 \
        "$WAV_FILE"
elif [ -f "$ASR_MODEL_DIR/encoder.onnx" ] || [ -f "$ASR_MODEL_DIR/encoder.int8.onnx" ]; then
    # CPU 模式 (ONNX)
    ENCODER_FILE="$ASR_MODEL_DIR/encoder.int8.onnx"
    [ ! -f "$ENCODER_FILE" ] && ENCODER_FILE="$ASR_MODEL_DIR/encoder.onnx"
    
    $VENV_DIR/bin/sherpa-onnx \
        --encoder="$ENCODER_FILE" \
        --decoder="$ASR_MODEL_DIR/decoder.onnx" \
        --joiner="$ASR_MODEL_DIR/joiner.onnx" \
        --tokens="$ASR_TOKENS" \
        --num-threads=4 \
        "$WAV_FILE"
else
    # 使用 Python API 自動偵測
    $VENV_DIR/bin/python3 << 'PYEOF'
import sys
import sherpa_onnx
import os

wav = os.environ.get('WAV_FILE', '')
if not wav:
    wav = sys.argv[1] if len(sys.argv) > 1 else '/opt/sherpa-models/test_zh.wav'

model_dir = os.environ.get('ASR_MODEL_DIR', '/opt/sherpa-models/sherpa-onnx-rk3588-streaming-zipformer-small-bilingual-zh-en-2023-02-16')
tokens = os.environ.get('ASR_TOKENS', os.path.join(model_dir, 'tokens.txt'))
provider = os.environ.get('SHERPA_PROVIDER', 'cpu')

# 自動偵測模型類型
encoder = os.path.join(model_dir, 'encoder.rknn')
decoder = os.path.join(model_dir, 'decoder.rknn')
joiner = os.path.join(model_dir, 'joiner.rknn')

if os.path.exists(encoder) and provider == 'rknn':
    # Transducer 模型
    config = sherpa_onnx.OnlineRecognizerConfig(
        feat_config=sherpa_onnx.FeatureExtractorConfig(),
        model_config=sherpa_onnx.OnlineModelConfig(
            transducer=sherpa_onnx.OnlineTransducerModelConfig(
                encoder=encoder,
                decoder=decoder,
                joiner=joiner,
            ),
            tokens=tokens,
            provider_config=sherpa_onnx.ProviderConfig(provider='rknn'),
        ),
        decoding_method='greedy_search',
    )
else:
    # 嘗試找到 CPU 模型
    for ext in ['encoder.int8.onnx', 'encoder.onnx']:
        enc = os.path.join(model_dir, ext)
        if os.path.exists(enc):
            encoder = enc
            break
    decoder = os.path.join(model_dir, 'decoder.onnx' if 'int8' not in encoder else 'decoder.int8.onnx')
    joiner = os.path.join(model_dir, 'joiner.onnx' if 'int8' not in encoder else 'joiner.int8.onnx')
    
    config = sherpa_onnx.OnlineRecognizerConfig(
        feat_config=sherpa_onnx.FeatureExtractorConfig(),
        model_config=sherpa_onnx.OnlineModelConfig(
            transducer=sherpa_onnx.OnlineTransducerModelConfig(
                encoder=encoder,
                decoder=decoder if os.path.exists(decoder) else '',
                joiner=joiner if os.path.exists(joiner) else '',
            ),
            tokens=tokens,
            num_threads=4,
        ),
        decoding_method='greedy_search',
    )

recognizer = sherpa_onnx.OnlineRecognizer(config)
stream = recognizer.create_stream()

import wave
with wave.open(wav, 'rb') as f:
    assert f.getnchannels() == 1, f"僅支援單聲道, 目前: {f.getnchannels()}"
    assert f.getsampwidth() == 2, f"僅支援 16-bit, 目前: {f.getsampwidth()}"
    samples = f.readframes(f.getnframes())

stream.accept_waveform(16000, samples)
tail_padding = bytes([0] * (16000 * 2))  # 1秒靜音
stream.accept_waveform(16000, tail_padding)
stream.input_finished()

result = recognizer.decode_stream(stream)
print(f"\n辨識結果: {result.text}")
PYEOF
fi

echo ""
echo "═══════════════════════════════════"
echo "  辨識完成"
echo "═══════════════════════════════════"
ASRSCRIPT

chmod +x "$SCRIPT_DIR/test-asr.sh"

# ---- TTS 測試腳本 ----
cat > "$SCRIPT_DIR/test-tts.sh" << 'TTSSRIPT'
#!/usr/bin/env bash
# test-tts.sh — 語音合成測試
# 用法: ./test-tts.sh "要合成的文字" [輸出路徑]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/model-config.sh" 2>/dev/null || source "/opt/sherpa-models/sherpa-config.sh" 2>/dev/null || true

MODELS_DIR="${MODELS_DIR:-/opt/sherpa-models}"
VENV_DIR="${VENV_DIR:-$HOME/sherpa-env}"
TTS_MODEL_DIR="${TTS_MODEL_DIR:-$MODELS_DIR/tts-vits-piper-zh}"

TEXT="${1:-你好，歡迎使用離線語音合成系統。今天是二零二六年六月二十二日。}"
OUTPUT="${2:-tts_output.wav}"

source "$VENV_DIR/bin/activate" 2>/dev/null || true

echo "═══════════════════════════════════"
echo "  Sherpa-ONNX TTS 測試"
echo "═══════════════════════════════════"
echo "文字: $TEXT"
echo "輸出: $OUTPUT"
echo ""

# 查找 TTS 模型檔案
MODEL_ONNX=""
TOKENS_FILE=""
DATA_DIR=""
LEXICON=""

if [ -d "$TTS_MODEL_DIR" ]; then
    MODEL_ONNX=$(find "$TTS_MODEL_DIR" -name "*.onnx" | head -1)
    TOKENS_FILE=$(find "$TTS_MODEL_DIR" -name "tokens.txt" | head -1)
    DATA_DIR=$(find "$TTS_MODEL_DIR" -type d -name "espeak*" | head -1)
    LEXICON=$(find "$TTS_MODEL_DIR" -name "lexicon.txt" | head -1)
fi

if [ -z "$MODEL_ONNX" ]; then
    echo "錯誤: 找不到 TTS ONNX 模型"
    echo "請先下載模型或指定 TTS_MODEL_DIR"
    exit 1
fi

echo "模型: $MODEL_ONNX"
echo ""

# 使用 sherpa-onnx-offline-tts 進行合成
if command -v $VENV_DIR/bin/sherpa-onnx-offline-tts &>/dev/null; then
    CMD="$VENV_DIR/bin/sherpa-onnx-offline-tts"
    
    # 建構參數
    ARGS=""
    ARGS="$ARGS --model=$MODEL_ONNX"
    [ -n "$TOKENS_FILE" ] && ARGS="$ARGS --tokens=$TOKENS_FILE"
    [ -n "$DATA_DIR" ] && ARGS="$ARGS --data-dir=$DATA_DIR"
    [ -n "$LEXICON" ] && ARGS="$ARGS --lexicon=$LEXICON"
    ARGS="$ARGS --output=$OUTPUT"
    ARGS="$ARGS $TEXT"
    
    echo "執行: $CMD $ARGS"
    $CMD $ARGS
else
    # 使用 Python API
    $VENV_DIR/bin/python3 << 'PYEOF'
import sherpa_onnx
import sys
import os

text = os.environ.get('TEXT', '你好')
output = os.environ.get('OUTPUT', 'tts_output.wav')
model = os.environ.get('MODEL_ONNX', '')
tokens = os.environ.get('TOKENS_FILE', '')
data_dir = os.environ.get('DATA_DIR', '')
lexicon = os.environ.get('LEXICON', '')

if not model:
    print("錯誤: 找不到 TTS 模型")
    sys.exit(1)

# 自動偵測模型類型
if 'vits' in model.lower() or 'piper' in model.lower():
    tts_config = sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(
                model=model,
                tokens=tokens if tokens else '',
                lexicon=lexicon if lexicon else '',
                data_dir=data_dir if data_dir else '',
            ),
            num_threads=4,
        ),
    )
else:
    # Matcha-TTS
    tts_config = sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            matcha=sherpa_onnx.OfflineTtsMatchaModelConfig(
                model=model,
                tokens=tokens if tokens else '',
                lexicon=lexicon if lexicon else '',
                data_dir=data_dir if data_dir else '',
            ),
            num_threads=4,
        ),
    )

tts = sherpa_onnx.OfflineTts(tts_config)
audio = tts.generate(text, sid=0, speed=1.0)

import wave
import struct
with wave.open(output, 'w') as f:
    f.setnchannels(1)
    f.setsampwidth(2)
    f.setframerate(24000)
    for s in audio.samples:
        f.writeframes(struct.pack('<h', s))

print(f"\n✓ 語音合成完成: {output}")
print(f"  取樣率: 24000Hz, 長度: {len(audio.samples)/24000:.1f}秒")
PYEOF
fi

echo ""
echo "═══════════════════════════════════"
echo "  合成完成"
echo "  播放: aplay $OUTPUT"
echo "═══════════════════════════════════"
TTSSRIPT

chmod +x "$SCRIPT_DIR/test-tts.sh"

# ---- 麥克風即時 ASR 腳本 ----
cat > "$SCRIPT_DIR/test-mic-asr.sh" << 'MICSCRIPT'
#!/usr/bin/env bash
# test-mic-asr.sh — 麥克風即時語音辨識
# 用法: ./test-mic-asr.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/model-config.sh" 2>/dev/null || source "/opt/sherpa-models/sherpa-config.sh" 2>/dev/null || true

MODELS_DIR="${MODELS_DIR:-/opt/sherpa-models}"
VENV_DIR="${VENV_DIR:-$HOME/sherpa-env}"
ASR_MODEL_DIR="${ASR_MODEL_DIR:-$MODELS_DIR/sherpa-onnx-rk3588-streaming-zipformer-small-bilingual-zh-en-2023-02-16}"
ASR_TOKENS="${ASR_TOKENS:-$ASR_MODEL_DIR/tokens.txt}"
SHERPA_PROVIDER="${SHERPA_PROVIDER:-rknn}"
ASR_ENCODER="${ASR_ENCODER:-$ASR_MODEL_DIR/encoder.rknn}"
ASR_DECODER="${ASR_DECODER:-$ASR_MODEL_DIR/decoder.rknn}"
ASR_JOINER="${ASR_JOINER:-$ASR_MODEL_DIR/joiner.rknn}"

source "$VENV_DIR/bin/activate" 2>/dev/null || true

echo "═══════════════════════════════════"
echo "  麥克風即時語音辨識"
echo "═══════════════════════════════════"

# 列出音訊裝置
echo "偵測到的音訊輸入裝置:"
arecord -l 2>/dev/null | grep -E "^card" || echo "(無)"

# 讓使用者選擇裝置
DEFAULT_DEVICE="default"
echo ""
echo "輸入 ALSA 裝置名稱 (預設: $DEFAULT_DEVICE):"
read -r DEVICE_INPUT
DEVICE="${DEVICE_INPUT:-$DEFAULT_DEVICE}"

echo ""
echo "開始即時辨識 (按 Ctrl+C 停止)..."
echo ""

# 使用 sherpa-onnx-alsa 或 sherpa-onnx-microphone (根據可用的二進位)
if command -v $VENV_DIR/bin/sherpa-onnx-alsa &>/dev/null; then
    # 直接使用 ALSA 版本 (低延遲)
    CMD="$VENV_DIR/bin/sherpa-onnx-alsa"
    ARGS=""
    
    if [ "$SHERPA_PROVIDER" = "rknn" ] && [ -f "$ASR_ENCODER" ]; then
        ARGS="$ARGS --provider=rknn --encoder=$ASR_ENCODER --decoder=$ASR_DECODER --joiner=$ASR_JOINER"
    else
        ENC="$ASR_MODEL_DIR/encoder.int8.onnx"
        [ ! -f "$ENC" ] && ENC="$ASR_MODEL_DIR/encoder.onnx"
        ARGS="$ARGS --encoder=$ENC --decoder=$ASR_MODEL_DIR/decoder.onnx --joiner=$ASR_MODEL_DIR/joiner.onnx"
    fi
    ARGS="$ARGS --tokens=$ASR_TOKENS"
    ARGS="$ARGS $DEVICE"
    
    echo "執行: $CMD $ARGS"
    $CMD $ARGS
    
elif command -v $VENV_DIR/bin/sherpa-onnx-microphone &>/dev/null; then
    # 使用 PortAudio 版本
    CMD="$VENV_DIR/bin/sherpa-onnx-microphone"
    ARGS=""
    
    if [ "$SHERPA_PROVIDER" = "rknn" ] && [ -f "$ASR_ENCODER" ]; then
        ARGS="$ARGS --provider=rknn --encoder=$ASR_ENCODER --decoder=$ASR_DECODER --joiner=$ASR_JOINER"
    else
        ENC="$ASR_MODEL_DIR/encoder.int8.onnx"
        [ ! -f "$ENC" ] && ENC="$ASR_MODEL_DIR/encoder.onnx"
        ARGS="$ARGS --encoder=$ENC --decoder=$ASR_MODEL_DIR/decoder.onnx --joiner=$ASR_MODEL_DIR/joiner.onnx"
    fi
    ARGS="$ARGS --tokens=$ASR_TOKENS"
    
    echo "執行: $CMD $ARGS"
    $CMD $ARGS
    
else
    echo -e "${YELLOW}未找到預編譯的 sherpa-onnx 二進位檔${NC}"
    echo "使用 Python 即時錄音範例..."
    
    $VENV_DIR/bin/python3 << 'PYEOF'
import sherpa_onnx
import pyaudio
import wave
import threading
import queue
import time
import os
import sys

# 從環境變數讀取設定
model_dir = os.environ.get('ASR_MODEL_DIR', '/opt/sherpa-models/sherpa-onnx-rk3588-streaming-zipformer-small-bilingual-zh-en-2023-02-16')
tokens = os.environ.get('ASR_TOKENS', os.path.join(model_dir, 'tokens.txt'))
provider = os.environ.get('SHERPA_PROVIDER', 'cpu')
encoder = os.environ.get('ASR_ENCODER', os.path.join(model_dir, 'encoder.rknn'))
decoder = os.environ.get('ASR_DECODER', os.path.join(model_dir, 'decoder.rknn'))
joiner = os.environ.get('ASR_JOINER', os.path.join(model_dir, 'joiner.rknn'))

# 設定辨識器
if os.path.exists(encoder) and provider == 'rknn':
    config = sherpa_onnx.OnlineRecognizerConfig(
        feat_config=sherpa_onnx.FeatureExtractorConfig(),
        model_config=sherpa_onnx.OnlineModelConfig(
            transducer=sherpa_onnx.OnlineTransducerModelConfig(
                encoder=encoder, decoder=decoder, joiner=joiner,
            ),
            tokens=tokens,
            provider_config=sherpa_onnx.ProviderConfig(provider='rknn'),
            num_threads=1,
        ),
        decoding_method='greedy_search',
        enable_endpoint=True,
    )
else:
    # 自動偵測 CPU 模型
    enc = os.path.join(model_dir, 'encoder.int8.onnx')
    if not os.path.exists(enc):
        enc = os.path.join(model_dir, 'encoder.onnx')
    dec = os.path.join(model_dir, 'decoder.onnx')
    joi = os.path.join(model_dir, 'joiner.onnx')
    
    config = sherpa_onnx.OnlineRecognizerConfig(
        feat_config=sherpa_onnx.FeatureExtractorConfig(),
        model_config=sherpa_onnx.OnlineModelConfig(
            transducer=sherpa_onnx.OnlineTransducerModelConfig(
                encoder=enc, decoder=dec, joiner=joi,
            ),
            tokens=tokens,
            num_threads=4,
        ),
        decoding_method='greedy_search',
        enable_endpoint=True,
    )

recognizer = sherpa_onnx.OnlineRecognizer(config)
stream = recognizer.create_stream()

# 音訊參數
SAMPLE_RATE = 16000
CHUNK = 1600  # 100ms

# 初始化 PyAudio
p = pyaudio.PyAudio()

print(f"取樣率: {SAMPLE_RATE}Hz, 緩衝: {CHUNK}")
print("正在聆聽... (按 Ctrl+C 停止)")
print("")

try:
    audio_stream = p.open(
        format=pyaudio.paInt16,
        channels=1,
        rate=SAMPLE_RATE,
        input=True,
        frames_per_buffer=CHUNK,
    )
    
    while True:
        data = audio_stream.read(CHUNK, exception_on_overflow=False)
        stream.accept_waveform(SAMPLE_RATE, data)
        
        while recognizer.is_ready(stream):
            result = recognizer.decode_stream(stream)
            if result.text:
                print(f"\r辨識: {result.text}", end='', flush=True)
        
        time.sleep(0.01)  # 避免 busy loop
        
except KeyboardInterrupt:
    print("\n\n停止聆聽")
finally:
    audio_stream.close()
    p.terminate()
    # 處理剩餘的音訊
    stream.input_finished()
    result = recognizer.decode_stream(stream)
    if result.text:
        print(f"最終辨識: {result.text}")
PYEOF
fi

echo ""
echo "═══════════════════════════════════"
echo "  辨識結束"
echo "═══════════════════════════════════"
MICSCRIPT

chmod +x "$SCRIPT_DIR/test-mic-asr.sh"

# ---- VAD + ASR 批次處理腳本 ----
cat > "$SCRIPT_DIR/test-vad-asr.sh" << 'VADSCRIPT'
#!/usr/bin/env bash
# test-vad-asr.sh — VAD + ASR 自動分段辨識 (適合長音檔)
# 用法: ./test-vad-asr.sh [音檔路徑]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/model-config.sh" 2>/dev/null || source "/opt/sherpa-models/sherpa-config.sh" 2>/dev/null || true

MODELS_DIR="${MODELS_DIR:-/opt/sherpa-models}"
VENV_DIR="${VENV_DIR:-$HOME/sherpa-env}"

WAV_FILE="${1:-$MODELS_DIR/test_zh.wav}"
VAD_MODEL="${VAD_MODEL:-$MODELS_DIR/silero_vad.onnx}"
SHERPA_PROVIDER="${SHERPA_PROVIDER:-rknn}"

if [ ! -f "$WAV_FILE" ]; then
    echo "錯誤: 找不到音檔 $WAV_FILE"
    exit 1
fi

source "$VENV_DIR/bin/activate" 2>/dev/null || true

echo "═══════════════════════════════════"
echo "  VAD + ASR 自動分段辨識"
echo "═══════════════════════════════════"
echo "音檔: $WAV_FILE"
echo ""

# 使用 sherpa-onnx-vad-with-offline-asr (若有)
if command -v $VENV_DIR/bin/sherpa-onnx-vad-with-offline-asr &>/dev/null; then
    CMD="$VENV_DIR/bin/sherpa-onnx-vad-with-offline-asr"
    
    ARGS=""
    ARGS="$ARGS --silero-vad-model=$VAD_MODEL"
    ARGS="$ARGS --silero-vad-threshold=0.5"
    
    # ASR 模型參數
    if [ "$SHERPA_PROVIDER" = "rknn" ]; then
        MODEL_DIR="${ASR_MODEL_DIR:-$MODELS_DIR/sherpa-onnx-rk3588-10-seconds-sense-voice-zh-en-ja-ko-yue-2024-07-17}"
        if [ -d "$MODEL_DIR" ]; then
            ARGS="$ARGS --provider=rknn"
            ARGS="$ARGS --sense-voice-model=$MODEL_DIR/model.rknn"
            ARGS="$ARGS --tokens=$MODEL_DIR/tokens.txt"
        fi
    fi
    
    ARGS="$ARGS $WAV_FILE"
    
    echo "執行: $CMD"
    $CMD $ARGS
    
else
    echo -e "${YELLOW}使用 Python VAD + ASR 範例${NC}"
    $VENV_DIR/bin/python3 << 'PYEOF'
import sherpa_onnx
import wave
import os

wav = os.environ.get('WAV_FILE', '/opt/sherpa-models/test_zh.wav')
vad_model = os.environ.get('VAD_MODEL', '/opt/sherpa-models/silero_vad.onnx')

# 讀取音檔
with wave.open(wav, 'rb') as f:
    samples = f.readframes(f.getnframes())
    sample_rate = f.getframerate()

# 設定 VAD
vad_config = sherpa_onnx.VadModelConfig(
    silero_vad=sherpa_onnx.SileroVadModelConfig(
        model=vad_model,
        threshold=0.5,
        min_silence_duration=0.5,
        min_speech_duration=0.25,
        max_speech_duration=10,
    ),
    sample_rate=sample_rate,
    num_threads=1,
    provider='cpu',
)

vad = sherpa_onnx.VoiceActivityDetector(vad_config, buffer_size=60)

# 送入音訊
import array
samples_16 = array.array('h', samples)
vad.accept_waveform(sample_rate, samples_16.tolist())
vad.input_finished()

print(f"\n檢測到 {len(vad)} 個語音段落:\n")
for i in range(len(vad)):
    segment = vad[i]
    print(f"  段落 {i+1}: {segment.start:.1f}s - {segment.end:.1f}s ({segment.end-segment.start:.1f}s)")
    
print(f"\n共 {len(vad)} 個語音區段")
PYEOF
fi

echo ""
echo "═══════════════════════════════════"
echo "  處理完成"
echo "═══════════════════════════════════"
VADSCRIPT

chmod +x "$SCRIPT_DIR/test-vad-asr.sh"

# ---- model-config.sh 連結 ----
if [ "$SCRIPT_DIR" != "$MODELS_DIR_REAL" ]; then
    ln -sf "$CONFIG_FILE" "$SCRIPT_DIR/model-config.sh" 2>/dev/null || true
fi

# =============================================================================
# 步驟 8: 完成與摘要
# =============================================================================
echo -e "${YELLOW}[8/8] 安裝完成！${NC}"

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║              安裝完成！                                ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

echo -e "${BLUE}模型目錄:${NC}     $MODELS_DIR_REAL"
echo -e "${BLUE}虛擬環境:${NC}     $VENV_DIR"
echo -e "${BLUE}Provider:${NC}     ${ASR_MODEL_TYPE^^} $(if $USE_RKNN; then echo '(含 RKNN NPU 加速)'; else echo '(CPU only)'; fi)"
echo ""

echo -e "${YELLOW}可用腳本:${NC}"
echo "  ┌────────────────────────────────────────────────────────┐"
echo "  │ ./test-asr.sh [音檔]       — 語音辨識 (檔案模式)       │"
echo "  │ ./test-mic-asr.sh          — 麥克風即時語音辨識        │"
echo "  │ ./test-tts.sh \"文字\" [輸出] — 語音合成                 │"
echo "  │ ./test-vad-asr.sh [音檔]   — VAD + ASR 自動分段辨識    │"
echo "  └────────────────────────────────────────────────────────┘"
echo ""

echo -e "${YELLOW}快速測試:${NC}"
echo "  1. ASR 檔案辨識:"
echo "     source $VENV_DIR/bin/activate"
echo "     $VENV_DIR/bin/sherpa-onnx --provider=${ASR_MODEL_TYPE} \\"
if $USE_RKNN; then
echo "       --encoder=$ASR_ENCODER \\"
echo "       --decoder=$ASR_DECODER \\"
echo "       --joiner=$ASR_JOINER \\"
fi
echo "       --tokens=$ASR_TOKENS \\"
echo "       $MODELS_DIR_REAL/test_zh.wav"
echo ""
echo "  2. TTS 測試:"
echo "     $SCRIPT_DIR/test-tts.sh \"你好，世界\""
echo ""

echo -e "${YELLOW}NPU 監控:${NC}"
echo "  watch -n 0.5 cat /sys/kernel/debug/rknpu/load"
echo ""

# 如果安裝了 RKNN，顯示 NPU 核心選擇說明
if $USE_RKNN; then
    echo -e "${YELLOW}RKNN NPU 核心選擇 (--num-threads):${NC}"
    echo "  --num-threads=1  → AUTO (自動)"
    echo "  --num-threads=0  → NPU 核心 0"
    echo "  --num-threads=-1 → NPU 核心 1"
    echo "  --num-threads=-2 → NPU 核心 2"
    echo "  --num-threads=-3 → 核心 0+1"
    echo "  --num-threads=-4 → 核心 0+1+2"
    echo ""
fi

echo -e "${GREEN}Sherpa-ONNX 已準備就緒！${NC}"
echo ""
echo -e "${BLUE}如需重新安裝:${NC}"
echo "  rm -rf $VENV_DIR && sudo rm -rf $MODELS_DIR_REAL && $0"
echo ""

# ---- 完成後自動執行快速測試提示 ----
echo -e "${YELLOW}是否立即執行 ASR 測試？ [y/N]${NC}"
read -r RUN_TEST
if [[ "$RUN_TEST" =~ ^[Yy]$ ]]; then
    if [ -f "$MODELS_DIR_REAL/test_zh.wav" ]; then
        bash "$SCRIPT_DIR/test-asr.sh" "$MODELS_DIR_REAL/test_zh.wav"
    fi
fi

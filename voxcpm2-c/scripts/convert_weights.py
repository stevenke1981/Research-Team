#!/usr/bin/env python3
"""
VoxCPM2 → .vxcpm 權重轉換工具

將 HuggingFace 上的 VoxCPM2 PyTorch 模型轉換為 C 推理引擎使用的
.vxcpm 二進位權重格式。

使用方式:
    # 從 HuggingFace 下載並轉換
    python scripts/convert_weights.py \
        --input openbmb/VoxCPM2 \
        --output models/voxcpm2-f16.vxcpm \
        --quant f16
    
    # 從本地 safetensors 轉換
    python scripts/convert_weights.py \
        --input /path/to/voxcpm2/model.safetensors \
        --output models/voxcpm2-q4.vxcpm \
        --quant q4

    # 驗證轉換後的權重
    python scripts/convert_weights.py \
        --verify models/voxcpm2-q4.vxcpm
"""

import argparse
import json
import os
import struct
import sys
import hashlib
import numpy as np
from typing import Dict, List, Tuple, Optional

# ═══════════════════════════════════════════════════════════════
# 常數
# ═══════════════════════════════════════════════════════════════
VOXCPM_MAGIC = b"VXCPM2\0"
VOXCPM_HEADER_SIZE = 256
Q4_BLOCK_SIZE = 32

QUANT_TYPES = {
    "f32": 0,
    "f16": 1,
    "q4":  2,
    "q8":  3,
}

# ═══════════════════════════════════════════════════════════════
# 量化實作
# ═══════════════════════════════════════════════════════════════

def float32_to_float16(f32: np.ndarray) -> np.ndarray:
    """FP32 → FP16 轉換 (使用 numpy)"""
    return f32.astype(np.float16)

def quantize_q4(tensor: np.ndarray) -> Tuple[bytes, Tuple]:
    """量化 FP32 tensor 為 Q4 block 格式
    
    回傳 (packed_bytes, original_shape)
    """
    orig_shape = tensor.shape
    flat = tensor.flatten().astype(np.float32)
    n = len(flat)
    n_blocks = (n + Q4_BLOCK_SIZE - 1) // Q4_BLOCK_SIZE
    
    packed = bytearray()
    
    for b in range(n_blocks):
        start = b * Q4_BLOCK_SIZE
        end = min(start + Q4_BLOCK_SIZE, n)
        block = flat[start:end]
        
        # Pad last block if needed
        if len(block) < Q4_BLOCK_SIZE:
            block = np.pad(block, (0, Q4_BLOCK_SIZE - len(block)), 'constant')
        
        w_min = float(block.min())
        w_max = float(block.max())
        
        if w_max == w_min:
            scale = 1.0
        else:
            scale = (w_max - w_min) / 15.0
        
        # Quantize to 4-bit
        q = np.round((block - w_min) / scale).clip(0, 15).astype(np.uint8)
        
        # Pack: 2 four-bit values per byte
        q_packed = np.zeros(16, dtype=np.uint8)
        for i in range(0, Q4_BLOCK_SIZE, 2):
            q_packed[i // 2] = (q[i] << 4) | q[i + 1]
        
        # Write Q4Block
        packed.extend(q_packed.tobytes())
        packed.extend(np.float16(scale).tobytes())
        packed.extend(np.float16(w_min).tobytes())
    
    return bytes(packed), orig_shape

def quantize_q8(tensor: np.ndarray) -> Tuple[bytes, Tuple]:
    """量化 FP32 tensor 為 Q8 block 格式"""
    orig_shape = tensor.shape
    flat = tensor.flatten().astype(np.float32)
    n = len(flat)
    n_blocks = (n + Q4_BLOCK_SIZE - 1) // Q4_BLOCK_SIZE
    
    packed = bytearray()
    
    for b in range(n_blocks):
        start = b * Q4_BLOCK_SIZE
        end = min(start + Q4_BLOCK_SIZE, n)
        block = flat[start:end]
        
        if len(block) < Q4_BLOCK_SIZE:
            block = np.pad(block, (0, Q4_BLOCK_SIZE - len(block)), 'constant')
        
        w_min = float(block.min())
        w_max = float(block.max())
        scale = (w_max - w_min) / 255.0 if w_max != w_min else 1.0
        
        q = np.round((block - w_min) / scale).clip(0, 255).astype(np.int8)
        
        packed.extend(q.tobytes())
        packed.extend(struct.pack('f', scale))
        packed.extend(struct.pack('f', w_min))
    
    return bytes(packed), orig_shape

# ═══════════════════════════════════════════════════════════════
# Tensor 寫入
# ═══════════════════════════════════════════════════════════════

def name_hash(name: str) -> int:
    """簡單的字串 hash (與 C 端一致)"""
    h = 0
    for c in name:
        h = h * 31 + ord(c)
    return h & 0xFFFFFFFF

def write_tensor(f: 'BinaryIO', name: str, tensor: np.ndarray, quant: str):
    """寫入一個 tensor 到檔案"""
    # Tensor header
    ndim = len(tensor.shape)
    dims = list(tensor.shape)
    
    # Pad dims to 3
    while len(dims) < 3:
        dims.append(1)
    
    quant_type = QUANT_TYPES[quant]
    
    f.write(struct.pack('I', name_hash(name)))  # name_hash
    f.write(struct.pack('I', ndim))              # ndim
    f.write(struct.pack('III', dims[0], dims[1], dims[2]))  # dims
    
    # Tensor data
    if quant == 'f32':
        f.write(tensor.astype(np.float32).tobytes())
    elif quant == 'f16':
        f.write(float32_to_float16(tensor).tobytes())
    elif quant == 'q4':
        data, _ = quantize_q4(tensor)
        f.write(data)
    elif quant == 'q8':
        data, _ = quantize_q8(tensor)
        f.write(data)

# ═══════════════════════════════════════════════════════════════
# 模型結構定義 (VoxCPM2 的權重對應)
# ═══════════════════════════════════════════════════════════════

# Tensor name pattern for each submodel
# These are the HF safetensors key patterns

TSLM_LAYER_KEYS = [
    ("wq",  "model.layers.{i}.self_attn.q_proj.weight"),
    ("wk",  "model.layers.{i}.self_attn.k_proj.weight"),
    ("wv",  "model.layers.{i}.self_attn.v_proj.weight"),
    ("wo",  "model.layers.{i}.self_attn.o_proj.weight"),
    ("w1",  "model.layers.{i}.mlp.gate_proj.weight"),
    ("w2",  "model.layers.{i}.mlp.down_proj.weight"),
    ("w3",  "model.layers.{i}.mlp.up_proj.weight"),
    ("rms_att", "model.layers.{i}.input_layernorm.weight"),
    ("rms_ffn", "model.layers.{i}.post_attention_layernorm.weight"),
]

RALM_LAYER_KEYS = TSLM_LAYER_KEYS + [
    ("wq_cross",  "ralm.layers.{i}.cross_attn.q_proj.weight"),
    ("wk_cross",  "ralm.layers.{i}.cross_attn.k_proj.weight"),
    ("wv_cross",  "ralm.layers.{i}.cross_attn.v_proj.weight"),
    ("wo_cross",  "ralm.layers.{i}.cross_attn.o_proj.weight"),
]

DIT_LAYER_KEYS = TSLM_LAYER_KEYS + [
    ("t_embed_w", "loc_dit.layers.{i}.time_embed.weight"),
    ("t_embed_b", "loc_dit.layers.{i}.time_embed.bias"),
]

# ═══════════════════════════════════════════════════════════════
# 主轉換函式
# ═══════════════════════════════════════════════════════════════

def convert_model(
    input_path: str,
    output_path: str,
    quant: str = "f16",
    hf_token: Optional[str] = None,
):
    """將 HF VoxCPM2 轉換為 .vxcpm 格式"""
    
    print(f"⚙ Converting VoxCPM2 → .vxcpm")
    print(f"  Input:  {input_path}")
    print(f"  Output: {output_path}")
    print(f"  Quant:  {quant}")
    
    # 載入模型
    if input_path.startswith("openbmb/"):
        # 從 HuggingFace 載入
        print("  Loading from HuggingFace...")
        from transformers import AutoModelForCausalLM
        model = AutoModelForCausalLM.from_pretrained(
            input_path,
            torch_dtype=torch.float32,
            token=hf_token,
        )
        state_dict = model.state_dict()
        config = model.config
    else:
        # 從 safetensors 檔案載入
        print("  Loading from local safetensors...")
        import torch
        from safetensors.torch import load_file
        
        if os.path.isdir(input_path):
            # 目錄: 合併所有 safetensors
            state_dict = {}
            for f in os.listdir(input_path):
                if f.endswith(".safetensors"):
                    print(f"    Merging {f}...")
                    state_dict.update(load_file(os.path.join(input_path, f)))
            # 讀取 config
            with open(os.path.join(input_path, "config.json")) as cf:
                config = json.load(cf)
            config = argparse.Namespace(**config)
        else:
            state_dict = load_file(input_path)
            # 嘗試讀取同目錄的 config
            config_path = os.path.join(os.path.dirname(input_path), "config.json")
            with open(config_path) as cf:
                config = json.load(cf)
            config = argparse.Namespace(**config)
    
    # 取得模型超參數
    n_tslm_layers = getattr(config, 'num_hidden_layers', 
                    getattr(config, 'n_layer', 24))
    d_model = getattr(config, 'hidden_size',
              getattr(config, 'd_model', 2048))
    d_ff = getattr(config, 'intermediate_size',
           getattr(config, 'd_ff', 8192))
    n_heads = getattr(config, 'num_attention_heads',
              getattr(config, 'n_heads', 16))
    n_kv_heads = getattr(config, 'num_key_value_heads',
                 getattr(config, 'n_kv_heads', 4))
    head_dim = d_model // n_heads
    vocab_size = getattr(config, 'vocab_size', 50000)
    max_seq_len = getattr(config, 'max_position_embeddings', 2048)
    rope_theta = getattr(config, 'rope_theta', 10000.0)
    
    # 從狀態字典推斷其他參數
    # (RALM, LocDiT, AudioVAE 的層數需要查看 state_dict keys)
    n_ralm_layers = sum(1 for k in state_dict if k.startswith("ralm.layers.") and "weight" in k) // 13
    n_dit_layers = sum(1 for k in state_dict if k.startswith("loc_dit.layers.") and "weight" in k) // 11
    
    audio_vae_dim = 64  # 預設
    
    n_layer_groups = n_tslm_layers + 1 + max(n_ralm_layers, 0) + max(n_dit_layers, 0) + 1
    # +1 for LocEnc, +1 for AudioVAE
    
    print(f"\n  Model config:")
    print(f"    TSLM layers: {n_tslm_layers}")
    print(f"    RALM layers: {n_ralm_layers}")
    print(f"    DiT layers:  {n_dit_layers}")
    print(f"    d_model:     {d_model}")
    print(f"    d_ff:        {d_ff}")
    print(f"    n_heads:     {n_heads}")
    print(f"    n_kv_heads:  {n_kv_heads}")
    print(f"    vocab_size:  {vocab_size}")
    
    # 開啟輸出檔案
    with open(output_path, 'wb') as f:
        # ─── Header (預留空間，最後回填) ───
        header_start = f.tell()
        f.write(b'\0' * VOXCPM_HEADER_SIZE)
        
        # ─── Layer Index (預留，最後回填) ───
        index_start = f.tell()
        index_size = (n_layer_groups + 1) * 8
        f.write(b'\0' * index_size)
        
        layer_offsets = []
        
        # === 寫入 TSLM Layers ===
        for i in range(n_tslm_layers):
            layer_offsets.append(f.tell())
            print(f"  Writing TSLM layer {i}/{n_tslm_layers}...")
            for name, key_pattern in TSLM_LAYER_KEYS:
                key = key_pattern.format(i=i)
                if key not in state_dict:
                    print(f"    ⚠ Missing: {key}")
                    continue
                tensor = state_dict[key].cpu().numpy()
                write_tensor(f, name, tensor, quant)
        
        # === 寫入 LocEnc ===
        layer_offsets.append(f.tell())
        print("  Writing LocEnc...")
        loc_enc_keys = TSLM_LAYER_KEYS  # LocEnc 跟單層 TSLM 結構相同
        for name, key_pattern in loc_enc_keys:
            key = key_pattern.format(i=0)
            loc_key = key.replace("model.layers.0", "loc_enc")
            if loc_key in state_dict:
                tensor = state_dict[loc_key].cpu().numpy()
                write_tensor(f, name, tensor, quant)
        
        # === 寫入 RALM Layers ===
        for i in range(n_ralm_layers):
            layer_offsets.append(f.tell())
            print(f"  Writing RALM layer {i}/{n_ralm_layers}...")
            for name, key_pattern in RALM_LAYER_KEYS:
                key = key_pattern.format(i=i)
                if key not in state_dict:
                    print(f"    ⚠ Missing: {key}")
                    continue
                tensor = state_dict[key].cpu().numpy()
                write_tensor(f, name, tensor, quant)
        
        # === 寫入 LocDiT Layers ===
        for i in range(n_dit_layers):
            layer_offsets.append(f.tell())
            print(f"  Writing LocDiT layer {i}/{n_dit_layers}...")
            for name, key_pattern in DIT_LAYER_KEYS:
                key = key_pattern.format(i=i)
                if key not in state_dict:
                    print(f"    ⚠ Missing: {key}")
                    continue
                tensor = state_dict[key].cpu().numpy()
                write_tensor(f, name, tensor, quant)
        
        # === 寫入 AudioVAE V2 ===
        layer_offsets.append(f.tell())
        print("  Writing AudioVAE V2...")
        # 掃描所有以 "audio_vae." 開頭的 keys
        audio_vae_keys = [(k, k) for k in state_dict if k.startswith("audio_vae.")]
        for name, key in audio_vae_keys:
            tensor = state_dict[key].cpu().numpy()
            short_name = name.replace("audio_vae.", "")
            write_tensor(f, short_name, tensor, quant)
        
        # === 寫入 Token Embeddings ===
        layer_offsets.append(f.tell())
        print("  Writing token embeddings...")
        embed_key = "model.embed_tokens.weight"
        if embed_key in state_dict:
            tensor = state_dict[embed_key].cpu().numpy()
            write_tensor(f, "token_embed", tensor, quant)
        
        # === 檔案結尾偏移 ===
        layer_offsets.append(f.tell())
        
        # ─── 回填 Header ───
        end_offset = f.tell()
        f.seek(header_start)
        
        header = bytearray(VOXCPM_HEADER_SIZE)
        struct.pack_into('8s', header, 0, VOXCPM_MAGIC)
        struct.pack_into('I', header, 8, 1)  # version
        struct.pack_into('I', header, 12, n_tslm_layers)
        struct.pack_into('I', header, 16, n_tslm_layers)
        struct.pack_into('I', header, 20, n_ralm_layers)
        struct.pack_into('I', header, 24, n_dit_layers)
        struct.pack_into('I', header, 28, d_model)
        struct.pack_into('I', header, 32, d_ff)
        struct.pack_into('I', header, 36, n_heads)
        struct.pack_into('I', header, 40, n_kv_heads)
        struct.pack_into('I', header, 44, head_dim)
        struct.pack_into('I', header, 48, max_seq_len)
        struct.pack_into('I', header, 52, vocab_size)
        struct.pack_into('I', header, 56, QUANT_TYPES[quant])
        struct.pack_into('I', header, 60, 48000)  # sample_rate
        struct.pack_into('I', header, 64, audio_vae_dim)
        struct.pack_into('f', header, 68, rope_theta)
        struct.pack_into('Q', header, 72, 0)  # checksum (placeholder)
        struct.pack_into('I', header, 80, len(layer_offsets) - 1)
        
        f.write(bytes(header))
        
        # ─── 回填 Layer Index ───
        f.seek(index_start)
        for offset in layer_offsets:
            f.write(struct.pack('Q', offset))
        
        # ─── 計算 checksum ───
        f.seek(header_start)
        file_data = f.read()
        
        # 先把 checksum 欄位置 0
        checksum = hashlib.sha256(file_data[:72] + b'\0'*8 + file_data[80:]).digest()
        checksum_int = int.from_bytes(checksum[:8], 'little')
        
        # 回填 checksum
        f.seek(header_start + 72)
        f.write(struct.pack('Q', checksum_int))
    
    # 計算檔案大小
    file_size = os.path.getsize(output_path)
    print(f"\n✅ Conversion complete!")
    print(f"  Output: {output_path}")
    print(f"  Size:   {file_size / 1e9:.2f} GB")

def verify_model(path: str):
    """驗證 .vxcpm 檔案完整性"""
    print(f"🔍 Verifying: {path}")
    
    with open(path, 'rb') as f:
        # 讀取 header
        header = f.read(VOXCPM_HEADER_SIZE)
        
        magic = header[:8]
        if magic != VOXCPM_MAGIC:
            print(f"❌ Invalid magic: {magic}")
            return False
        
        version = struct.unpack_from('I', header, 8)[0]
        n_layers = struct.unpack_from('I', header, 12)[0]
        d_model = struct.unpack_from('I', header, 28)[0]
        quant_type = struct.unpack_from('I', header, 56)[0]
        checksum_stored = struct.unpack_from('Q', header, 72)[0]
        
        quant_names = {v: k for k, v in QUANT_TYPES.items()}
        
        print(f"  Version:  {version}")
        print(f"  Layers:   {n_layers}")
        print(f"  d_model:  {d_model}")
        print(f"  Quant:    {quant_names.get(quant_type, f'unknown({quant_type})')}")
        print(f"  Checksum: {checksum_stored:016x}")
        
        # 驗證 checksum
        f.seek(0)
        data = f.read()
        checksum_calc = hashlib.sha256(data[:72] + b'\0'*8 + data[80:]).digest()
        checksum_calc_int = int.from_bytes(checksum_calc[:8], 'little')
        
        if checksum_calc_int == checksum_stored:
            print(f"✅ Checksum OK")
        else:
            print(f"❌ Checksum mismatch! calculated={checksum_calc_int:016x}")
            return False
        
        # 驗證 layer index
        n_layer_groups = struct.unpack_from('I', header, 80)[0]
        index_size = (n_layer_groups + 1) * 8
        index_data = f.read(index_size)
        
        offsets = struct.unpack(f'{n_layer_groups + 1}Q', index_data)
        print(f"  Layer groups: {n_layer_groups}")
        
        # 檢查偏移量是否在合理範圍
        file_size = os.path.getsize(path)
        for i, offset in enumerate(offsets):
            if offset > file_size:
                print(f"❌ Layer {i} offset {offset} > file size {file_size}")
                return False
            if i > 0 and offset < offsets[i-1]:
                print(f"❌ Layer {i} offset {offset} < previous offset {offsets[i-1]}")
                return False
        
        print(f"✅ Layer offsets valid")
        print(f"  File size: {file_size / 1e9:.2f} GB")
    
    return True


# ═══════════════════════════════════════════════════════════════
# 主程式
# ═══════════════════════════════════════════════════════════════

def main():
    parser = argparse.ArgumentParser(
        description="VoxCPM2 → .vxcpm weight converter")
    
    parser.add_argument('--input', '-i', type=str,
        help='HuggingFace model name (e.g., "openbmb/VoxCPM2") or local path')
    parser.add_argument('--output', '-o', type=str, default="models/voxcpm2-f16.vxcpm",
        help='Output .vxcpm file path')
    parser.add_argument('--quant', '-q', type=str, default="f16",
        choices=['f32', 'f16', 'q4', 'q8'],
        help='Quantization type (default: f16)')
    parser.add_argument('--verify', '-v', type=str,
        help='Verify a .vxcpm file instead of converting')
    parser.add_argument('--token', '-t', type=str,
        help='HuggingFace token (for gated models)')
    
    args = parser.parse_args()
    
    if args.verify:
        success = verify_model(args.verify)
        sys.exit(0 if success else 1)
    elif args.input:
        convert_model(args.input, args.output, args.quant, args.token)
    else:
        parser.print_help()

if __name__ == "__main__":
    main()

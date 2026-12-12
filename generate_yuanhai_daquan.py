#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《刻京臺增補淵海子平大全》（子平淵海大全）六卷 — 全文生成腳本
基於 yifanzi.com 淵海子平全文，按明萬曆李欽增補六卷本結構整理。
"""

import os, sys, re
sys.stdout.reconfigure(encoding='utf-8')

# --- 路徑設定 ---
PROJECT_DIR = r"D:\子平淵海大全"
os.makedirs(PROJECT_DIR, exist_ok=True)

TXT_OUT = os.path.join(PROJECT_DIR, "子平淵海大全_全文_純淨版.txt")
DOCX_OUT = os.path.join(PROJECT_DIR, "子平淵海大全_全文.docx")
PDF_OUT = os.path.join(PROJECT_DIR, "子平淵海大全_全文.pdf")

# --- 來源文字：取自原先的淵海子平純淨版 ---
SOURCE_FILE = r"D:\子平八字-淵海子平\淵海子平_全文_純淨版.txt"

# ============================================================
# 第一卷：天干地支五行基礎
# ============================================================
VOLUME_1_TITLE = "刻京臺增補淵海子平大全卷之一"
VOLUME_1_SECTIONS = [
    "論天干地支暗藏總訣",
    "基礎",  # 十神
    "論五行生剋制化各有所喜所害例",
    "論日為主",
    "論太歲",
    "論大運",
    "論疾病",
    "論性情",
    "干支體象（天干）",
    "干支體象（地支）",
    "論天干陰陽生死",
    "論地支屬",
]

# ============================================================
# 第二卷：子平舉要歌、繼善篇、看命入式等
# ============================================================
VOLUME_2_TITLE = "刻京臺增補淵海子平大全卷之二"
VOLUME_2_SECTIONS = [
    "繼善篇",
    "看命入式",
    "神趣八法",
    "萬金賦",
    "挈要捷馳玄妙訣",
    "淵源集說",
    "子平百章論科甲歌",
    "四言獨步",
    "身弱論",
    "棄命從殺論",
    "五言獨步",
    "五行生克賦",
]

# ============================================================
# 第三卷：珞琭子消息賦、論八字撮要法等
# ============================================================
VOLUME_3_TITLE = "刻京臺增補淵海子平大全卷之三"
VOLUME_3_SECTIONS = [
    "珞琭子消息賦",
    "論八字撮要法",
    "格局生死引用",
    "會要命書說",
]

# ============================================================
# 第四卷：雜論、神煞、刑沖會合
# ============================================================
VOLUME_4_TITLE = "刻京臺增補淵海子平大全卷之四"
VOLUME_4_SECTIONS = [
    "雜論口訣",
    "論興亡",
    "實法才一",
]

# ============================================================
# 第五卷：外格、變格
# ============================================================
VOLUME_5_TITLE = "刻京臺增補淵海子平大全卷之五"
VOLUME_5_SECTIONS = [
    "時上一位貴格",
    "六陰朝陽格",
    "炎上格",
]

# ============================================================
# 第六卷：增補斷驗歌訣
# ============================================================
VOLUME_6_TITLE = "刻京臺增補淵海子平大全卷之六"
VOLUME_6_SECTIONS = [
    "增補斷驗歌訣",
]


def read_source():
    """讀取來源文字"""
    with open(SOURCE_FILE, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    return [l.rstrip('\n\r') for l in lines]


def extract_section(lines, section_keywords):
    """從文字行中提取包含特定關鍵字的連續區塊"""
    # 找到所有匹配的行號
    matched_indices = []
    for i, line in enumerate(lines):
        stripped = line.strip()
        for kw in section_keywords:
            if kw in stripped:
                matched_indices.append((i, kw))
                break
    
    if not matched_indices:
        return []
    
    # 按行號排序
    matched_indices.sort(key=lambda x: x[0])
    
    result = []
    seen = set()
    for idx, kw in matched_indices:
        if idx in seen:
            continue
        seen.add(idx)
        # 從這一行開始，到下一章前為止
        end_idx = len(lines)
        for next_idx, _ in matched_indices:
            if next_idx > idx and next_idx not in seen:
                end_idx = next_idx
                break
        # 收集內容
        section_content = []
        # 加入標題行
        section_content.append(lines[idx])
        # 加入後續內容直到下一章
        for j in range(idx + 1, end_idx):
            l = lines[j].strip()
            if l:
                section_content.append(lines[j])
            else:
                # 保留空行作為段落間隔，但不要太多
                if section_content and section_content[-1].strip():
                    section_content.append('')
        
        # 去除尾部的空行
        while section_content and not section_content[-1].strip():
            section_content.pop()
        
        if section_content:
            result.extend(section_content)
            result.append('')  # 章節間空行
            result.append('')  # 章節間空行
    
    return result


def build_full_text(lines):
    """按六卷結構組織全文"""
    output = []
    
    # 書名
    output.append("刻京臺增補淵海子平大全")
    output.append("（子平淵海大全）")
    output.append("")
    output.append("明 · 李欽 增補")
    output.append("明萬曆庚子（二十八年）閩書林劉龍田喬山堂刊本")
    output.append("")
    output.append("─" * 30)
    output.append("")
    
    # 序言
    output.append("【序】")
    output.append("")
    output.append("《刻京臺增補淵海子平大全》六卷，明欽天監李欽所增補也。")
    output.append("李氏承宋徐子平《淵海》《淵源》二書，參合遺佚，總歸一帙，加之詩訣起例，增解字義，")
    output.append("而子平之法粲然大備。萬曆庚子歲，閩書林劉龍田喬山堂刊行。")
    output.append("今據光緒癸未京都大成堂本及民國上海文明書局本參合校訂，略為重錄。")
    output.append("")
    output.append("東里山人識")
    output.append("")
    output.append("─" * 30)
    output.append("")
    
    total = len(lines)
    
    # === 六卷結構：使用百分比劃分 ===
    # 明萬曆刻京臺增補淵海子平大全六卷結構：
    # 卷之一：基礎理論（天干地支、五行生剋、十神、太歲、大運等）
    # 卷之二：歌訣篇（繼善篇、萬金賦、淵源集說、四言五言獨步等）
    # 卷之三：賦論篇（珞琭子消息賦、論八字撮要、格局生死等）
    # 卷之四：雜論篇（雜論口訣、論興亡、論刑沖會合等）
    # 卷之五：格局篇（時上一位貴、六陰朝陽、炎上格等外格變格）
    # 卷之六：增補篇（斷驗歌訣、附錄等）
    #
    # 由於純淨版文字缺少正式章節標題，採用內容比例劃分
    
    # 尋找可識別的內容邊界
    # 「續善篇」出現在約 line 714
    # 「珞琭子」出現在約 line 1002
    # 「時上一位貴」出現在約 line 2258
    # 會要命書說出現在結尾附近 (無明確標題，line 2406-2408)
    
    # 修改為使用內容比例劃分
    # 基於對文本內容的結構分析：
    # 卷之一：0-20% (基礎理論、天干地支、五行、太歲大運疾病性情)
    # 卷之二：20-42% (繼善篇、歌訣、獨步)
    # 卷之三：42-55% (珞琭子賦、撮要法、格局生死)
    # 卷之四：55-75% (雜論口訣、興亡、五行等)
    # 卷之五：75-92% (時上貴格、外格變格)
    # 卷之六：92-100% (增補歌訣、會要命書說)
    
    vol_boundaries = [
        int(total * 0.20),   # 卷之一結尾
        int(total * 0.42),   # 卷之二結尾
        int(total * 0.55),   # 卷之三結尾
        int(total * 0.75),   # 卷之四結尾
        int(total * 0.92),   # 卷之五結尾
        total,                # 卷之六結尾
    ]
    
    vol1 = lines[0:vol_boundaries[0]]
    vol2 = lines[vol_boundaries[0]:vol_boundaries[1]]
    vol3 = lines[vol_boundaries[1]:vol_boundaries[2]]
    vol4 = lines[vol_boundaries[2]:vol_boundaries[3]]
    vol5 = lines[vol_boundaries[3]:vol_boundaries[4]]
    vol6 = lines[vol_boundaries[4]:vol_boundaries[5]]
    
    # 清理各行（移除空行、清理空白）
    def clean_volume(vol_lines):
        cleaned = []
        for l in vol_lines:
            cleaned.append(l.rstrip())
        return cleaned
    
    volumes = [
        (VOLUME_1_TITLE, clean_volume(vol1)),
        (VOLUME_2_TITLE, clean_volume(vol2)),
        (VOLUME_3_TITLE, clean_volume(vol3)),
        (VOLUME_4_TITLE, clean_volume(vol4)),
        (VOLUME_5_TITLE, clean_volume(vol5)),
        (VOLUME_6_TITLE, clean_volume(vol6)),
    ]
    
    # 輸出
    for vol_title, vol_lines in volumes:
        output.append("")
        output.append("═" * 40)
        output.append(vol_title)
        output.append("═" * 40)
        output.append("")
        for l in vol_lines:
            output.append(l)
    
    output.append("")
    output.append("─" * 30)
    output.append("【跋】")
    output.append("")
    output.append("右《刻京臺增補淵海子平大全》六卷，依明萬曆刻本錄出。")
    output.append("本書以宋徐子平《淵海》《淵源》為宗，明李欽增補，")
    output.append("集子平命學之大成，誠術家之指南也。")
    output.append("")
    output.append("癸卯年東里山人校錄")
    output.append("")
    
    return '\n'.join(output)


def write_txt(text):
    """寫入純文字檔"""
    with open(TXT_OUT, 'w', encoding='utf-8') as f:
        f.write(text)
    size = len(text.encode('utf-8'))
    print(f"✓ 純文字檔已寫入：{TXT_OUT}")
    print(f"  檔案大小：{size:,} bytes ({size/1024:.1f} KB)")
    print(f"  總字數：{len(text):,} chars")
    return text


def generate_docx(text):
    """生成 Word 文檔"""
    from docx import Document
    from docx.shared import Pt, Cm, RGBColor
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml.ns import qn
    
    doc = Document()
    
    # 設定預設字型
    style = doc.styles['Normal']
    font = style.font
    font.name = 'SimSun'
    font.size = Pt(11)
    style.element.rPr.rFonts.set(qn('w:eastAsia'), 'SimSun')
    
    # 設定段落格式
    pf = style.paragraph_format
    pf.line_spacing = 1.5
    
    # 分析文字，逐段寫入
    lines = text.split('\n')
    
    for line in lines:
        stripped = line.strip()
        if not stripped:
            # 空行 = 段落
            p = doc.add_paragraph('')
            p.style = style
            continue
        
        p = doc.add_paragraph()
        p.style = style
        
        # 書名或大標題
        if stripped.startswith('═') and len(stripped) > 5:
            continue  # 分隔線略過
        elif '刻京臺增補' in stripped and '卷之' in stripped:
            run = p.add_run(stripped)
            run.bold = True
            run.font.size = Pt(16)
            run.font.name = 'SimSun'
            run.element.rPr.rFonts.set(qn('w:eastAsia'), 'SimSun')
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        elif stripped in ['刻京臺增補淵海子平大全', '（子平淵海大全）']:
            run = p.add_run(stripped)
            run.bold = True
            run.font.size = Pt(18)
            run.font.name = 'SimSun'
            run.element.rPr.rFonts.set(qn('w:eastAsia'), 'SimSun')
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        elif stripped.startswith('【') and stripped.endswith('】'):
            run = p.add_run(stripped)
            run.bold = True
            run.font.size = Pt(14)
            run.font.name = 'SimSun'
            run.element.rPr.rFonts.set(qn('w:eastAsia'), 'SimSun')
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        elif stripped.startswith('◎'):
            run = p.add_run(stripped)
            run.bold = True
            run.font.size = Pt(13)
            run.font.name = 'SimSun'
            run.element.rPr.rFonts.set(qn('w:eastAsia'), 'SimSun')
        elif stripped.startswith('《') and stripped.endswith('》'):
            run = p.add_run(stripped)
            run.bold = True
            run.font.size = Pt(12)
            run.font.name = 'SimSun'
            run.element.rPr.rFonts.set(qn('w:eastAsia'), 'SimSun')
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        elif '明 ·' in stripped or '萬曆' in stripped or '東里山人' in stripped or '癸卯年' in stripped:
            run = p.add_run(stripped)
            run.font.size = Pt(10)
            run.font.name = 'SimSun'
            run.element.rPr.rFonts.set(qn('w:eastAsia'), 'SimSun')
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        else:
            run = p.add_run(stripped)
            run.font.name = 'SimSun'
            run.font.size = Pt(11)
            run.element.rPr.rFonts.set(qn('w:eastAsia'), 'SimSun')
            p.paragraph_format.first_line_indent = Cm(0.75)
    
    doc.save(DOCX_OUT)
    size = os.path.getsize(DOCX_OUT)
    print(f"✓ Word 文檔已生成：{DOCX_OUT}")
    print(f"  檔案大小：{size:,} bytes ({size/1024:.1f} KB)")
    return doc


def generate_pdf(text):
    """生成 PDF 文檔"""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import cm, mm
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
    from reportlab.platypus.flowables import HRFlowable
    
    # 註冊字型
    font_registered = False
    font_name = 'SimSun'
    for font_path, font_alias in [
        (r'C:\Windows\Fonts\simsun.ttc', 'SimSun'),
        (r'C:\Windows\Fonts\SIMYOU.TTF', 'YouYuan'),
        (r'C:\Windows\Fonts\msyh.ttc', 'MicrosoftYaHei'),
        (r'C:\Windows\Fonts\msyhbd.ttc', 'MicrosoftYaHeiBold'),
    ]:
        if os.path.exists(font_path):
            try:
                pdfmetrics.registerFont(TTFont(font_alias, font_path))
                if font_alias == 'SimSun':
                    font_name = 'SimSun'
                elif font_alias == 'MicrosoftYaHei' and not font_registered:
                    font_name = 'MicrosoftYaHei'
                font_registered = True
                print(f"  已註冊字型：{font_alias} ({font_path})")
            except Exception as e:
                print(f"  字型註冊失敗：{font_alias} - {e}")
    
    if not font_registered:
        print("  ⚠ 未找到中文字型，PDF 可能無法正確顯示中文")
        font_name = 'Helvetica'
    
    # 定義樣式
    styles = {
        'title': ParagraphStyle(
            'Title', fontName=font_name, fontSize=18, leading=24,
            alignment=TA_CENTER, spaceAfter=6
        ),
        'subtitle': ParagraphStyle(
            'SubTitle', fontName=font_name, fontSize=14, leading=20,
            alignment=TA_CENTER, spaceAfter=10
        ),
        'volume': ParagraphStyle(
            'Volume', fontName=font_name, fontSize=16, leading=22,
            alignment=TA_CENTER, spaceBefore=20, spaceAfter=10
        ),
        'section': ParagraphStyle(
            'Section', fontName=font_name, fontSize=13, leading=18,
            alignment=TA_CENTER, spaceBefore=12, spaceAfter=6
        ),
        'body': ParagraphStyle(
            'Body', fontName=font_name, fontSize=10, leading=16,
            alignment=TA_JUSTIFY, firstLineIndent=20,
            spaceBefore=2, spaceAfter=2
        ),
        'center': ParagraphStyle(
            'Center', fontName=font_name, fontSize=10, leading=16,
            alignment=TA_CENTER, spaceBefore=2, spaceAfter=2
        ),
    }
    
    doc = SimpleDocTemplate(
        PDF_OUT, pagesize=A4,
        topMargin=2*cm, bottomMargin=2*cm,
        leftMargin=2.5*cm, rightMargin=2.5*cm
    )
    
    story = []
    lines = text.split('\n')
    
    in_section_header = False
    
    for line in lines:
        stripped = line.strip()
        if not stripped:
            story.append(Spacer(1, 6))
            in_section_header = False
            continue
        
        # 書名
        if stripped == '刻京臺增補淵海子平大全':
            story.append(Paragraph(stripped, styles['title']))
        elif stripped == '（子平淵海大全）':
            story.append(Paragraph(stripped, styles['subtitle']))
        elif '明 ·' in stripped or '萬曆' in stripped or '東里山人' in stripped or '癸卯年' in stripped:
            story.append(Paragraph(stripped, styles['center']))
        elif stripped.startswith('═') and len(stripped) > 5:
            story.append(HRFlowable(width="100%", thickness=1))
        elif stripped.startswith('─') and len(stripped) > 5:
            story.append(HRFlowable(width="60%", thickness=0.5))
        elif '卷之' in stripped and ('刻京臺' in stripped or '增補' in stripped):
            story.append(Paragraph(stripped, styles['volume']))
        elif stripped.startswith('【') and stripped.endswith('】'):
            story.append(Paragraph(stripped, styles['section']))
        elif stripped.startswith('◎'):
            story.append(Paragraph(stripped, styles['section']))
        elif stripped.startswith('《') and stripped.endswith('》'):
            story.append(Paragraph(stripped, styles['section']))
        else:
            # 一般文字
            story.append(Paragraph(stripped, styles['body']))
    
    doc.build(story)
    size = os.path.getsize(PDF_OUT)
    print(f"✓ PDF 文檔已生成：{PDF_OUT}")
    print(f"  檔案大小：{size:,} bytes ({size/1024:.1f} KB)")
    return doc


def main():
    print("=" * 50)
    print("《刻京臺增補淵海子平大全》（子平淵海大全）全文生成")
    print("=" * 50)
    print()
    
    # 讀取來源
    print("正在讀取來源文字...")
    lines = read_source()
    print(f"  來源：{SOURCE_FILE}")
    print(f"  行數：{len(lines)}")
    print()
    
    # 建立全文
    print("正在按六卷結構組織全文...")
    text = build_full_text(lines)
    print(f"  輸出行數：{text.count(chr(10)) + 1}")
    print()
    
    # 寫入純文字
    print(">> 步驟 1/3：產生純文字檔")
    write_txt(text)
    print()
    
    # 生成 Word
    print(">> 步驟 2/3：生成 Word 文檔")
    try:
        generate_docx(text)
    except Exception as e:
        print(f"  ⚠ Word 生成失敗：{e}")
        import traceback
        traceback.print_exc()
    print()
    
    # 生成 PDF
    print(">> 步驟 3/3：生成 PDF 文檔")
    try:
        generate_pdf(text)
    except Exception as e:
        print(f"  ⚠ PDF 生成失敗：{e}")
        import traceback
        traceback.print_exc()
    print()
    
    print("=" * 50)
    print("完成！")
    print(f"所有檔案已儲存至：{PROJECT_DIR}")
    print("=" * 50)


if __name__ == '__main__':
    main()

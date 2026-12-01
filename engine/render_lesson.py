#!/usr/bin/env python3
"""
Studio-Monograph Daily Electronic & Jazz Music Course Renderer (v2.0)
Design Language: Ableton × Teenage Engineering × Modern Editorial Studio Monograph
Semantic Color Coding across all 5 pages & 5 vector SVG diagrams:
  - Cobalt Blue (#2563EB): Harmony Foundation / Left Hand / Amp Envelope
  - Sunset Orange (#E06D1F): Jazz Extensions / Right Hand / Filter Envelope / Energy Peak
  - Studio Teal (#0D9488): Acoustics / Frequency Spectrum / Synthesis / Sidechain
  - Studio Violet (#7C3AED): Vocal Sampling / Fred again.. Emotional Narrative / Reharm
  - Signal Rose (#DC2626): Pitfall Diagnosis / Frequency Mud Warning

Generates:
  1. 5 crisp vector SVG diagrams (assets/YYYY-MM-DD/chart1..5.svg)
  2. Complete standalone Markdown monograph (markdown/YYYY-MM-DD-电子音乐及爵士音乐技术.md)
  3. 5-page Studio Monograph HTML (html/YYYY-MM-DD-电子音乐及爵士音乐技术.html)
  4. A4 Print-Ready PDF via headless Edge (pdf/YYYY-MM-DD-电子音乐及爵士音乐技术.pdf)
Zero third-party Python packages required (pure Python 3 stdlib).
"""

import html
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

EDGE_PATHS = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
]

# v2.0 Studio Monograph Palette
OBSIDIAN = "#12161F"
CHARCOAL = "#1D2432"
PAPER = "#FBF9F5"
SURFACE = "#F4F1EA"
WHITE = "#FFFFFF"
INK = "#161B26"
MUTED = "#5A6577"
HAIRLINE = "#E5DFD3"

COBALT = "#2563EB"
COBALT_SOFT = "#EFF5FF"
ORANGE = "#DF6B1B"
ORANGE_SOFT = "#FFF4EB"
TEAL = "#0D9488"
TEAL_SOFT = "#ECFDF9"
VIOLET = "#7C3AED"
VIOLET_SOFT = "#F5F2FF"
ROSE = "#DC2626"
ROSE_SOFT = "#FEF2F2"

NOTE_SEMITONE = {
    "C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3,
    "E": 4, "Fb": 4, "E#": 5, "F": 5, "F#": 6, "Gb": 6,
    "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10,
    "B": 11, "Cb": 11, "B#": 0,
}
IS_BLACK = {1, 3, 6, 8, 10}


def esc(val) -> str:
    return html.escape(str(val if val is not None else ""))


def fmt_inline(val) -> str:
    s = esc(val)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"`([^`]+)`", r'<code class="inline-code">\1</code>', s)
    return s


def wrap_cjk(text: str, max_units: float = 34.0) -> list:
    lines = []
    cur = ""
    units = 0.0
    for ch in str(text or ""):
        u = 1.0 if ord(ch) > 127 else 0.56
        if units + u > max_units and cur:
            lines.append(cur)
            cur = ch
            units = u
        else:
            cur += ch
            units += u
    if cur:
        lines.append(cur)
    return lines or [""]


def note_to_midi(note_str: str) -> int:
    m = re.match(r"^([A-Ga-g][#b]?)(-?\d)$", str(note_str).strip())
    if not m:
        return 60
    pitch = m.group(1)[0].upper() + m.group(1)[1:]
    octave = int(m.group(2))
    semi = NOTE_SEMITONE.get(pitch, 0)
    return (octave + 1) * 12 + semi


# ==============================================================================
# CHART 1 (PAGE 1): CAUSAL LEARNING SPINE + FREQUENCY SPECTRUM ARCHITECTURE
# ==============================================================================
def build_chart1_system_architecture(data: dict) -> str:
    sys_map = data.get("system_map", {})
    chain = sys_map.get("causal_chain", [
        {"step": "01 和声起点", "title": "Rootless 剥离根音", "desc": "左手腾出 140Hz 以下低频", "color": "cobalt"},
        {"step": "02 声学物理", "title": "频谱零打架分工", "desc": "Sub/Pad/Air 三层清晰分层", "color": "teal"},
        {"step": "03 合成塑形", "title": "Serum 2 锯齿+ADSR", "desc": "泛音密度与起音包裹情绪", "color": "orange"},
        {"step": "04 律动叙事", "title": "UKG 摇摆+侧链呼吸", "desc": "Fred again.. 情感爆发力", "color": "violet"},
    ])
    bands = sys_map.get("spectrum_bands", [
        {"range": "35–100 Hz", "owner": "Kick + Mono Sub Bass", "role": "地心引力（严禁钢琴左手进入）", "color": "cobalt", "pct": 22},
        {"range": "140–650 Hz", "owner": "Serum 2 Warm Pad (LH)", "role": "温暖情绪躯干（3-7 导音核心）", "color": "teal", "pct": 28},
        {"range": "650Hz–3kHz", "owner": "Rhodes / 延伸音 (RH)", "role": "爵士 9/11/13 色彩与触键颗粒", "color": "orange", "pct": 26},
        {"range": "3kHz–14kHz", "owner": "Vocal Chop + Reverb Air", "role": "Fred again.. 人声碎片与空气光晕", "color": "violet", "pct": 24},
    ])

    col_map = {"cobalt": COBALT, "orange": ORANGE, "teal": TEAL, "violet": VIOLET, "rose": ROSE}
    soft_map = {"cobalt": COBALT_SOFT, "orange": ORANGE_SOFT, "teal": TEAL_SOFT, "violet": VIOLET_SOFT, "rose": ROSE_SOFT}

    w, h = 920, 224
    parts = []

    # Top: 4-Stage Causal Spine
    parts.append(
        f'<text x="18" y="24" font-size="10.5" font-weight="800" fill="{OBSIDIAN}">① 本课完整创作因果链（每一步都为下一步创造声学前提，环环相扣）</text>'
    )
    box_w, box_h, gap = 204, 68, 22
    sx, sy = 18, 34
    for i, node in enumerate(chain[:4]):
        bx = sx + i * (box_w + gap)
        c = col_map.get(node.get("color", "cobalt"), COBALT)
        sc = soft_map.get(node.get("color", "cobalt"), COBALT_SOFT)
        parts.append(
            f'<rect x="{bx}" y="{sy}" width="{box_w}" height="{box_h}" rx="8" fill="{sc}" stroke="{c}" stroke-width="1.4"/>'
            f'<rect x="{bx}" y="{sy}" width="{box_w}" height="4" rx="2" fill="{c}"/>'
            f'<text x="{bx + 11}" y="{sy + 20}" font-size="8.6" font-weight="800" fill="{c}">{esc(node.get("step"))}</text>'
            f'<text x="{bx + 11}" y="{sy + 38}" font-size="11.2" font-weight="800" fill="{OBSIDIAN}">{esc(node.get("title"))}</text>'
            f'<text x="{bx + 11}" y="{sy + 55}" font-size="8.8" fill="{MUTED}">{esc(node.get("desc"))}</text>'
        )
        if i < 3:
            ax1 = bx + box_w + 3
            ax2 = bx + box_w + gap - 5
            ay = sy + box_h / 2
            parts.append(
                f'<line x1="{ax1}" y1="{ay}" x2="{ax2}" y2="{ay}" stroke="{OBSIDIAN}" stroke-width="1.8"/>'
                f'<polygon points="{ax2},{ay-4.5} {ax2+6},{ay} {ax2},{ay+4.5}" fill="{OBSIDIAN}"/>'
            )

    # Bottom: Visual Frequency Allocation Map (20Hz -> 20kHz)
    by = 126
    parts.append(
        f'<text x="18" y="{by - 6}" font-size="10.5" font-weight="800" fill="{OBSIDIAN}">② 现代电子音乐频谱空间建筑图（为什么必须拆掉钢琴左手根音？）</text>'
    )
    total_w = w - 36
    cur_x = 18.0
    total_pct = sum(float(b.get("pct", 25)) for b in bands) or 100.0
    for i, b in enumerate(bands[:4]):
        bw = (float(b.get("pct", 25)) / total_pct) * total_w
        c = col_map.get(b.get("color", "teal"), TEAL)
        sc = soft_map.get(b.get("color", "teal"), TEAL_SOFT)
        pad = 3 if i < len(bands[:4]) - 1 else 0
        rw = bw - pad
        parts.append(
            f'<rect x="{cur_x:.1f}" y="{by + 2}" width="{rw:.1f}" height="78" rx="7" fill="{WHITE}" stroke="{c}" stroke-width="1.3"/>'
            f'<rect x="{cur_x:.1f}" y="{by + 2}" width="{rw:.1f}" height="21" rx="6" fill="{c}"/>'
            f'<rect x="{cur_x:.1f}" y="{by + 16}" width="{rw:.1f}" height="7" fill="{c}"/>'
            f'<text x="{cur_x + rw/2:.1f}" y="{by + 16}" font-size="9.2" font-weight="800" text-anchor="middle" fill="{WHITE}">{esc(b.get("range"))}</text>'
            f'<text x="{cur_x + rw/2:.1f}" y="{by + 42}" font-size="10" font-weight="800" text-anchor="middle" fill="{OBSIDIAN}">{esc(b.get("owner"))}</text>'
            f'<text x="{cur_x + rw/2:.1f}" y="{by + 62}" font-size="8.5" text-anchor="middle" fill="{MUTED}">{esc(b.get("role"))}</text>'
        )
        cur_x += bw

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" height="auto" font-family="Microsoft YaHei, Segoe UI, sans-serif">
  <rect x="0" y="0" width="{w}" height="{h}" rx="10" fill="{WHITE}" stroke="{HAIRLINE}" stroke-width="1.2"/>
  {"".join(parts)}
</svg>'''


# ==============================================================================
# CHART 2 (PAGE 2): PIANO KEYBOARD VOICING + VOICE LEADING + SUB BASS STRIP
# ==============================================================================
def draw_studio_piano_row(
    x0: float,
    y0: float,
    width: float,
    height: float,
    v: dict,
    prev_lh_midis: set,
    min_midi: int,
    max_midi: int,
) -> str:
    lh_notes = v.get("lh", [])
    rh_notes = v.get("rh", [])
    sub_note = v.get("sub_root", "")
    lh_set = {note_to_midi(n): n for n in lh_notes}
    rh_set = {note_to_midi(n): n for n in rh_notes}

    white_midis = [m for m in range(min_midi, max_midi + 1) if (m % 12) not in IS_BLACK]
    n_white = max(len(white_midis), 1)
    # Reserve left pill for Sub Bass Root badge
    sub_w = 78
    kb_x = x0 + sub_w + 8
    kb_w = width - sub_w - 8
    kw = kb_w / n_white
    kb_y = y0 + 25
    kb_h = height - 29
    bk_w = kw * 0.62
    bk_h = kb_h * 0.59

    parts = []
    # Top Chord Header
    parts.append(
        f'<text x="{x0}" y="{y0 + 16}" font-size="12.5" font-weight="800" fill="{OBSIDIAN}">{esc(v.get("chord"))}</text>'
        f'<rect x="{x0 + 188}" y="{y0 + 4}" width="44" height="16" rx="4" fill="{TEAL_SOFT}" stroke="{TEAL}" stroke-width="0.8"/>'
        f'<text x="{x0 + 210}" y="{y0 + 15.5}" font-size="9.2" font-weight="800" text-anchor="middle" fill="{TEAL}">{esc(v.get("function"))}</text>'
        f'<text x="{x0 + 244}" y="{y0 + 15.5}" font-size="9.4" font-weight="700" fill="{VIOLET}">{esc(v.get("vl_badge", ""))}</text>'
        f'<text x="{x0 + width}" y="{y0 + 15.5}" font-size="9.4" text-anchor="end" fill="{MUTED}">{esc(v.get("intervals"))}</text>'
    )

    # Left Sub Bass Box
    parts.append(
        f'<rect x="{x0}" y="{kb_y:.1f}" width="{sub_w}" height="{kb_h:.1f}" rx="6" fill="{OBSIDIAN}"/>'
        f'<text x="{x0 + sub_w/2:.1f}" y="{kb_y + 18:.1f}" font-size="7.8" font-weight="700" text-anchor="middle" fill="#94A3B8">SUB BASS</text>'
        f'<text x="{x0 + sub_w/2:.1f}" y="{kb_y + 39:.1f}" font-size="14" font-weight="800" text-anchor="middle" fill="#38BDF8">{esc(sub_note or "Root")}</text>'
        f'<text x="{x0 + sub_w/2:.1f}" y="{kb_y + kb_h - 6:.1f}" font-size="7.2" text-anchor="middle" fill="#CBD5E1">独立单声道</text>'
    )

    # White Keys
    white_x = {}
    for idx, m in enumerate(white_midis):
        kx = kb_x + idx * kw
        white_x[m] = kx
        fill = WHITE
        text_fill = MUTED
        dot_label = None
        is_common = False
        if m in lh_set and m in rh_set:
            fill = TEAL
            text_fill = WHITE
            dot_label = rh_set[m]
        elif m in lh_set:
            fill = COBALT
            text_fill = WHITE
            dot_label = lh_set[m]
            is_common = m in prev_lh_midis
        elif m in rh_set:
            fill = ORANGE
            text_fill = WHITE
            dot_label = rh_set[m]

        parts.append(
            f'<rect x="{kx:.2f}" y="{kb_y:.1f}" width="{kw:.2f}" height="{kb_h:.1f}" '
            f'rx="2" fill="{fill}" stroke="#C9C2B6" stroke-width="0.75"/>'
        )
        if m % 12 == 0 and dot_label is None:
            oct_n = (m // 12) - 1
            parts.append(
                f'<text x="{kx + kw/2:.2f}" y="{kb_y + kb_h - 4:.1f}" font-size="7.2" '
                f'text-anchor="middle" fill="#9AA5B1">C{oct_n}</text>'
            )
        if dot_label:
            parts.append(
                f'<text x="{kx + kw/2:.2f}" y="{kb_y + kb_h - 5:.1f}" font-size="8.2" font-weight="800" '
                f'text-anchor="middle" fill="{text_fill}">{esc(dot_label[:-1])}</text>'
            )
            if is_common:
                parts.append(
                    f'<circle cx="{kx + kw/2:.2f}" cy="{kb_y + kb_h - 21:.1f}" r="3.4" fill="#A7F3D0" stroke="{OBSIDIAN}" stroke-width="0.6"/>'
                )

    # Black Keys
    for m in range(min_midi, max_midi + 1):
        if (m % 12) in IS_BLACK:
            prev_white = m - 1
            if prev_white not in white_x:
                continue
            bx = white_x[prev_white] + kw - bk_w * 0.5
            fill = "#1E2530"
            dot_label = None
            is_common = False
            if m in lh_set and m in rh_set:
                fill = TEAL
                dot_label = rh_set[m]
            elif m in lh_set:
                fill = COBALT
                dot_label = lh_set[m]
                is_common = m in prev_lh_midis
            elif m in rh_set:
                fill = ORANGE
                dot_label = rh_set[m]

            parts.append(
                f'<rect x="{bx:.2f}" y="{kb_y:.1f}" width="{bk_w:.2f}" height="{bk_h:.1f}" '
                f'rx="2" fill="{fill}" stroke="{OBSIDIAN}" stroke-width="0.7"/>'
            )
            if dot_label:
                ring = "#A7F3D0" if is_common else WHITE
                parts.append(
                    f'<circle cx="{bx + bk_w/2:.2f}" cy="{kb_y + bk_h - 9:.1f}" r="4.5" fill="{ring}"/>'
                    f'<text x="{bx + bk_w/2:.2f}" y="{kb_y + bk_h - 6.3:.1f}" font-size="6.4" font-weight="800" '
                    f'text-anchor="middle" fill="{OBSIDIAN}">{esc(dot_label[:-1])}</text>'
                )

    return "\n".join(parts)


def build_chart2_piano_voicing(data: dict) -> str:
    voicings = data.get("chord_voicings", [])[:4]
    all_midis = [note_to_midi(n) for v in voicings for n in v.get("lh", []) + v.get("rh", [])]
    lo = min(all_midis) if all_midis else 48
    hi = max(all_midis) if all_midis else 79
    min_oct = max(2, (lo // 12) - 1)
    max_oct = min(6, (hi // 12) - 1)
    if max_oct - min_oct < 2:
        max_oct = min(6, min_oct + 2)
    min_midi = (min_oct + 1) * 12
    max_midi = (max_oct + 1) * 12 + 11

    row_h = 88
    header_h = 44
    footer_h = 26
    w = 920
    h = header_h + len(voicings) * row_h + footer_h

    blocks = []
    prev_lh = set()
    for idx, v in enumerate(voicings):
        ry = header_h + idx * row_h
        blocks.append(draw_studio_piano_row(18, ry, w - 36, row_h - 6, v, prev_lh, min_midi, max_midi))
        prev_lh = {note_to_midi(n) for n in v.get("lh", [])}

    prog_title = data.get("harmony", {}).get("progression_summary", "核心爵士和弦进行")
    short_prog = prog_title.split("(")[0].strip()
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" height="auto" font-family="Microsoft YaHei, Segoe UI, sans-serif">
  <rect x="0" y="0" width="{w}" height="{h}" rx="10" fill="{WHITE}" stroke="{HAIRLINE}" stroke-width="1.2"/>
  <rect x="0" y="0" width="{w}" height="36" rx="10" fill="{OBSIDIAN}"/>
  <rect x="0" y="26" width="{w}" height="10" fill="{OBSIDIAN}"/>
  <text x="18" y="23" font-size="11.6" font-weight="800" fill="{WHITE}">图 2｜爵士 Voicing 键位 × Sub Bass 分离 · {esc(short_prog)}</text>
  <circle cx="{w - 292}" cy="18" r="4.5" fill="{COBALT}" stroke="{WHITE}" stroke-width="0.9"/>
  <text x="{w - 283}" y="21.5" font-size="9.5" fill="#E2E8F0">左手 LH</text>
  <circle cx="{w - 216}" cy="18" r="4.5" fill="{ORANGE}" stroke="{WHITE}" stroke-width="0.9"/>
  <text x="{w - 207}" y="21.5" font-size="9.5" fill="#E2E8F0">右手 RH</text>
  <circle cx="{w - 138}" cy="18" r="4.5" fill="#A7F3D0" stroke="{OBSIDIAN}" stroke-width="0.9"/>
  <text x="{w - 129}" y="21.5" font-size="9.5" fill="#A7F3D0">共同音锚点(不动)</text>
  {"".join(blocks)}
  <text x="18" y="{h - 8}" font-size="9" fill="{MUTED}">读图法则：左侧黑框为独立 Mono Sub Bass 根音；键面上的浅绿圆点代表与上一个和弦完全共享的“手指不动锚点”，确保极致丝滑声部导进。</text>
</svg>'''


# ==============================================================================
# CHART 3 (PAGE 3): SERUM 2 SIGNAL ARCHITECTURE + ADSR + FILTER SLOPE CURVE
# ==============================================================================
def build_chart3_synth_architecture(data: dict) -> str:
    synth = data.get("synth_diagram", {})
    nodes = synth.get("signal_nodes", [])[:4]
    mods = synth.get("mod_routes", [])[:4]
    amp_env = synth.get("amp_env", {"a": 24, "d": 480, "s": 74, "r": 720})
    flt_env = synth.get("flt_env", {"a": 55, "d": 620, "s": 32, "r": 540})
    flt_info = synth.get("filter_curve", {"cutoff_hz": "620 Hz", "slope": "18 dB/oct", "res": "16%", "hpf_hz": "140 Hz"})
    patch_title = synth.get("patch_name", "Serum 2 信号架构")

    w, h = 920, 290
    colors = [COBALT, TEAL, ORANGE, VIOLET]
    flow_svg = []
    box_w, box_h, gap = 114, 58, 17
    sx, sy = 18, 56
    for i, node in enumerate(nodes):
        bx = sx + i * (box_w + gap)
        c = colors[i % len(colors)]
        flow_svg.append(
            f'<rect x="{bx}" y="{sy}" width="{box_w}" height="{box_h}" rx="7" fill="{PAPER}" stroke="{c}" stroke-width="1.5"/>'
            f'<rect x="{bx}" y="{sy}" width="{box_w}" height="19" rx="6" fill="{c}"/>'
            f'<rect x="{bx}" y="{sy + 12}" width="{box_w}" height="7" fill="{c}"/>'
            f'<text x="{bx + box_w/2:.1f}" y="{sy + 13}" font-size="9.8" font-weight="800" text-anchor="middle" fill="{WHITE}">{esc(node.get("name"))}</text>'
            f'<text x="{bx + box_w/2:.1f}" y="{sy + 34}" font-size="8.8" font-weight="700" text-anchor="middle" fill="{OBSIDIAN}">{esc(node.get("detail"))}</text>'
            f'<text x="{bx + box_w/2:.1f}" y="{sy + 48}" font-size="8.1" text-anchor="middle" fill="{MUTED}">{esc(node.get("sub"))}</text>'
        )
        if i < len(nodes) - 1:
            ax1, ax2, ay = bx + box_w + 2, bx + box_w + gap - 4, sy + box_h / 2
            flow_svg.append(
                f'<line x1="{ax1}" y1="{ay}" x2="{ax2}" y2="{ay}" stroke="{OBSIDIAN}" stroke-width="1.5"/>'
                f'<polygon points="{ax2},{ay-3.8} {ax2+5},{ay} {ax2},{ay+3.8}" fill="{OBSIDIAN}"/>'
            )

    # Mod Matrix
    my0 = 135
    flow_svg.append(f'<text x="18" y="{my0 - 5}" font-size="10.2" font-weight="800" fill="{OBSIDIAN}">Mod Matrix 调制矩阵（让数字合成器像真钢琴一样“有生命”）</text>')
    for idx, m in enumerate(mods):
        ry = my0 + 4 + idx * 33
        c = colors[idx % len(colors)]
        flow_svg.append(
            f'<rect x="18" y="{ry}" width="508" height="27" rx="5" fill="{PAPER}" stroke="{HAIRLINE}" stroke-width="0.9"/>'
            f'<rect x="23" y="{ry + 4}" width="80" height="19" rx="4" fill="{c}"/>'
            f'<text x="63" y="{ry + 17}" font-size="8.8" font-weight="800" text-anchor="middle" fill="{WHITE}">{esc(m.get("src"))}</text>'
            f'<text x="112" y="{ry + 17.5}" font-size="11" font-weight="800" fill="{ORANGE}">→</text>'
            f'<text x="128" y="{ry + 17}" font-size="9.5" font-weight="800" fill="{OBSIDIAN}">{esc(m.get("dst"))}</text>'
            f'<text x="518" y="{ry + 17}" font-size="8.8" font-weight="700" text-anchor="end" fill="{TEAL}">{esc(m.get("amt"))}</text>'
        )

    # Right-Top: Dual ADSR Plot
    px, py, pw, ph = 548, 56, 354, 112
    def env_pts(ed):
        a = max(5, min(500, float(ed.get("a", 20))))
        d = max(40, min(1500, float(ed.get("d", 400))))
        s = max(0, min(100, float(ed.get("s", 60))))
        r = max(40, min(1500, float(ed.get("r", 500))))
        xa = px + 12 + (math.log10(a + 10) / 2.8) * 68
        xd = xa + 28 + (d / 1500.0) * 84
        xs = min(px + pw - 78, xd + 54)
        xr = min(px + pw - 10, xs + 22 + (r / 1500.0) * 56)
        yb, yt = py + ph - 22, py + 22
        ys = yb - (s / 100.0) * (yb - yt)
        return [(px + 10, yb), (xa, yt), (xd, ys), (xs, ys), (xr, yb)]

    ap = env_pts(amp_env)
    fp = env_pts(flt_env)
    ap_str = " ".join(f"{x:.1f},{y:.1f}" for x, y in ap)
    fp_str = " ".join(f"{x:.1f},{y:.1f}" for x, y in fp)
    ap_area = ap_str + f" {ap[-1][0]:.1f},{py+ph-22} {ap[0][0]:.1f},{py+ph-22}"

    # Right-Bottom: Filter Frequency Response Curve (HPF 140Hz + LPF Cutoff w/ Resonance Peak)
    fx, fy, fw, fh = 548, 178, 354, 96
    f_base = fy + fh - 16
    f_top = fy + 28
    # Draw smooth bandpass-like window: HPF rolloff on left -> warm plateau -> resonance bump -> LPF slope
    curve_d = (
        f"M {fx+14},{f_base} "
        f"C {fx+34},{f_base} {fx+42},{f_top+6} {fx+66},{f_top+6} "
        f"L {fx+175},{f_top+6} "
        f"Q {fx+204},{f_top-12} {fx+220},{f_top+10} "
        f"C {fx+245},{f_top+34} {fx+272},{f_base-4} {fx+336},{f_base}"
    )
    curve_fill = curve_d + f" L {fx+336},{f_base} L {fx+14},{f_base} Z"

    right_svg = f'''
  <rect x="{px}" y="{py}" width="{pw}" height="{ph}" rx="8" fill="{PAPER}" stroke="{HAIRLINE}" stroke-width="1"/>
  <text x="{px+10}" y="{py+14}" font-size="9.2" font-weight="800" fill="{OBSIDIAN}">双包络时间轮廓（ADSR：音量 vs 滤波开合）</text>
  <line x1="{px+10}" y1="{py+ph-22}" x2="{px+pw-10}" y2="{py+ph-22}" stroke="#CBD5E1" stroke-width="1"/>
  <polygon points="{ap_area}" fill="{COBALT}" opacity="0.12"/>
  <polyline points="{ap_str}" fill="none" stroke="{COBALT}" stroke-width="2.4" stroke-linejoin="round"/>
  <polyline points="{fp_str}" fill="none" stroke="{ORANGE}" stroke-width="2.2" stroke-dasharray="5,3" stroke-linejoin="round"/>
  <text x="{px+10}" y="{py+ph-6}" font-size="8.1" font-weight="700" fill="{COBALT}">━ Amp: A{amp_env.get("a")} D{amp_env.get("d")} S{amp_env.get("s")}% R{amp_env.get("r")}</text>
  <text x="{px+pw-10}" y="{py+ph-6}" font-size="8.1" font-weight="700" text-anchor="end" fill="{ORANGE}">┅ Flt: A{flt_env.get("a")} D{flt_env.get("d")} S{flt_env.get("s")}% R{flt_env.get("r")}</text>

  <rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" rx="8" fill="{OBSIDIAN}"/>
  <text x="{fx+11}" y="{fy+15}" font-size="9.0" font-weight="800" fill="#F8FAFC">滤波器频响雕塑（安全低切 + 温暖中频 + 泛音滚降）</text>
  <line x1="{fx+14}" y1="{f_base}" x2="{fx+fw-14}" y2="{f_base}" stroke="#334155" stroke-width="1"/>
  <path d="{curve_fill}" fill="{TEAL}" opacity="0.22"/>
  <path d="{curve_d}" fill="none" stroke="#2DD4BF" stroke-width="2.3"/>
  <circle cx="{fx+204}" cy="{f_top-1}" r="3.5" fill="{ORANGE}"/>
  <text x="{fx+56}" y="{f_base+11}" font-size="7.6" font-weight="700" text-anchor="middle" fill="#F87171">HPF {esc(flt_info.get("hpf_hz"))}</text>
  <text x="{fx+206}" y="{f_base+11}" font-size="7.6" font-weight="700" text-anchor="middle" fill="#FBBF24">Cutoff {esc(flt_info.get("cutoff_hz"))} (Res {esc(flt_info.get("res"))})</text>
  <text x="{fx+316}" y="{f_base+11}" font-size="7.6" text-anchor="end" fill="#94A3B8">{esc(flt_info.get("slope"))}</text>
'''

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" height="auto" font-family="Microsoft YaHei, Segoe UI, sans-serif">
  <rect x="0" y="0" width="{w}" height="{h}" rx="10" fill="{WHITE}" stroke="{HAIRLINE}" stroke-width="1.2"/>
  <rect x="0" y="0" width="{w}" height="36" rx="10" fill="{OBSIDIAN}"/>
  <rect x="0" y="26" width="{w}" height="10" fill="{OBSIDIAN}"/>
  <text x="18" y="23" font-size="12.2" font-weight="800" fill="{WHITE}">图 3｜Serum 2 信号架构 · ADSR 包络 · 滤波器频响雕塑 · {esc(patch_title)}</text>
  <text x="18" y="49" font-size="9.5" font-weight="700" fill="{MUTED}">核心音频信号流（Oscillator → Filter → Bus FX）</text>
  {"".join(flow_svg)}
  {right_svg}
</svg>'''


# ==============================================================================
# CHART 4 (PAGE 4): ABLETON LIVE GROOVE GRID + 8-BAR EMOTIONAL ENERGY ARC
# ==============================================================================
def build_chart4_ableton_groove(data: dict) -> str:
    groove = data.get("ableton_groove", {})
    tracks = groove.get("tracks", [])
    title = groove.get("title", "Ableton Live 16-Step 律动微偏移与情绪能量弧")
    bpm_note = groove.get("bpm_swing", "132 BPM · Swing 58%")
    energy_arc = groove.get("energy_arc", [
        {"bar": "Bar 1–2", "label": "仅留和弦与人声（低频留白蓄力）", "lvl": 38},
        {"bar": "Bar 3–4", "label": "Sub Bass 滑入 + Macro 1 缓慢打开滤波", "lvl": 68},
        {"bar": "Bar 5–6", "label": "UKG 2-Step 鼓组进入 + ShaperBox 侧链呼吸", "lvl": 92},
        {"bar": "Bar 7–8", "label": "Fm11 低音坠落 + 混响 Wash-Out 循环回拉", "lvl": 80},
    ])

    color_map = {"navy": OBSIDIAN, "indigo": COBALT, "cobalt": COBALT, "teal": TEAL, "amber": ORANGE, "orange": ORANGE, "coral": ROSE, "plum": VIOLET, "violet": VIOLET}

    w = 920
    arc_h = 56
    row_h = 31
    top_y = 44 + arc_h + 24
    sc_h = 42
    h = top_y + len(tracks) * row_h + sc_h + 18

    label_x = 18
    grid_x = 152
    offset_col_w = 126
    grid_w = w - grid_x - offset_col_w - 16
    step_w = grid_w / 16.0

    parts = []
    # Top Emotional Energy Arc Strip (4 stages across 8 bars)
    ay = 44
    stage_w = (w - 36) / 4.0
    arc_cols = [COBALT, TEAL, ORANGE, VIOLET]
    for i, seg in enumerate(energy_arc[:4]):
        sx = 18 + i * stage_w
        c = arc_cols[i % 4]
        lvl = max(15, min(100, int(seg.get("lvl", 50))))
        bar_w = (stage_w - 16) * (lvl / 100.0)
        parts.append(
            f'<rect x="{sx + 2:.1f}" y="{ay}" width="{stage_w - 6:.1f}" height="{arc_h - 4}" rx="6" fill="{PAPER}" stroke="{HAIRLINE}" stroke-width="0.9"/>'
            f'<text x="{sx + 10:.1f}" y="{ay + 15}" font-size="8.6" font-weight="800" fill="{c}">{esc(seg.get("bar"))} · 能量 {lvl}%</text>'
            f'<text x="{sx + 10:.1f}" y="{ay + 30}" font-size="8.2" fill="{INK}">{esc(seg.get("label"))}</text>'
            f'<rect x="{sx + 10:.1f}" y="{ay + 38}" width="{stage_w - 22:.1f}" height="6" rx="3" fill="#E2DDD3"/>'
            f'<rect x="{sx + 10:.1f}" y="{ay + 38}" width="{bar_w:.1f}" height="6" rx="3" fill="{c}"/>'
        )

    # 16-Step Columns
    for s in range(16):
        sx = grid_x + s * step_w
        is_beat = (s % 4 == 0)
        bg = "#EFECE4" if (s // 4) % 2 == 0 else "#FAF8F3"
        parts.append(
            f'<rect x="{sx:.1f}" y="{top_y - 18}" width="{step_w:.1f}" height="{len(tracks)*row_h + 18}" fill="{bg}" opacity="0.72"/>'
        )
        lbl = f"{(s//4)+1}.{(s%4)+1}" if is_beat else f"{s+1}"
        parts.append(
            f'<text x="{sx + step_w/2:.1f}" y="{top_y - 5}" font-size="8.6" font-weight="{"800" if is_beat else "500"}" '
            f'text-anchor="middle" fill="{OBSIDIAN if is_beat else MUTED}">{lbl}</text>'
        )

    # Track rows (Ableton Clip Style)
    for idx, tr in enumerate(tracks):
        ry = top_y + idx * row_h
        col = color_map.get(str(tr.get("color", "cobalt")).lower(), COBALT)
        parts.append(
            f'<line x1="16" y1="{ry + row_h}" x2="{w - 16}" y2="{ry + row_h}" stroke="{HAIRLINE}" stroke-width="0.8"/>'
            f'<rect x="{label_x}" y="{ry + 7}" width="5" height="{row_h - 14}" rx="2" fill="{col}"/>'
            f'<text x="{label_x + 10}" y="{ry + 19.5}" font-size="10" font-weight="800" fill="{OBSIDIAN}">{esc(tr.get("name"))}</text>'
            f'<text x="{w - 18}" y="{ry + 19.5}" font-size="8.8" font-weight="700" text-anchor="end" fill="{col}">{esc(tr.get("offset", ""))}</text>'
        )
        steps = tr.get("steps", [])
        accents = set(tr.get("accents", []))
        for s in range(1, 17):
            sx = grid_x + (s - 1) * step_w + 3
            if s in steps:
                nudge = 3.0 if ("+" in str(tr.get("offset", "")) and s % 2 == 0) else 0.0
                op = "0.95" if (not accents or s in accents) else "0.48"
                parts.append(
                    f'<rect x="{sx + nudge:.1f}" y="{ry + 5.5}" width="{step_w - 6:.1f}" height="{row_h - 11}" '
                    f'rx="4" fill="{col}" opacity="{op}"/>'
                )
            else:
                parts.append(
                    f'<rect x="{sx:.1f}" y="{ry + 10.5}" width="{step_w - 6:.1f}" height="{row_h - 21}" '
                    f'rx="2" fill="#E3DDD2" opacity="0.45"/>'
                )

    # Sidechain Ducking Curve
    scy = top_y + len(tracks) * row_h + 8
    sc_steps = groove.get("sidechain_steps", [1, 7, 11])
    path_pts = []
    for s in range(16):
        sx = grid_x + s * step_w
        if (s + 1) in sc_steps:
            path_pts.append(f"L {sx:.1f},{scy + 31}")
            path_pts.append(f"Q {sx + step_w*0.55:.1f},{scy + 10} {sx + step_w:.1f},{scy + 5}")
        else:
            path_pts.append(f"L {sx + step_w:.1f},{scy + 5}")
    d_path = f"M {grid_x:.1f},{scy + 5} " + " ".join(path_pts)
    parts.append(
        f'<text x="{label_x + 10}" y="{scy + 22}" font-size="9.6" font-weight="800" fill="{TEAL}">ShaperBox 3 侧链</text>'
        f'<rect x="{grid_x}" y="{scy}" width="{grid_w}" height="35" rx="5" fill="{TEAL_SOFT}" stroke="{TEAL}" stroke-opacity="0.35" stroke-width="0.9"/>'
        f'<path d="{d_path}" fill="none" stroke="{TEAL}" stroke-width="2.3"/>'
        f'<text x="{w - 18}" y="{scy + 22}" font-size="8.6" font-weight="700" text-anchor="end" fill="{TEAL}">Kick 触发低频闪避</text>'
    )

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" height="auto" font-family="Microsoft YaHei, Segoe UI, sans-serif">
  <rect x="0" y="0" width="{w}" height="{h}" rx="10" fill="{WHITE}" stroke="{HAIRLINE}" stroke-width="1.2"/>
  <rect x="0" y="0" width="{w}" height="36" rx="10" fill="{OBSIDIAN}"/>
  <rect x="0" y="26" width="{w}" height="10" fill="{OBSIDIAN}"/>
  <text x="18" y="23" font-size="12.2" font-weight="800" fill="{WHITE}">图 4｜{esc(title)}</text>
  <text x="{w - 18}" y="23" font-size="10" font-weight="700" text-anchor="end" fill="#FDBA74">{esc(bpm_note)}</text>
  {"".join(parts)}
</svg>'''


# ==============================================================================
# CHART 5 (PAGE 5): 6-AXIS SKILL RADAR + CLOSED-LOOP DELIBERATE PRACTICE TIMELINE
# ==============================================================================
def build_chart5_skill_practice(data: dict) -> str:
    axes = data.get("skill_axes", [])
    blocks = data.get("practice_blocks", [])
    w, h = 920, 318

    cx, cy, max_r = 186, 162, 76
    n = max(len(axes), 6)
    radar_parts = []
    for lvl in (0.25, 0.5, 0.75, 1.0):
        pts = [
            f"{cx + max_r * lvl * math.cos(-math.pi/2 + i*(2*math.pi/n)):.1f},{cy + max_r * lvl * math.sin(-math.pi/2 + i*(2*math.pi/n)):.1f}"
            for i in range(n)
        ]
        radar_parts.append(f'<polygon points="{" ".join(pts)}" fill="none" stroke="#DDD6C8" stroke-width="0.9"/>')

    prev_pts, curr_pts = [], []
    for i, ax in enumerate(axes[:6]):
        ang = -math.pi / 2 + i * (2 * math.pi / n)
        ex, ey = cx + max_r * math.cos(ang), cy + max_r * math.sin(ang)
        radar_parts.append(f'<line x1="{cx}" y1="{cy}" x2="{ex:.1f}" y2="{ey:.1f}" stroke="#E3DCD0" stroke-width="0.8"/>')
        p_val = max(5, min(100, float(ax.get("prev_score", 30)))) / 100.0
        c_val = max(5, min(100, float(ax.get("curr_score", 35)))) / 100.0
        prev_pts.append(f"{cx + max_r * p_val * math.cos(ang):.1f},{cy + max_r * p_val * math.sin(ang):.1f}")
        curr_pts.append(f"{cx + max_r * c_val * math.cos(ang):.1f},{cy + max_r * c_val * math.sin(ang):.1f}")
        lx = cx + (max_r + 18) * math.cos(ang)
        ly = cy + (max_r + 16) * math.sin(ang) + 3
        anchor = "start" if math.cos(ang) > 0.35 else ("end" if math.cos(ang) < -0.35 else "middle")
        radar_parts.append(
            f'<text x="{lx:.1f}" y="{ly:.1f}" font-size="9.0" font-weight="800" text-anchor="{anchor}" fill="{OBSIDIAN}">{esc(ax.get("name"))} ({int(ax.get("curr_score",0))})</text>'
        )

    if prev_pts:
        radar_parts.append(f'<polygon points="{" ".join(prev_pts)}" fill="{COBALT}" fill-opacity="0.10" stroke="{COBALT}" stroke-dasharray="4,3" stroke-width="1.6"/>')
    if curr_pts:
        radar_parts.append(f'<polygon points="{" ".join(curr_pts)}" fill="{ORANGE}" fill-opacity="0.22" stroke="{ORANGE}" stroke-width="2.3"/>')
    radar_parts.append(
        f'<line x1="60" y1="296" x2="82" y2="296" stroke="{COBALT}" stroke-dasharray="4,3" stroke-width="1.8"/>'
        f'<text x="88" y="299" font-size="8.8" fill="{MUTED}">昨日基线</text>'
        f'<line x1="176" y1="296" x2="198" y2="296" stroke="{ORANGE}" stroke-width="2.2"/>'
        f'<text x="204" y="299" font-size="8.8" fill="{MUTED}">完成本课目标</text>'
    )

    rx, ry, rw = 398, 56, 504
    timeline_parts = [f'<text x="{rx}" y="{ry - 5}" font-size="10.4" font-weight="800" fill="{OBSIDIAN}">四阶段闭环刻意练习轴（听觉锚定 → 肌肉拆解 → 声学实验 → 作品产出）</text>']
    b_colors = [COBALT, TEAL, ORANGE, VIOLET]
    for i, blk in enumerate(blocks[:4]):
        by = ry + 5 + i * 61
        col = b_colors[i % 4]
        t_lines = wrap_cjk(blk.get("task", ""), max_units=38.0)[:2]
        l1 = t_lines[0] if len(t_lines) > 0 else ""
        l2 = t_lines[1] if len(t_lines) > 1 else ""
        timeline_parts.append(
            f'<rect x="{rx}" y="{by}" width="{rw}" height="54" rx="7" fill="{PAPER}" stroke="{HAIRLINE}" stroke-width="1"/>'
            f'<rect x="{rx}" y="{by}" width="6" height="54" rx="3" fill="{col}"/>'
            f'<rect x="{rx + 14}" y="{by + 14}" width="64" height="25" rx="5" fill="{col}"/>'
            f'<text x="{rx + 46}" y="{by + 30}" font-size="9.6" font-weight="800" text-anchor="middle" fill="{WHITE}">{esc(blk.get("duration"))}</text>'
            f'<text x="{rx + 90}" y="{by + 18}" font-size="9.8" font-weight="800" fill="{OBSIDIAN}">{esc(blk.get("stage"))}</text>'
            f'<text x="{rx + 90}" y="{by + 33}" font-size="8.6" fill="{MUTED}">{esc(l1)}</text>'
            f'<text x="{rx + 90}" y="{by + 46}" font-size="8.6" fill="{MUTED}">{esc(l2)}</text>'
        )

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" height="auto" font-family="Microsoft YaHei, Segoe UI, sans-serif">
  <rect x="0" y="0" width="{w}" height="{h}" rx="10" fill="{WHITE}" stroke="{HAIRLINE}" stroke-width="1.2"/>
  <rect x="0" y="0" width="{w}" height="36" rx="10" fill="{OBSIDIAN}"/>
  <rect x="0" y="26" width="{w}" height="10" fill="{OBSIDIAN}"/>
  <text x="18" y="23" font-size="12.2" font-weight="800" fill="{WHITE}">图 5｜六维制作人能力跃迁雷达 × 闭环刻意练习蓝图</text>
  {"".join(radar_parts)}
  {"".join(timeline_parts)}
</svg>'''


# ==============================================================================
# MARKDOWN RENDERER (COMPLETE SELF-CONTAINED STUDY GUIDE)
# ==============================================================================
def render_markdown(data: dict) -> str:
    meta = data.get("meta", {})
    bridge = data.get("learning_bridge", {})
    vibe = data.get("fred_vibe", {})
    lenses = data.get("multi_angle_lenses", [])
    harm = data.get("harmony", {})
    pitfalls = data.get("pitfalls", [])
    synth = data.get("synth_lab", {})
    analogies = synth.get("piano_synth_analogies", [])
    ableton = data.get("ableton_lab", {})
    ab_exp = data.get("ab_experiments", [])
    practice = data.get("practice", {})

    lines = [
        f"# {meta.get('headline', '电子音乐及爵士音乐技术')}",
        "",
        f"> **课程坐标**：`{meta.get('day_code')}`（第 {meta.get('day_num')}/30 课） · 悉尼日期 `{meta.get('local_date')}` · 调性与速度 `{meta.get('key_bpm')}`",
        f"> **所属模块**：{meta.get('module_name')}",
        f"> **承上启下**：{bridge.get('prev', '')} → **【今日核心】{bridge.get('today', '')}** → {bridge.get('next', '')}",
        f"> **绑定教材**：{meta.get('book_ref')}",
        f"> **实战音源**：{meta.get('gear_used')}",
        "",
        "---",
        "",
        "## Part 1｜全局学习脉络与四维大师视角（System & Multi-Angle Coaching）",
        "",
        f"**今日核心命题**：「{vibe.get('core_thesis', '')}」",
        "",
        vibe.get("master_monologue", ""),
        "",
        "### 四维大师多角度拆解（同一课题的 4 种听觉与手感坐标系）",
    ]
    for ln in lenses:
        lines.append(f"- **{ln.get('angle')}（{ln.get('subtitle', '')}）**：{ln.get('insight')}")

    lines += [
        "",
        "---",
        "",
        "## Part 2｜20 年钢琴手的爵士和声实验室（Jazz Harmony & Voice Leading）",
        "",
        f"**和声核心课题**：{harm.get('topic', '')}",
        "",
        f"**从独奏钢琴到电子声场的思维升级**：{harm.get('piano_to_electronic_shift', '')}",
        "",
        "| 和弦 | 功能 | 独立 Sub 根音 | 左手（LH） | 右手（RH） | 声部导进（Voice Leading）与手感要点 |",
        "| :--- | :--- | :--- | :--- | :--- | :--- |",
    ]
    for v in data.get("chord_voicings", []):
        lines.append(
            f"| **{v.get('chord')}** | `{v.get('function')}` | `{v.get('sub_root', '')}` | `{' - '.join(v.get('lh', []))}` | `{' - '.join(v.get('rh', []))}` | {v.get('voice_leading', '')} |"
        )

    lines += [
        "",
        "### 老钢琴手最容易踩的坑 × 大师处方",
    ]
    for pf in pitfalls:
        lines.append(f"- **避坑｜{pf.get('mistake')}** → **大师处方**：{pf.get('fix')}")

    lines += [
        "",
        f"### 12 调肌肉记忆与重配迁移",
        harm.get("reharm_tip", ""),
        "",
        "---",
        "",
        "## Part 3｜《合成器音乐创作法》精读 × 钢琴直觉迁移 × Serum 2 实战",
        "",
        f"**教材核心原理**：{synth.get('book_principle', '')}",
        "",
        "### 钢琴手秒懂合成器：原声钢琴 ↔ Serum 2 直觉类比桥",
        "",
        "| 20 年钢琴直觉元件 | Serum 2 对应模块 | 声学机制与控制目标 |",
        "| :--- | :--- | :--- |",
    ]
    for an in analogies:
        lines.append(f"| **{an.get('piano')}** | `{an.get('synth')}` | {an.get('meaning')} |")

    lines += [
        "",
        "### Serum 2 从 Init 出发精确参数配方",
        "",
        "| 模块 | 参数项 | 精确数值 / 路由 | 声学物理作用 |",
        "| :--- | :--- | :--- | :--- |",
    ]
    for r in synth.get("serum2_params", []):
        lines.append(f"| **{r.get('module')}** | {r.get('param')} | `{r.get('value')}` | {r.get('why')} |")

    lines += ["", "### 本机已安装 VST3 协同叠层方案"]
    for g in synth.get("vst_layering", []):
        lines.append(f"- **{g.get('plugin')}**：{g.get('role')}")

    lines += [
        "",
        "---",
        "",
        "## Part 4｜Ableton Live 情绪编曲、微偏移律动与 A/B 听觉实验",
        "",
        f"**今日工程目标**：{ableton.get('session_goal', '')}",
        "",
    ]
    for i, s in enumerate(ableton.get("steps", []), 1):
        lines.append(f"{i}. **{s.get('title')}**：{s.get('detail')}")

    lines += ["", "### 必做 A/B 对比听觉实验（故意拧错再拧对，永久练出大师耳朵）"]
    for ex in ab_exp:
        lines.append(f"- **{ex.get('name')}**：对比 `{ex.get('state_a')}` vs `{ex.get('state_b')}` → 关键听觉判据：{ex.get('listen_for')}")

    lines += [
        "",
        f"### 混音空间与低频纪律（《电子音乐创作法》联动）",
        ableton.get("mix_tip", ""),
        "",
        "---",
        "",
        "## Part 5｜闭环刻意练习方案、验收清单与原创拓展",
        "",
    ]
    for b in data.get("practice_blocks", []):
        lines.append(f"- **[{b.get('duration')}] {b.get('stage')}**：{b.get('task')}")

    lines += ["", "### 今日打卡验收清单"]
    for c in practice.get("checklist", []):
        lines.append(f"- [ ] {c}")

    lines += [
        "",
        f"### 10 秒制作人听力自测",
        f"- **问题**：{practice.get('quiz', '')}",
        f"- **参考思路**：{practice.get('quiz_hint', '')}",
        "",
        f"### 明日进阶预告",
        practice.get("next_preview", ""),
        "",
    ]
    return "\n".join(lines)


# ==============================================================================
# 5-PAGE STUDIO MONOGRAPH HTML RENDERER
# ==============================================================================
def render_html(data: dict, charts: dict) -> str:
    meta = data.get("meta", {})
    bridge = data.get("learning_bridge", {})
    vibe = data.get("fred_vibe", {})
    lenses = data.get("multi_angle_lenses", [])
    harm = data.get("harmony", {})
    pitfalls = data.get("pitfalls", [])
    synth = data.get("synth_lab", {})
    analogies = synth.get("piano_synth_analogies", [])
    ableton = data.get("ableton_lab", {})
    ab_exp = data.get("ab_experiments", [])
    practice = data.get("practice", {})

    lens_colors = [
        (COBALT, COBALT_SOFT),
        (ORANGE, ORANGE_SOFT),
        (TEAL, TEAL_SOFT),
        (VIOLET, VIOLET_SOFT),
    ]
    lenses_html = "".join(
        f'''<div class="lens-card" style="border-top:3px solid {lens_colors[i%4][0]};background:{lens_colors[i%4][1]};">
          <div class="lens-head">
            <span class="lens-title" style="color:{lens_colors[i%4][0]};">{esc(ln.get("angle"))}</span>
            <span class="lens-sub">{esc(ln.get("subtitle"))}</span>
          </div>
          <div class="lens-body">{fmt_inline(ln.get("insight"))}</div>
        </div>'''
        for i, ln in enumerate(lenses[:4])
    )

    voicing_rows = "".join(
        f'''<tr>
          <td><strong>{esc(v.get("chord"))}</strong></td>
          <td><span class="pill pill-teal">{esc(v.get("function"))}</span></td>
          <td class="mono" style="color:{COBALT};font-weight:700;">{esc(v.get("sub_root", ""))}</td>
          <td class="mono">{esc(" · ".join(v.get("lh", [])))}</td>
          <td class="mono">{esc(" · ".join(v.get("rh", [])))}</td>
          <td>{fmt_inline(v.get("voice_leading", ""))}</td>
        </tr>'''
        for v in data.get("chord_voicings", [])
    )

    pitfalls_html = "".join(
        f'''<div class="pitfall-card">
          <div class="pf-bad">✕ 常见惯性：{esc(p.get("mistake"))}</div>
          <div class="pf-good">✓ 大师处方：{fmt_inline(p.get("fix"))}</div>
        </div>'''
        for p in pitfalls[:2]
    )

    analogy_html = "".join(
        f'''<div class="analogy-item">
          <span class="an-piano">{esc(a.get("piano"))}</span>
          <span class="an-arrow">⇄</span>
          <span class="an-synth">{esc(a.get("synth"))}</span>
          <span class="an-desc">{esc(a.get("meaning"))}</span>
        </div>'''
        for a in analogies[:4]
    )

    serum_rows = "".join(
        f'''<tr>
          <td><span class="pill pill-cobalt">{esc(r.get("module"))}</span></td>
          <td><strong>{esc(r.get("param"))}</strong></td>
          <td class="mono" style="color:{ORANGE};font-weight:700;">{esc(r.get("value"))}</td>
          <td>{fmt_inline(r.get("why"))}</td>
        </tr>'''
        for r in synth.get("serum2_params", [])
    )

    vst_cards = "".join(
        f'''<div class="vst-pill">
          <div class="vst-name">{esc(g.get("plugin"))}</div>
          <div class="vst-role">{fmt_inline(g.get("role"))}</div>
        </div>'''
        for g in synth.get("vst_layering", [])[:4]
    )

    ableton_steps = "".join(
        f'''<div class="step-row">
          <div class="step-badge">0{i}</div>
          <div class="step-content"><strong>{esc(s.get("title"))}：</strong>{fmt_inline(s.get("detail"))}</div>
        </div>'''
        for i, s in enumerate(ableton.get("steps", []), 1)
    )

    ab_html = "".join(
        f'''<div class="ab-card">
          <div class="ab-title">🎧 {esc(ex.get("name"))}</div>
          <div class="ab-vs"><span class="tag-a">A: {esc(ex.get("state_a"))}</span> <span style="color:{MUTED};font-weight:800;">vs</span> <span class="tag-b">B: {esc(ex.get("state_b"))}</span></div>
          <div class="ab-listen"><strong>听什么：</strong>{esc(ex.get("listen_for"))}</div>
        </div>'''
        for ex in ab_exp[:2]
    )

    checklist_html = "".join(
        f'<li><span class="chk-box">☐</span> {fmt_inline(c)}</li>'
        for c in practice.get("checklist", [])
    )

    def page_header(pnum: str, section_name: str) -> str:
        return f'''<div class="run-head">
          <span><strong>FRED AGAIN.. STUDIO MONOGRAPH</strong> · {esc(meta.get("day_code"))} ({esc(meta.get("local_date"))})</span>
          <span>{esc(section_name)} · <strong>{pnum} / 05</strong></span>
        </div>'''

    return f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<title>{esc(meta.get("headline", "电子音乐及爵士音乐技术"))}</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 11.5mm 12mm 12mm 12mm;
  }}
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0;
    padding: 0;
    background: {WHITE};
    color: {INK};
    font-family: "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif;
    font-size: 8.8pt;
    line-height: 1.5;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  .page-break {{ page-break-before: always; break-before: page; }}
  .avoid-break {{ page-break-inside: avoid; break-inside: avoid; }}

  /* Running Header */
  .run-head {{
    display: flex;
    justify-content: space-between;
    font-size: 7.4pt;
    color: {MUTED};
    letter-spacing: 0.4px;
    border-bottom: 1px solid {HAIRLINE};
    padding-bottom: 4px;
    margin-bottom: 8px;
  }}
  .run-head strong {{ color: {OBSIDIAN}; }}

  /* Hero Masthead (Teenage Engineering × Editorial Studio) */
  .masthead {{
    background: {OBSIDIAN};
    color: {WHITE};
    border-radius: 12px;
    padding: 16px 20px 14px 20px;
    margin-bottom: 8px;
    position: relative;
    overflow: hidden;
  }}
  .color-bar {{
    display: flex;
    height: 4px;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 10px;
  }}
  .cb-1 {{ flex: 1; background: {COBALT}; }}
  .cb-2 {{ flex: 1; background: {TEAL}; }}
  .cb-3 {{ flex: 1; background: {ORANGE}; }}
  .cb-4 {{ flex: 1; background: {VIOLET}; }}

  .mast-top {{
    display: flex;
    justify-content: space-between;
    font-size: 7.8pt;
    letter-spacing: 1px;
    color: #94A3B8;
    text-transform: uppercase;
    margin-bottom: 5px;
  }}
  .mast-top .accent {{ color: #FDBA74; font-weight: 800; }}
  .masthead h1 {{
    margin: 0 0 8px 0;
    font-size: 16.5pt;
    line-height: 1.24;
    font-weight: 800;
    color: {WHITE};
  }}
  .meta-row {{
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 7.9pt;
  }}
  .chip {{
    background: rgba(255,255,255,0.09);
    border: 1px solid rgba(255,255,255,0.16);
    padding: 2px 8px;
    border-radius: 99px;
    color: #E2E8F0;
  }}
  .chip.hot {{
    background: rgba(223,107,27,0.22);
    border-color: rgba(253,186,116,0.45);
    color: #FED7AA;
    font-weight: 700;
  }}

  /* Learning Continuity Ribbon */
  .bridge-bar {{
    display: grid;
    grid-template-columns: 1fr 1.35fr 1fr;
    gap: 6px;
    margin-bottom: 8px;
  }}
  .b-node {{
    background: {PAPER};
    border: 1px solid {HAIRLINE};
    border-radius: 7px;
    padding: 6px 9px;
    font-size: 7.9pt;
    line-height: 1.38;
  }}
  .b-node.active {{
    background: {COBALT_SOFT};
    border-color: {COBALT};
    border-width: 1.4px;
  }}
  .b-lbl {{
    font-size: 7.2pt;
    font-weight: 800;
    text-transform: uppercase;
    color: {MUTED};
    margin-bottom: 2px;
  }}
  .b-node.active .b-lbl {{ color: {COBALT}; }}

  /* Section Title */
  .sec-head {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 8px 0 7px 0;
    padding-left: 9px;
    border-left: 4px solid {ORANGE};
  }}
  .sec-head.cobalt {{ border-left-color: {COBALT}; }}
  .sec-head.teal {{ border-left-color: {TEAL}; }}
  .sec-head.violet {{ border-left-color: {VIOLET}; }}
  .sec-head h2 {{
    margin: 0;
    font-size: 11.6pt;
    font-weight: 800;
    color: {OBSIDIAN};
  }}
  .sec-tag {{
    font-size: 7.4pt;
    font-weight: 800;
    color: {MUTED};
    letter-spacing: 0.7px;
    text-transform: uppercase;
  }}

  /* Master Monologue */
  .mono-box {{
    background: {PAPER};
    border: 1px solid {HAIRLINE};
    border-left: 4px solid {OBSIDIAN};
    border-radius: 0 8px 8px 0;
    padding: 8px 12px;
    margin-bottom: 8px;
  }}
  .mono-thesis {{
    font-size: 9.6pt;
    font-weight: 800;
    color: {OBSIDIAN};
    margin-bottom: 4px;
  }}
  .mono-text {{
    font-size: 8.4pt;
    color: {INK};
    margin: 0;
    line-height: 1.48;
  }}

  /* 4-Angle Multi-Perspective Cards */
  .lens-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
    margin-bottom: 8px;
  }}
  .lens-card {{
    border: 1px solid {HAIRLINE};
    border-radius: 8px;
    padding: 7px 10px;
  }}
  .lens-head {{
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 3px;
  }}
  .lens-title {{
    font-size: 8.9pt;
    font-weight: 800;
  }}
  .lens-sub {{
    font-size: 7.3pt;
    color: {MUTED};
    font-weight: 700;
  }}
  .lens-body {{
    font-size: 8.1pt;
    color: {INK};
    line-height: 1.42;
  }}

  /* Chart Wrap */
  .chart-wrap {{ margin: 6px 0 8px 0; }}

  /* Tables */
  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 5px 0 8px 0;
    font-size: 8pt;
    line-height: 1.4;
  }}
  th {{
    background: {OBSIDIAN};
    color: {WHITE};
    text-align: left;
    padding: 5px 7px;
    font-weight: 700;
    font-size: 7.8pt;
  }}
  td {{
    padding: 4.5px 7px;
    border-bottom: 1px solid {HAIRLINE};
    vertical-align: top;
  }}
  tr:nth-child(even) td {{ background: {PAPER}; }}
  .mono {{
    font-family: Consolas, "Courier New", monospace;
    font-size: 7.9pt;
  }}
  .inline-code {{
    font-family: Consolas, "Courier New", monospace;
    font-size: 7.8pt;
    background: #EDE8DE;
    color: {OBSIDIAN};
    padding: 0.5px 4px;
    border-radius: 3px;
  }}
  .pill {{
    display: inline-block;
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 7.5pt;
    font-weight: 800;
  }}
  .pill-teal {{ background: {TEAL_SOFT}; color: {TEAL}; }}
  .pill-cobalt {{ background: {COBALT_SOFT}; color: {COBALT}; }}

  /* Pitfall Cards */
  .pitfall-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
    margin: 6px 0;
  }}
  .pitfall-card {{
    background: {WHITE};
    border: 1px solid #FECACA;
    border-radius: 7px;
    padding: 7px 9px;
    font-size: 8.1pt;
  }}
  .pf-bad {{
    color: {ROSE};
    font-weight: 800;
    margin-bottom: 3px;
  }}
  .pf-good {{
    color: {INK};
    line-height: 1.4;
  }}

  /* Piano-to-Synth Analogy Strip */
  .analogy-strip {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin: 5px 0 7px 0;
  }}
  .analogy-item {{
    background: {TEAL_SOFT};
    border: 1px solid #B5EAE2;
    border-radius: 6px;
    padding: 5px 8px;
    font-size: 7.9pt;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }}
  .an-piano {{ font-weight: 800; color: {COBALT}; }}
  .an-arrow {{ font-weight: 800; color: {ORANGE}; }}
  .an-synth {{ font-weight: 800; color: {TEAL}; }}
  .an-desc {{ color: {MUTED}; width: 100%; font-size: 7.7pt; margin-top: 1px; }}

  /* Info Strips */
  .info-strip {{
    background: {COBALT_SOFT};
    border-left: 4px solid {COBALT};
    border-radius: 0 7px 7px 0;
    padding: 7px 11px;
    margin: 6px 0;
    font-size: 8.2pt;
    line-height: 1.45;
  }}
  .info-strip.orange {{ background: {ORANGE_SOFT}; border-left-color: {ORANGE}; }}
  .info-strip.teal {{ background: {TEAL_SOFT}; border-left-color: {TEAL}; }}
  .info-strip.violet {{ background: {VIOLET_SOFT}; border-left-color: {VIOLET}; }}

  /* VST Grid */
  .vst-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin-top: 4px;
  }}
  .vst-pill {{
    background: {PAPER};
    border: 1px solid {HAIRLINE};
    border-left: 3px solid {VIOLET};
    border-radius: 6px;
    padding: 5px 8px;
  }}
  .vst-name {{ font-weight: 800; color: {OBSIDIAN}; font-size: 8.2pt; margin-bottom: 1px; }}
  .vst-role {{ font-size: 7.7pt; color: {MUTED}; line-height: 1.35; }}

  /* Ableton Steps */
  .step-row {{
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 5.5px 9px;
    margin-bottom: 5px;
    background: {PAPER};
    border: 1px solid {HAIRLINE};
    border-radius: 7px;
  }}
  .step-badge {{
    background: {OBSIDIAN};
    color: #FDBA74;
    font-size: 7.8pt;
    font-weight: 800;
    padding: 2px 6px;
    border-radius: 4px;
    margin-top: 1px;
  }}
  .step-content {{ font-size: 8.2pt; line-height: 1.44; }}

  /* A/B Experiments */
  .ab-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
    margin: 6px 0;
  }}
  .ab-card {{
    background: {VIOLET_SOFT};
    border: 1px solid #DDD6FE;
    border-radius: 7px;
    padding: 6px 9px;
    font-size: 7.9pt;
  }}
  .ab-title {{ font-weight: 800; color: {VIOLET}; margin-bottom: 3px; }}
  .ab-vs {{ margin-bottom: 3px; }}
  .tag-a {{ background: {WHITE}; border: 1px solid #FECACA; color: {ROSE}; padding: 1px 5px; border-radius: 4px; font-weight: 700; font-size: 7.5pt; }}
  .tag-b {{ background: {WHITE}; border: 1px solid #A7F3D0; color: {TEAL}; padding: 1px 5px; border-radius: 4px; font-weight: 700; font-size: 7.5pt; }}
  .ab-listen {{ color: {INK}; line-height: 1.38; }}

  /* Checklist, Quiz & Next */
  .chk-list {{
    list-style: none;
    padding: 0;
    margin: 5px 0 8px 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px;
  }}
  .chk-list li {{
    background: {PAPER};
    border: 1px solid {HAIRLINE};
    border-radius: 6px;
    padding: 5.5px 8px;
    font-size: 8.1pt;
    line-height: 1.38;
  }}
  .chk-box {{ color: {TEAL}; font-weight: 800; margin-right: 4px; }}
  .quiz-box {{
    background: {COBALT_SOFT};
    border: 1px solid #BFDBFE;
    border-left: 4px solid {COBALT};
    border-radius: 0 8px 8px 0;
    padding: 8px 11px;
    margin: 7px 0;
    font-size: 8.3pt;
  }}
  .next-box {{
    background: {OBSIDIAN};
    color: {WHITE};
    border-radius: 8px;
    padding: 9px 13px;
    font-size: 8.3pt;
    margin-top: 6px;
    border-left: 4px solid {ORANGE};
  }}
  .next-box strong {{ color: #FDBA74; }}
  .footer-note {{
    margin-top: 10px;
    padding-top: 6px;
    border-top: 1px solid {HAIRLINE};
    display: flex;
    justify-content: space-between;
    font-size: 7.3pt;
    color: {MUTED};
  }}
</style>
</head>
<body>

  <!-- ==================== PAGE 1: SYSTEM ARCHITECTURE & MULTI-ANGLE COACH ==================== -->
  <div class="masthead">
    <div class="color-bar"><div class="cb-1"></div><div class="cb-2"></div><div class="cb-3"></div><div class="cb-4"></div></div>
    <div class="mast-top">
      <span>FRED AGAIN.. × MODERN JAZZ STUDIO MONOGRAPH · 20-YEAR PIANIST TRACK</span>
      <span class="accent">{esc(meta.get("day_code", "D01"))} · {esc(meta.get("local_date", ""))}（悉尼时间）</span>
    </div>
    <h1>{esc(meta.get("headline", "电子音乐及爵士音乐技术"))}</h1>
    <div class="meta-row">
      <span class="chip hot">调性 / BPM：{esc(meta.get("key_bpm"))}</span>
      <span class="chip">模块：{esc(meta.get("module_name"))}</span>
      <span class="chip">第 {esc(meta.get("day_num"))} / 30 课</span>
      <span class="chip">训练时长：{esc(meta.get("duration", "75 分钟"))}</span>
    </div>
  </div>

  <div class="bridge-bar avoid-break">
    <div class="b-node">
      <div class="b-lbl">◀ 承接基础 / 上一课</div>
      <div>{esc(bridge.get("prev"))}</div>
    </div>
    <div class="b-node active">
      <div class="b-lbl">● 今日核心系统突破</div>
      <div><strong>{esc(bridge.get("today"))}</strong></div>
    </div>
    <div class="b-node">
      <div class="b-lbl">▶ 明日进阶解锁</div>
      <div>{esc(bridge.get("next"))}</div>
    </div>
  </div>

  <div class="sec-head">
    <h2>Part 1｜完整创作思路与四维大师视角（先立框架，再动手）</h2>
    <span class="sec-tag">SYSTEM THINKING &amp; 4-ANGLE LENS</span>
  </div>

  <div class="mono-box avoid-break">
    <div class="mono-thesis">“{esc(vibe.get("core_thesis"))}”</div>
    <p class="mono-text">{esc(vibe.get("master_monologue"))}</p>
  </div>

  <div class="chart-wrap avoid-break">
    {charts["chart1"]}
  </div>

  <div class="lens-grid avoid-break">
    {lenses_html}
  </div>

  <!-- ==================== PAGE 2: JAZZ HARMONY & VOICE LEADING LAB ==================== -->
  <div class="page-break"></div>
  {page_header("02", "JAZZ HARMONY & VOICE LEADING LAB")}

  <div class="sec-head cobalt">
    <h2>Part 2｜20 年钢琴手的爵士和弦升级（和声 × 体感 × 避坑）</h2>
    <span class="sec-tag">ROOTLESS ARCHITECTURE</span>
  </div>

  <div class="info-strip avoid-break">
    <strong>🎯 本课和声主线：</strong>{fmt_inline(harm.get("topic"))}<br/>
    <strong>🎹 钢琴思维 → 电子声场切换：</strong>{fmt_inline(harm.get("piano_to_electronic_shift"))}
  </div>

  <div class="chart-wrap avoid-break">
    {charts["chart2"]}
  </div>

  <table class="avoid-break">
    <thead>
      <tr>
        <th style="width:17%;">和弦名称</th>
        <th style="width:8%;">功能</th>
        <th style="width:9%;">Sub 根音</th>
        <th style="width:16%;">左手（LH）</th>
        <th style="width:16%;">右手（RH）</th>
        <th style="width:34%;">声部导进（Voice Leading）与演奏逻辑</th>
      </tr>
    </thead>
    <tbody>
      {voicing_rows}
    </tbody>
  </table>

  <div class="pitfall-grid avoid-break">
    {pitfalls_html}
  </div>

  <div class="info-strip violet avoid-break">
    <strong>⚡ 20 年琴手专属 5 分钟 12 调肌肉迁移法：</strong>{esc(harm.get("reharm_tip"))}
  </div>

  <!-- ==================== PAGE 3: SYNTHESIS PHYSICS & SERUM 2 LAB ==================== -->
  <div class="page-break"></div>
  {page_header("03", "SYNTHESIS PHYSICS & SERUM 2 LAB")}

  <div class="sec-head teal">
    <h2>Part 3｜《合成器音乐创作法》精读 × 钢琴直觉迁移 × Serum 2</h2>
    <span class="sec-tag">ACOUSTICS → SYNTH ENGINE</span>
  </div>

  <div class="info-strip orange avoid-break">
    <strong>📖 绑定教材原理（{esc(meta.get("book_ref"))}）：</strong>{esc(synth.get("book_principle"))}
  </div>

  <div class="analogy-strip avoid-break">
    {analogy_html}
  </div>

  <div class="chart-wrap avoid-break">
    {charts["chart3"]}
  </div>

  <table class="avoid-break">
    <thead>
      <tr>
        <th style="width:15%;">Serum 2 模块</th>
        <th style="width:19%;">核心参数</th>
        <th style="width:26%;">精确设定 / 调制路由</th>
        <th style="width:40%;">声学逻辑（为什么这样调才配爵士和弦）</th>
      </tr>
    </thead>
    <tbody>
      {serum_rows}
    </tbody>
  </table>

  <div class="avoid-break">
    <div style="font-weight:800;color:{OBSIDIAN};font-size:8.8pt;margin:4px 0 3px 0;">🧰 本机真实 VST3 协同叠层（把单轨合成器变成立体声作品）</div>
    <div class="vst-grid">{vst_cards}</div>
  </div>

  <!-- ==================== PAGE 4: ABLETON LIVE GROOVE & A/B EAR LAB ==================== -->
  <div class="page-break"></div>
  {page_header("04", "ABLETON LIVE GROOVE & EAR LAB")}

  <div class="sec-head violet">
    <h2>Part 4｜Ableton Live 情绪编排、律动微偏移与 A/B 听力实验</h2>
    <span class="sec-tag">DAW WORKFLOW &amp; ENERGY ARC</span>
  </div>

  <p style="margin:0 0 6px 0;font-size:8.4pt;"><strong>🎛️ 工程终极目标：</strong>{esc(ableton.get("session_goal"))}</p>

  <div class="chart-wrap avoid-break">
    {charts["chart4"]}
  </div>

  <div class="avoid-break">
    {ableton_steps}
  </div>

  <div class="ab-grid avoid-break">
    {ab_html}
  </div>

  <div class="info-strip teal avoid-break">
    <strong>🎚️ 混音空间与低频纪律（联动《电子音乐创作法》）：</strong>{esc(ableton.get("mix_tip"))}
  </div>

  <!-- ==================== PAGE 5: CLOSED-LOOP PRACTICE & MASTERY RADAR ==================== -->
  <div class="page-break"></div>
  {page_header("05", "DELIBERATE PRACTICE & MASTERY RADAR")}

  <div class="sec-head">
    <h2>Part 5｜四阶段闭环刻意练习、验收打卡与能力跃迁追踪</h2>
    <span class="sec-tag">CLOSED-LOOP PRACTICE PROTOCOL</span>
  </div>

  <div class="chart-wrap avoid-break">
    {charts["chart5"]}
  </div>

  <div class="avoid-break">
    <div style="font-weight:800;color:{OBSIDIAN};font-size:9.2pt;margin:5px 0 3px 0;">✅ 今日实操验收清单（每一项都是可验证的作品里程碑）</div>
    <ul class="chk-list">{checklist_html}</ul>
  </div>

  <div class="quiz-box avoid-break">
    <strong>🎧 10 秒大师听力自测题：</strong>{fmt_inline(practice.get("quiz"))}<br/>
    <span style="color:{MUTED};font-size:8pt;"><strong>底层原理剖析：</strong>{fmt_inline(practice.get("quiz_hint"))}</span>
  </div>

  <div class="next-box avoid-break">
    <strong>⏭️ 明日系统衔接预告（{esc(meta.get("next_day_code", "D02"))}）：</strong>{esc(practice.get("next_preview"))}
  </div>

  <div class="footer-note">
    <span>D:\\vibecoding\\Makeing_music · 联动教材：E:\\Repertoty\\学习《合成器音乐创作法》&amp;《电子音乐创作法》</span>
    <span>Fred again.. × Modern Jazz Studio Monograph · 每日 14:00 悉尼时间自动推送</span>
  </div>

</body>
</html>'''


def find_browser() -> str:
    for p in EDGE_PATHS:
        if os.path.exists(p):
            return p
    raise FileNotFoundError("Neither Microsoft Edge nor Google Chrome found.")


def main():
    if len(sys.argv) < 2:
        print("Usage: python render_lesson.py <lesson_json_path>", file=sys.stderr)
        sys.exit(1)

    json_path = Path(sys.argv[1]).resolve()
    data = json.loads(json_path.read_text(encoding="utf-8"))
    local_date = data.get("meta", {}).get("local_date", "unknown-date")

    base_dir = Path(__file__).resolve().parent.parent
    assets_dir = base_dir / "assets" / local_date
    md_dir = base_dir / "markdown"
    html_dir = base_dir / "html"
    pdf_dir = base_dir / "pdf"
    profile_dir = base_dir / ".edge-profile"
    for d in (assets_dir, md_dir, html_dir, pdf_dir, profile_dir):
        d.mkdir(parents=True, exist_ok=True)

    charts = {
        "chart1": build_chart1_system_architecture(data),
        "chart2": build_chart2_piano_voicing(data),
        "chart3": build_chart3_synth_architecture(data),
        "chart4": build_chart4_ableton_groove(data),
        "chart5": build_chart5_skill_practice(data),
    }

    chart_files = {}
    for key, svg in charts.items():
        p = assets_dir / f"{key}.svg"
        p.write_text(svg, encoding="utf-8")
        chart_files[key] = str(p)

    md_content = render_markdown(data)
    md_path = md_dir / f"{local_date}-电子音乐及爵士音乐技术.md"
    md_path.write_text(md_content, encoding="utf-8")

    html_content = render_html(data, charts)
    html_path = html_dir / f"{local_date}-电子音乐及爵士音乐技术.html"
    html_path.write_text(html_content, encoding="utf-8")

    pdf_path = pdf_dir / f"{local_date}-电子音乐及爵士音乐技术.pdf"
    browser = find_browser()
    cmd = [
        browser,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-pdf-header-footer",
        f"--user-data-dir={profile_dir}",
        f"--print-to-pdf={pdf_path}",
        html_path.as_uri(),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    if res.returncode != 0 or not pdf_path.exists() or pdf_path.stat().st_size < 1000:
        print(f"PDF render failed (code={res.returncode}): {res.stderr}", file=sys.stderr)
        sys.exit(2)

    print(json.dumps({
        "status": "ok",
        "pdf": str(pdf_path),
        "pdf_bytes": pdf_path.stat().st_size,
        "markdown": str(md_path),
        "html": str(html_path),
        "charts": chart_files,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()

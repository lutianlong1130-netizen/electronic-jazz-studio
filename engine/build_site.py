#!/usr/bin/env python3
"""
Static Web Studio Builder (Zero third-party dependencies)
Bundles all daily lessons (data/*-lesson.json), 30-day curriculum,
studio gear inventory, and skill progress tracker into:
  1. docs/data/studio-data.js   (works both on GitHub Pages HTTPS and local file://)
  2. docs/data/studio-data.json (pure JSON snapshot for API/PWA refresh)
  3. markdown/YYYY-MM-DD-电子音乐及爵士音乐技术.md (local Markdown archive backup)
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
ENGINE_DIR = BASE_DIR / "engine"
DATA_DIR = BASE_DIR / "data"
MD_DIR = BASE_DIR / "markdown"
DOCS_DATA_DIR = BASE_DIR / "docs" / "data"


def load_json(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def export_markdown(data: dict) -> str:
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
        "## Part 1｜全局学习脉络与四维大师视角",
        "",
        f"**今日核心命题**：「{vibe.get('core_thesis', '')}」",
        "",
        vibe.get("master_monologue", ""),
        "",
        "### 四维大师多角度拆解",
    ]
    for ln in lenses:
        lines.append(f"- **{ln.get('angle')}（{ln.get('subtitle', '')}）**：{ln.get('insight')}")

    lines += [
        "",
        "---",
        "",
        "## Part 2｜20 年钢琴手的爵士和声实验室",
        "",
        f"**和声核心课题**：{harm.get('topic', '')}",
        "",
        f"**钢琴思维 → 电子声场切换**：{harm.get('piano_to_electronic_shift', '')}",
        "",
        "| 和弦 | 功能 | Sub 根音 | 左手（LH） | 右手（RH） | 声部导进（Voice Leading） |",
        "| :--- | :--- | :--- | :--- | :--- | :--- |",
    ]
    for v in data.get("chord_voicings", []):
        lines.append(
            f"| **{v.get('chord')}** | `{v.get('function')}` | `{v.get('sub_root', '')}` | `{' - '.join(v.get('lh', []))}` | `{' - '.join(v.get('rh', []))}` | {v.get('voice_leading', '')} |"
        )

    lines += ["", "### 老钢琴手避坑诊断"]
    for pf in pitfalls:
        lines.append(f"- **避坑｜{pf.get('mistake')}** → **大师处方**：{pf.get('fix')}")

    lines += [
        "",
        "### 12 调肌肉迁移法",
        harm.get("reharm_tip", ""),
        "",
        "---",
        "",
        "## Part 3｜《合成器音乐创作法》精读 × Serum 2 实战",
        "",
        f"**教材核心原理**：{synth.get('book_principle', '')}",
        "",
        "| 钢琴直觉 | Serum 2 模块 | 声学机制 |",
        "| :--- | :--- | :--- |",
    ]
    for an in analogies:
        lines.append(f"| **{an.get('piano')}** | `{an.get('synth')}` | {an.get('meaning')} |")

    lines += [
        "",
        "| 模块 | 参数项 | 精确数值 / 路由 | 声学逻辑 |",
        "| :--- | :--- | :--- | :--- |",
    ]
    for r in synth.get("serum2_params", []):
        lines.append(f"| **{r.get('module')}** | {r.get('param')} | `{r.get('value')}` | {r.get('why')} |")

    lines += ["", "### 本机已安装 VST3 协同叠层"]
    for g in synth.get("vst_layering", []):
        lines.append(f"- **{g.get('plugin')}**：{g.get('role')}")

    lines += [
        "",
        "---",
        "",
        "## Part 4｜Ableton Live 情绪编排与 A/B 听力实验",
        "",
        f"**工程目标**：{ableton.get('session_goal', '')}",
        "",
    ]
    for i, s in enumerate(ableton.get("steps", []), 1):
        lines.append(f"{i}. **{s.get('title')}**：{s.get('detail')}")

    lines += ["", "### A/B 对比听觉实验"]
    for ex in ab_exp:
        lines.append(f"- **{ex.get('name')}**：`{ex.get('state_a')}` vs `{ex.get('state_b')}` → {ex.get('listen_for')}")

    lines += [
        "",
        f"### 混音空间与低频纪律",
        ableton.get("mix_tip", ""),
        "",
        "---",
        "",
        "## Part 5｜四阶段闭环刻意练习与验收清单",
        "",
    ]
    for b in data.get("practice_blocks", []):
        lines.append(f"- **[{b.get('duration')}] {b.get('stage')}**：{b.get('task')}")

    lines += ["", "### 验收清单"]
    for c in practice.get("checklist", []):
        lines.append(f"- [ ] {c}")

    lines += [
        "",
        f"### 10 秒制作人听力自测",
        f"- **问题**：{practice.get('quiz', '')}",
        f"- **原理**：{practice.get('quiz_hint', '')}",
        "",
        f"### 明日预告",
        practice.get("next_preview", ""),
        "",
    ]
    return "\n".join(lines)


def main():
    DOCS_DATA_DIR.mkdir(parents=True, exist_ok=True)
    MD_DIR.mkdir(parents=True, exist_ok=True)

    curriculum = load_json(ENGINE_DIR / "curriculum.json", {"modules": []})
    tracker = load_json(ENGINE_DIR / "skill_progress_tracker.json", {"skill_axes": []})
    gear = load_json(ENGINE_DIR / "studio_gear.json", {})

    lessons = []
    if DATA_DIR.exists():
        for p in sorted(DATA_DIR.glob("*-lesson.json"), reverse=True):
            try:
                lesson = json.loads(p.read_text(encoding="utf-8"))
                lesson["_source_file"] = p.name
                lessons.append(lesson)
                local_date = lesson.get("meta", {}).get("local_date", p.stem.replace("-lesson", ""))
                md_path = MD_DIR / f"{local_date}-电子音乐及爵士音乐技术.md"
                md_path.write_text(export_markdown(lesson), encoding="utf-8")
            except Exception as e:
                print(f"Warning: skipped {p.name}: {e}", file=sys.stderr)

    bundle = {
        "built_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "lesson_count": len(lessons),
        "lessons": lessons,
        "curriculum": curriculum,
        "tracker": tracker,
        "gear": gear,
    }

    json_str = json.dumps(bundle, ensure_ascii=False, indent=2)
    (DOCS_DATA_DIR / "studio-data.json").write_text(json_str, encoding="utf-8")
    (DOCS_DATA_DIR / "studio-data.js").write_text(
        "window.STUDIO_DATA = " + json_str + ";\n", encoding="utf-8"
    )

    print(json.dumps({
        "status": "ok",
        "lessons_bundled": len(lessons),
        "latest_date": lessons[0].get("meta", {}).get("local_date") if lessons else None,
        "bundle_js": str(DOCS_DATA_DIR / "studio-data.js"),
        "markdown_dir": str(MD_DIR),
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()

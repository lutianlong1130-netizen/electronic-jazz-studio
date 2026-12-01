/* ==========================================================================
   Fred again.. × Modern Jazz Studio Frontend Controller
   Wires Daily Monograph + Live Serum 2 Synth + A/B Ear Lab +
   iReal-Style 12-Key Backing Console + Chord/Arp/Circle-of-Fifths Mini-App
   ========================================================================== */

(function () {
  "use strict";

  const MT = window.MusicTheory;
  const Audio = window.StudioAudio;
  const Midi = window.MidiSensor;
  const DATA = window.STUDIO_DATA || { lessons: [], curriculum: { modules: [] }, tracker: {} };

  const IS_BLACK = new Set([1, 3, 6, 8, 10]);

  const state = {
    tab: "lesson",
    lessonIdx: 0,
    selectedLessonChordIdx: 0,
    // Backing console state
    backingProgKey: "fred_emotional",
    backingKey: "Ab",
    backingProgObj: null,
    activeBarIdx: 0,
    // Mini-app state
    cofKey: "Ab",
    miniRoot: "Ab",
    miniType: "maj9",
    miniVoicing: "rootless_a",
    miniScale: "major",
    arpPattern: "up",
    arpBpm: 112,
    // Live highlights
    arpActiveMidis: [],
    midiActiveMidis: []
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtInline(str) {
    return esc(str)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  }

  // ==========================================================================
  // INTERACTIVE PIANO RENDERER (C2..C6 — 49 keys, touch + click + MIDI!)
  // ==========================================================================
  function renderPiano(containerEl, opts = {}) {
    if (!containerEl) return;
    const minMidi = opts.minMidi ?? 48; // C3
    const maxMidi = opts.maxMidi ?? 84; // C6
    const lhSet = new Set(opts.lh || []);
    const rhSet = new Set(opts.rh || []);
    const subMidi = opts.sub ?? null;
    const scalePcs = opts.scalePcs || null;
    const rootPc = opts.rootPc ?? null;
    const sharp = !!opts.sharp;
    const arpSet = new Set(state.arpActiveMidis);
    const midiSet = new Set(state.midiActiveMidis);

    const whites = [];
    for (let m = minMidi; m <= maxMidi; m++) {
      if (!IS_BLACK.has(m % 12)) whites.push(m);
    }
    const wPct = 100 / whites.length;
    const bPct = wPct * 0.64;

    containerEl.innerHTML = "";
    const whitePos = {};

    const attachPress = (el, midi) => {
      const trigger = (e) => {
        e.preventDefault();
        Audio.playNote(midi, { duration: 1.0, velocity: 0.82 });
        el.classList.add("hl-arp");
        setTimeout(() => el.classList.remove("hl-arp"), 240);
      };
      el.addEventListener("pointerdown", trigger);
    };

    whites.forEach((m, idx) => {
      const left = idx * wPct;
      whitePos[m] = left;
      const el = document.createElement("div");
      el.className = "pkey white";
      el.style.left = left + "%";
      el.style.width = wPct + "%";

      if (midiSet.has(m)) el.classList.add("hl-midi");
      else if (arpSet.has(m)) el.classList.add("hl-arp");
      else if (subMidi === m) el.classList.add("hl-sub");
      else if (rhSet.has(m)) el.classList.add("hl-rh");
      else if (lhSet.has(m)) el.classList.add("hl-lh");
      if (scalePcs && scalePcs.has(m % 12)) el.classList.add("hl-scale");

      const noteName = MT.midiToName(m, sharp);
      const deg = rootPc !== null && (lhSet.has(m) || rhSet.has(m) || subMidi === m)
        ? `<span class="deg-tag">${MT.DEGREE_NAMES[((m - rootPc) % 12 + 12) % 12] || ""}</span>`
        : "";
      el.innerHTML = `${deg}<span>${m % 12 === 0 || lhSet.has(m) || rhSet.has(m) ? noteName : ""}</span>`;
      attachPress(el, m);
      containerEl.appendChild(el);
    });

    for (let m = minMidi; m <= maxMidi; m++) {
      if (!IS_BLACK.has(m % 12)) continue;
      const prevLeft = whitePos[m - 1];
      if (prevLeft === undefined) continue;
      const el = document.createElement("div");
      el.className = "pkey black";
      el.style.left = (prevLeft + wPct - bPct / 2) + "%";
      el.style.width = bPct + "%";

      if (midiSet.has(m)) el.classList.add("hl-midi");
      else if (arpSet.has(m)) el.classList.add("hl-arp");
      else if (subMidi === m) el.classList.add("hl-sub");
      else if (rhSet.has(m)) el.classList.add("hl-rh");
      else if (lhSet.has(m)) el.classList.add("hl-lh");
      if (scalePcs && scalePcs.has(m % 12)) el.classList.add("hl-scale");

      const shortName = MT.pcToName(m % 12, sharp);
      const deg = rootPc !== null && (lhSet.has(m) || rhSet.has(m) || subMidi === m)
        ? `<span class="deg-tag">${MT.DEGREE_NAMES[((m - rootPc) % 12 + 12) % 12] || ""}</span>`
        : "";
      el.innerHTML = `${deg}<span>${lhSet.has(m) || rhSet.has(m) ? shortName : ""}</span>`;
      attachPress(el, m);
      containerEl.appendChild(el);
    }
  }

  // ==========================================================================
  // TAB 1: DAILY SYSTEM MONOGRAPH RENDERER
  // ==========================================================================
  function getCurrentLesson() {
    return DATA.lessons[state.lessonIdx] || null;
  }

  function parseLessonVoicingToObj(v) {
    const lh = (v.lh || []).map(MT.nameToMidi);
    const rh = (v.rh || []).map(MT.nameToMidi);
    const sub = v.sub_root ? MT.nameToMidi(v.sub_root) : (lh[0] ? lh[0] - 12 : 36);
    const rootMatch = String(v.sub_root || v.chord || "C").match(/^([A-G][#b]?)/);
    const rootName = rootMatch ? rootMatch[1] : "C";
    return {
      symbol: v.chord,
      rootName,
      rootPc: MT.NOTE_TO_PC[rootName] ?? 0,
      sub,
      lh,
      rh,
      all: [...new Set([...lh, ...rh])].sort((a, b) => a - b)
    };
  }

  function renderLesson() {
    const lesson = getCurrentLesson();
    if (!lesson) {
      document.getElementById("lessonHeadline").textContent = "暂无课程数据，请先运行 build_site.py";
      return;
    }
    const meta = lesson.meta || {};
    const bridge = lesson.learning_bridge || {};
    const vibe = lesson.fred_vibe || {};
    const sysMap = lesson.system_map || {};
    const harm = lesson.harmony || {};
    const synth = lesson.synth_lab || {};
    const ableton = lesson.ableton_lab || {};
    const groove = lesson.ableton_groove || {};
    const practice = lesson.practice || {};

    document.getElementById("lessonHeadline").textContent = meta.headline || "电子音乐及爵士音乐技术";
    document.getElementById("lessonMetaBadges").innerHTML = `
      <span class="badge hot">${esc(meta.key_bpm)}</span>
      <span class="badge">${esc(meta.day_code)} · 第 ${esc(meta.day_num)}/30 课</span>
      <span class="badge">${esc(meta.local_date)}（悉尼）</span>
      <span class="badge">训练：${esc(meta.duration || "75 分钟")}</span>
      <span class="badge">${esc(meta.module_name)}</span>
    `;

    // Learning Bridge
    document.getElementById("learningBridge").innerHTML = `
      <div class="bridge-box"><div class="bridge-lbl">◀ 承接基础 / 上一课</div><div>${esc(bridge.prev)}</div></div>
      <div class="bridge-box active"><div class="bridge-lbl">● 今日核心系统突破</div><div><strong>${esc(bridge.today)}</strong></div></div>
      <div class="bridge-box"><div class="bridge-lbl">▶ 明日进阶解锁</div><div>${esc(bridge.next)}</div></div>
    `;

    // Monologue + Causal Chain + Spectrum
    document.getElementById("masterMonologue").innerHTML = `
      <div style="font-size:16px;font-weight:800;margin-bottom:6px;color:var(--orange);">“${esc(vibe.core_thesis)}”</div>
      <div style="color:var(--text-muted);font-size:14px;">${esc(vibe.master_monologue)}</div>
    `;

    const cColors = { cobalt: "var(--cobalt)", teal: "var(--teal)", orange: "var(--orange)", violet: "var(--violet)" };
    document.getElementById("causalChain").innerHTML = (sysMap.causal_chain || []).map((n) => `
      <div class="causal-card" style="border-top-color:${cColors[n.color] || "var(--cobalt)"}">
        <div class="causal-step" style="color:${cColors[n.color] || "var(--cobalt)"}">${esc(n.step)}</div>
        <div class="causal-title">${esc(n.title)}</div>
        <div class="causal-desc">${esc(n.desc)}</div>
      </div>
    `).join("");

    document.getElementById("spectrumBands").innerHTML = (sysMap.spectrum_bands || []).map((b) => `
      <div class="spec-band">
        <div class="spec-head" style="background:${cColors[b.color] || "var(--teal)"}">${esc(b.range)}</div>
        <div class="spec-body">
          <div class="spec-owner">${esc(b.owner)}</div>
          <div class="spec-role">${esc(b.role)}</div>
        </div>
      </div>
    `).join("");

    // 4-Angle Master Lenses
    const lColors = [
      ["var(--cobalt)", "var(--cobalt-soft)"],
      ["var(--orange)", "var(--orange-soft)"],
      ["var(--teal)", "var(--teal-soft)"],
      ["var(--violet)", "var(--violet-soft)"]
    ];
    document.getElementById("multiAngleLenses").innerHTML = (lesson.multi_angle_lenses || []).map((ln, i) => `
      <div class="lens-card" style="border-top:3px solid ${lColors[i % 4][0]};background:${lColors[i % 4][1]}">
        <div class="lens-head">
          <span class="lens-title" style="color:${lColors[i % 4][0]}">${esc(ln.angle)}</span>
          <span class="lens-sub">${esc(ln.subtitle)}</span>
        </div>
        <div class="lens-body">${fmtInline(ln.insight)}</div>
      </div>
    `).join("");

    // Part 2: Harmony + Voicing Cards + Piano
    document.getElementById("harmonyIntro").innerHTML = `
      <div style="background:var(--cobalt-soft);border:1px solid rgba(59,130,246,0.3);border-radius:11px;padding:12px 14px;font-size:13.5px;">
        <div><strong>🎯 和声主线：</strong>${fmtInline(harm.topic)}</div>
        <div style="margin-top:5px;"><strong>🎹 钢琴思维 → 电子声场：</strong>${fmtInline(harm.piano_to_electronic_shift)}</div>
      </div>
    `;

    const voicings = lesson.chord_voicings || [];
    const vGrid = document.getElementById("lessonVoicingGrid");
    vGrid.innerHTML = voicings.map((v, idx) => `
      <div class="voicing-card ${idx === state.selectedLessonChordIdx ? "active" : ""}" data-vidx="${idx}">
        <div class="vc-top">
          <span class="vc-name">${esc(v.chord)}</span>
          <span class="vc-fn">${esc(v.function)} · Sub ${esc(v.sub_root || "")}</span>
        </div>
        <div class="vc-notes">LH: ${(v.lh || []).join(" · ")} &nbsp;|&nbsp; RH: ${(v.rh || []).join(" · ")}</div>
        <div class="vc-vl">${fmtInline(v.voice_leading)}</div>
        <div class="vc-play-hint">
          <button class="btn sm primary" data-play-block="${idx}">▶ 柱式试听</button>
          <button class="btn sm teal" data-play-arp="${idx}">🌊 分解听音</button>
        </div>
      </div>
    `).join("");

    vGrid.querySelectorAll(".voicing-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        const idx = parseInt(card.dataset.vidx, 10);
        state.selectedLessonChordIdx = idx;
        vGrid.querySelectorAll(".voicing-card").forEach((c) => c.classList.remove("active"));
        card.classList.add("active");
        const obj = parseLessonVoicingToObj(voicings[idx]);
        if (e.target.dataset.playArp !== undefined) {
          Audio.playArpeggio(obj, {
            pattern: "up",
            bpm: 108,
            onStepNote: (grp) => {
              state.arpActiveMidis = grp;
              renderLessonPiano();
              setTimeout(() => { state.arpActiveMidis = []; renderLessonPiano(); }, 220);
            }
          });
        } else {
          Audio.playChord(obj);
        }
        renderLessonPiano();
      });
    });

    renderLessonPiano();

    document.getElementById("pitfallsGrid").innerHTML = (lesson.pitfalls || []).map((p) => `
      <div class="pitfall-card">
        <div class="pf-bad">✕ 常见惯性：${esc(p.mistake)}</div>
        <div>✓ 大师处方：${fmtInline(p.fix)}</div>
      </div>
    `).join("");

    document.getElementById("reharmTip").innerHTML = `<strong>⚡ 20 年琴手专属 5 分钟 12 调肌肉迁移法：</strong>${fmtInline(harm.reharm_tip)}`;

    // Part 3: Synthesis + Analogies + Table + VSTs
    document.getElementById("synthPrinciple").innerHTML = `
      <div style="background:var(--orange-soft);border:1px solid rgba(249,115,22,0.3);border-radius:11px;padding:12px 14px;font-size:13.5px;">
        <strong>📖 绑定教材（${esc(meta.book_ref)}）：</strong>${esc(synth.book_principle)}
      </div>
    `;

    document.getElementById("analogyGrid").innerHTML = (synth.piano_synth_analogies || []).map((a) => `
      <div style="background:var(--teal-soft);border:1px solid rgba(20,184,166,0.3);border-radius:10px;padding:10px 12px;font-size:13px;">
        <strong style="color:var(--cobalt)">${esc(a.piano)}</strong>
        <span style="color:var(--orange);font-weight:800;margin:0 5px;">⇄</span>
        <strong style="color:var(--teal)">${esc(a.synth)}</strong>
        <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">${esc(a.meaning)}</div>
      </div>
    `).join("");

    document.getElementById("serumTableBody").innerHTML = (synth.serum2_params || []).map((r) => `
      <tr>
        <td><strong style="color:var(--cobalt)">${esc(r.module)}</strong></td>
        <td><strong>${esc(r.param)}</strong></td>
        <td><code class="inline-code">${esc(r.value)}</code></td>
        <td>${fmtInline(r.why)}</td>
      </tr>
    `).join("");

    document.getElementById("vstLayerGrid").innerHTML = (synth.vst_layering || []).map((g) => `
      <div style="background:var(--bg-soft);border:1px solid var(--border);border-left:3px solid var(--violet);border-radius:10px;padding:10px 12px;">
        <div style="font-weight:800;font-size:13.5px;margin-bottom:3px;">${esc(g.plugin)}</div>
        <div style="font-size:12.5px;color:var(--text-muted);">${fmtInline(g.role)}</div>
      </div>
    `).join("");

    // Part 4: Energy Arc + Ableton Steps + Live A/B Experiments
    document.getElementById("energyArcGrid").innerHTML = (groove.energy_arc || []).map((seg, i) => `
      <div style="background:var(--bg-soft);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
        <div style="font-family:var(--mono);font-size:11px;font-weight:800;color:${lColors[i % 4][0]};">${esc(seg.bar)} · 能量 ${seg.lvl}%</div>
        <div style="font-size:12.5px;margin:4px 0 7px 0;">${esc(seg.label)}</div>
        <div style="height:6px;background:var(--border);border-radius:4px;overflow:hidden;">
          <div style="width:${seg.lvl}%;height:100%;background:${lColors[i % 4][0]};"></div>
        </div>
      </div>
    `).join("");

    document.getElementById("abletonSteps").innerHTML = (ableton.steps || []).map((s, i) => `
      <div style="display:flex;gap:10px;align-items:flex-start;background:var(--bg-soft);border:1px solid var(--border);border-radius:10px;padding:10px 13px;font-size:13.5px;">
        <span style="font-family:var(--mono);font-weight:800;font-size:11.5px;background:var(--cobalt);color:#fff;padding:2px 7px;border-radius:5px;">0${i + 1}</span>
        <div><strong>${esc(s.title)}：</strong>${fmtInline(s.detail)}</div>
      </div>
    `).join("");

    const abTypes = ["mud_vs_clean", "rigid_vs_ukg"];
    document.getElementById("abExperimentsGrid").innerHTML = (lesson.ab_experiments || []).map((ex, i) => `
      <div class="ab-card">
        <div style="font-weight:800;color:var(--violet);margin-bottom:6px;">${esc(ex.name)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <button class="btn sm" style="border-color:var(--rose);color:var(--rose);" data-ab-type="${abTypes[i] || "mud_vs_clean"}" data-ab-state="A">▶ 听 A（反例）：${esc(ex.state_a)}</button>
          <button class="btn sm teal" data-ab-type="${abTypes[i] || "mud_vs_clean"}" data-ab-state="B">▶ 听 B（大师）：${esc(ex.state_b)}</button>
        </div>
        <div style="font-size:12.5px;"><strong>听觉判据：</strong>${esc(ex.listen_for)}</div>
      </div>
    `).join("");

    document.querySelectorAll("[data-ab-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.playABExperiment(btn.dataset.abType, btn.dataset.abState);
      });
    });

    document.getElementById("mixTipBox").innerHTML = `<strong>🎚️ 混音空间与低频纪律：</strong>${fmtInline(ableton.mix_tip)}`;

    // Part 5: Practice Blocks + Persisted Checklist + Quiz
    document.getElementById("practiceBlocksGrid").innerHTML = (lesson.practice_blocks || []).map((b, i) => `
      <div style="background:var(--bg-soft);border:1px solid var(--border);border-left:4px solid ${lColors[i % 4][0]};border-radius:10px;padding:11px 13px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="font-size:13.5px;">${esc(b.stage)}</strong>
          <span class="badge hot" style="color:var(--orange);background:var(--orange-soft);border-color:var(--orange);">${esc(b.duration)}</span>
        </div>
        <div style="font-size:12.8px;color:var(--text-muted);">${esc(b.task)}</div>
      </div>
    `).join("");

    const storageKey = `jazz_studio_chk_${meta.local_date || "d01"}`;
    let savedChk = {};
    try { savedChk = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch {}

    const chkGrid = document.getElementById("checklistGrid");
    chkGrid.innerHTML = (practice.checklist || []).map((c, idx) => `
      <label class="chk-item ${savedChk[idx] ? "done" : ""}">
        <input type="checkbox" data-chk="${idx}" ${savedChk[idx] ? "checked" : ""} />
        <span>${fmtInline(c)}</span>
      </label>
    `).join("");

    chkGrid.querySelectorAll("input[data-chk]").forEach((cb) => {
      cb.addEventListener("change", () => {
        savedChk[cb.dataset.chk] = cb.checked;
        cb.closest(".chk-item").classList.toggle("done", cb.checked);
        try { localStorage.setItem(storageKey, JSON.stringify(savedChk)); } catch {}
      });
    });

    document.getElementById("quizBox").innerHTML = `
      <div><strong>🎧 10 秒大师听力自测题：</strong>${fmtInline(practice.quiz)}</div>
      <details style="margin-top:6px;cursor:pointer;">
        <summary style="font-weight:700;color:var(--cobalt);">点击展开底层原理剖析</summary>
        <div style="margin-top:6px;color:var(--text-muted);">${fmtInline(practice.quiz_hint)}</div>
      </details>
    `;
    document.getElementById("nextPreviewBox").innerHTML = `<strong>⏭️ 明日系统预告（${esc(meta.next_day_code || "D02")}）：</strong>${esc(practice.next_preview)}`;
  }

  function renderLessonPiano() {
    const lesson = getCurrentLesson();
    if (!lesson || !lesson.chord_voicings || !lesson.chord_voicings.length) return;
    const v = lesson.chord_voicings[state.selectedLessonChordIdx] || lesson.chord_voicings[0];
    const obj = parseLessonVoicingToObj(v);
    renderPiano(document.getElementById("lessonPiano"), {
      minMidi: 48, maxMidi: 84,
      lh: obj.lh, rh: obj.rh, rootPc: obj.rootPc,
      sharp: MT.useSharps(obj.rootName)
    });
  }

  // ==========================================================================
  // TAB 2: IREAL-STYLE BACKING & 12-KEY TRAINER
  // ==========================================================================
  function initBackingConsole() {
    const progSel = document.getElementById("backingProgSelect");
    progSel.innerHTML = Object.entries(MT.PROGRESSIONS).map(([k, p]) =>
      `<option value="${k}">${esc(p.name)}</option>`
    ).join("");
    progSel.addEventListener("change", () => {
      state.backingProgKey = progSel.value;
      rebuildBackingChart();
    });

    const keyStrip = document.getElementById("backingKeyStrip");
    keyStrip.innerHTML = MT.CYCLE_OF_FOURTHS.map((k) =>
      `<button class="chip-btn ${k === state.backingKey ? "active-orange" : ""}" data-bkey="${k}">${k}</button>`
    ).join("");
    keyStrip.querySelectorAll("[data-bkey]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.backingKey = btn.dataset.bkey;
        updateBackingKeyButtons();
        rebuildBackingChart();
      });
    });

    document.getElementById("backingStyleSelect").addEventListener("change", (e) => {
      Audio.style = e.target.value;
      const defaultBpms = { ukg: 132, swing: 112, lofi: 86, house: 124 };
      const b = defaultBpms[Audio.style] || 120;
      Audio.bpm = b;
      document.getElementById("backingBpmSlider").value = b;
      document.getElementById("backingBpmVal").textContent = b;
    });

    document.getElementById("backingBpmSlider").addEventListener("input", (e) => {
      Audio.bpm = parseInt(e.target.value, 10);
      document.getElementById("backingBpmVal").textContent = Audio.bpm;
    });

    document.getElementById("cycleFourthsToggle").addEventListener("change", (e) => {
      Audio.cycleFourths = e.target.checked;
    });

    document.getElementById("backingPlayBtn").addEventListener("click", () => {
      Audio.startBacking(state.backingProgObj);
      document.getElementById("backingPlayBtn").textContent = "🔊 伴奏运行中...";
    });
    document.getElementById("backingStopBtn").addEventListener("click", () => {
      Audio.stopBacking();
      document.getElementById("backingPlayBtn").textContent = "▶ 开始伴奏";
    });

    // Mixer controls
    document.querySelectorAll("[data-gain]").forEach((sl) => {
      sl.addEventListener("input", () => {
        Audio.setMixer(sl.dataset.gain, "gain", parseInt(sl.value, 10) / 100);
      });
    });
    document.querySelectorAll("[data-mute]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tr = btn.dataset.mute;
        const nowMuted = !Audio.mixer[tr].muted;
        Audio.setMixer(tr, "muted", nowMuted);
        btn.classList.toggle("active-btn", nowMuted && tr !== "click");
        if (tr === "click") btn.textContent = nowMuted ? "开启" : "已开";
        else btn.textContent = nowMuted ? "已静音" : (tr === "chords" ? "静音练手" : "静音");
      });
    });

    // Live Sequencer Callbacks
    Audio.onTransportTick = ({ barIdx, beat, chord }) => {
      state.activeBarIdx = barIdx;
      document.querySelectorAll(".bar-cell").forEach((cell, i) => {
        cell.classList.toggle("active-bar", i === barIdx);
        cell.querySelectorAll(".beat-led").forEach((led, bi) => {
          led.classList.toggle("lit", i === barIdx && bi + 1 === beat);
        });
      });
      renderBackingPiano(chord);
    };

    Audio.onCycleKeyChange = () => {
      const idx = MT.CYCLE_OF_FOURTHS.indexOf(state.backingKey);
      state.backingKey = MT.CYCLE_OF_FOURTHS[(idx + 1) % MT.CYCLE_OF_FOURTHS.length];
      updateBackingKeyButtons();
      rebuildBackingChart();
      Audio.progression = state.backingProgObj;
    };

    rebuildBackingChart();
  }

  function updateBackingKeyButtons() {
    document.getElementById("backingCurrentKey").textContent = state.backingKey;
    document.querySelectorAll("[data-bkey]").forEach((b) => {
      b.classList.toggle("active-orange", b.dataset.bkey === state.backingKey);
    });
  }

  function rebuildBackingChart() {
    state.backingProgObj = MT.buildProgressionInKey(state.backingProgKey, state.backingKey);
    if (Audio.isPlaying) Audio.progression = state.backingProgObj;

    const grid = document.getElementById("backingChartGrid");
    grid.innerHTML = state.backingProgObj.chords.map((c, idx) => `
      <div class="bar-cell ${idx === state.activeBarIdx ? "active-bar" : ""}" data-bbar="${idx}">
        <div class="bar-num">BAR 0${idx + 1} · Sub ${esc(c.subName)}</div>
        <div class="bar-chord">${esc(c.symbol)}</div>
        <div class="bar-fn">${esc(c.fn)} (${esc(c.lhDegrees)})</div>
        <div class="bar-beats">
          <span class="beat-led"></span><span class="beat-led"></span><span class="beat-led"></span><span class="beat-led"></span>
        </div>
      </div>
    `).join("");

    grid.querySelectorAll(".bar-cell").forEach((cell) => {
      cell.addEventListener("click", () => {
        const idx = parseInt(cell.dataset.bbar, 10);
        state.activeBarIdx = idx;
        const ch = state.backingProgObj.chords[idx];
        Audio.playChord(ch);
        grid.querySelectorAll(".bar-cell").forEach((c, i) => c.classList.toggle("active-bar", i === idx));
        renderBackingPiano(ch);
      });
    });

    renderBackingPiano(state.backingProgObj.chords[state.activeBarIdx] || state.backingProgObj.chords[0]);
  }

  function renderBackingPiano(chord) {
    if (!chord) return;
    document.getElementById("backingChordReadout").textContent =
      `${chord.symbol} | Sub: ${chord.subName} | LH: ${chord.lhNames.join("-")} | RH: ${chord.rhNames.join("-")}`;
    renderPiano(document.getElementById("backingPiano"), {
      minMidi: 48, maxMidi: 84,
      lh: chord.lh, rh: chord.rh, rootPc: chord.rootPc,
      sharp: MT.useSharps(chord.rootName)
    });
  }

  // ==========================================================================
  // TAB 3: CHORD SOUND · ARPEGGIO · CIRCLE OF FIFTHS MINI-APP
  // ==========================================================================
  function initMiniApp() {
    renderCircleOfFifths();

    // Scale selector buttons
    const scRow = document.getElementById("scaleBtnRow");
    scRow.innerHTML = Object.entries(MT.SCALES).map(([k, s]) =>
      `<button class="chip-btn ${k === state.miniScale ? "active-teal" : ""}" data-sc="${k}">${s.name.split(" ")[0]}</button>`
    ).join("");
    scRow.querySelectorAll("[data-sc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.miniScale = btn.dataset.sc;
        scRow.querySelectorAll("[data-sc]").forEach((b) => b.classList.toggle("active-teal", b.dataset.sc === state.miniScale));
        updateScaleReadout();
        renderMiniAppPiano();
      });
    });

    document.getElementById("playScaleBtn").addEventListener("click", () => {
      const sc = MT.getScaleNotes(state.cofKey, state.miniScale);
      Audio.stopArpeggio();
      sc.midis.forEach((m, idx) => {
        setTimeout(() => {
          Audio.playNote(m, { duration: 0.45, velocity: 0.8 });
          state.arpActiveMidis = [m];
          renderMiniAppPiano();
        }, idx * 210);
      });
      setTimeout(() => { state.arpActiveMidis = []; renderMiniAppPiano(); }, sc.midis.length * 210 + 250);
    });

    // Root strip
    const rootStrip = document.getElementById("miniRootStrip");
    rootStrip.innerHTML = MT.NOTES_FLAT.map((r) =>
      `<button class="chip-btn ${r === state.miniRoot ? "active-orange" : ""}" data-mroot="${r}">${r}</button>`
    ).join("");
    rootStrip.querySelectorAll("[data-mroot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.miniRoot = btn.dataset.mroot;
        syncMiniControls();
        playCurrentMiniChord(false);
      });
    });

    // 16 Chord Types
    const typeStrip = document.getElementById("miniTypeStrip");
    typeStrip.innerHTML = Object.entries(MT.CHORD_TYPES).map(([k, d]) =>
      `<button class="chip-btn ${k === state.miniType ? "active" : ""}" data-mtype="${k}">${d.label}</button>`
    ).join("");
    typeStrip.querySelectorAll("[data-mtype]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.miniType = btn.dataset.mtype;
        syncMiniControls();
        playCurrentMiniChord(false);
      });
    });

    // 6 Voicing Modes
    const voModes = [
      ["rootless_a", "Rootless A (3-5-7-9)"],
      ["rootless_b", "Rootless B (7-9-3-13)"],
      ["drop2", "Drop 2 开放立体"],
      ["quartal", "Quartal 四度叠置"],
      ["upper", "Upper Structure 上层三和弦"],
      ["root", "原位 Root Pos"]
    ];
    const vStrip = document.getElementById("miniVoicingStrip");
    vStrip.innerHTML = voModes.map(([k, label]) =>
      `<button class="chip-btn ${k === state.miniVoicing ? "active-teal" : ""}" data-mvo="${k}">${label}</button>`
    ).join("");
    vStrip.querySelectorAll("[data-mvo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.miniVoicing = btn.dataset.mvo;
        syncMiniControls();
        playCurrentMiniChord(false);
      });
    });

    // Arpeggio Pattern & Controls
    document.querySelectorAll("[data-arp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.arpPattern = btn.dataset.arp;
        document.querySelectorAll("[data-arp]").forEach((b) => b.classList.toggle("active-teal", b.dataset.arp === state.arpPattern));
        playCurrentMiniArp(false);
      });
    });

    document.getElementById("arpBpmSlider").addEventListener("input", (e) => {
      state.arpBpm = parseInt(e.target.value, 10);
      document.getElementById("arpBpmVal").textContent = state.arpBpm;
    });

    document.getElementById("miniPlayBlockBtn").addEventListener("click", () => playCurrentMiniChord(false));
    document.getElementById("miniPlayArpBtn").addEventListener("click", () => playCurrentMiniArp(false));
    document.getElementById("miniLoopArpBtn").addEventListener("click", () => playCurrentMiniArp(true));
    document.getElementById("miniStopArpBtn").addEventListener("click", () => {
      Audio.stopArpeggio();
      state.arpActiveMidis = [];
      renderMiniAppPiano();
    });

    selectCofKey(state.cofKey);
  }

  function renderCircleOfFifths() {
    const svg = document.getElementById("cofSvg");
    const cx = 160, cy = 160, rOut = 148, rMid = 96, rIn = 52;
    let html = "";
    MT.CIRCLE_OF_FIFTHS.forEach((item, i) => {
      const a0 = (-90 - 15 + i * 30) * (Math.PI / 180);
      const a1 = (-90 + 15 + i * 30) * (Math.PI / 180);
      const am = (a0 + a1) / 2;
      const arc = (r1, r2) => {
        const x1 = cx + r1 * Math.cos(a0), y1 = cy + r1 * Math.sin(a0);
        const x2 = cx + r1 * Math.cos(a1), y2 = cy + r1 * Math.sin(a1);
        const x3 = cx + r2 * Math.cos(a1), y3 = cy + r2 * Math.sin(a1);
        const x4 = cx + r2 * Math.cos(a0), y4 = cy + r2 * Math.sin(a0);
        return `M ${x1.toFixed(1)},${y1.toFixed(1)} A ${r1},${r1} 0 0,1 ${x2.toFixed(1)},${y2.toFixed(1)} L ${x3.toFixed(1)},${y3.toFixed(1)} A ${r2},${r2} 0 0,0 ${x4.toFixed(1)},${y4.toFixed(1)} Z`;
      };
      const isActive = item.major === state.cofKey;
      const fillOut = isActive ? "var(--orange)" : "var(--bg-card)";
      const fillIn = isActive ? "var(--cobalt)" : "var(--bg-elev)";
      const txOut = cx + 122 * Math.cos(am), tyOut = cy + 122 * Math.sin(am) + 5;
      const txIn = cx + 74 * Math.cos(am), tyIn = cy + 74 * Math.sin(am) + 4;

      html += `
        <g class="cof-slice" data-cof="${item.major}">
          <path d="${arc(rOut, rMid)}" fill="${fillOut}" stroke="var(--border-strong)" stroke-width="1.2"/>
          <path d="${arc(rMid, rIn)}" fill="${fillIn}" stroke="var(--border-strong)" stroke-width="1"/>
          <text x="${txOut.toFixed(1)}" y="${tyOut.toFixed(1)}" text-anchor="middle" font-size="13.5" font-weight="800" fill="${isActive ? "#fff" : "var(--text)"}">${item.major}</text>
          <text x="${txIn.toFixed(1)}" y="${tyIn.toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${isActive ? "#fff" : "var(--text-muted)"}">${item.minor}</text>
        </g>
      `;
    });
    const cur = MT.CIRCLE_OF_FIFTHS.find((x) => x.major === state.cofKey) || MT.CIRCLE_OF_FIFTHS[0];
    html += `
      <circle cx="${cx}" cy="${cy}" r="${rIn - 2}" fill="var(--bg)" stroke="var(--border-strong)" stroke-width="1.4"/>
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="18" font-weight="800" fill="var(--orange)">${cur.major}</text>
      <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="10.5" font-family="var(--mono)" fill="var(--text-muted)">${cur.minor} · ${cur.sig}</text>
    `;
    svg.innerHTML = html;

    svg.querySelectorAll(".cof-slice").forEach((g) => {
      g.addEventListener("click", () => {
        selectCofKey(g.dataset.cof);
        playCurrentMiniChord(false);
      });
    });
  }

  function selectCofKey(keyName) {
    state.cofKey = keyName;
    state.miniRoot = keyName;
    const info = MT.CIRCLE_OF_FIFTHS.find((x) => x.major === keyName) || MT.CIRCLE_OF_FIFTHS[0];
    document.getElementById("cofMoodText").textContent = `${info.major} 大调 / ${info.minor}（${info.sig}）· ${info.mood}`;
    document.getElementById("diaKeyLabel").textContent = keyName;
    renderCircleOfFifths();
    renderDiatonicFamily();
    updateScaleReadout();
    syncMiniControls();
  }

  function renderDiatonicFamily() {
    const chords = MT.getDiatonicChords(state.cofKey);
    const grid = document.getElementById("diatonicGrid");
    grid.innerHTML = chords.map((d) => `
      <div class="dia-card" data-droot="${d.rootName}" data-dtype="${d.type}">
        <div class="dia-roman">${esc(d.roman)}</div>
        <div class="dia-sym">${esc(d.symbol)}</div>
        <div class="dia-role">${esc(d.role)}</div>
      </div>
    `).join("");

    grid.querySelectorAll(".dia-card").forEach((card) => {
      card.addEventListener("click", () => {
        state.miniRoot = card.dataset.droot;
        state.miniType = card.dataset.dtype;
        syncMiniControls();
        playCurrentMiniChord(false);
      });
    });
  }

  function updateScaleReadout() {
    const sc = MT.getScaleNotes(state.cofKey, state.miniScale);
    document.getElementById("scaleInfoText").innerHTML =
      `<strong>${esc(sc.name)}</strong>：${sc.names.join(" - ")}<br/>${esc(sc.desc)}`;
  }

  function syncMiniControls() {
    document.querySelectorAll("[data-mroot]").forEach((b) => b.classList.toggle("active-orange", b.dataset.mroot === state.miniRoot));
    document.querySelectorAll("[data-mtype]").forEach((b) => b.classList.toggle("active", b.dataset.mtype === state.miniType));
    document.querySelectorAll("[data-mvo]").forEach((b) => b.classList.toggle("active-teal", b.dataset.mvo === state.miniVoicing));

    const v = MT.buildChordVoicing(state.miniRoot, state.miniType, state.miniVoicing);
    document.getElementById("miniChordTitle").textContent = `${v.symbol} (${v.cn})`;
    document.getElementById("miniChordMood").textContent = v.mood;
    document.getElementById("miniVoicingMeta").textContent =
      `Sub: ${v.subName} | LH (${v.lhDegrees}): ${v.lhNames.join(" · ")} | RH (${v.rhDegrees}): ${v.rhNames.join(" · ")}`;
    renderMiniAppPiano();
  }

  function playCurrentMiniChord() {
    Audio.stopArpeggio();
    const v = MT.buildChordVoicing(state.miniRoot, state.miniType, state.miniVoicing);
    Audio.playChord(v);
    renderMiniAppPiano();
  }

  function playCurrentMiniArp(loop) {
    const v = MT.buildChordVoicing(state.miniRoot, state.miniType, state.miniVoicing);
    Audio.playArpeggio(v, {
      pattern: state.arpPattern,
      bpm: state.arpBpm,
      subdivision: state.arpPattern === "jazz3579" ? 3 : 2,
      loop,
      onStepNote: (grp) => {
        state.arpActiveMidis = grp;
        renderMiniAppPiano();
        if (!loop) {
          setTimeout(() => { state.arpActiveMidis = []; renderMiniAppPiano(); }, 220);
        }
      }
    });
  }

  function renderMiniAppPiano() {
    const v = MT.buildChordVoicing(state.miniRoot, state.miniType, state.miniVoicing);
    const sc = MT.getScaleNotes(state.cofKey, state.miniScale);
    renderPiano(document.getElementById("miniappPiano"), {
      minMidi: 48, maxMidi: 84,
      lh: v.lh, rh: v.rh, rootPc: v.rootPc,
      scalePcs: sc.pitchClasses,
      sharp: MT.useSharps(state.cofKey)
    });
  }

  // ==========================================================================
  // LIVE SERUM 2 KNOB BINDINGS, GLOBAL CONTROLS & LIVE FFT SPECTRUM
  // ==========================================================================
  function initGlobalControls() {
    // Tab switching (Desktop + Mobile)
    const switchTab = (tabName) => {
      state.tab = tabName;
      document.querySelectorAll(".view-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
      document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("lessonJumpBackingBtn").addEventListener("click", () => switchTab("backing"));

    // Lesson Archive Dropdown
    const lSel = document.getElementById("lessonSelect");
    lSel.innerHTML = (DATA.lessons || []).map((l, i) => {
      const m = l.meta || {};
      return `<option value="${i}">${esc(m.day_code || "D01")} · ${esc(m.local_date || "")} · ${esc((m.headline || "").slice(0, 26))}</option>`;
    }).join("");
    lSel.addEventListener("change", () => {
      state.lessonIdx = parseInt(lSel.value, 10);
      state.selectedLessonChordIdx = 0;
      renderLesson();
    });

    // Play today's 4-bar lesson progression directly on Page 1
    document.getElementById("lessonPlayProgBtn").addEventListener("click", () => {
      const lesson = getCurrentLesson();
      if (!lesson || !lesson.chord_voicings) return;
      const list = lesson.chord_voicings.map(parseLessonVoicingToObj);
      list.forEach((obj, idx) => {
        setTimeout(() => {
          state.selectedLessonChordIdx = idx;
          Audio.playChord(obj, { duration: 1.7 });
          document.querySelectorAll("#lessonVoicingGrid .voicing-card").forEach((c, ci) => c.classList.toggle("active", ci === idx));
          renderLessonPiano();
        }, idx * 1750);
      });
    });

    // Global Patch Selector
    document.getElementById("globalPatch").addEventListener("change", (e) => {
      Audio.patch = e.target.value;
    });

    // Dual-Mode Theme Switch (Obsidian Hardware Dark <-> Warm Paper Light)
    const themeBtn = document.getElementById("themeBtn");
    const savedTheme = localStorage.getItem("jazz_studio_theme") || "dark";
    document.documentElement.dataset.theme = savedTheme;
    themeBtn.textContent = savedTheme === "dark" ? "☀️" : "🌙";
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      themeBtn.textContent = next === "dark" ? "☀️" : "🌙";
      localStorage.setItem("jazz_studio_theme", next);
      renderCircleOfFifths();
    });

    // Serum 2 Live Playground Sliders
    const bindSlider = (id, valId, param, transform, fmt) => {
      const el = document.getElementById(id);
      const out = document.getElementById(valId);
      el.addEventListener("input", () => {
        const raw = parseFloat(el.value);
        Audio.setSynthParam(param, transform(raw));
        out.textContent = fmt(raw);
      });
    };
    bindSlider("slCutoff", "valCutoff", "cutoff", (v) => v, (v) => `${v} Hz`);
    bindSlider("slRes", "valRes", "resonance", (v) => v, (v) => `${v.toFixed(1)} Q`);
    bindSlider("slAtk", "valAtk", "attack", (v) => v / 1000, (v) => `${v} ms`);
    bindSlider("slRel", "valRel", "release", (v) => v / 1000, (v) => `${v} ms`);
    bindSlider("slDetune", "valDetune", "detune", (v) => v, (v) => `${v} ct`);
    bindSlider("slVerb", "valVerb", "reverbMix", (v) => v / 100, (v) => `${v}%`);

    document.getElementById("synthTestChordBtn").addEventListener("click", () => {
      const v = MT.buildChordVoicing("Bb", "m9", "rootless_a");
      Audio.playChord(v, { duration: 1.6, includeSub: true });
    });
    document.getElementById("synthResetBtn").addEventListener("click", () => {
      const defaults = { slCutoff: 1200, slRes: 2.2, slAtk: 24, slRel: 720, slDetune: 14, slVerb: 34 };
      Object.entries(defaults).forEach(([id, val]) => {
        const el = document.getElementById(id);
        el.value = val;
        el.dispatchEvent(new Event("input"));
      });
    });

    // Web MIDI Hardware Keyboard Sensing
    const midiBtn = document.getElementById("midiBtn");
    midiBtn.addEventListener("click", () => Midi.init());
    Midi.onStatusChange = (st) => {
      midiBtn.classList.toggle("connected", st.connected);
      midiBtn.textContent = st.connected ? "🎹 MIDI 已连" : "🎹 MIDI";
      document.getElementById("midiStatusText").textContent = st.message;
    };
    Midi.onChange = ({ activeNotes }) => {
      state.midiActiveMidis = activeNotes;
      const names = activeNotes.map((m) => MT.midiToName(m, false)).join(" · ");
      document.getElementById("midiActiveNotesText").textContent =
        names ? `实时感应按键：${names}` : "松开琴键 · 等待下一组和弦输入";

      // Evaluate accuracy against current active chord in Backing Console
      if (state.backingProgObj && activeNotes.length) {
        const target = state.backingProgObj.chords[state.activeBarIdx] || state.backingProgObj.chords[0];
        const res = MT.evaluateMidiMatch(activeNotes, target);
        const badge = document.getElementById("midiAccuracyBadge");
        badge.textContent = res.isPerfect ? "100% PERFECT!" : `${res.pct}% (${res.hits}/${res.total})`;
        badge.style.color = res.isPerfect ? "var(--lime)" : res.pct >= 75 ? "var(--orange)" : "var(--violet)";
      }

      renderLessonPiano();
      if (state.backingProgObj) renderBackingPiano(state.backingProgObj.chords[state.activeBarIdx]);
      renderMiniAppPiano();
    };

    // Live 60fps Mini FFT Audio Visualizer in Top Hardware Bar
    const canvas = document.getElementById("miniSpectrum");
    const cctx = canvas.getContext("2d");
    const drawSpectrum = () => {
      cctx.clearRect(0, 0, canvas.width, canvas.height);
      const spec = Audio.getSpectrumData();
      const bars = 20;
      const bw = canvas.width / bars;
      for (let i = 0; i < bars; i++) {
        const val = spec ? spec[i * 2] / 255 : 0.08;
        const bh = Math.max(4, val * (canvas.height - 6));
        const col = i < 5 ? "#3b82f6" : i < 11 ? "#14b8a6" : i < 16 ? "#f97316" : "#a855f7";
        cctx.fillStyle = col;
        cctx.fillRect(i * bw + 1.5, canvas.height - bh - 2, bw - 3, bh);
      }
      requestAnimationFrame(drawSpectrum);
    };
    requestAnimationFrame(drawSpectrum);

    // PWA Service Worker registration
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  // Bootstrap
  initGlobalControls();
  renderLesson();
  initBackingConsole();
  initMiniApp();
})();

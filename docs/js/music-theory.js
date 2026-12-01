/* ==========================================================================
   Music Theory, 12-Key Circle of Fifths, Jazz Voicing & Arpeggio Engine
   Pure vanilla JS, zero dependencies.
   ========================================================================== */

(function (global) {
  "use strict";

  const NOTES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const NOTES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const NOTE_TO_PC = {
    C: 0, "B#": 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, Fb: 4,
    F: 5, "E#": 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11, Cb: 11
  };
  const SHARP_KEYS = new Set(["G", "D", "A", "E", "B", "F#"]);

  // Circle of Fifths clockwise (0 = C at 12 o'clock)
  const CIRCLE_OF_FIFTHS = [
    { major: "C",  minor: "Am",  pc: 0,  sig: "0",   mood: "纯粹通透 · 基准调" },
    { major: "G",  minor: "Em",  pc: 7,  sig: "1♯",  mood: "清亮温暖 · 流行/民谣电子" },
    { major: "D",  minor: "Bm",  pc: 2,  sig: "2♯",  mood: "明亮昂扬 · House/Trance" },
    { major: "A",  minor: "F#m", pc: 9,  sig: "3♯",  mood: "锐利宽广 · 吉他/合成器混合" },
    { major: "E",  minor: "C#m", pc: 4,  sig: "4♯",  mood: "深夜深邃 · Neo-Soul/R&B" },
    { major: "B",  minor: "G#m", pc: 11, sig: "5♯",  mood: "玻璃光泽 · 现代电子情绪" },
    { major: "Gb", minor: "Ebm", pc: 6,  sig: "6♭",  mood: "丝绒黑键 · 爵士钢琴最顺手" },
    { major: "Db", minor: "Bbm", pc: 1,  sig: "5♭",  mood: "梦境悬浮 · Lydian/电影感" },
    { major: "Ab", minor: "Fm",  pc: 8,  sig: "4♭",  mood: "Fred again.. 招牌暖悲调" },
    { major: "Eb", minor: "Cm",  pc: 3,  sig: "3♭",  mood: "伦敦 UKG / 经典爵士管乐调" },
    { major: "Bb", minor: "Gm",  pc: 10, sig: "2♭",  mood: "Bebop / Deep House 黄金调" },
    { major: "F",  minor: "Dm",  pc: 5,  sig: "1♭",  mood: "温润叙事 · Lo-Fi / 爵士抒情" }
  ];

  // Cycle of Fourths (Jazz workout order: C -> F -> Bb -> Eb -> Ab -> Db -> Gb -> B -> E -> A -> D -> G)
  const CYCLE_OF_FOURTHS = ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb", "B", "E", "A", "D", "G"];

  const DEGREE_NAMES = {
    0: "R", 1: "b9", 2: "9", 3: "b3", 4: "3", 5: "11", 6: "#11",
    7: "5", 8: "b13", 9: "13", 10: "b7", 11: "7"
  };

  // 16 Core Jazz & Electronic Chord Types
  const CHORD_TYPES = {
    maj7:    { label: "maj7",     cn: "大七和弦",       intervals: [0, 4, 7, 11],       rootlessA: [4, 7, 11, 14], rootlessB: [11, 14, 16, 19], mood: "明亮温暖 · 现代电子主和弦起点" },
    maj9:    { label: "maj9",     cn: "大九和弦",       intervals: [0, 4, 7, 11, 14],   rootlessA: [4, 7, 11, 14], rootlessB: [11, 14, 16, 19], mood: "Fred again.. 招牌暖阳情绪主和弦" },
    "maj7#11": { label: "maj7#11", cn: "Lydian #11",   intervals: [0, 4, 7, 11, 14, 18], rootlessA: [4, 7, 11, 18], rootlessB: [11, 14, 16, 18], mood: "电影悬浮光晕 · 绝美梦境色彩" },
    m7:      { label: "m7",       cn: "小七和弦",       intervals: [0, 3, 7, 10],       rootlessA: [3, 7, 10, 14], rootlessB: [10, 14, 15, 19], mood: "Deep House / UKG 标志性小调底座" },
    m9:      { label: "m9",       cn: "小九和弦",       intervals: [0, 3, 7, 10, 14],   rootlessA: [3, 7, 10, 14], rootlessB: [10, 14, 15, 19], mood: "温柔深沉 · 爵士 ii9 与深夜情绪必备" },
    m11:     { label: "m11",      cn: "小十一和弦",     intervals: [0, 3, 7, 10, 14, 17], rootlessA: [3, 7, 10, 14, 17], rootlessB: [10, 14, 15, 17], mood: "Neo-Soul / Robert Glasper 都市雾感" },
    "7":     { label: "7",        cn: "属七和弦",       intervals: [0, 4, 7, 10],       rootlessA: [4, 9, 10, 14], rootlessB: [10, 14, 16, 21], mood: "经典张力推动 · 指向主和弦解决" },
    "9":     { label: "9",        cn: "属九和弦",       intervals: [0, 4, 7, 10, 14],   rootlessA: [4, 7, 10, 14], rootlessB: [10, 14, 16, 19], mood: "放克与爵士摇摆的高级属功能和弦" },
    "13":    { label: "13",       cn: "属十三和弦",     intervals: [0, 4, 7, 10, 14, 21], rootlessA: [4, 9, 10, 14], rootlessB: [10, 14, 16, 21], mood: "浓郁 Bill Evans 爵士高阶属和弦" },
    "7b9":   { label: "7b9",      cn: "属七降九",       intervals: [0, 4, 7, 10, 13],   rootlessA: [4, 7, 10, 13], rootlessB: [10, 13, 16, 19], mood: "戏剧性暗色张力 · 解决到小调极强" },
    "7#9":   { label: "7#9",      cn: "属七升九",       intervals: [0, 4, 7, 10, 15],   rootlessA: [4, 10, 15, 19], rootlessB: [10, 15, 16, 20], mood: "蓝调灵魂碰撞 · Jimi/Neo-Soul 颗粒感" },
    "7alt":  { label: "7alt",     cn: "变化属和弦",     intervals: [0, 4, 8, 10, 13, 15], rootlessA: [4, 8, 10, 15], rootlessB: [10, 13, 16, 20], mood: "顶级现代爵士高密度变音张力" },
    m7b5:    { label: "m7b5",     cn: "半减七和弦",     intervals: [0, 3, 6, 10],       rootlessA: [3, 6, 10, 12], rootlessB: [10, 12, 15, 18], mood: "小调 ii-V-i 标志性的忧郁起手" },
    dim7:    { label: "dim7",     cn: "减七经过和弦",   intervals: [0, 3, 6, 9],        rootlessA: [3, 6, 9, 12],  rootlessB: [9, 12, 15, 18],  mood: "Barry Harris 半音衔接万用润滑剂" },
    "9sus4": { label: "9sus4",    cn: "九挂四悬留",     intervals: [0, 5, 7, 10, 14],   rootlessA: [5, 7, 10, 14], rootlessB: [10, 14, 17, 19], mood: "Herbie Hancock 都市悬停不解决神和弦" },
    add9:    { label: "add9",     cn: "加九和弦",       intervals: [0, 4, 7, 14],       rootlessA: [4, 7, 12, 14], rootlessB: [7, 12, 14, 16],  mood: "干净澄澈 · Emotional House 清爽开场" }
  };

  const SCALES = {
    major:       { name: "大调音阶 (Ionian)",     intervals: [0, 2, 4, 5, 7, 9, 11], desc: "明亮基准；适合 Imaj9 与温暖电子主旋律" },
    dorian:      { name: "Dorian (现代爵士小调)", intervals: [0, 2, 3, 5, 7, 9, 10], desc: "带大六度光亮的小调；UKG / Deep House / ii9 即兴首选" },
    lydian:      { name: "Lydian (#4 梦境调式)",  intervals: [0, 2, 4, 6, 7, 9, 11], desc: "升四度悬浮感；电影配乐与 Ambient Pad 核武器" },
    mixolydian:  { name: "Mixolydian (属调式)",   intervals: [0, 2, 4, 5, 7, 9, 10], desc: "降七度律动感；配合 V13 / 9sus4 即兴与放克律动" },
    aeolian:     { name: "自然小调 (Aeolian)",    intervals: [0, 2, 3, 5, 7, 8, 10], desc: "Fred again.. 深夜忧郁叙事核心（含 b6 悲伤张力）" },
    blues:       { name: "小调蓝调 (Blues)",      intervals: [0, 3, 5, 6, 7, 10],    desc: "加 b5 蓝调经过音；适合电子 Lead 弯音与 Acid Riff" }
  };

  // Ready-to-play 4-bar / 8-bar Jazz & Electronic Progressions (degrees relative to selected Key)
  const PROGRESSIONS = {
    fred_emotional: {
      name: "Fred again.. 暖悲循环 (ii9–V13–Imaj9–vi11)",
      desc: "Day 1 核心进行：从温暖推进到第 4 小节“和弦不动、低音滑落”的情绪反转",
      bars: [
        { deg: 2,  type: "m9",   fn: "ii9",   voicing: "rootless_a" },
        { deg: 7,  type: "13",   fn: "V13",   voicing: "rootless_b" },
        { deg: 0,  type: "maj9", fn: "Imaj9", voicing: "rootless_a" },
        { deg: 9,  type: "m11",  fn: "vi11",  voicing: "rootless_a" }
      ]
    },
    classic_jazz_2516: {
      name: "爵士黄金回环 (ii9–V13–Imaj9–VI7b9)",
      desc: "经典爵士标准曲 Turnaround，练透 12 调声部导进的终极母题",
      bars: [
        { deg: 2,  type: "m9",   fn: "ii9",   voicing: "rootless_a" },
        { deg: 7,  type: "13",   fn: "V13",   voicing: "rootless_b" },
        { deg: 0,  type: "maj9", fn: "Imaj9", voicing: "rootless_a" },
        { deg: 9,  type: "7b9",  fn: "VI7b9", voicing: "rootless_b" }
      ]
    },
    neosoul_backdoor: {
      name: "Neo-Soul 后门进行 (IVmaj7#11–iv9–bVII13–Imaj9)",
      desc: "Robert Glasper / 伦敦电子标志性的小调借用与丝滑后门解决",
      bars: [
        { deg: 5,  type: "maj7#11", fn: "IV#11",  voicing: "drop2" },
        { deg: 5,  type: "m9",      fn: "iv9",    voicing: "rootless_a" },
        { deg: 10, type: "13",      fn: "bVII13", voicing: "rootless_b" },
        { deg: 0,  type: "maj9",    fn: "Imaj9",  voicing: "rootless_a" }
      ]
    },
    herbie_sus_groove: {
      name: "都市悬留律动 (ii11–V9sus4–bVImaj9–bVII9sus4)",
      desc: "Herbie Hancock × Broken Beat 无解决悬停张力，极适合电子即兴",
      bars: [
        { deg: 2,  type: "m11",   fn: "ii11",     voicing: "quartal" },
        { deg: 7,  type: "9sus4", fn: "V9sus4",   voicing: "quartal" },
        { deg: 8,  type: "maj9",  fn: "bVImaj9",  voicing: "drop2" },
        { deg: 10, type: "9sus4", fn: "bVII9sus4",voicing: "quartal" }
      ]
    }
  };

  function useSharps(keyName) {
    return SHARP_KEYS.has(keyName);
  }

  function pcToName(pc, preferSharp) {
    const idx = ((pc % 12) + 12) % 12;
    return preferSharp ? NOTES_SHARP[idx] : NOTES_FLAT[idx];
  }

  function midiToName(midi, preferSharp) {
    const oct = Math.floor(midi / 12) - 1;
    return pcToName(midi % 12, preferSharp) + oct;
  }

  function nameToMidi(noteStr) {
    const m = String(noteStr || "").trim().match(/^([A-Ga-g][#b]?)(-?\d)$/);
    if (!m) return 60;
    const p = m[1][0].toUpperCase() + m[1].slice(1);
    const oct = parseInt(m[2], 10);
    const pc = NOTE_TO_PC[p] ?? 0;
    return (oct + 1) * 12 + pc;
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function buildChordVoicing(rootName, typeKey, voicingMode = "rootless_a") {
    const rootPc = NOTE_TO_PC[rootName] ?? 0;
    const sharp = useSharps(rootName);
    const def = CHORD_TYPES[typeKey] || CHORD_TYPES.maj9;
    // Sub Bass sits cleanly in C1..B1 / C2 (MIDI 33..45 for punchy audible sub)
    let subMidi = 36 + rootPc;
    if (subMidi > 44) subMidi -= 12; // keep Sub in rich 33..44 range (A1..Ab2)

    // Base LH anchor around C3..F3 (MIDI 48..58)
    let lhBase = 48 + rootPc;
    if (lhBase > 55) lhBase -= 12;

    let lh = [];
    let rh = [];

    if (voicingMode === "root") {
      lh = [lhBase, lhBase + (def.intervals[2] || 7)];
      rh = def.intervals.map((iv) => lhBase + 12 + iv).slice(0, 5);
    } else if (voicingMode === "rootless_a") {
      lh = def.rootlessA.map((iv) => lhBase + iv);
      // Keep LH strictly inside C3..E4 (48..64)
      while (lh[0] < 48) lh = lh.map((n) => n + 12);
      while (lh[0] > 58) lh = lh.map((n) => n - 12);
      rh = [lh[1] + 12, lh[2] + 12, lh[3] + 12];
      if (def.intervals.includes(17)) rh.unshift(lhBase + 17);
    } else if (voicingMode === "rootless_b") {
      lh = def.rootlessB.map((iv) => lhBase + iv);
      while (lh[0] < 48) lh = lh.map((n) => n + 12);
      while (lh[0] > 58) lh = lh.map((n) => n - 12);
      rh = [lh[2] + 12, lh[3] + 12, lh[1] + 12].sort((a, b) => a - b);
    } else if (voicingMode === "drop2") {
      // Build 4-note close voicing then drop 2nd from top down an octave
      const close = def.rootlessA.slice(0, 4).map((iv) => lhBase + 12 + iv).sort((a, b) => a - b);
      while (close[0] < 60) for (let i = 0; i < close.length; i++) close[i] += 12;
      const dropped = close[close.length - 2] - 12;
      const remaining = close.filter((_, idx) => idx !== close.length - 2);
      lh = [dropped, remaining[0]];
      rh = remaining.slice(1);
    } else if (voicingMode === "quartal") {
      // So What / McCoy Tyner 4ths stacked from 3rd or 7th
      const start = lhBase + (def.intervals.includes(3) ? 3 : 4);
      let q = [start, start + 5, start + 10, start + 15, start + 19];
      while (q[0] < 48) q = q.map((n) => n + 12);
      while (q[0] > 58) q = q.map((n) => n - 12);
      lh = q.slice(0, 3);
      rh = q.slice(3);
    } else if (voicingMode === "upper") {
      // Shell (3 + 7) in LH, Upper Structure Triad in RH
      const third = def.intervals.includes(3) ? 3 : 4;
      const seventh = def.intervals.includes(11) ? 11 : 10;
      lh = [lhBase + third, lhBase + seventh];
      while (lh[0] < 48) lh = lh.map((n) => n + 12);
      // Major triad built on 9th (ii/V or V/I feel) or 5th
      const triRoot = lhBase + 12 + (def.intervals.includes(14) ? 14 : 7);
      rh = [triRoot, triRoot + 4, triRoot + 7];
    }

    lh = [...new Set(lh)].sort((a, b) => a - b);
    rh = [...new Set(rh)].sort((a, b) => a - b);
    const all = [...new Set([...lh, ...rh])].sort((a, b) => a - b);

    const intervalLabel = (arr) =>
      arr.map((m) => DEGREE_NAMES[((m - rootPc) % 12 + 12) % 12] || "?").join("-");

    return {
      symbol: rootName + def.label,
      rootName,
      rootPc,
      typeKey,
      voicingMode,
      cn: def.cn,
      mood: def.mood,
      sub: subMidi,
      subName: midiToName(subMidi, sharp),
      lh,
      rh,
      all,
      lhNames: lh.map((m) => midiToName(m, sharp)),
      rhNames: rh.map((m) => midiToName(m, sharp)),
      lhDegrees: intervalLabel(lh),
      rhDegrees: intervalLabel(rh)
    };
  }

  function getDiatonicChords(keyName) {
    const keyPc = NOTE_TO_PC[keyName] ?? 0;
    const sharp = useSharps(keyName);
    const degrees = [
      { semi: 0,  roman: "Imaj9",    type: "maj9",    role: "主和弦（温暖基点）" },
      { semi: 2,  roman: "ii9",      type: "m9",      role: "下属替代（爵士起手）" },
      { semi: 4,  roman: "iii7",     type: "m7",      role: "主代理（延伸柔和）" },
      { semi: 5,  roman: "IVmaj7#11",type: "maj7#11", role: "Lydian 悬浮情感高点" },
      { semi: 7,  roman: "V13",      type: "13",      role: "属和弦（强张力回归）" },
      { semi: 9,  roman: "vi11",     type: "m11",     role: "关系小调（Fred 深夜反转）" },
      { semi: 11, roman: "viiø7",    type: "m7b5",    role: "导音半减（转向小调桥梁）" }
    ];
    return degrees.map((d) => {
      const rName = pcToName(keyPc + d.semi, sharp);
      return {
        ...d,
        rootName: rName,
        symbol: rName + CHORD_TYPES[d.type].label
      };
    });
  }

  function getScaleNotes(keyName, scaleKey) {
    const keyPc = NOTE_TO_PC[keyName] ?? 0;
    const sharp = useSharps(keyName);
    const sc = SCALES[scaleKey] || SCALES.major;
    const midis = sc.intervals.map((iv) => 60 + ((keyPc + iv) % 12)).sort((a, b) => a - b);
    // Ascending from root C4..B4
    const rootMidi = 60 + keyPc;
    const ascending = sc.intervals.map((iv) => rootMidi + iv);
    ascending.push(rootMidi + 12);
    return {
      ...sc,
      midis: ascending,
      names: ascending.map((m) => midiToName(m, sharp)),
      pitchClasses: new Set(sc.intervals.map((iv) => (keyPc + iv) % 12))
    };
  }

  function buildProgressionInKey(progKey, keyName) {
    const prog = PROGRESSIONS[progKey] || PROGRESSIONS.fred_emotional;
    const keyPc = NOTE_TO_PC[keyName] ?? 0;
    const sharp = useSharps(keyName);
    return {
      ...prog,
      keyName,
      chords: prog.bars.map((b) => {
        const rName = pcToName(keyPc + b.deg, sharp);
        const v = buildChordVoicing(rName, b.type, b.voicing || "rootless_a");
        return { ...v, fn: b.fn };
      })
    };
  }

  function buildArpeggioSequence(voicingObj, pattern = "up") {
    const notes = [...voicingObj.all].sort((a, b) => a - b);
    if (!notes.length) return [];
    if (pattern === "block") return [notes];
    if (pattern === "strum") return notes.map((n) => [n]);
    if (pattern === "up") return notes.map((n) => [n]);
    if (pattern === "down") return [...notes].reverse().map((n) => [n]);
    if (pattern === "updown") {
      const rev = [...notes].reverse().slice(1, -1);
      return [...notes, ...rev].map((n) => [n]);
    }
    if (pattern === "jazz3579") {
      // Classic 1-3-5-7-9-11-13 ascending across 2 octaves from LH rootless + octave top
      const seq = [...voicingObj.lh, ...voicingObj.rh];
      const uniq = [];
      seq.forEach((n) => { if (uniq[uniq.length - 1] !== n) uniq.push(n); });
      return uniq.map((n) => [n]);
    }
    return notes.map((n) => [n]);
  }

  // Recognize pitch classes played on MIDI keyboard vs target chord
  function evaluateMidiMatch(activeMidis, targetVoicing) {
    const activePcs = new Set(activeMidis.map((m) => ((m % 12) + 12) % 12));
    const targetPcs = new Set(targetVoicing.lh.map((m) => ((m % 12) + 12) % 12));
    const fullTargetPcs = new Set(targetVoicing.all.map((m) => ((m % 12) + 12) % 12));

    let hits = 0;
    let extra = 0;
    targetPcs.forEach((pc) => { if (activePcs.has(pc)) hits++; });
    activePcs.forEach((pc) => {
      if (!fullTargetPcs.has(pc) && pc !== targetVoicing.rootPc) extra++;
    });

    const pct = targetPcs.size ? Math.round((hits / targetPcs.size) * 100) : 0;
    const isPerfect = pct === 100 && extra === 0;
    return { pct, hits, total: targetPcs.size, extra, isPerfect };
  }

  global.MusicTheory = {
    NOTES_FLAT,
    NOTES_SHARP,
    NOTE_TO_PC,
    CIRCLE_OF_FIFTHS,
    CYCLE_OF_FOURTHS,
    DEGREE_NAMES,
    CHORD_TYPES,
    SCALES,
    PROGRESSIONS,
    useSharps,
    pcToName,
    midiToName,
    nameToMidi,
    midiToFreq,
    buildChordVoicing,
    getDiatonicChords,
    getScaleNotes,
    buildProgressionInKey,
    buildArpeggioSequence,
    evaluateMidiMatch
  };
})(window);

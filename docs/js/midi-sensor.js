/* ==========================================================================
   Web MIDI Live Hardware Keyboard Sensor
   Detects USB/Bluetooth MIDI keyboards, routes notes to Web Audio + UI,
   and evaluates real-time Jazz Voicing accuracy!
   ========================================================================== */

(function (global) {
  "use strict";

  class MidiSensor {
    constructor() {
      this.access = null;
      this.inputs = [];
      this.activeNotes = new Set();
      this.sustain = false;
      this.sustainedNotes = new Set();
      this.onChange = null;      // ({ activeNotes, lastNote, velocity })
      this.onStatusChange = null; // ({ supported, connected, deviceNames, message })
    }

    async init() {
      if (!navigator.requestMIDIAccess) {
        this._emitStatus(false, false, [], "当前浏览器不支持 Web MIDI（推荐桌面 Chrome/Edge，手机端可直接触屏演奏）");
        return false;
      }
      try {
        this.access = await navigator.requestMIDIAccess();
        this.access.onstatechange = () => this._bindInputs();
        this._bindInputs();
        return true;
      } catch (err) {
        this._emitStatus(true, false, [], "Web MIDI 权限被拒绝或设备不可用");
        return false;
      }
    }

    _bindInputs() {
      if (!this.access) return;
      this.inputs = [];
      const names = [];
      this.access.inputs.forEach((input) => {
        this.inputs.push(input);
        names.push(input.name || "MIDI Keyboard");
        input.onmidimessage = (ev) => this._handleMessage(ev);
      });
      if (names.length > 0) {
        this._emitStatus(true, true, names, `已传感连接：${names.join(" / ")}`);
      } else {
        this._emitStatus(true, false, [], "Web MIDI 就绪 · 插入实体 MIDI 键盘即自动感应");
      }
    }

    _handleMessage(ev) {
      const [status, data1, data2] = ev.data;
      const cmd = status & 0xf0;
      if (cmd === 0x90 && data2 > 0) {
        // Note On
        const vel = Math.max(0.2, data2 / 127);
        this.activeNotes.add(data1);
        this.sustainedNotes.delete(data1);
        if (global.StudioAudio) {
          global.StudioAudio.playNote(data1, { duration: 1.0, velocity: vel });
        }
        this._emitChange(data1, vel);
      } else if (cmd === 0x80 || (cmd === 0x90 && data2 === 0)) {
        // Note Off
        if (this.sustain) {
          this.sustainedNotes.add(data1);
        } else {
          this.activeNotes.delete(data1);
          this._emitChange(data1, 0);
        }
      } else if (cmd === 0xb0 && data1 === 64) {
        // Sustain pedal
        this.sustain = data2 >= 64;
        if (!this.sustain) {
          this.sustainedNotes.forEach((n) => this.activeNotes.delete(n));
          this.sustainedNotes.clear();
          this._emitChange(null, 0);
        }
      }
    }

    _emitChange(lastNote, velocity) {
      if (this.onChange) {
        this.onChange({
          activeNotes: Array.from(this.activeNotes).sort((a, b) => a - b),
          lastNote,
          velocity
        });
      }
    }

    _emitStatus(supported, connected, deviceNames, message) {
      if (this.onStatusChange) {
        this.onStatusChange({ supported, connected, deviceNames, message });
      }
    }
  }

  global.MidiSensor = new MidiSensor();
})(window);

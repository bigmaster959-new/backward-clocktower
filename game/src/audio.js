// The Backward Clocktower — 逆时钟楼
// WebAudio 合成音效模块：零外联、无音频文件，全部声音由代码实时合成。
// 所有方法在 ctx 不存在时先 ensure() 并安全返回，绝不抛错打断游戏。

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._rainSrc = null;   // 雨声循环源（防叠加）
    this._rainGain = null;  // 雨声增益节点
    this._noiseBuf = null;  // 复用的白噪声 buffer
  }

  // 首次用户手势后创建 / 恢复 AudioContext；失败静默（无声模式也能玩）
  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
      return true;
    } catch (e) {
      this.ctx = null;
      return false;
    }
  }

  // 基础振荡 + 包络：起音快、指数衰减，避免爆音
  tone(freq, dur, type = 'sine', gain = 0.15, when = 0) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + Math.max(0, when);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, 0.03));
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + Math.max(dur, 0.03) + 0.05);
    } catch (e) { /* 静默 */ }
  }

  // 生成（并缓存）白噪声 buffer，供雷声 / 雨声 / 齿轮噪声使用
  _noise(seconds = 2) {
    if (this._noiseBuf && this._noiseBuf.duration >= seconds) return this._noiseBuf;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  // 一段带滤波的噪声爆发（内部工具）
  _noiseBurst({ dur = 0.2, gain = 0.15, when = 0, type = 'bandpass', freq = 1000, q = 1 }) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + Math.max(0, when);
      const src = this.ctx.createBufferSource();
      src.buffer = this._noise(Math.max(1, dur + 0.1));
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = type;
      f.frequency.setValueAtTime(freq, t0);
      f.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t0, Math.random() * 0.5);
      src.stop(t0 + dur + 0.05);
    } catch (e) { /* 静默 */ }
  }

  // 木质敲击：短促三角波 + 高频木腔共鸣
  click() {
    if (this.muted || !this.ensure()) return;
    this.tone(190, 0.09, 'triangle', 0.22);
    this.tone(740, 0.05, 'sine', 0.07);
    this._noiseBurst({ dur: 0.04, gain: 0.05, freq: 2400, q: 2 });
  }

  // 拾取物品：上行两音（五度）
  pickup() {
    if (this.muted || !this.ensure()) return;
    this.tone(659.25, 0.14, 'sine', 0.16);          // E5
    this.tone(987.77, 0.22, 'sine', 0.16, 0.09);    // B5
    this.tone(1318.5, 0.18, 'sine', 0.05, 0.09);    // 泛音点缀
  }

  // 解锁：金属咔哒两声 + 低音落锁
  unlock() {
    if (this.muted || !this.ensure()) return;
    this._noiseBurst({ dur: 0.05, gain: 0.16, freq: 3200, q: 6, type: 'highpass' });
    this.tone(1560, 0.07, 'square', 0.045);
    this._noiseBurst({ dur: 0.06, gain: 0.18, when: 0.11, freq: 2100, q: 5, type: 'highpass' });
    this.tone(1174, 0.09, 'square', 0.05, 0.11);
    this.tone(146.83, 0.34, 'triangle', 0.2, 0.13);  // D3 落锁低音
    this.tone(293.66, 0.26, 'sine', 0.08, 0.13);
  }

  // 错误：低沉闷响，带一点下滑音
  wrong() {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, t0);
      osc.frequency.exponentialRampToValueAtTime(72, t0 + 0.32);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.26, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    } catch (e) { /* 静默 */ }
    this._noiseBurst({ dur: 0.16, gain: 0.06, freq: 220, q: 0.8, type: 'lowpass' });
  }

  // 齿轮咬合：连续金属咔哒 + 低频转动隆隆
  gear() {
    if (this.muted || !this.ensure()) return;
    for (let i = 0; i < 5; i++) {
      const w = i * 0.085;
      this._noiseBurst({ dur: 0.045, gain: 0.13, when: w, freq: 2600 - i * 160, q: 7, type: 'bandpass' });
      this.tone(880 - i * 55, 0.05, 'square', 0.035, w);
    }
    this._noiseBurst({ dur: 0.55, gain: 0.07, freq: 180, q: 0.7, type: 'lowpass' });
    this.tone(98, 0.5, 'triangle', 0.1);
  }

  // 音叉长鸣：基频 + 弱泛音，长衰减
  fork(freq = 440) {
    if (this.muted || !this.ensure()) return;
    const f = (typeof freq === 'number' && freq > 0) ? freq : 440;
    this.tone(f, 2.4, 'sine', 0.2);
    this.tone(f * 2, 1.5, 'sine', 0.045);
    this.tone(f * 3.01, 0.8, 'sine', 0.016);
    this._noiseBurst({ dur: 0.03, gain: 0.05, freq: 4200, q: 4, type: 'highpass' }); // 敲击瞬间
  }

  // 大钟：低频泛音列（非谐波比），长衰减
  bell() {
    if (this.muted || !this.ensure()) return;
    const base = 98; // G2
    const partials = [
      [0.5, 0.22, 4.5],   // 哼音
      [1.0, 0.30, 4.0],   // 基频
      [1.19, 0.16, 3.2],  // 小三度泛音（钟的标志）
      [1.5, 0.12, 2.6],
      [2.0, 0.14, 2.2],
      [2.74, 0.07, 1.4],
      [3.36, 0.045, 0.9],
      [4.07, 0.03, 0.6],
    ];
    for (const [ratio, gain, dur] of partials) {
      this.tone(base * ratio, dur, 'sine', gain);
    }
    this._noiseBurst({ dur: 0.08, gain: 0.1, freq: 900, q: 1.2 }); // 钟槌撞击
  }

  // 星门开启：风铃琶音上行
  chime() {
    if (this.muted || !this.ensure()) return;
    const notes = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0]; // C6 E6 G6 C7 E7
    notes.forEach((f, i) => {
      this.tone(f, 1.1, 'sine', 0.13, i * 0.11);
      this.tone(f * 2, 0.5, 'sine', 0.03, i * 0.11);
    });
    this.tone(523.25, 1.6, 'sine', 0.07, 0.05); // 底衬
  }

  // 雷声：低通噪声隆隆，带起伏
  thunder() {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noise(3);
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(420, t0);
      f.frequency.exponentialRampToValueAtTime(90, t0 + 2.4);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.34, t0 + 0.12);  // 炸响
      g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.7);   // 回落
      g.gain.exponentialRampToValueAtTime(0.22, t0 + 1.15);  // 二次隆隆
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.8);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t0, Math.random() * 0.5);
      src.stop(t0 + 3);
    } catch (e) { /* 静默 */ }
  }

  // 轻雨循环：低通噪声 + 高频细沙层，低增益；重复调用不叠加
  rainStart() {
    if (!this.ensure()) return;
    try {
      if (this._rainSrc) {
        // 已在下雨：只同步静音状态，不新建声源
        if (this._rainGain) {
          this._rainGain.gain.setTargetAtTime(this.muted ? 0 : 0.05, this.ctx.currentTime, 0.4);
        }
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = this._noise(3);
      src.loop = true;
      const low = this.ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 1400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(this.muted ? 0.0001 : 0.05, this.ctx.currentTime + 1.2);
      src.connect(low).connect(g).connect(this.ctx.destination);
      src.start();
      this._rainSrc = src;
      this._rainGain = g;
    } catch (e) { /* 静默 */ }
  }

  // 切换静音，返回切换后的 muted 状态；雨声同步淡入淡出
  toggleMute() {
    this.muted = !this.muted;
    try {
      if (this.ctx && this._rainGain) {
        this._rainGain.gain.setTargetAtTime(
          this.muted ? 0 : 0.05, this.ctx.currentTime, 0.25);
      }
    } catch (e) { /* 静默 */ }
    return this.muted;
  }
}

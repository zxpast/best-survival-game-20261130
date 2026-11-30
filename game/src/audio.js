// WebAudio sound bank: every sound is a synthesized oscillator, no files.
export function makeSoundBank() {
  const bank = { ctx: null, muted: false, master: null };
  bank.ensure = function ensureAudio() {
    if (bank.ctx || typeof AudioContext === 'undefined') return;
    bank.ctx = new AudioContext();
    bank.master = bank.ctx.createGain();
    bank.master.gain.value = 0.14;
    bank.master.connect(bank.ctx.destination);
  };
  bank.tone = function playTone(freq, dur, type, slideTo, vol) {
    if (bank.muted || !bank.ctx) return;
    const t0 = bank.ctx.currentTime;
    const osc = bank.ctx.createOscillator();
    const g = bank.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.5, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(bank.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  };
  bank.pickup = function pickupSound() { bank.tone(880, 0.09, 'sine', 1320, 0.5); };
  bank.chop = function chopSound() { bank.tone(150, 0.08, 'triangle', 90, 0.7); };
  bank.craft = function craftSound() {
    bank.tone(523, 0.12, 'sine', null, 0.5);
    setTimeout(() => bank.tone(784, 0.16, 'sine', null, 0.5), 90);
  };
  bank.growl = function growlSound() { bank.tone(72, 0.5, 'sawtooth', 55, 0.4); };
  bank.hurt = function hurtSound() { bank.tone(220, 0.2, 'square', 110, 0.45); };
  bank.eat = function eatSound() { bank.tone(500, 0.07, 'sine', 760, 0.5); };
  bank.dawn = function dawnSting() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => bank.tone(f, 0.25, 'sine', null, 0.4), i * 110));
  };
  bank.dusk = function duskSting() {
    [392, 311, 233].forEach((f, i) => setTimeout(() => bank.tone(f, 0.3, 'triangle', null, 0.4), i * 130));
  };
  bank.toggleMute = function toggleMute() {
    bank.muted = !bank.muted;
    return bank.muted;
  };
  return bank;
}

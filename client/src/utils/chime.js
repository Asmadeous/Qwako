// A short two-note tone for a new chat message, made in the browser (no sound
// file). Browsers only allow sound after the person has clicked or typed on
// the page once; before that it stays silent.
let context = null;

export const playChime = () => {
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume();
    const start = context.currentTime;
    [
      [880, 0],
      [1318.5, 0.13],
    ].forEach(([frequency, delay]) => {
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start + delay);
      volume.gain.exponentialRampToValueAtTime(0.2, start + delay + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + 0.4);
      tone.connect(volume).connect(context.destination);
      tone.start(start + delay);
      tone.stop(start + delay + 0.45);
    });
  } catch {
    // No sound support: the badge and the pulse still show.
  }
};

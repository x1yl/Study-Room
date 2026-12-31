/** A soft three-note chime played when a focus or break cycle completes. */
export function playChime(): void {
  if (typeof window === "undefined") return;
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    const context = new AudioContextClass();
    void context.resume().catch(() => undefined);
    const start = context.currentTime + 0.03;

    const master = context.createGain();
    master.gain.value = 0.09;
    master.connect(context.destination);

    const notes: Array<[number, number]> = [
      [start, 587.33],
      [start + 0.2, 880],
      [start + 0.44, 1174.66],
    ];

    for (const [when, frequency] of notes) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(1, when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.7);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(when);
      oscillator.stop(when + 0.75);
    }

    window.setTimeout(() => {
      void context.close().catch(() => undefined);
    }, 1900);
  } catch {
    // Audio is a nice-to-have; never block the timer on it.
  }
}

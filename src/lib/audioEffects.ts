// Web Audio API synthesized sound effects for immersive 3D interactions

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

// Aurora-themed sci-fi click sound
export function playShapeClickSound(colorIndex: number = 0) {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Base frequency varies by color for variety
    const baseFrequencies = [440, 523, 392, 587, 349, 659, 294, 698];
    const baseFreq = baseFrequencies[colorIndex % baseFrequencies.length];

    // Create oscillator for main tone
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    // Configure filter for that sci-fi shimmer
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(baseFreq * 2, now);
    filter.Q.setValueAtTime(5, now);

    // Main oscillator - sine wave for clean tone
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.1);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 0.5, now + 0.3);

    // Harmonic oscillator for richness
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(baseFreq * 1.5, now);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 2, now + 0.15);

    // Envelope - quick attack, medium decay
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.15, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.08, now + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    // Connect nodes
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Play
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.5);
    osc2.stop(now + 0.5);

    // Add a subtle "sparkle" effect
    playSparkle(ctx, now, baseFreq);
  } catch (error) {
    console.warn("Audio playback failed:", error);
  }
}

function playSparkle(ctx: AudioContext, now: number, baseFreq: number) {
  // Create multiple short high-frequency pings
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq * (3 + i * 0.5), now + i * 0.05);

    gain.gain.setValueAtTime(0, now + i * 0.05);
    gain.gain.linearRampToValueAtTime(0.03, now + i * 0.05 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + i * 0.05);
    osc.stop(now + i * 0.05 + 0.2);
  }
}

// Ambient hover sound (subtle)
export function playHoverSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.08);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.02, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  } catch (error) {
    // Silently fail for hover sounds
  }
}

// Initialize audio context on first user interaction
export function initAudio() {
  if (!audioContext) {
    audioContext = new AudioContext();
    // Resume if suspended (browser autoplay policy)
    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
  }
}

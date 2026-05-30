export class SoundManager {
  constructor() {
    this.sfxEnabled = true;
    this.musicEnabled = false;
    this.audioContext = null;
    this.musicAudio = null;
    this.musicNodes = null;
    this.musicTimers = [];
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
  }

  setEnabled(enabled) {
    this.setSfxEnabled(enabled);
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
  }

  async setMusicEnabled(enabled) {
    this.musicEnabled = enabled;

    if (enabled) {
      await this.startMusic();
      return;
    }

    this.stopMusic();
  }

  playMove() {
    this.playTone({ frequency: 360, endFrequency: 440, duration: 0.09, type: "triangle", volume: 0.12 });
  }

  playCapture() {
    this.playTone({ frequency: 150, endFrequency: 95, duration: 0.16, type: "sawtooth", volume: 0.12 });
    window.setTimeout(() => this.playTone({ frequency: 520, duration: 0.05, type: "square", volume: 0.05 }), 45);
  }

  playCheck() {
    this.playTone({ frequency: 620, endFrequency: 760, duration: 0.11, type: "triangle", volume: 0.1 });
    window.setTimeout(() => this.playTone({ frequency: 760, endFrequency: 620, duration: 0.12, type: "triangle", volume: 0.09 }), 100);
  }

  playGameEnd() {
    [260, 330, 392, 523].forEach((frequency, index) => {
      window.setTimeout(() => {
        this.playTone({ frequency, duration: 0.18, type: "sine", volume: 0.1 });
      }, index * 120);
    });
  }

  playPromotion() {
    [420, 540, 720].forEach((frequency, index) => {
      window.setTimeout(() => {
        this.playTone({ frequency, duration: 0.1, type: "triangle", volume: 0.09 });
      }, index * 70);
    });
  }

  async startMusic() {
    if (this.startMusicFile()) {
      return;
    }

    await this.startGeneratedMusic();
  }

  stopMusic() {
    if (this.musicAudio) {
      this.musicAudio.pause();
      this.musicAudio.currentTime = 0;
      this.musicAudio = null;
    }

    if (!this.musicNodes) {
      return;
    }

    Object.values(this.musicNodes).forEach((node) => {
      if (typeof node.stop === "function") {
        try {
          node.stop();
        } catch {
          // Already stopped.
        }
      }
      node.disconnect();
    });
    this.musicNodes = null;
    this.musicTimers.forEach((timerId) => window.clearTimeout(timerId));
    this.musicTimers = [];
  }

  startMusicFile() {
    if (this.musicAudio) {
      return true;
    }

    const audio = new Audio("/assets/audio/background-music.ogg");
    audio.loop = true;
    audio.volume = 0.32;

    const playPromise = audio.play();
    if (!playPromise) {
      this.musicAudio = audio;
      return true;
    }

    playPromise.catch(() => {
      this.musicAudio = null;
      if (this.musicEnabled) {
        this.startGeneratedMusic();
      }
    });

    this.musicAudio = audio;
    return true;
  }

  async startGeneratedMusic() {
    const context = await this.ensureContext();
    if (!context || this.musicNodes) {
      return;
    }

    const bass = new OscillatorNode(context, { type: "sine", frequency: 65.41 });
    const fifth = new OscillatorNode(context, { type: "sine", frequency: 98 });
    const bassGain = new GainNode(context, { gain: 0.018 });
    const fifthGain = new GainNode(context, { gain: 0.01 });
    const filter = new BiquadFilterNode(context, { type: "lowpass", frequency: 440 });

    bass.connect(bassGain).connect(filter);
    fifth.connect(fifthGain).connect(filter);
    filter.connect(this.musicGain);

    bass.start();
    fifth.start();
    this.musicNodes = { bass, fifth, bassGain, fifthGain, filter };
    this.startMelodyLoop();
  }

  startMelodyLoop() {
    const phrase = [
      { frequency: 261.63, delay: 0, duration: 0.28 },
      { frequency: 329.63, delay: 420, duration: 0.22 },
      { frequency: 392, delay: 840, duration: 0.34 },
      { frequency: 329.63, delay: 1400, duration: 0.2 },
      { frequency: 293.66, delay: 1820, duration: 0.28 },
      { frequency: 349.23, delay: 2380, duration: 0.26 },
      { frequency: 392, delay: 2940, duration: 0.38 }
    ];

    const playPhrase = () => {
      if (!this.musicNodes || !this.musicEnabled) {
        return;
      }

      phrase.forEach((note) => {
        const timerId = window.setTimeout(() => {
          this.playMusicNote(note.frequency, note.duration);
        }, note.delay);
        this.musicTimers.push(timerId);
      });

      const nextPhraseTimer = window.setTimeout(playPhrase, 4200);
      this.musicTimers.push(nextPhraseTimer);
    };

    playPhrase();
  }

  async ensureContext() {
    if (!this.audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return null;
      }

      this.audioContext = new AudioContextClass();
      this.masterGain = new GainNode(this.audioContext, { gain: 0.8 });
      this.sfxGain = new GainNode(this.audioContext, { gain: 0.8 });
      this.musicGain = new GainNode(this.audioContext, { gain: 0.65 });
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.audioContext.destination);
    }

    if (this.audioContext.state === "suspended") {
      await this.audioContext.resume();
    }

    return this.audioContext;
  }

  playTone({ frequency, endFrequency = frequency, duration, type, volume }) {
    if (!this.sfxEnabled) {
      return;
    }

    this.ensureContext().then((context) => {
      if (!context) {
        return;
      }

      const now = context.currentTime;
      const oscillator = new OscillatorNode(context, { type, frequency });
      const gain = new GainNode(context, { gain: 0 });

      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      oscillator.connect(gain).connect(this.sfxGain);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
      oscillator.addEventListener("ended", () => {
        oscillator.disconnect();
        gain.disconnect();
      });
    }).catch(() => {
      // Audio must never block gameplay.
    });
  }

  playMusicNote(frequency, duration) {
    this.ensureContext().then((context) => {
      if (!context || !this.musicNodes || !this.musicEnabled) {
        return;
      }

      const now = context.currentTime;
      const oscillator = new OscillatorNode(context, { type: "triangle", frequency });
      const gain = new GainNode(context, { gain: 0 });
      const filter = new BiquadFilterNode(context, { type: "lowpass", frequency: 1100 });

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.034, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      oscillator.connect(filter).connect(gain).connect(this.musicGain);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.04);
      oscillator.addEventListener("ended", () => {
        oscillator.disconnect();
        filter.disconnect();
        gain.disconnect();
      });
    }).catch(() => {
      // Music must never block gameplay.
    });
  }
}

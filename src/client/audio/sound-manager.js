export class SoundManager {
  constructor() {
    this.enabled = true;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  play() {
    if (!this.enabled) {
      return;
    }
  }
}

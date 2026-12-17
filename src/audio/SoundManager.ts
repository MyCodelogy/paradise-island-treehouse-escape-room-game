import { Howl, Howler } from 'howler';

export type BgmZone = 'sunny' | 'rain' | 'underwater' | 'lab2' | 'dermal';

export type SfxName =
  | 'chime'
  | 'crab'
  | 'splash'
  | 'lens'
  | 'sticker'
  | 'balloon'
  | 'thunder'
  | 'wind_gust'
  | 'landing'
  | 'drop'
  | 'coverslip'
  | 'warm_sparkle'
  | 'warm_done'
  | 'overheat'
  | 'fungus_hit'
  | 'debris_bonk'
  | 'wrong_choice'
  | 'lab_victory'
  | 'biopulse'
  | 'microbe_pop'
  | 'sebum_balance'
  | 'immune_deploy'
  | 'barrier_hit'
  | 'biocard';

export class SoundManager {
  private bgm: Record<BgmZone, Howl> | null = null;
  private sfx: Record<string, Howl> = {};
  private currentZone: BgmZone = 'sunny';
  private started = false;
  private muted = false;

  public unlockAndStart(): void {
    if (this.started) return;
    this.started = true;

    try {
      this.bgm = {
        sunny: new Howl({ src: ['assets/audio/bgm_sunny.mp3'], loop: true, volume: 0.34 }),
        rain: new Howl({ src: ['assets/audio/bgm_rain.mp3'], loop: true, volume: 0.0 }),
        underwater: new Howl({ src: ['assets/audio/bgm_underwater.mp3'], loop: true, volume: 0.0 }),
        lab2: new Howl({ src: ['assets/audio/bgm_lab2.mp3'], loop: true, volume: 0.0 }),
        dermal: new Howl({ src: ['assets/audio/bgm_dermal.mp3'], loop: true, volume: 0.0 }),
      };

      const sfxNames: SfxName[] = [
        'chime',
        'crab',
        'splash',
        'lens',
        'sticker',
        'balloon',
        'thunder',
        'wind_gust',
        'landing',
        'drop',
        'coverslip',
        'warm_sparkle',
        'warm_done',
        'overheat',
        'fungus_hit',
        'debris_bonk',
        'wrong_choice',
        'lab_victory',
        'biopulse',
        'microbe_pop',
        'sebum_balance',
        'immune_deploy',
        'barrier_hit',
        'biocard',
      ];
      for (const name of sfxNames) {
        this.sfx[name] = new Howl({
          src: [`assets/audio/sfx_${name}.wav`],
          volume:
            name === 'thunder'
              ? 0.78
              : name === 'wind_gust'
                ? 0.62
                : name === 'balloon' || name === 'landing' || name === 'lab_victory'
                  ? 0.68
                  : name === 'warm_sparkle' || name === 'biopulse'
                    ? 0.42
                    : 0.58,
        });
      }

      this.bgm.sunny.play();
      this.bgm.rain.play();
      this.bgm.underwater.play();
      this.bgm.lab2.play();
      this.bgm.dermal.play();
      this.applyZoneVolumes(true);
    } catch {
      // Safe fallback in headless/audio-restricted environments
    }
  }

  public setZone(zone: BgmZone): void {
    if (this.currentZone === zone) return;
    this.currentZone = zone;
    this.applyZoneVolumes(false);
  }

  private applyZoneVolumes(immediate: boolean): void {
    if (!this.bgm) return;
    const target: Record<BgmZone, number> = {
      sunny: this.currentZone === 'sunny' ? 0.34 : 0.0,
      rain: this.currentZone === 'rain' ? 0.36 : 0.0,
      underwater: this.currentZone === 'underwater' ? 0.38 : 0.0,
      lab2: this.currentZone === 'lab2' ? 0.36 : 0.0,
      dermal: this.currentZone === 'dermal' ? 0.34 : 0.0,
    };
    const ms = immediate ? 50 : 650;
    (Object.keys(this.bgm) as BgmZone[]).forEach((z) => {
      const track = this.bgm![z];
      track.fade(track.volume(), target[z], ms);
    });
  }

  public playSfx(name: SfxName, rate = 1.0): void {
    if (!this.started || this.muted) return;
    try {
      const h = this.sfx[name];
      if (!h) return;
      const id = h.play();
      if (rate !== 1.0) {
        h.rate(rate, id);
      }
    } catch {
      // Ignore audio errors
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      Howler.mute(this.muted);
    } catch {
      // Ignore
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }
}

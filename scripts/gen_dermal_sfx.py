"""Synthesizes crisp retro 16-bit arcade SFX for Skin-Microbe Tug of War."""
import os
import wave
import numpy as np

OUT_DIR = "/workspace/assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)
SR = 22050


def save_wav(name: str, samples: np.ndarray):
    s = np.clip(samples, -1.0, 1.0)
    pcm = (s * 32767).astype(np.int16)
    path = os.path.join(OUT_DIR, f"sfx_{name}.wav")
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path} ({len(pcm)/SR:.2f}s)")


def square(phase):
    return np.where(np.sin(phase) >= 0, 1.0, -1.0)


def triangle(phase):
    return 2.0 * np.abs(2.0 * ((phase / (2 * np.pi)) % 1.0) - 1.0) - 1.0


def gen_all():
    # 1. Cyan Bio-Pulse shot (crisp downward-upward sci-fi 16-bit chirp)
    t = np.linspace(0, 0.14, int(SR * 0.14), endpoint=False)
    freq = 920 * np.exp(-t * 9.5) + 340
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 18) * np.minimum(1.0, t / 0.008)
    s = (0.55 * square(phase) + 0.45 * np.sin(phase * 1.5)) * env * 0.65
    save_wav("biopulse", s)

    # 2. Microbe pop (juicy retro bubble-blip)
    t = np.linspace(0, 0.13, int(SR * 0.13), endpoint=False)
    freq = 360 + 620 * (t / 0.13) ** 0.7
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 16) * np.minimum(1.0, t / 0.005)
    s = (0.6 * triangle(phase) + 0.4 * square(phase * 0.5)) * env * 0.72
    save_wav("microbe_pop", s)

    # 3. Sebum Balance special (sparkling cyan-gold chord sweep)
    t = np.linspace(0, 0.45, int(SR * 0.45), endpoint=False)
    notes = [523.25, 659.25, 783.99, 1046.5]
    s = np.zeros_like(t)
    for i, f in enumerate(notes):
        start = i * 0.075
        mask = t >= start
        dt = np.maximum(0, t - start)
        env = np.where(mask, np.exp(-dt * 7.0), 0.0)
        s += (0.5 * triangle(2 * np.pi * f * t) + 0.3 * square(2 * np.pi * f * 2 * t)) * env
    save_wav("sebum_balance", s * 0.45)

    # 4. Immune Cells deploy (heroic 16-bit fanfare burst)
    t = np.linspace(0, 0.42, int(SR * 0.42), endpoint=False)
    notes = [440.0, 554.37, 659.25, 880.0]
    s = np.zeros_like(t)
    for i, f in enumerate(notes):
        start = i * 0.07
        mask = t >= start
        dt = np.maximum(0, t - start)
        env = np.where(mask, np.exp(-dt * 8.0), 0.0)
        s += (0.55 * square(2 * np.pi * f * t) + 0.35 * triangle(2 * np.pi * f * 0.5 * t)) * env
    save_wav("immune_deploy", s * 0.45)

    # 5. Barrier hit (low retro thud)
    t = np.linspace(0, 0.18, int(SR * 0.18), endpoint=False)
    freq = 165 * np.exp(-t * 8.0) + 58
    phase = 2 * np.pi * np.cumsum(freq) / SR
    rng = np.random.default_rng(42)
    noise = rng.uniform(-1, 1, len(t)) * np.exp(-t * 24) * 0.3
    env = np.exp(-t * 14)
    s = (0.7 * square(phase) * env + noise) * 0.65
    save_wav("barrier_hit", s)

    # 6. Bio-card scan pickup (bright two-tone coin/scan chime)
    t = np.linspace(0, 0.24, int(SR * 0.24), endpoint=False)
    s = np.zeros_like(t)
    for start, f in [(0.0, 880.0), (0.07, 1318.5)]:
        mask = t >= start
        dt = np.maximum(0, t - start)
        env = np.where(mask, np.exp(-dt * 12.0), 0.0)
        s += (0.55 * square(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * t)) * env
    save_wav("biocard", s * 0.52)


if __name__ == "__main__":
    gen_all()

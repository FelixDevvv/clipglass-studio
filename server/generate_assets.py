#!/usr/bin/env python3
"""Generate studio-quality synthesized SFX (.wav) and playable demo .mp4 videos for ClipGlass."""
import math
import os
import random
import struct
import subprocess
import wave

SAMPLE_RATE = 44100
BASE_DIR = "/home/antigravity/clipglass"
SFX_DIR = os.path.join(BASE_DIR, "public", "sfx")
ASSETS_DIR = os.path.join(BASE_DIR, "public", "assets")
DEMOS_DIR = os.path.join(BASE_DIR, "public", "demos")

os.makedirs(SFX_DIR, exist_ok=True)
os.makedirs(DEMOS_DIR, exist_ok=True)


def clamp(v, lo=-1.0, hi=1.0):
    return max(lo, min(hi, v))


def write_wav(path, samples, sample_rate=SAMPLE_RATE):
    peak = max((abs(s) for s in samples), default=1.0)
    scale = 0.88 / peak if peak > 0.0 else 1.0
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for s in samples:
            val = int(clamp(s * scale) * 32767)
            frames += struct.pack("<h", val)
        wf.writeframes(frames)


def env_ad(t, attack, duration, curve=2.0):
    if t < attack:
        return t / max(attack, 1e-6)
    rem = max(0.0, 1.0 - (t - attack) / max(duration - attack, 1e-6))
    return rem ** curve


def lowpass_simple(samples, cutoff_ratio=0.15):
    out = []
    acc = 0.0
    for s in samples:
        acc += cutoff_ratio * (s - acc)
        out.append(acc)
    return out


def gen_whoosh(dur=0.65, bright=1.0):
    rng = random.Random(42)
    n = int(SAMPLE_RATE * dur)
    out = []
    lp = 0.0
    lp2 = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        # Bell curve envelope with slight fast attack
        e = math.sin(math.pi * (p ** 0.72)) ** 1.6
        cutoff = (0.015 + 0.38 * math.sin(math.pi * p)) * bright
        noise = rng.uniform(-1.0, 1.0)
        lp += cutoff * (noise - lp)
        lp2 += cutoff * 0.6 * (lp - lp2)
        # Subtle harmonic sweep
        sweep = 0.14 * math.sin(2 * math.pi * (120 + 460 * p) * t)
        out.append((lp - lp2 * 0.45 + sweep) * e)
    return out


def gen_swoosh_fast(dur=0.35):
    return gen_whoosh(dur=dur, bright=1.45)


def gen_pop(dur=0.14):
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        freq = 180 + 520 * (1.0 - p) ** 2.2
        phase += 2 * math.pi * freq / SAMPLE_RATE
        e = env_ad(t, 0.004, dur, 2.8)
        out.append(math.sin(phase) * e)
    return out


def gen_ding(dur=0.9, base_freq=1046.5):
    n = int(SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        s = (
            1.0 * math.sin(2 * math.pi * base_freq * t) * math.exp(-t * 4.5)
            + 0.45 * math.sin(2 * math.pi * base_freq * 2.0 * t) * math.exp(-t * 6.5)
            + 0.25 * math.sin(2 * math.pi * base_freq * 3.01 * t) * math.exp(-t * 9.0)
            + 0.15 * math.sin(2 * math.pi * base_freq * 4.02 * t) * math.exp(-t * 12.0)
        )
        attack = min(1.0, t / 0.003)
        out.append(s * attack)
    return out


def gen_bass_drop(dur=1.15):
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        freq = 135 * ((32 / 135) ** (p ** 0.65))
        phase += 2 * math.pi * freq / SAMPLE_RATE
        e = env_ad(t, 0.008, dur, 1.55)
        sub = math.sin(phase) + 0.28 * math.sin(phase * 2) * math.exp(-t * 4.0)
        out.append(math.tanh(sub * 1.35) * e)
    return out


def gen_riser(dur=1.6):
    rng = random.Random(7)
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        freq = 110 * (2 ** (p * 3.1))
        phase += 2 * math.pi * freq / SAMPLE_RATE
        e = (p ** 1.9) * min(1.0, (1.0 - p) * 28.0)
        noise = rng.uniform(-1.0, 1.0)
        cutoff = 0.02 + 0.45 * (p ** 1.4)
        lp += cutoff * (noise - lp)
        tone = 0.45 * math.sin(phase) + 0.2 * math.sin(phase * 1.5)
        out.append((tone + lp * 0.55) * e)
    return out


def gen_camera_shutter(dur=0.22):
    rng = random.Random(19)
    n = int(SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        c1 = math.exp(-((t - 0.015) / 0.008) ** 2) if t < 0.06 else 0.0
        c2 = math.exp(-((t - 0.085) / 0.012) ** 2) if t > 0.04 else 0.0
        click = (c1 + 0.75 * c2) * (rng.uniform(-1.0, 1.0) * 0.8 + 0.2 * math.sin(2 * math.pi * 1650 * t))
        out.append(click)
    return out


def gen_glass_chime(dur=1.2):
    freqs = [1318.5, 1567.98, 1975.5, 2637.02]
    n = int(SAMPLE_RATE * dur)
    out = [0.0] * n
    for idx, f in enumerate(freqs):
        start = idx * 0.065
        for i in range(int(start * SAMPLE_RATE), n):
            t = i / SAMPLE_RATE - start
            attack = min(1.0, t / 0.004)
            out[i] += 0.35 * attack * math.sin(2 * math.pi * f * t) * math.exp(-t * 3.8)
    return out


def gen_sub_boom(dur=1.0):
    rng = random.Random(99)
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        freq = 92 * ((36 / 92) ** (p ** 0.45))
        phase += 2 * math.pi * freq / SAMPLE_RATE
        e = env_ad(t, 0.005, dur, 2.2)
        noise = rng.uniform(-1.0, 1.0) * math.exp(-t * 14.0)
        lp += 0.09 * (noise - lp)
        out.append(math.tanh((math.sin(phase) + lp * 0.9) * 1.4) * e)
    return out


def gen_glitch(dur=0.28):
    rng = random.Random(101)
    n = int(SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        step = int(t * 48)
        rng_s = random.Random(step * 17 + 3)
        freq = rng_s.choice([220, 440, 880, 1320, 1760, 310])
        gate = 1.0 if rng_s.random() > 0.25 else 0.1
        e = env_ad(t, 0.002, dur, 1.2)
        val = (1.0 if math.sin(2 * math.pi * freq * t) > 0 else -1.0) * 0.55 + rng.uniform(-0.35, 0.35)
        out.append(val * gate * e)
    return out


def gen_typewriter(dur=0.09):
    rng = random.Random(55)
    n = int(SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        e = math.exp(-t * 95.0)
        snap = rng.uniform(-1.0, 1.0) * 0.7 + math.sin(2 * math.pi * 2400 * t) * 0.3
        out.append(snap * e)
    return out


def gen_notification(dur=0.65):
    n = int(SAMPLE_RATE * dur)
    out = [0.0] * n
    notes = [(0.0, 880.0), (0.11, 1318.5)]
    for start, freq in notes:
        for i in range(int(start * SAMPLE_RATE), n):
            t = i / SAMPLE_RATE - start
            a = min(1.0, t / 0.005)
            out[i] += 0.6 * a * math.sin(2 * math.pi * freq * t) * math.exp(-t * 6.0)
            out[i] += 0.2 * a * math.sin(2 * math.pi * freq * 2.0 * t) * math.exp(-t * 10.0)
    return out


def gen_cash(dur=0.95):
    n = int(SAMPLE_RATE * dur)
    out = [0.0] * n
    notes = [(0.0, 1567.98), (0.07, 2093.0), (0.14, 2637.02)]
    for start, f in notes:
        for i in range(int(start * SAMPLE_RATE), n):
            t = i / SAMPLE_RATE - start
            a = min(1.0, t / 0.002)
            out[i] += 0.5 * a * math.sin(2 * math.pi * f * t) * math.exp(-t * 4.2)
    return out


def gen_heartbeat(dur=0.85):
    n = int(SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        b1 = math.exp(-((t - 0.08) / 0.055) ** 2) * math.sin(2 * math.pi * 58 * t)
        b2 = 0.72 * math.exp(-((t - 0.30) / 0.05) ** 2) * math.sin(2 * math.pi * 66 * t)
        out.append(math.tanh((b1 + b2) * 1.5))
    return out


def gen_sparkle(dur=1.1):
    rng = random.Random(303)
    n = int(SAMPLE_RATE * dur)
    out = [0.0] * n
    freqs = [1760, 2093, 2349, 2637, 3136, 3520, 4186]
    for k in range(12):
        start = k * 0.055 + rng.uniform(0, 0.02)
        f = rng.choice(freqs)
        for i in range(int(start * SAMPLE_RATE), n):
            t = i / SAMPLE_RATE - start
            out[i] += 0.25 * min(1.0, t / 0.003) * math.sin(2 * math.pi * f * t) * math.exp(-t * 9.5)
    return out


def gen_impact_hit(dur=0.55):
    rng = random.Random(77)
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        freq = 180 * ((48 / 180) ** (p ** 0.4))
        phase += 2 * math.pi * freq / SAMPLE_RATE
        e = env_ad(t, 0.002, dur, 3.0)
        crack = rng.uniform(-1.0, 1.0) * math.exp(-t * 32.0) * 0.65
        out.append(math.tanh((math.sin(phase) + crack) * 1.6) * e)
    return out


def gen_soft_sweep(dur=0.8):
    return gen_whoosh(dur=dur, bright=0.62)


def gen_vinyl_stop(dur=0.75):
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        freq = 420 * (1.0 - p) ** 1.7 + 22
        phase += 2 * math.pi * freq / SAMPLE_RATE
        e = env_ad(t, 0.006, dur, 1.2)
        out.append((math.sin(phase) + 0.35 * math.sin(phase * 2.0)) * e)
    return out


SFX_SPECS = [
    ("whoosh.wav", gen_whoosh),
    ("swoosh-fast.wav", gen_swoosh_fast),
    ("pop.wav", gen_pop),
    ("ding.wav", gen_ding),
    ("bass-drop.wav", gen_bass_drop),
    ("riser.wav", gen_riser),
    ("camera-shutter.wav", gen_camera_shutter),
    ("glass-chime.wav", gen_glass_chime),
    ("sub-boom.wav", gen_sub_boom),
    ("glitch.wav", gen_glitch),
    ("typewriter.wav", gen_typewriter),
    ("notification.wav", gen_notification),
    ("cash.wav", gen_cash),
    ("heartbeat.wav", gen_heartbeat),
    ("sparkle.wav", gen_sparkle),
    ("impact-hit.wav", gen_impact_hit),
    ("soft-sweep.wav", gen_soft_sweep),
    ("vinyl-stop.wav", gen_vinyl_stop),
]


def generate_sfx():
    print("Generating SFX library...")
    for filename, fn in SFX_SPECS:
        path = os.path.join(SFX_DIR, filename)
        samples = fn()
        write_wav(path, samples)
        print(f"  ✓ {filename} ({len(samples)/SAMPLE_RATE:.2f}s)")


def generate_speech_like_audio(path, duration=30.0, seed=1, silence_windows=None):
    """Generate a pleasant ambient + rhythmic vocal-cadence waveform with deliberate silence windows."""
    rng = random.Random(seed)
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    silence_windows = silence_windows or []

    def is_silent(t):
        for s, e in silence_windows:
            if s <= t <= e:
                return True
        return False

    # Soft pad chord + speech-like formant pulses so audio playback feels alive and silencedetect triggers reliably
    chord = [196.0, 246.94, 293.66, 392.0]
    for i in range(n):
        t = i / SAMPLE_RATE
        if is_silent(t):
            out[i] = 0.0
            continue
        # Syllabic envelope (~3.5 syllables/sec)
        syll = 0.5 + 0.5 * math.sin(2 * math.pi * 3.4 * t + math.sin(t * 1.1) * 1.8)
        pad = sum(math.sin(2 * math.pi * f * t) for f in chord) * 0.045
        # Soft vocal tone
        f0 = 148 + 26 * math.sin(2 * math.pi * 0.65 * t) + 12 * math.sin(2 * math.pi * 1.9 * t)
        voice = (
            0.22 * math.sin(2 * math.pi * f0 * t)
            + 0.12 * math.sin(2 * math.pi * f0 * 2.0 * t)
            + 0.06 * math.sin(2 * math.pi * f0 * 3.0 * t)
        ) * (0.35 + 0.65 * syll)
        out[i] = (pad + voice) * 0.8
    write_wav(path, out)


def make_demo_video(image_path, out_mp4, duration=28, seed=1, silence_windows=None, tint="0x081812"):
    wav_path = out_mp4.replace(".mp4", ".wav")
    generate_speech_like_audio(wav_path, duration=duration, seed=seed, silence_windows=silence_windows)
    # Slow smooth zoompan using FFmpeg on 1280x720 canvas for crisp 60fps-like playback
    fps = 24
    total_frames = duration * fps
    vf = (
        f"scale=1600:-2,"
        f"zoompan=z='min(zoom+0.0005,1.18)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={total_frames}:s=1280x720:fps={fps},"
        f"eq=contrast=1.06:saturation=1.08"
    )
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-loop", "1", "-i", image_path,
        "-i", wav_path,
        "-t", str(duration),
        "-vf", vf,
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k",
        "-shortest",
        "-movflags", "+faststart",
        out_mp4,
    ]
    subprocess.run(cmd, check=True)
    os.remove(wav_path)
    print(f"  ✓ {os.path.basename(out_mp4)} ({os.path.getsize(out_mp4)//1024} KB)")


def generate_demos():
    print("Generating real playable demo .mp4 videos...")
    make_demo_video(
        os.path.join(ASSETS_DIR, "demo_podcast.jpg"),
        os.path.join(DEMOS_DIR, "podcast_ia.mp4"),
        duration=26,
        seed=11,
        silence_windows=[(5.8, 7.1), (13.4, 14.8), (20.2, 21.5)],
    )
    make_demo_video(
        os.path.join(ASSETS_DIR, "demo_gaming.jpg"),
        os.path.join(DEMOS_DIR, "gaming_setup.mp4"),
        duration=24,
        seed=22,
        silence_windows=[(4.9, 6.2), (12.1, 13.5), (18.6, 19.8)],
    )
    make_demo_video(
        os.path.join(ASSETS_DIR, "broll_tech.jpg"),
        os.path.join(DEMOS_DIR, "tech_futuro.mp4"),
        duration=22,
        seed=33,
        silence_windows=[(6.0, 7.2), (14.5, 15.9)],
    )


if __name__ == "__main__":
    generate_sfx()
    generate_demos()
    print("All assets generated successfully!")

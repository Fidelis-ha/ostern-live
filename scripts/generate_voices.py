#!/usr/bin/env python3
"""
Phase 2: Automated German Neural Character Voices & Spatial Courtyard Soundscape
Generates:
  - public/assets/audio/voices/*.mp3 + voices_manifest.json (via edge-tts + ffmpeg)
  - public/assets/audio/ambient/*.mp3 (spatial courtyard loops + earth footsteps)
"""

import asyncio
import json
import math
import os
import random
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path

import edge_tts
import numpy as np
from scipy.signal import butter, lfilter

ROOT = Path(__file__).resolve().parent.parent
VOICES_DIR = ROOT / "public" / "assets" / "audio" / "voices"
AMBIENT_DIR = ROOT / "public" / "assets" / "audio" / "ambient"


def find_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    winget_root = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Packages"
    if winget_root.exists():
        matches = list(winget_root.rglob("ffmpeg.exe"))
        if matches:
            return str(matches[0])
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception as exc:
        raise RuntimeError("ffmpeg executable not found") from exc


FFMPEG = find_ffmpeg()

VOICE_CAST_PREFERENCES = {
    "NPC_Messenger": ["de-DE-TanjaNeural", "de-DE-AmalaNeural"],
    "NPC_Listener": ["de-DE-ChristophNeural", "de-DE-KillianNeural"],
    "NPC_Well_1": ["de-AT-IngridNeural", "de-DE-KatjaNeural"],
    "NPC_Well_2": ["de-CH-LeniNeural", "de-DE-SeraphinaMultilingualNeural"],
    "NPC_Carpenter": ["de-AT-JonasNeural", "de-DE-ConradNeural"],
    "NPC_Grain": ["fr-FR-VivienneMultilingualNeural", "de-CH-LeniNeural"],
    "BG_Crowd_M": ["de-CH-JanNeural", "de-DE-ChristophNeural"],
}

VOICE_LINES = [
    # --- Overheard passive courtyard lines ---
    {
        "id": "well_overhear_1",
        "speaker": "NPC_Well_1",
        "speakerLabel": "Nachbarin am Brunnen",
        "zone": "CourtyardWell",
        "rate": "+7%",
        "pitch": "+2Hz",
        "text": "Drei Schekel für ein Maß Gerste auf dem oberen Markt! Die Händler tun so, als wär schon wieder Festwoche.",
    },
    {
        "id": "well_overhear_2",
        "speaker": "NPC_Well_2",
        "speakerLabel": "Zweite Frau am Brunnen",
        "zone": "CourtyardWell",
        "rate": "+5%",
        "pitch": "+0Hz",
        "text": "Ach, lass sie reden – reich mir mal den zweiten Krug, bevor die Kinder wach sind und wieder alles umwerfen.",
    },
    {
        "id": "well_overhear_3",
        "speaker": "NPC_Well_1",
        "speakerLabel": "Nachbarin am Brunnen",
        "zone": "CourtyardWell",
        "rate": "+4%",
        "pitch": "+1Hz",
        "text": "Schau mal rüber zum Trog… die beiden stehen da schon seit Minuten wie angewurzelt. Bestimmt wieder irgendein Gerücht vom Tor.",
    },
    {
        "id": "carpenter_overhear_1",
        "speaker": "NPC_Carpenter",
        "speakerLabel": "Handwerker an der Werkbank",
        "zone": "CarpenterBench",
        "rate": "-4%",
        "pitch": "-5Hz",
        "text": "Zwei Fingerbreit abhobeln, dann sitzt der Riegel endlich gerade. Trockenes Olivenholz verzeiht keinen schiefen Schnitt.",
    },
    {
        "id": "grain_overhear_1",
        "speaker": "NPC_Grain",
        "speakerLabel": "Frau beim Getreide",
        "zone": "GrainCorner",
        "rate": "-2%",
        "pitch": "-1Hz",
        "text": "Immer Steinchen zwischen den Körnern… wenn man nicht jede Handvoll selber verliest, knirscht heut Abend das Brot.",
    },
    {
        "id": "trough_overhear_1",
        "speaker": "NPC_Messenger",
        "speakerLabel": "Botin am Wassertrog",
        "zone": "WaterTrough",
        "rate": "+10%",
        "pitch": "+3Hz",
        "text": "Ich sag dir doch, der schwere Stein war weg! Einfach weggerollt im vollen Morgenlicht – und das Grab war offen!",
    },
    {
        "id": "trough_overhear_2",
        "speaker": "NPC_Listener",
        "speakerLabel": "Mann am Wassertrog",
        "zone": "WaterTrough",
        "rate": "-14%",
        "pitch": "-4Hz",
        "text": "Warte… langsam. Du zitterst ja am ganzen Leib. Das kann doch nicht sein – wir haben es doch mit eigenen Augen gesehen…",
    },
    {
        "id": "trough_overhear_3",
        "speaker": "NPC_Messenger",
        "speakerLabel": "Botin am Wassertrog",
        "zone": "WaterTrough",
        "rate": "+8%",
        "pitch": "+2Hz",
        "text": "Und doch lebt er! Ich bin den ganzen Weg vom Garten gerannt – und hier klopfen und schwatzen alle einfach weiter, als wär es ein Morgen wie jeder andere!",
    },
    # --- Camera reactions & Charisma interview responses ---
    {
        "id": "well_cam_react",
        "speaker": "NPC_Well_1",
        "speakerLabel": "Nachbarin am Brunnen",
        "zone": "CourtyardWell",
        "rate": "+6%",
        "pitch": "+3Hz",
        "text": "Was ist das für ein seltsames Ding in deiner Hand? Willst du uns etwa beim Wasserschleppen abmalen?",
    },
    {
        "id": "well_reply_humor",
        "speaker": "NPC_Well_1",
        "speakerLabel": "Nachbarin am Brunnen",
        "zone": "CourtyardWell",
        "rate": "+7%",
        "pitch": "+3Hz",
        "text": "Ha, den Überblick behalten – das stimmt allerdings! Hier im Hof weiß niemand besser, was los ist. Nur die zwei drüben am Trog sind heute völlig überdreht.",
    },
    {
        "id": "well_reply_warm",
        "speaker": "NPC_Well_1",
        "speakerLabel": "Nachbarin am Brunnen",
        "zone": "CourtyardWell",
        "rate": "+5%",
        "pitch": "+2Hz",
        "text": "Echte Stimmen aus der Stadt? Na dann hör gut zu: teures Mehl, frisches Wasser und viel zu viel Wäsche! Was die drüben am Trog haben, weiß keiner – der Alltag wartet nicht.",
    },
    {
        "id": "carpenter_cam_react",
        "speaker": "NPC_Carpenter",
        "speakerLabel": "Handwerker",
        "zone": "CarpenterBench",
        "rate": "+2%",
        "pitch": "-5Hz",
        "text": "Hey, steh mir nicht im Licht – ich muss die Tür bis heute Abend fertig haben. Was filmst du da überhaupt?",
    },
    {
        "id": "carpenter_reply_respect",
        "speaker": "NPC_Carpenter",
        "speakerLabel": "Handwerker",
        "zone": "CarpenterBench",
        "rate": "-3%",
        "pitch": "-5Hz",
        "text": "Na gut, solange du mir nicht auf die Späne trittst. Schau her: saubere Zapfen, ehrliches Holz. In der Stadt wird jeden Tag viel geredet – aber eine Tür muss schließen.",
    },
    {
        "id": "carpenter_reply_pragmatic",
        "speaker": "NPC_Carpenter",
        "speakerLabel": "Handwerker",
        "zone": "CarpenterBench",
        "rate": "-2%",
        "pitch": "-4Hz",
        "text": "Schon recht, das ehrt dich. Seit dem Festtag ist die halbe Stadt unruhig, ständig rennt wer mit großen Augen vorbei. Ich halt mich an meine Arbeit.",
    },
    {
        "id": "grain_cam_react",
        "speaker": "NPC_Grain",
        "speakerLabel": "Frau beim Getreide",
        "zone": "GrainCorner",
        "rate": "+0%",
        "pitch": "+0Hz",
        "text": "Nanu, was hältst du mir denn da für ein glänzendes Täfelchen hin? Willst du mir etwa beim Körnerzählen helfen?",
    },
    {
        "id": "grain_reply_kind",
        "speaker": "NPC_Grain",
        "speakerLabel": "Frau beim Getreide",
        "zone": "GrainCorner",
        "rate": "-1%",
        "pitch": "+0Hz",
        "text": "Bleib ruhig ein Weilchen, Gesellschaft beim Verlesen tut gut. Seltsamer Morgen heute – überall Lärm wie immer, und drüben am Trog weint und strahlt sie zugleich.",
    },
    {
        "id": "messenger_cam_react",
        "speaker": "NPC_Messenger",
        "speakerLabel": "Botin am Wassertrog",
        "zone": "WaterTrough",
        "rate": "+7%",
        "pitch": "+2Hz",
        "text": "Glaubst du mir wenigstens? Alle anderen hier laufen einfach vorbei…",
    },
    {
        "id": "messenger_reply_empathy",
        "speaker": "NPC_Messenger",
        "speakerLabel": "Botin am Wassertrog",
        "zone": "WaterTrough",
        "rate": "+8%",
        "pitch": "+2Hz",
        "text": "Danke, dass du bleibst! Wir kamen im Morgengrauen zum Grab – alles schien verloren. Doch der Stein war fort, das Tuch lag leer da, und plötzlich rief er mich beim Namen!",
    },
    {
        "id": "listener_reply_pitcher",
        "speaker": "NPC_Listener",
        "speakerLabel": "Erstarrter Mann am Trog",
        "zone": "WaterTrough",
        "rate": "-15%",
        "pitch": "-5Hz",
        "text": "Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr.",
    },
    # --- Dedicated tight lines for the 22s Demo-Clip choreography ---
    {
        "id": "demo_well_bg",
        "speaker": "NPC_Well_1",
        "speakerLabel": "Nachbarin am Brunnen",
        "zone": "CourtyardWell",
        "rate": "+7%",
        "pitch": "+2Hz",
        "text": "Drei Schekel für Gerste auf dem Markt! Reich mir rasch den nächsten Krug, die Wäsche muss noch vor Mittag trocknen.",
    },
    {
        "id": "demo_messenger_urgent",
        "speaker": "NPC_Messenger",
        "speakerLabel": "Botin am Wassertrog",
        "zone": "WaterTrough",
        "rate": "+9%",
        "pitch": "+3Hz",
        "text": "Glaubst du mir wenigstens? Der Stein am Grab war weggerollt – er lebt, und hier machen alle einfach weiter!",
    },
    {
        "id": "demo_listener_still",
        "speaker": "NPC_Listener",
        "speakerLabel": "Mann am Wassertrog",
        "zone": "WaterTrough",
        "rate": "-15%",
        "pitch": "-5Hz",
        "text": "Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr.",
    },
]


async def resolve_voices() -> dict[str, str]:
    available = await edge_tts.list_voices()
    short_names = {v["ShortName"] for v in available if v["ShortName"].startswith("de-")}
    print(f"Found {len(short_names)} German edge-tts neural voices.")
    resolved = {}
    used = set()
    for role, prefs in VOICE_CAST_PREFERENCES.items():
        chosen = None
        for cand in prefs:
            if cand in short_names and cand not in used:
                chosen = cand
                break
        if not chosen:
            for cand in prefs:
                if cand in short_names:
                    chosen = cand
                    break
        if not chosen:
            chosen = sorted(short_names)[0]
        resolved[role] = chosen
        used.add(chosen)
        print(f"  {role} -> {chosen}")
    return resolved


def run_ffmpeg_normalize_courtyard(raw_mp3: Path, out_mp3: Path) -> float:
    """Normalize speech loudness and add subtle natural stone-courtyard early reflection."""
    af = (
        "highpass=f=85,"
        "lowpass=f=11500,"
        "aecho=0.88:0.82:19|34:0.12|0.06,"
        "loudnorm=I=-16:TP=-1.5:LRA=9"
    )
    subprocess.run(
        [
            FFMPEG,
            "-y",
            "-i",
            str(raw_mp3),
            "-af",
            af,
            "-ar",
            "44100",
            "-ac",
            "1",
            "-b:a",
            "128k",
            str(out_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    # Probe duration via ffmpeg -i or wave decode
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp_wav:
        wav_path = Path(tmp_wav.name)
    try:
        subprocess.run(
            [FFMPEG, "-y", "-i", str(out_mp3), str(wav_path)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        with wave.open(str(wav_path), "rb") as wf:
            dur = wf.getnframes() / float(wf.getframerate())
        return round(dur, 2)
    finally:
        wav_path.unlink(missing_ok=True)


async def generate_all_voices(cast: dict[str, str]) -> list[dict]:
    VOICES_DIR.mkdir(parents=True, exist_ok=True)
    manifest_entries = []

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_path = Path(tmpdir)
        for item in VOICE_LINES:
            voice_name = cast[item["speaker"]]
            raw_file = tmp_path / f"{item['id']}_raw.mp3"
            out_file = VOICES_DIR / f"{item['id']}.mp3"

            communicate = edge_tts.Communicate(
                text=item["text"],
                voice=voice_name,
                rate=item["rate"],
                pitch=item["pitch"],
            )
            await communicate.save(str(raw_file))
            duration = run_ffmpeg_normalize_courtyard(raw_file, out_file)

            entry = {
                "id": item["id"],
                "file": f"/assets/audio/voices/{item['id']}.mp3",
                "speaker": item["speaker"],
                "speakerLabel": item["speakerLabel"],
                "voice": voice_name,
                "zone": item["zone"],
                "rate": item["rate"],
                "pitch": item["pitch"],
                "duration": duration,
                "text": item["text"],
            }
            manifest_entries.append(entry)
            print(f"  [VOICE] {item['id']}.mp3 ({duration:.2f}s, {voice_name})")

    manifest = {
        "generatedWith": "edge-tts + ffmpeg courtyard normalization",
        "replaceableHint": "Replace any MP3 in public/assets/audio/voices/ 1:1 with studio recordings keeping the same filename.",
        "cast": cast,
        "lines": {e["id"]: e for e in manifest_entries},
    }
    manifest_path = VOICES_DIR / "voices_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Saved {manifest_path}")
    return manifest_entries


def bandpass(sig: np.ndarray, low: float, high: float, sr: int, order: int = 3) -> np.ndarray:
    nyq = 0.5 * sr
    b, a = butter(order, [max(20.0, low) / nyq, min(nyq * 0.95, high) / nyq], btype="band")
    return lfilter(b, a, sig)


def lowpass(sig: np.ndarray, cutoff: float, sr: int, order: int = 3) -> np.ndarray:
    nyq = 0.5 * sr
    b, a = butter(order, min(nyq * 0.95, cutoff) / nyq, btype="low")
    return lfilter(b, a, sig)


def save_wav_to_mp3(samples: np.ndarray, sr: int, out_mp3: Path, bitrate: str = "128k"):
    peak = np.max(np.abs(samples)) + 1e-8
    norm = np.clip(samples / peak * 0.85, -1.0, 1.0)
    pcm = (norm * 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = Path(tf.name)
    try:
        with wave.open(str(wav_path), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(pcm.tobytes())
        subprocess.run(
            [
                FFMPEG,
                "-y",
                "-i",
                str(wav_path),
                "-ar",
                "44100",
                "-ac",
                "1",
                "-b:a",
                bitrate,
                str(out_mp3),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    finally:
        wav_path.unlink(missing_ok=True)


def crossfade_loop(sig: np.ndarray, fade_samples: int) -> np.ndarray:
    body = sig[:-fade_samples].copy()
    tail = sig[-fade_samples:]
    alpha = np.linspace(0.0, 1.0, fade_samples)
    body[:fade_samples] = body[:fade_samples] * alpha + tail * (1.0 - alpha)
    return body


async def generate_ambient_loops(cast: dict[str, str]):
    AMBIENT_DIR.mkdir(parents=True, exist_ok=True)
    sr = 44100
    rng = np.random.default_rng(42)

    # 1. Continuous water spill from overturned clay pitcher onto stone & trough water (10s seamless loop)
    dur_w = 11.0
    n_w = int(sr * dur_w)
    t_w = np.arange(n_w) / sr
    # Gentle continuous stream + resonant water bubbles/droplets hitting trough surface
    base_stream = bandpass(rng.normal(0, 1, n_w), 450, 2600, sr, 2) * (0.22 + 0.06 * np.sin(2 * np.pi * 1.7 * t_w))
    stone_trickle = bandpass(rng.normal(0, 1, n_w), 1400, 5200, sr, 2) * (0.10 + 0.04 * np.sin(2 * np.pi * 3.1 * t_w + 0.8))
    droplets = np.zeros(n_w)
    for _ in range(165):
        pos = rng.integers(0, n_w - int(0.09 * sr))
        f0 = rng.uniform(520, 1650)
        f1 = f0 * rng.uniform(1.18, 1.42)
        ln = int(rng.uniform(0.025, 0.065) * sr)
        tt = np.arange(ln) / sr
        env = np.exp(-tt * rng.uniform(45, 85)) * np.sin(np.pi * np.minimum(1.0, tt / 0.004))
        chirp = np.sin(2 * np.pi * (f0 * tt + 0.5 * (f1 - f0) * tt * tt / (ln / sr)))
        droplets[pos : pos + ln] += chirp * env * rng.uniform(0.18, 0.45)
    water_sig = crossfade_loop(base_stream + stone_trickle + droplets, sr)
    save_wav_to_mp3(water_sig, sr, AMBIENT_DIR / "water_spill_loop.mp3")
    print("  [AMBIENT] water_spill_loop.mp3")

    # 2. Carpenter bench work: wood planing strokes (Hobeln) + occasional wooden mallet taps (12s loop)
    dur_c = 13.0
    n_c = int(sr * dur_c)
    carp_sig = np.zeros(n_c)
    # Planing strokes every ~1.8s
    stroke_times = [0.4, 2.1, 4.0, 6.2, 8.0, 10.3]
    for st in stroke_times:
        idx = int(st * sr)
        sln = int(rng.uniform(0.42, 0.62) * sr)
        if idx + sln >= n_c:
            continue
        tt = np.arange(sln) / sr
        scrape_noise = bandpass(rng.normal(0, 1, sln), 650, 3400, sr, 2)
        wood_body = bandpass(rng.normal(0, 1, sln), 220, 680, sr, 2)
        env = np.sin(np.pi * tt / (sln / sr)) ** 0.7 * (0.75 + 0.25 * np.sin(2 * np.pi * 14 * tt))
        carp_sig[idx : idx + sln] += (scrape_noise * 0.55 + wood_body * 0.45) * env * 0.7
    # Wooden mallet taps
    tap_times = [3.25, 3.55, 7.25, 7.52, 9.45]
    for mt in tap_times:
        idx = int(mt * sr)
        tln = int(0.14 * sr)
        if idx + tln >= n_c:
            continue
        tt = np.arange(tln) / sr
        thud = (
            np.sin(2 * np.pi * 185 * tt) * np.exp(-tt * 55) * 0.65
            + np.sin(2 * np.pi * 410 * tt) * np.exp(-tt * 85) * 0.35
            + bandpass(rng.normal(0, 1, tln), 500, 2400, sr, 2) * np.exp(-tt * 110) * 0.4
        )
        carp_sig[idx : idx + tln] += thud * rng.uniform(0.65, 0.9)
    carp_sig = crossfade_loop(carp_sig, sr)
    save_wav_to_mp3(carp_sig, sr, AMBIENT_DIR / "carpenter_work_loop.mp3")
    print("  [AMBIENT] carpenter_work_loop.mp3")

    # 3. Chickens pecking/clucking + subtle goat movement (12s loop)
    dur_a = 13.0
    n_a = int(sr * dur_a)
    anim_sig = lowpass(rng.normal(0, 1, n_a), 300, sr, 2) * 0.015
    cluck_clusters = [0.8, 1.02, 1.22, 3.6, 3.82, 6.4, 6.62, 6.85, 9.3, 9.55, 11.1]
    for ct in cluck_clusters:
        idx = int(ct * sr)
        cln = int(rng.uniform(0.07, 0.12) * sr)
        if idx + cln >= n_a:
            continue
        tt = np.arange(cln) / sr
        f0 = rng.uniform(310, 420)
        glottal = (
            np.sin(2 * np.pi * f0 * tt)
            + 0.65 * np.sin(2 * np.pi * 2 * f0 * tt + 0.4)
            + 0.4 * np.sin(2 * np.pi * 3 * f0 * tt)
        )
        formant = bandpass(glottal + rng.normal(0, 0.25, cln), 550, 2100, sr, 2)
        env = np.exp(-tt * 34) * np.sin(np.pi * np.minimum(1.0, tt / 0.012))
        anim_sig[idx : idx + cln] += formant * env * rng.uniform(0.28, 0.48)
    # Soft distant goat bleat around 5.0s
    g_idx = int(5.0 * sr)
    g_ln = int(0.55 * sr)
    tt = np.arange(g_ln) / sr
    vibrato = 185 + 14 * np.sin(2 * np.pi * 21 * tt)
    phase = 2 * np.pi * np.cumsum(vibrato) / sr
    bleat = sum(np.sin(k * phase) / (k**0.85) for k in range(1, 7))
    bleat_f = bandpass(bleat + rng.normal(0, 0.15, g_ln), 420, 2400, sr, 2)
    bleat_env = np.sin(np.pi * tt / (g_ln / sr)) ** 0.6 * (0.7 + 0.3 * np.sin(2 * np.pi * 21 * tt))
    anim_sig[g_idx : g_idx + g_ln] += bleat_f * bleat_env * 0.22
    anim_sig = crossfade_loop(anim_sig, sr)
    save_wav_to_mp3(anim_sig, sr, AMBIENT_DIR / "chickens_goat_loop.mp3")
    print("  [AMBIENT] chickens_goat_loop.mp3")

    # 4. Courtyard bustling daytime murmur (layered distant voices + morning breeze + cloth flutter + pottery clinks)
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        murmur_phrases = [
            (cast["BG_Crowd_M"], "-5%", "-6Hz", "Bring die beiden Körbe zum Tor hinunter, der Esel steht schon bereit, und vergiss das Öl für die Lampen nicht."),
            (cast["NPC_Well_2"], "+4%", "-1Hz", "Hast du das frische Fladenbrot schon aus dem Ofen geholt? Die Nachbarn vom oberen Haus wollten heute noch vorbeischauen."),
            (cast["NPC_Grain"], "+1%", "-2Hz", "Leg das Leinentuch lieber höher auf die Leine, sonst streift die Ziege wieder daran vorbei, wenn die Kinder durch den Hof laufen."),
        ]
        murmur_wavs = []
        for idx_m, (v_name, rt, pt, txt) in enumerate(murmur_phrases):
            mp3_p = tmp / f"m_{idx_m}.mp3"
            wav_p = tmp / f"m_{idx_m}.wav"
            comm = edge_tts.Communicate(text=txt, voice=v_name, rate=rt, pitch=pt)
            await comm.save(str(mp3_p))
            subprocess.run(
                [
                    FFMPEG,
                    "-y",
                    "-i",
                    str(mp3_p),
                    "-af",
                    "highpass=f=180,lowpass=f=1900,aecho=0.8:0.85:45|82:0.32|0.22",
                    "-ar",
                    str(sr),
                    "-ac",
                    "1",
                    str(wav_p),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            with wave.open(str(wav_p), "rb") as wf:
                raw = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
                murmur_wavs.append(raw)

    dur_m = 14.0
    n_m = int(sr * dur_m)
    t_m = np.arange(n_m) / sr
    # Warm courtyard open-air breeze & cloth flutter
    breeze = lowpass(rng.normal(0, 1, n_m), 420, sr, 2) * (0.06 + 0.03 * np.sin(2 * np.pi * 0.22 * t_m))
    murmur_mix = breeze.copy()
    offsets = [0.0, 2.3, 4.8]
    gains = [0.24, 0.21, 0.19]
    for raw_v, off, gn in zip(murmur_wavs, offsets, gains):
        pos = int(off * sr)
        while pos < n_m:
            take = min(len(raw_v), n_m - pos)
            murmur_mix[pos : pos + take] += raw_v[:take] * gn
            pos += len(raw_v) + int(0.8 * sr)
    # Subtle clay jug / pottery clinks
    for pt_t in [1.8, 6.1, 10.4]:
        idx = int(pt_t * sr)
        pln = int(0.11 * sr)
        tt = np.arange(pln) / sr
        clink = (
            np.sin(2 * np.pi * 690 * tt) * np.exp(-tt * 48)
            + 0.5 * np.sin(2 * np.pi * 1120 * tt) * np.exp(-tt * 68)
        )
        murmur_mix[idx : idx + pln] += clink * 0.12
    murmur_mix = crossfade_loop(murmur_mix, sr)
    save_wav_to_mp3(murmur_mix, sr, AMBIENT_DIR / "courtyard_murmur.mp3")
    print("  [AMBIENT] courtyard_murmur.mp3")

    # 5. Dry packed-earth & pebble footsteps (4 subtle variations combined in footsteps_earth.mp3 + single step)
    step_len = int(0.24 * sr)
    tt = np.arange(step_len) / sr
    crunch = bandpass(rng.normal(0, 1, step_len), 320, 4200, sr, 2) * np.exp(-tt * 28)
    heel = lowpass(rng.normal(0, 1, step_len), 240, sr, 2) * np.exp(-tt * 38) * 1.4
    env = np.sin(np.pi * np.minimum(1.0, tt / 0.015))
    step_sig = (crunch * 0.65 + heel * 0.55) * env
    save_wav_to_mp3(step_sig, sr, AMBIENT_DIR / "footstep_earth.mp3", bitrate="96k")
    print("  [AMBIENT] footstep_earth.mp3")


async def main():
    print(f"Using ffmpeg: {FFMPEG}")
    cast = await resolve_voices()
    await generate_all_voices(cast)
    await generate_ambient_loops(cast)
    print("All German neural voices and courtyard spatial loops generated successfully!")


if __name__ == "__main__":
    asyncio.run(main())

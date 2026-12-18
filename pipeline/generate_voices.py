#!/usr/bin/env python3
"""
ostern-live.de – Gemini TTS Voice Pipeline (PROJEKT_BIBEL.md §2, §5, §9)

Replaces legacy scripts/generate_voices.py (edge-tts).
Uses the official Google GenAI Python SDK (`google-genai`, `api_version="v1beta"`)
with Gemini TTS:
  1. Primary:   gemini-3.8-flash-tts  (speechMetadata + speechConfig + inline cues)
  2. Fallback:  gemini-3.8-flash-lite-tts
  3. Fallback:  gemini-2.5-pro-preview-tts
  4. Fallback:  gemini-2.5-flash-preview-tts

Modes:
  --casting
      Generates all 3 candidate voices for each speaker using that speaker's first
      line into pipeline/out/casting/<speaker>/ and STOPS so the project lead can
      pick the cast in content/scenes/<sceneId>/casting.json.

  normal (default)
      Generates 2 takes per line (all 42 lines) into pipeline/out/takes/, selects
      the take whose trimmed duration is closest to `zielDauerSek` (overrideable
      via casting.json `takeOverrides`), applies dry ffmpeg post-processing
      (silence trim <= 120 ms margin, two-pass -18 LUFS loudnorm, mono, 48 kHz,
      NO reverb, MP3 96 kbit/s) to public/scenes/<sceneId>/audio/voices/<id>.mp3,
      and writes voices_manifest.json per Bibel §9.

API key:
  Loaded from .env (`GEMINI_API_KEY`) or environment. NEVER logged or printed.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import time
import wave
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SCENE_ID = "hof-am-brunnen"

DEFAULT_MODEL_CHAIN = [
    "gemini-3.8-flash-tts",
    "gemini-3.8-flash-lite-tts",
    "gemini-3.1-flash-tts-preview",
    "gemini-2.5-pro-preview-tts",
    "gemini-2.5-flash-preview-tts",
]

SPEAKER_DISPLAY_LABELS: dict[str, str] = {
    "NPC_Messenger": "Botin am Wassertrog",
    "NPC_Listener": "Mann am Wassertrog",
    "NPC_Well_1": "Nachbarin am Brunnen",
    "NPC_Well_2": "Zweite Nachbarin",
    "NPC_Well_3": "Dritte Nachbarin",
    "NPC_Carpenter": "Handwerker an der Werkbank",
    "NPC_Grain": "Frau beim Getreide",
    "NPC_Passerby_1": "Passant im Hof",
    "NPC_Passerby_2": "Passantin mit Korb",
    "NPC_Passerby_3": "Passant vom Tor",
}

SPEAKER_DEFAULT_ZONES: dict[str, str] = {
    "NPC_Messenger": "WaterTrough",
    "NPC_Listener": "WaterTrough",
    "NPC_Well_1": "CourtyardWell",
    "NPC_Well_2": "CourtyardWell",
    "NPC_Well_3": "CourtyardWell",
    "NPC_Carpenter": "CarpenterBench",
    "NPC_Grain": "GrainCorner",
    "NPC_Passerby_1": "CourtyardWell",
    "NPC_Passerby_2": "CourtyardWell",
    "NPC_Passerby_3": "CourtyardWell",
}

# Max leading/trailing silence padding retained after trimming (Bibel / Prompt 06: <= 120 ms)
MAX_SILENCE_MARGIN_SEC = 0.12
LEADING_MARGIN_SEC = 0.09
TRAILING_MARGIN_SEC = 0.11

# Two-pass EBU R128 dialog target (Bibel / Prompt 06)
TARGET_LUFS = -18.0
TARGET_TP = -1.5
TARGET_LRA = 9.0

GLOBAL_DIRECTION = (
    "Natürliches, dokumentarisches Deutsch ohne Theaterpathos, "
    "trockene Nahaufnahme ohne Hall, glaubwürdige Alltagssprache."
)


# ---------------------------------------------------------------------------
# Environment & External Tools
# ---------------------------------------------------------------------------

def load_dotenv(env_path: Path) -> None:
    """Minimal .env loader (never prints values)."""
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        if key.startswith("export "):
            key = key[7:].strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        elif " #" in value:
            value = value.split(" #", 1)[0].strip()
        if key and key not in os.environ:
            os.environ[key] = value


def get_temp_root() -> Path:
    """Follow Bibel §3 G: storage rule when drive G: is available."""
    g_tmp = Path("G:/tmp/ostern-audio")
    if Path("G:/").exists():
        g_tmp.mkdir(parents=True, exist_ok=True)
        return g_tmp
    fallback = Path(tempfile.gettempdir()) / "ostern-audio"
    fallback.mkdir(parents=True, exist_ok=True)
    return fallback


def find_ffmpeg() -> str:
    for env_key in ("FFMPEG_PATH", "FFMPEG"):
        cand = os.environ.get(env_key)
        if cand and Path(cand).is_file():
            return cand
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    winget_root = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Packages"
    if winget_root.is_dir():
        matches = list(winget_root.rglob("ffmpeg.exe"))
        if matches:
            return str(matches[0])
    try:
        import imageio_ffmpeg  # type: ignore
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception as exc:
        raise RuntimeError("ffmpeg executable not found in PATH or WinGet packages.") from exc


def find_ffprobe(ffmpeg_bin: str) -> str | None:
    sibling = Path(ffmpeg_bin).with_name("ffprobe.exe" if os.name == "nt" else "ffprobe")
    if sibling.is_file():
        return str(sibling)
    return shutil.which("ffprobe")


# ---------------------------------------------------------------------------
# Ink & Regie Parsing
# ---------------------------------------------------------------------------

INK_LINE_RE = re.compile(
    r"^\s*(?P<text>.+?)\s*"
    r"#\s*speaker:(?P<speaker>\S+)\s*"
    r"#\s*audio:(?P<audio>\S+)\s*"
    r"#\s*anim:(?P<anim>\S+)\s*"
    r"#\s*look:(?P<look>\S+)\s*"
    r"#\s*emotion:(?P<emotion>\S+)\s*$"
)


def parse_ink_metadata(ink_path: Path) -> dict[str, dict[str, str]]:
    """Extracts Bibel §9 line tags (# speaker, # audio, # anim, # look, # emotion) from dialog.ink."""
    meta: dict[str, dict[str, str]] = {}
    if not ink_path.is_file():
        return meta
    current_zone: str | None = None
    for raw_line in ink_path.read_text(encoding="utf-8").splitlines():
        stripped = raw_line.strip()
        if not stripped or stripped.startswith("//"):
            continue
        knot_match = re.match(r"^===\s*([A-Za-z0-9_]+)\s*===", stripped)
        if knot_match:
            knot = knot_match.group(1)
            if knot.startswith("overhear_"):
                z = knot[len("overhear_"):]
                current_zone = "CourtyardWell" if z == "CourtyardPath" else z
            else:
                current_zone = None
            continue
        m = INK_LINE_RE.match(raw_line)
        if not m:
            continue
        audio_id = m.group("audio")
        if audio_id.startswith("<"):
            continue
        if audio_id not in meta:
            speaker = m.group("speaker")
            meta[audio_id] = {
                "text": m.group("text").strip(),
                "speaker": speaker,
                "anim": m.group("anim"),
                "look": m.group("look"),
                "emotion": m.group("emotion"),
                "zone": current_zone or SPEAKER_DEFAULT_ZONES.get(speaker, "CourtyardWell"),
            }
    return meta


def load_casting_config(casting_path: Path) -> dict[str, Any]:
    """
    Loads casting.json supporting either:
      {
        "voices": { "NPC_Messenger": "Sulafat", ... },
        "takeOverrides": { "messenger_react_01": 2 },
        "lineVoices": { "messenger_overhear_03": "Kore" },
        "lineRegie": { "messenger_overhear_03": "..." }
      }
    or a flat mapping { "NPC_Messenger": "Sulafat", ... }.
    """
    raw = json.loads(casting_path.read_text(encoding="utf-8"))
    if not isinstance(raw, dict):
        raise ValueError(f"Invalid casting.json format: {casting_path}")
    if "voices" in raw and isinstance(raw["voices"], dict):
        voices = {str(k): str(v) for k, v in raw["voices"].items()}
        take_overrides = {
            str(k): int(v)
            for k, v in (raw.get("takeOverrides") or {}).items()
            if int(v) in (1, 2)
        }
        line_voices = {str(k): str(v) for k, v in (raw.get("lineVoices") or {}).items()}
        line_regie = {str(k): str(v) for k, v in (raw.get("lineRegie") or {}).items()}
        return {
            "voices": voices,
            "takeOverrides": take_overrides,
            "lineVoices": line_voices,
            "lineRegie": line_regie,
        }
    voices = {
        str(k): str(v)
        for k, v in raw.items()
        if k.startswith("NPC_") and isinstance(v, str)
    }
    return {"voices": voices, "takeOverrides": {}, "lineVoices": {}, "lineRegie": {}}


# ---------------------------------------------------------------------------
# Prompt / Inline Cue Formatting
# ---------------------------------------------------------------------------

def build_style_and_text(
    line: dict[str, Any],
    speaker_profile: dict[str, Any],
    for_gemini_38: bool,
    regie_override: str | None = None,
) -> tuple[str, str]:
    """
    Builds (style_instruction, formatted_text) for Gemini TTS.
    - For Gemini 3.8 TTS: text is treated strictly as verbatim transcript; safe inline
      vocal tags use <angle brackets> while sustained acting cues go into speechMetadata.style.
    - For Gemini 2.5 TTS: returns plain transcript + full directorial style instruction.
    """
    base_text = str(line["text"]).strip()
    regie = (regie_override or str(line.get("regie", ""))).strip()
    tags = [str(t).strip().lower() for t in (line.get("tags") or [])]

    style_parts = [GLOBAL_DIRECTION]
    if speaker_profile.get("klangfarbe"):
        style_parts.append(f"Stimme: {speaker_profile['klangfarbe']}.")
    if speaker_profile.get("tempo"):
        style_parts.append(f"Tempo: {speaker_profile['tempo']}.")
    if speaker_profile.get("sprechnotiz"):
        style_parts.append(str(speaker_profile["sprechnotiz"]))
    if regie:
        style_parts.append(f"Regie für diese Zeile: {regie}")

    # Convert stylistic bracket tags into style guidance so they are never read aloud
    if "[quietly]" in tags:
        style_parts.append("Leise, ruhig und zurückgenommen gesprochen.")
    if "[hesitates]" in tags:
        style_parts.append("Leicht zögernd und stockend am Satzanfang.")
    if "[soft laugh]" in tags:
        style_parts.append("Mit einem leisen, warmen Schmunzeln in der Stimme.")
    if "[exhale]" in tags:
        style_parts.append("Mit kurzem, natürlichem Ausatmen.")

    style_instruction = " ".join(p.strip() for p in style_parts if p and p.strip())

    if not for_gemini_38:
        return style_instruction, base_text

    # Insert verified angle-bracket vocal cues cleanly for Gemini 3.8 TTS
    tts_text = base_text
    if "[short pause]" in tags:
        if "…" in tts_text:
            tts_text = tts_text.replace("…", "… <short pause>", 1)
        elif " – " in tts_text:
            tts_text = tts_text.replace(" – ", " <short pause> – ", 1)

    prefix_cues: list[str] = []
    if "[breath]" in tags:
        prefix_cues.append("<breath>")
    elif "[sigh]" in tags:
        prefix_cues.append("<sigh>")
    if "[chuckle]" in tags:
        prefix_cues.append("<chuckle>")

    if prefix_cues:
        tts_text = f"{' '.join(prefix_cues)} {tts_text}"

    return style_instruction, tts_text


# ---------------------------------------------------------------------------
# Audio Format Detection & WAV Saving
# ---------------------------------------------------------------------------

def parse_pcm_sample_rate(mime_type: str, default_rate: int = 24000) -> int:
    m = re.search(r"rate=(\d+)", mime_type or "", flags=re.IGNORECASE)
    if m:
        return int(m.group(1))
    return default_rate


def save_tts_audio_as_wav(
    audio_data: bytes,
    mime_type: str,
    dest_wav: Path,
    ffmpeg_bin: str,
) -> str:
    """
    Inspects mime_type and file header to save a valid WAV file:
      - Gemini 3.8 TTS unary generateContent returns complete 24 kHz mono WAV (`audio/wav`, RIFF).
      - Gemini 2.5 TTS often returns raw PCM (`audio/L16;codec=pcm;rate=24000`).
      - Any compressed return (`audio/mpeg`, `audio/ogg`) is decoded to WAV via ffmpeg.
    Returns detected format label for logging.
    """
    dest_wav.parent.mkdir(parents=True, exist_ok=True)
    mt = (mime_type or "").lower()

    if audio_data[:4] == b"RIFF" and audio_data[8:12] == b"WAVE":
        dest_wav.write_bytes(audio_data)
        return f"wav ({mime_type or 'RIFF'})"

    if "audio/wav" in mt or "audio/x-wav" in mt:
        # Guard against servers labeling raw PCM as audio/wav without RIFF header
        if audio_data[:4] == b"RIFF":
            dest_wav.write_bytes(audio_data)
            return f"wav ({mime_type})"

    if "audio/l16" in mt or "pcm" in mt or not mt or ("audio/wav" in mt and audio_data[:4] != b"RIFF"):
        sr = parse_pcm_sample_rate(mt, default_rate=24000)
        # Ensure even byte count for 16-bit PCM
        pcm = audio_data[: len(audio_data) - (len(audio_data) % 2)]
        with wave.open(str(dest_wav), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(pcm)
        return f"pcm->wav ({sr}Hz, {mime_type or 'raw-L16'})"

    # Fallback: decode MP3/OGG/etc. to WAV via ffmpeg
    suffix = ".mp3" if ("mpeg" in mt or "mp3" in mt) else ".ogg" if "ogg" in mt else ".bin"
    with tempfile.NamedTemporaryFile(dir=get_temp_root(), suffix=suffix, delete=False) as tf:
        tmp_in = Path(tf.name)
        tf.write(audio_data)
    try:
        subprocess.run(
            [ffmpeg_bin, "-y", "-i", str(tmp_in), "-ac", "1", "-ar", "24000", str(dest_wav)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    finally:
        tmp_in.unlink(missing_ok=True)
    return f"decoded->wav ({mime_type})"


# ---------------------------------------------------------------------------
# Gemini TTS Client Wrapper with Exponential Backoff & Model Fallback
# ---------------------------------------------------------------------------

def _is_retryable_error(exc: Exception) -> bool:
    msg = str(exc).lower()
    return any(
        token in msg
        for token in (
            "429",
            "resource_exhausted",
            "quota",
            "rate limit",
            "rate_limit",
            "too many requests",
            "503",
            "500",
            "504",
            "unavailable",
            "deadline",
            "timeout",
            "connection",
            "overloaded",
        )
    )


def _is_model_unavailable_or_quota_error(exc: Exception) -> bool:
    msg = str(exc).lower()
    return any(
        token in msg
        for token in (
            "404",
            "not found",
            "not_found",
            "unsupported",
            "permission",
            "429",
            "resource_exhausted",
            "quota",
            "rate limit",
            "503",
            "unavailable",
        )
    )


@dataclass
class SynthesisResult:
    wav_path: Path
    model_used: str
    voice_name: str
    detected_format: str


class GeminiTTSClient:
    def __init__(
        self,
        api_key: str,
        model_chain: list[str],
        ffmpeg_bin: str,
        max_retries_per_model: int = 3,
        base_backoff_sec: float = 2.0,
    ) -> None:
        from google import genai
        from google.genai import types

        self._types = types
        self.model_chain = list(model_chain)
        self.ffmpeg_bin = ffmpeg_bin
        self.max_retries_per_model = max_retries_per_model
        self.base_backoff_sec = base_backoff_sec
        self.model_cooldown_until: dict[str, float] = {}
        self.daily_exhausted: dict[str, str] = {}
        self.client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(api_version="v1beta"),
        )

    def _call_model_once(
        self,
        model: str,
        voice_name: str,
        style_instruction: str,
        tts_text: str,
        use_direct_voice_field: bool = False,
        use_speech_metadata: bool = True,
    ) -> tuple[bytes, str]:
        types = self._types
        is_v3 = model.startswith("gemini-3.")

        if use_direct_voice_field and is_v3:
            voice_cfg = types.VoiceConfig(voice=voice_name)
        else:
            voice_cfg = types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice_name)
            )

        speech_cfg = types.SpeechConfig(voice_config=voice_cfg)
        gen_cfg = types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=speech_cfg,
        )

        if is_v3 and use_speech_metadata:
            contents = [
                types.Content(
                    role="user",
                    parts=[
                        types.Part(
                            text=tts_text,
                            speech_metadata=types.SpeechMetadata(style=style_instruction),
                        )
                    ],
                )
            ]
        else:
            prompt = (
                f"Regie (nicht vorlesen, nur als Sprechanweisung umsetzen): {style_instruction}\n\n"
                f"Sprich exakt den folgenden deutschen Text (trocken, natürlich, ohne Hall):\n"
                f"{tts_text}"
            )
            contents = [types.Content(role="user", parts=[types.Part(text=prompt)])]

        response = self.client.models.generate_content(
            model=model,
            contents=contents,
            config=gen_cfg,
        )

        for cand in response.candidates or []:
            content = getattr(cand, "content", None)
            for part in (getattr(content, "parts", None) or []):
                inline = getattr(part, "inline_data", None)
                if inline and inline.data:
                    raw = inline.data
                    if isinstance(raw, str):
                        raw = base64.b64decode(raw)
                    return bytes(raw), str(inline.mime_type or "")

        raise RuntimeError(f"Model {model} returned no inline audio data.")

    def synthesize_to_wav(
        self,
        line: dict[str, Any],
        speaker_profile: dict[str, Any],
        voice_name: str,
        dest_wav: Path,
        regie_override: str | None = None,
    ) -> SynthesisResult:
        last_error: Exception | None = None

        for round_idx in range(4):
            remaining_models = [m for m in self.model_chain if m not in self.daily_exhausted]
            if not remaining_models:
                hints = "; ".join(f"{m}: {info}" for m, info in self.daily_exhausted.items())
                raise RuntimeError(
                    f"Tageskontingent (Free-Tier RPD) aller TTS-Modelle erschöpft ({hints}). "
                    f"Vorhandene Takes in pipeline/out/takes/ bleiben erhalten – Skript setzt beim nächsten Lauf nahtlos fort."
                )

            now = time.monotonic()
            active_models = [
                m for m in remaining_models if self.model_cooldown_until.get(m, 0.0) <= now
            ]
            if not active_models:
                soonest = min(self.model_cooldown_until.get(m, now) for m in remaining_models)
                wait_s = max(2.0, min(65.0, soonest - now + 1.0))
                print(f"    [COOLDOWN] Modelle im Minuten-Rate-Limit – warte {wait_s:.1f}s (Runde {round_idx + 1}/4)...")
                time.sleep(wait_s)
                active_models = list(remaining_models)

            for model in active_models:
                is_38 = model.startswith("gemini-3.8")
                use_direct_voice_field = False
                use_speech_metadata = is_38

                for attempt in range(self.max_retries_per_model):
                    style_instruction, tts_text = build_style_and_text(
                        line,
                        speaker_profile,
                        for_gemini_38=use_speech_metadata,
                        regie_override=regie_override,
                    )
                    try:
                        audio_bytes, mime_type = self._call_model_once(
                            model=model,
                            voice_name=voice_name,
                            style_instruction=style_instruction,
                            tts_text=tts_text,
                            use_direct_voice_field=use_direct_voice_field,
                            use_speech_metadata=use_speech_metadata,
                        )
                        fmt = save_tts_audio_as_wav(audio_bytes, mime_type, dest_wav, self.ffmpeg_bin)
                        return SynthesisResult(
                            wav_path=dest_wav,
                            model_used=model,
                            voice_name=voice_name,
                            detected_format=fmt,
                        )
                    except Exception as exc:
                        last_error = exc
                        msg_lower = str(exc).lower()
                        short_err = str(exc).replace("\n", " ")[:140]

                        # If a model rejects speechMetadata, retry once with style prompt
                        if (
                            use_speech_metadata
                            and (
                                "speech_metadata" in msg_lower
                                or "speechmetadata" in msg_lower
                                or "speech metadata" in msg_lower
                            )
                        ):
                            use_speech_metadata = False
                            print(f"    [INFO] {model} ohne speechMetadata -> nutze Regie-Prompt.")
                            continue

                        # If 3.8 rejects prebuiltVoiceConfig in favor of VoiceConfig.voice, switch once
                        if (
                            is_38
                            and not use_direct_voice_field
                            and "prebuilt" in msg_lower
                            and ("invalid" in msg_lower or "unknown" in msg_lower)
                        ):
                            use_direct_voice_field = True
                            continue

                        # 404 / unsupported model -> disable for session and try fallback immediately
                        if "404" in msg_lower or "not found" in msg_lower or "not_found" in msg_lower:
                            self.daily_exhausted[model] = "nicht verfügbar (404)"
                            print(f"    [WARN] {model} nicht verfügbar -> Fallback auf nächstes Modell.")
                            break

                        # Daily quota exhausted -> mark daily_exhausted without wasting retries
                        if any(k in msg_lower for k in ("per day", "per_day", "daily", "limit: 0", "requestsperday")):
                            retry_match = re.search(r"retry in ([0-9hms.]+)", str(exc), flags=re.IGNORECASE)
                            reset_hint = f"Reset in {retry_match.group(1)}" if retry_match else "Tageslimit erreicht"
                            self.daily_exhausted[model] = reset_hint
                            print(f"    [QUOTA] {model} ({reset_hint}) -> wechsle auf Fallback.")
                            break

                        if _is_retryable_error(exc) and attempt + 1 < self.max_retries_per_model:
                            wait_sec = self.base_backoff_sec * (2 ** attempt) + random.uniform(0.25, 1.1)
                            print(
                                f"    [RETRY] {model} (Versuch {attempt + 1}/{self.max_retries_per_model}) "
                                f"warte {wait_sec:.1f}s ({short_err})"
                            )
                            time.sleep(wait_sec)
                            continue

                        if _is_model_unavailable_or_quota_error(exc):
                            self.model_cooldown_until[model] = time.monotonic() + 55.0
                            print(f"    [FALLBACK] {model} im Rate-Limit (55s Pause) -> wechsle auf nächstes Modell.")
                            break

                        raise

        raise RuntimeError(
            f"Alle TTS-Modelle ({', '.join(self.model_chain)}) fehlgeschlagen für '{line['id']}': {last_error}"
        )


# ---------------------------------------------------------------------------
# FFmpeg Post-Processing: Trim (<= 120 ms), -18 LUFS, Mono, 48 kHz, MP3 96k
# ---------------------------------------------------------------------------

def probe_duration_sec(audio_path: Path, ffmpeg_bin: str, ffprobe_bin: str | None) -> float:
    if audio_path.suffix.lower() == ".wav":
        try:
            with wave.open(str(audio_path), "rb") as wf:
                if wf.getframerate() > 0:
                    return wf.getnframes() / float(wf.getframerate())
        except Exception:
            pass

    if ffprobe_bin:
        res = subprocess.run(
            [
                ffprobe_bin,
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                str(audio_path),
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode == 0 and res.stdout.strip():
            try:
                return float(res.stdout.strip())
            except ValueError:
                pass

    # Fallback: decode via ffmpeg into temp wav
    with tempfile.NamedTemporaryFile(dir=get_temp_root(), suffix=".wav", delete=False) as tf:
        tmp_wav = Path(tf.name)
    try:
        subprocess.run(
            [ffmpeg_bin, "-y", "-i", str(audio_path), str(tmp_wav)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        with wave.open(str(tmp_wav), "rb") as wf:
            return wf.getnframes() / float(wf.getframerate())
    finally:
        tmp_wav.unlink(missing_ok=True)


def detect_speech_bounds(
    wav_path: Path,
    ffmpeg_bin: str,
    ffprobe_bin: str | None,
) -> tuple[float, float, float]:
    """
    Detects leading & trailing silence via ffmpeg `silencedetect` and returns
    (trim_start, trim_end, total_duration) keeping at most 120 ms margin at each edge.
    """
    total_dur = probe_duration_sec(wav_path, ffmpeg_bin, ffprobe_bin)
    if total_dur <= 0.25:
        return 0.0, total_dur, total_dur

    for threshold_db in (-42, -50):
        res = subprocess.run(
            [
                ffmpeg_bin,
                "-hide_banner",
                "-i",
                str(wav_path),
                "-af",
                f"silencedetect=noise={threshold_db}dB:d=0.05",
                "-f",
                "null",
                "-",
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        stderr = res.stderr or ""
        starts = [float(x) for x in re.findall(r"silence_start:\s*([0-9.]+)", stderr)]
        ends = [float(x) for x in re.findall(r"silence_end:\s*([0-9.]+)", stderr)]

        # Pair silence intervals cleanly
        intervals: list[tuple[float, float]] = []
        end_idx = 0
        for s in starts:
            if end_idx < len(ends) and ends[end_idx] >= s:
                intervals.append((s, ends[end_idx]))
                end_idx += 1
            else:
                intervals.append((s, total_dur))

        speech_start = 0.0
        speech_end = total_dur

        if intervals and intervals[0][0] <= 0.04:
            speech_start = intervals[0][1]
        if intervals and intervals[-1][1] >= total_dur - 0.04:
            speech_end = intervals[-1][0]

        if speech_end - speech_start >= 0.2:
            trim_start = max(0.0, speech_start - min(LEADING_MARGIN_SEC, MAX_SILENCE_MARGIN_SEC))
            trim_end = min(total_dur, speech_end + min(TRAILING_MARGIN_SEC, MAX_SILENCE_MARGIN_SEC))
            return round(trim_start, 4), round(trim_end, 4), total_dur

    return 0.0, total_dur, total_dur


def postprocess_voice_to_mp3(
    raw_wav: Path,
    out_mp3: Path,
    ffmpeg_bin: str,
    ffprobe_bin: str | None,
) -> float:
    """
    Dry dialog mastering (NO artificial reverb):
      1. Silence trim keeping <= 120 ms margin on both ends + 10 ms anti-click fades
      2. High-pass at 70 Hz (removes rumble only)
      3. Two-pass EBU R128 loudness normalization to -18 LUFS (TP -1.5 dBTP, LRA 9)
      4. Mono, 48 kHz, MP3 96 kbit/s
    Returns exact final MP3 duration in seconds.
    """
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    trim_start, trim_end, _ = detect_speech_bounds(raw_wav, ffmpeg_bin, ffprobe_bin)
    trimmed_dur = max(0.15, trim_end - trim_start)
    fade_out_start = max(0.0, trimmed_dur - 0.015)

    with tempfile.NamedTemporaryFile(dir=get_temp_root(), suffix=".wav", delete=False) as tf:
        trimmed_wav = Path(tf.name)

    try:
        # Step 1: Trim + anti-click fade + 70 Hz rumble high-pass -> 48 kHz mono intermediate WAV
        trim_filter = (
            f"atrim=start={trim_start:.4f}:end={trim_end:.4f},"
            f"asetpts=PTS-STARTPTS,"
            f"highpass=f=70,"
            f"afade=t=in:st=0:d=0.010,"
            f"afade=t=out:st={fade_out_start:.4f}:d=0.015"
        )
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-i",
                str(raw_wav),
                "-af",
                trim_filter,
                "-ac",
                "1",
                "-ar",
                "48000",
                str(trimmed_wav),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        # Step 2a: Measure EBU R128 loudness stats (Pass 1)
        pass1 = subprocess.run(
            [
                ffmpeg_bin,
                "-hide_banner",
                "-i",
                str(trimmed_wav),
                "-af",
                f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json",
                "-f",
                "null",
                "-",
            ],
            capture_output=True,
            text=True,
            check=False,
        )

        loudnorm_filter = f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}"
        json_match = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", pass1.stderr or "", flags=re.S)
        if json_match:
            try:
                stats = json.loads(json_match.group(0))
                if all(
                    stats.get(k) not in (None, "-inf", "inf", "nan")
                    for k in ("input_i", "input_tp", "input_lra", "input_thresh", "target_offset")
                ):
                    loudnorm_filter = (
                        f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}:"
                        f"measured_I={stats['input_i']}:"
                        f"measured_TP={stats['input_tp']}:"
                        f"measured_LRA={stats['input_lra']}:"
                        f"measured_thresh={stats['input_thresh']}:"
                        f"offset={stats['target_offset']}:"
                        f"linear=true"
                    )
            except Exception:
                pass

        # Step 2b: Apply Pass 2 normalization -> Mono 48 kHz MP3 96 kbit/s (strictly dry, no reverb)
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-i",
                str(trimmed_wav),
                "-af",
                loudnorm_filter,
                "-ac",
                "1",
                "-ar",
                "48000",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "96k",
                str(out_mp3),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        final_dur = probe_duration_sec(out_mp3, ffmpeg_bin, ffprobe_bin)
        return round(final_dur, 2)
    finally:
        trimmed_wav.unlink(missing_ok=True)


# ---------------------------------------------------------------------------
# Modes: Casting & Normal Production
# ---------------------------------------------------------------------------

def find_first_line_per_speaker(regie: dict[str, Any]) -> dict[str, dict[str, Any]]:
    first_lines: dict[str, dict[str, Any]] = {}
    for line in regie.get("zeilen", []):
        sp = line["speaker"]
        if sp not in first_lines:
            first_lines[sp] = line
    return first_lines


def run_casting_mode(
    scene_id: str,
    regie: dict[str, Any],
    tts: GeminiTTSClient | None,
    ffmpeg_bin: str,
    ffprobe_bin: str | None,
    out_dir: Path,
    delay_sec: float,
    force: bool,
    dry_run: bool,
) -> int:
    casting_dir = out_dir / "casting"
    if not dry_run:
        casting_dir.mkdir(parents=True, exist_ok=True)
    first_lines = find_first_line_per_speaker(regie)
    speakers = regie.get("sprecher", {})

    template_voices: dict[str, str] = {}
    overview_rows: list[str] = [
        f"# Stimmen-Casting – `{scene_id}`",
        "",
        "Pro Sprecher wurden alle 3 Kandidatenstimmen aus `regie_tts.json` mit der jeweils ersten Zeile generiert.",
        f"Bitte gewählte Stimmen in `content/scenes/{scene_id}/casting.json` eintragen und danach `python pipeline/generate_voices.py` (ohne `--casting`) ausführen.",
        "",
        "| Sprecher | Erste Zeile (`id`) | Kandidat 1 | Kandidat 2 | Kandidat 3 |",
        "|---|---|---|---|---|",
    ]

    total_files = 0
    for speaker_id, profile in speakers.items():
        first_line = first_lines.get(speaker_id)
        if not first_line:
            print(f"[WARN] Keine Zeile für Sprecher {speaker_id} gefunden – übersprungen.")
            continue

        candidates = profile.get("castingKandidaten", [])[:3]
        if not candidates:
            continue
        template_voices[speaker_id] = candidates[0]["voice"]

        sp_dir = casting_dir / speaker_id
        if not dry_run:
            sp_dir.mkdir(parents=True, exist_ok=True)

        print(f"\n[CASTING] {speaker_id} ({profile.get('anzeigename', '')}) – Zeile: {first_line['id']}")
        cand_cells: list[str] = []

        for idx, cand in enumerate(candidates, start=1):
            voice_name = cand["voice"]
            stem = f"{idx}_{voice_name}_{first_line['id']}"
            raw_wav = sp_dir / f"{stem}.wav"
            preview_mp3 = sp_dir / f"{stem}.mp3"

            if dry_run:
                print(f"  [DRY-RUN] #{idx} {voice_name} -> {preview_mp3.relative_to(ROOT)}")
                cand_cells.append(f"`{voice_name}` (`{preview_mp3.name}`)")
                total_files += 1
                continue

            assert tts is not None
            if force or not raw_wav.is_file() or raw_wav.stat().st_size < 1024:
                res = tts.synthesize_to_wav(first_line, profile, voice_name, raw_wav)
                print(f"  [{idx}/3] {voice_name}: generiert via {res.model_used} ({res.detected_format})")
                if delay_sec > 0:
                    time.sleep(delay_sec)
            else:
                print(f"  [{idx}/3] {voice_name}: verwende vorhandene WAV ({raw_wav.name})")

            dur = postprocess_voice_to_mp3(raw_wav, preview_mp3, ffmpeg_bin, ffprobe_bin)
            print(f"        -> {preview_mp3.relative_to(ROOT)} ({dur:.2f}s, Ziel {first_line['zielDauerSek']}s)")
            cand_cells.append(f"`{voice_name}` ({dur:.2f}s) – `{speaker_id}/{preview_mp3.name}`")
            total_files += 1

        while len(cand_cells) < 3:
            cand_cells.append("–")
        overview_rows.append(
            f"| `{speaker_id}` | `{first_line['id']}` | {cand_cells[0]} | {cand_cells[1]} | {cand_cells[2]} |"
        )

    template_path = casting_dir / "casting.template.json"
    overview_path = casting_dir / "casting_overview.md"
    if not dry_run:
        template_payload = {
            "_hinweis": f"Nach Anhören kopieren nach content/scenes/{scene_id}/casting.json und Stimmen anpassen.",
            "sceneId": scene_id,
            "voices": template_voices,
            "takeOverrides": {},
        }
        template_path.write_text(json.dumps(template_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        overview_path.write_text("\n".join(overview_rows) + "\n", encoding="utf-8")

    print("\n" + "=" * 72)
    if dry_run:
        print(f"[DRY-RUN] Casting geprüft ({total_files} Kandidaten für {len(template_voices)} Sprecher).")
    else:
        print(f"CASTING ABGESCHLOSSEN ({total_files} Dateien in {casting_dir.relative_to(ROOT)}).")
        print(f"Übersicht: {overview_path.relative_to(ROOT)}")
        print(f"Vorlage:   {template_path.relative_to(ROOT)}")
        print(f"STOPP: Bitte Stimmen anhören, Wahl in content/scenes/{scene_id}/casting.json speichern")
        print("       und danach `python pipeline/generate_voices.py` (Normalmodus) ausführen.")
    print("=" * 72)
    return 0


def run_normal_mode(
    scene_id: str,
    regie: dict[str, Any],
    ink_meta: dict[str, dict[str, str]],
    casting_path: Path,
    use_default_cast: bool,
    tts: GeminiTTSClient | None,
    ffmpeg_bin: str,
    ffprobe_bin: str | None,
    out_dir: Path,
    public_voices_dir: Path,
    delay_sec: float,
    force: bool,
    only_ids: set[str] | None,
    takes_per_line: int,
    postprocess_only: bool,
    dry_run: bool,
) -> int:
    speakers = regie.get("sprecher", {})

    if casting_path.is_file():
        casting = load_casting_config(casting_path)
    elif use_default_cast:
        casting = {
            "voices": {
                sp: prof["castingKandidaten"][0]["voice"]
                for sp, prof in speakers.items()
                if prof.get("castingKandidaten")
            },
            "takeOverrides": {},
            "lineVoices": {},
            "lineRegie": {},
        }
        print("[INFO] --use-default-cast aktiv: nutze jeweils Kandidat #1 aus regie_tts.json.")
    else:
        print(
            f"FEHLER: Casting-Auswahl fehlt: {casting_path.relative_to(ROOT)}\n"
            f"Bitte zuerst `python pipeline/generate_voices.py --casting` ausführen,\n"
            f"die gewünschten Stimmen in `{casting_path.relative_to(ROOT)}` eintragen\n"
            f"(Vorlage: pipeline/out/casting/casting.template.json) und erneut starten.",
            file=sys.stderr,
        )
        return 2

    takes_dir = out_dir / "takes"
    if not dry_run:
        takes_dir.mkdir(parents=True, exist_ok=True)
        public_voices_dir.mkdir(parents=True, exist_ok=True)

    # Load existing manifest to preserve model metadata / partial --only updates
    manifest_path = public_voices_dir / "voices_manifest.json"
    existing_lines: dict[str, Any] = {}
    if manifest_path.is_file():
        try:
            existing_lines = json.loads(manifest_path.read_text(encoding="utf-8")).get("lines", {})
        except Exception:
            existing_lines = {}

    zeilen = regie.get("zeilen", [])
    manifest_lines: dict[str, Any] = dict(existing_lines) if only_ids else {}
    summary_rows: list[dict[str, Any]] = []

    for idx, line in enumerate(zeilen, start=1):
        line_id = str(line["id"])
        speaker_id = str(line["speaker"])
        if only_ids and line_id not in only_ids:
            continue

        profile = speakers.get(speaker_id, {})
        voice_name = casting["lineVoices"].get(line_id) or casting["voices"].get(speaker_id)
        if not voice_name:
            default_cands = profile.get("castingKandidaten") or []
            if not default_cands:
                raise ValueError(f"Keine Stimme für Sprecher {speaker_id} (Zeile {line_id}) definiert.")
            voice_name = default_cands[0]["voice"]

        target_sec = float(line.get("zielDauerSek", 4.0))
        regie_override = casting["lineRegie"].get(line_id)
        take_override = casting["takeOverrides"].get(line_id)

        take_paths = [
            takes_dir / f"{line_id}_take{n}.wav"
            for n in range(1, max(1, min(2, takes_per_line)) + 1)
        ]

        if dry_run:
            print(f"[{idx:02d}/{len(zeilen)}] {line_id:24s} {speaker_id:15s} voice={voice_name:14s} ziel={target_sec:.1f}s")
            continue

        model_used_per_take: dict[int, str] = {}
        take_durations: dict[int, float] = {}

        for take_num, take_wav in enumerate(take_paths, start=1):
            meta_sidecar = take_wav.with_suffix(".meta.json")
            if not postprocess_only and (force or not take_wav.is_file() or take_wav.stat().st_size < 1024):
                assert tts is not None
                res = tts.synthesize_to_wav(
                    line,
                    profile,
                    voice_name,
                    take_wav,
                    regie_override=regie_override,
                )
                model_used_per_take[take_num] = res.model_used
                meta_sidecar.write_text(
                    json.dumps(
                        {"model": res.model_used, "voice": voice_name, "format": res.detected_format},
                        indent=2,
                    ),
                    encoding="utf-8",
                )
                print(
                    f"  [{idx:02d}/{len(zeilen)}] {line_id} Take {take_num}: "
                    f"{voice_name} via {res.model_used} ({res.detected_format})"
                )
                if delay_sec > 0:
                    time.sleep(delay_sec)
            else:
                if not take_wav.is_file():
                    raise FileNotFoundError(f"Take fehlt im --postprocess-only Modus: {take_wav}")
                cached_model = "gemini-tts"
                if meta_sidecar.is_file():
                    try:
                        cached_model = json.loads(meta_sidecar.read_text(encoding="utf-8")).get("model", cached_model)
                    except Exception:
                        pass
                elif line_id in existing_lines and existing_lines[line_id].get("model"):
                    cached_model = str(existing_lines[line_id]["model"])
                model_used_per_take[take_num] = cached_model

            t_start, t_end, _ = detect_speech_bounds(take_wav, ffmpeg_bin, ffprobe_bin)
            take_durations[take_num] = round(max(0.1, t_end - t_start), 2)

        if len(take_paths) == 1:
            chosen_take = 1
            reason = f"einzelner Take ({take_durations[1]:.2f}s, Ziel {target_sec:.1f}s)"
        elif take_override in (1, 2):
            chosen_take = take_override
            reason = "casting.json override"
        else:
            d1 = abs(take_durations[1] - target_sec)
            d2 = abs(take_durations[2] - target_sec)
            chosen_take = 1 if d1 <= d2 else 2
            reason = f"näher an Ziel {target_sec:.1f}s (T1={take_durations[1]:.2f}s, T2={take_durations[2]:.2f}s)"

        chosen_wav = take_paths[chosen_take - 1]
        out_mp3 = public_voices_dir / f"{line_id}.mp3"
        final_duration = postprocess_voice_to_mp3(chosen_wav, out_mp3, ffmpeg_bin, ffprobe_bin)

        ink_info = ink_meta.get(line_id, {})
        emotion = ink_info.get("emotion", "neutral")
        zone = ink_info.get("zone") or SPEAKER_DEFAULT_ZONES.get(speaker_id, "CourtyardWell")
        speaker_label = SPEAKER_DISPLAY_LABELS.get(
            speaker_id, profile.get("anzeigename", speaker_id)
        )

        entry = {
            "id": line_id,
            "speaker": speaker_id,
            "speakerLabel": speaker_label,
            "zone": zone,
            "text": str(line["text"]).strip(),
            "file": f"audio/voices/{line_id}.mp3",
            "lipsync": f"audio/voices/{line_id}.lipsync.json",
            "duration": final_duration,
            "emotion": emotion,
            "source": "gemini-tts",
            "voice": voice_name,
            "model": model_used_per_take.get(chosen_take, DEFAULT_MODEL_CHAIN[0]),
            "selectedTake": chosen_take,
            "targetDuration": target_sec,
        }
        manifest_lines[line_id] = entry
        summary_rows.append(entry)
        print(
            f"  [OK] {line_id:24s} -> Take {chosen_take} ({final_duration:.2f}s, {reason}) "
            f"-> {out_mp3.relative_to(ROOT)}"
        )

    if dry_run:
        print(f"\n[DRY-RUN] {len(zeilen)} Zeilen geprüft, keine API-Aufrufe ausgeführt.")
        return 0

    manifest = {
        "sceneId": scene_id,
        "version": str(regie.get("version", "1.0.0")),
        "generatedWith": "pipeline/generate_voices.py (Gemini TTS + ffmpeg -18 LUFS dry)",
        "replaceableHint": (
            f"Replace any MP3 in public/scenes/{scene_id}/audio/voices/ 1:1 with studio recordings "
            "keeping the same filename and re-run `node pipeline/lipsync.mjs`."
        ),
        "source": "gemini-tts",
        "cast": casting["voices"],
        "lines": manifest_lines,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Also save take-selection report in pipeline/out/
    report_path = out_dir / "takes_report.json"
    report_path.write_text(json.dumps(summary_rows, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"\nManifest geschrieben: {manifest_path.relative_to(ROOT)} ({len(manifest_lines)} Zeilen)")
    return 0


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Gemini TTS Voice Generator & Dry Dialog Mastering für ostern-live.de"
    )
    parser.add_argument(
        "--scene",
        default=DEFAULT_SCENE_ID,
        help=f"Szenen-ID unter content/scenes/ und public/scenes/ (Standard: {DEFAULT_SCENE_ID})",
    )
    parser.add_argument(
        "--casting",
        action="store_true",
        help="Casting-Modus: erzeugt alle 3 Kandidatenstimmen pro Sprecher (1. Zeile) nach pipeline/out/casting/ und STOPPT.",
    )
    parser.add_argument(
        "--use-default-cast",
        action="store_true",
        help="Fallback auf jeweils 1. Kandidatenstimme aus regie_tts.json, falls casting.json noch nicht existiert.",
    )
    parser.add_argument(
        "--model",
        default=None,
        help="Primäres Gemini-TTS-Modell überschreiben (Fallback-Kette bleibt aktiv).",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.8,
        help="Pause in Sekunden zwischen API-Aufrufen zur Schonung des Rate-Limits (Standard: 0.8).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Vorhandene Casting-/Take-WAVs neu generieren statt wiederzuverwenden.",
    )
    parser.add_argument(
        "--only",
        default=None,
        help="Kommagetrennte Liste bestimmter Audio-IDs, die (neu) erzeugt werden sollen.",
    )
    parser.add_argument(
        "--takes",
        type=int,
        choices=(1, 2),
        default=2,
        help="Anzahl Takes pro Zeile im Normalmodus (Standard: 2 für automatische Ziel-Dauer-Wahl).",
    )
    parser.add_argument(
        "--postprocess-only",
        action="store_true",
        help="Keine API-Aufrufe: bestehende Takes aus pipeline/out/takes/ neu bewerten, mastern und Manifest schreiben.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Nur Eingaben und Konfiguration prüfen, ohne API-Aufrufe oder Dateien zu schreiben.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(line_buffering=True)
        except Exception:
            pass
    args = parse_args(argv if argv is not None else sys.argv[1:])
    load_dotenv(ROOT / ".env")

    scene_id = args.scene
    content_dir = ROOT / "content" / "scenes" / scene_id
    regie_path = content_dir / "regie_tts.json"
    ink_path = content_dir / "dialog.ink"
    casting_path = content_dir / "casting.json"
    out_dir = ROOT / "pipeline" / "out"
    public_voices_dir = ROOT / "public" / "scenes" / scene_id / "audio" / "voices"

    if not regie_path.is_file():
        print(f"FEHLER: regie_tts.json nicht gefunden: {regie_path}", file=sys.stderr)
        return 1

    regie = json.loads(regie_path.read_text(encoding="utf-8"))
    ink_meta = parse_ink_metadata(ink_path)
    ffmpeg_bin = find_ffmpeg()
    ffprobe_bin = find_ffprobe(ffmpeg_bin)

    model_chain = list(DEFAULT_MODEL_CHAIN)
    if args.model:
        model_chain = [args.model] + [m for m in model_chain if m != args.model]

    tts_client: GeminiTTSClient | None = None
    if not args.dry_run and not args.postprocess_only:
        api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
        if not api_key:
            print(
                "FEHLER: GEMINI_API_KEY nicht gefunden.\n"
                "Bitte den Gemini-API-Key aus dem Google-AI-Pro-/AI-Studio-Konto in `.env` als\n"
                "  GEMINI_API_KEY=...\n"
                "hinterlegen (Vorlage: `.env.example`, niemals committen!).",
                file=sys.stderr,
            )
            return 2
        try:
            tts_client = GeminiTTSClient(
                api_key=api_key,
                model_chain=model_chain,
                ffmpeg_bin=ffmpeg_bin,
            )
        except ImportError as exc:
            print(
                "FEHLER: Python-Paket `google-genai` fehlt. Installieren mit:\n"
                "  python -m pip install --cache-dir G:\\tmp\\pip-cache google-genai",
                file=sys.stderr,
            )
            raise SystemExit(2) from exc

    only_ids = (
        {x.strip() for x in args.only.split(",") if x.strip()}
        if args.only
        else None
    )

    if args.casting:
        return run_casting_mode(
            scene_id=scene_id,
            regie=regie,
            tts=tts_client,
            ffmpeg_bin=ffmpeg_bin,
            ffprobe_bin=ffprobe_bin,
            out_dir=out_dir,
            delay_sec=args.delay,
            force=args.force,
            dry_run=args.dry_run,
        )

    return run_normal_mode(
        scene_id=scene_id,
        regie=regie,
        ink_meta=ink_meta,
        casting_path=casting_path,
        use_default_cast=args.use_default_cast,
        tts=tts_client,
        ffmpeg_bin=ffmpeg_bin,
        ffprobe_bin=ffprobe_bin,
        out_dir=out_dir,
        public_voices_dir=public_voices_dir,
        delay_sec=args.delay,
        force=args.force,
        only_ids=only_ids,
        takes_per_line=args.takes,
        postprocess_only=args.postprocess_only,
        dry_run=args.dry_run,
    )


if __name__ == "__main__":
    raise SystemExit(main())

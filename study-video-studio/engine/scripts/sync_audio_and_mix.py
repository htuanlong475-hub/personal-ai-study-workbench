#!/usr/bin/env python3
"""V5.0 跨端纯本地/估算以声定画校准、词级 Cue 对齐、SFX 合成与 48kHz 混音引擎（无远程隧道依赖）."""
import argparse
import json
import math
import re
import sys
import wave
from array import array
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import gsv_text_guard  # noqa: E402

BEAT_SEC = 0.5
SR = 48000
CN_RE = re.compile(r"[\u4e00-\u9fff]")
CLAUSE_SPLIT_RE = re.compile(r"[，,；;：:。！？.!?]+")


def read_wav_mono_float(path: Path) -> tuple[int, list[float]]:
    with wave.open(str(path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    if sw != 2:
        raise ValueError(f"Only 16-bit PCM WAV supported, got sampwidth={sw} in {path}")
    pcm = array("h")
    pcm.frombytes(raw)
    if ch == 1:
        mono = [x / 32768.0 for x in pcm]
    else:
        mono = [sum(pcm[i + c] for c in range(ch)) / (ch * 32768.0) for i in range(0, len(pcm), ch)]
    return sr, mono


def resample_linear(samples: list[float], src_sr: int, dst_sr: int) -> list[float]:
    if src_sr == dst_sr or not samples:
        return samples
    n_out = max(1, int(round(len(samples) * dst_sr / src_sr)))
    ratio = (len(samples) - 1) / max(1, n_out - 1)
    out = [0.0] * n_out
    last = len(samples) - 1
    for i in range(n_out):
        pos = i * ratio
        idx = int(pos)
        frac = pos - idx
        nxt = idx + 1 if idx < last else last
        out[i] = samples[idx] * (1.0 - frac) + samples[nxt] * frac
    return out


def trim_and_normalize_vo(samples_48k: list[float], sr: int = SR) -> tuple[list[float], float]:
    """裁除首尾静音，保留紧致气口（首 0.03s / 尾 0.07s）并标准化响度，返回 (samples, lead_trim_sec)."""
    if not samples_48k:
        return [], 0.0
    thresh = 0.01
    win = max(1, int(0.015 * sr))
    step = max(1, win // 2)
    n = len(samples_48k)
    first, last = 0, n
    if n > win:
        for i in range(0, n - win + 1, step):
            peak = max(abs(x) for x in samples_48k[i : i + win])
            if peak >= thresh:
                first = max(0, i - int(0.03 * sr))
                break
        for i in range(n - win, -1, -step):
            peak = max(abs(x) for x in samples_48k[i : i + win])
            if peak >= thresh:
                last = min(n, i + win + int(0.07 * sr))
                break

    clipped = samples_48k[first:last] if last > first else samples_48k
    if not clipped:
        return [], 0.0

    rms = math.sqrt(sum(x * x for x in clipped) / len(clipped))
    target_rms = 0.165
    gain = min(4.0, target_rms / max(1e-4, rms))
    out: list[float] = []
    for x in clipped:
        v = x * gain
        if abs(v) > 0.78:
            sign = 1.0 if v > 0 else -1.0
            v = sign * (0.78 + 0.12 * math.tanh((abs(v) - 0.78) / 0.12))
        out.append(v)
    return out, first / sr


def detect_speech_bounds(samples: list[float], sr: int = SR) -> tuple[float, float]:
    """检测干声内部有效语音起止时刻（秒）."""
    if not samples:
        return 0.0, 0.0
    n = len(samples)
    win = max(1, int(0.015 * sr))
    step = max(1, win // 2)
    thresh = 0.015
    start_idx = 0
    end_idx = n
    if n > win:
        for i in range(0, n - win + 1, step):
            if max(abs(x) for x in samples[i : i + win]) >= thresh:
                start_idx = i
                break
        for i in range(n - win, -1, -step):
            if max(abs(x) for x in samples[i : i + win]) >= thresh:
                end_idx = min(n, i + win)
                break
    return start_idx / sr, max(start_idx / sr, end_idx / sr)


def write_wav_mono16(path: Path, samples: list[float], sr: int = SR):
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = array("h", (max(-32767, min(32767, int(x * 32767.0))) for x in samples))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def synth_sfx_samples(sfx_id: str) -> list[float]:
    if "DUPLICATE" in sfx_id:
        dur = 0.12
        n = int(SR * dur)
        out = [0.0] * n
        half = n // 2
        for i in range(n):
            t = i / SR
            if i < half:
                lt = t
                env = math.exp(-lt * 34.0)
                out[i] = 0.26 * env * math.sin(2 * math.pi * 520.0 * lt)
            else:
                lt = (i - half) / SR
                env = math.exp(-lt * 34.0)
                out[i] = 0.28 * env * math.sin(2 * math.pi * 780.0 * lt)
        return out

    if "TRANSFER" in sfx_id:
        dur = 0.14
        n = int(SR * dur)
        out = [0.0] * n
        phase = 0.0
        for i in range(n):
            t = i / SR
            p = t / dur
            freq = 380.0 + 500.0 * p
            phase += 2 * math.pi * freq / SR
            env = math.sin(math.pi * p) * math.exp(-t * 8.0)
            ping = 0.12 * math.exp(-max(0.0, t - 0.05) * 32.0) * math.sin(2 * math.pi * 880.0 * t)
            out[i] = 0.24 * env * math.sin(phase) + ping
        return out

    dur = 0.055 if ("SNAP" in sfx_id or "SPLIT" in sfx_id) else (0.26 if "CHIME" in sfx_id else 0.18)
    n = int(SR * dur)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        env = math.exp(-t * (45.0 if dur < 0.1 else 12.0))
        if "CHIME" in sfx_id:
            val = 0.26 * env * (math.sin(2 * math.pi * 660 * t) + 0.45 * math.sin(2 * math.pi * 990 * t))
        elif "MUTE" in sfx_id:
            val = 0.28 * env * math.sin(2 * math.pi * 165 * t)
        elif "FLOW" in sfx_id:
            freq = 320 + 280 * (t / dur)
            val = 0.20 * env * math.sin(2 * math.pi * freq * t)
        elif "SNAP" in sfx_id or "SPLIT" in sfx_id:
            val = 0.32 * env * math.sin(2 * math.pi * 1180 * t)
        else:
            val = 0.16 * math.sin(math.pi * t / dur) * (
                math.sin(2 * math.pi * 240 * t) * 0.6 + math.sin(2 * math.pi * 367 * t) * 0.4
            )
        out[i] = val
    return out


def _estimate_speak_sec(text: str, speed: float = 1.08) -> float:
    spd = max(0.25, float(speed))
    cn_count = len(CN_RE.findall(text))
    commas = text.count("，") + text.count(",") + text.count("；") + text.count(";")
    cps = 4.0 * (spd / 1.08)
    return max(1.2, cn_count / cps + commas * (0.12 * 1.08 / spd))


def estimate_gsv_beats(text: str, hold_beats: int, speed: float = 1.08, beat_sec: float = BEAT_SEC) -> int:
    est_sec = _estimate_speak_sec(text, speed=speed)
    audio_beats = max(2, math.ceil(est_sec / beat_sec))
    return max(4, audio_beats + hold_beats)


def _char_weight(ch: str) -> float:
    if ch in "。！？.!?\n\r\t ":
        return 0.0
    if ch in "，,；;：:、":
        return 0.55
    return 1.0


def estimate_word_progress(tts_text: str, word: str) -> float | None:
    """估算关键词在 tts_text 中的加权语音进度 [0.0, 0.96]."""
    if not tts_text or not word:
        return None
    target = tts_text
    idx = target.find(word)
    if idx < 0:
        s_text = gsv_text_guard.sanitize_for_gsv(tts_text)
        s_word = gsv_text_guard.sanitize_for_gsv(word).rstrip("。！？")
        if not s_word:
            return None
        idx = s_text.find(s_word)
        if idx < 0:
            return None
        target = s_text

    body = target.rstrip("。！？.!?")
    if not body:
        return 0.0
    idx = min(idx, len(body))
    before = sum(_char_weight(c) for c in body[:idx])
    total = sum(_char_weight(c) for c in body)
    if total <= 0.0:
        return 0.0
    return max(0.0, min(0.96, before / total))


def _window_rms(samples: list[float], start_idx: int, win_samples: int) -> float:
    end_idx = min(len(samples), start_idx + win_samples)
    count = end_idx - start_idx
    if count <= 0:
        return 0.0
    sq = sum(samples[k] * samples[k] for k in range(start_idx, end_idx))
    return math.sqrt(sq / count)


def detect_pause_valleys(
    samples: list[float],
    sr: int = SR,
    start_sec: float = 0.0,
    end_sec: float | None = None,
) -> list[float]:
    """检测干声内部低能量停顿谷（45ms 窗 RMS < 0.018，谷间至少间隔 0.22s）并返回谷中心时刻列表."""
    if not samples:
        return []
    dur_sec = len(samples) / sr
    s_lo = max(0.0, start_sec + 0.08)
    s_hi = min(dur_sec, (dur_sec if end_sec is None else end_sec) - 0.08)
    win = max(1, int(0.045 * sr))
    hop = max(1, int(0.010 * sr))
    lo_idx = int(s_lo * sr)
    hi_idx = max(lo_idx, int(s_hi * sr) - win)
    if hi_idx <= lo_idx:
        return []

    low_runs: list[tuple[float, float, float]] = []
    in_run = False
    run_start_t = 0.0
    min_rms = 1.0

    for i in range(lo_idx, hi_idx + 1, hop):
        rms = _window_rms(samples, i, win)
        center_t = (i + win * 0.5) / sr
        if rms < 0.018:
            if not in_run:
                in_run = True
                run_start_t = center_t
                min_rms = rms
            else:
                min_rms = min(min_rms, rms)
        else:
            if in_run:
                run_end_t = ((i - hop) + win * 0.5) / sr
                low_runs.append((0.5 * (run_start_t + run_end_t), run_end_t - run_start_t, min_rms))
                in_run = False
    if in_run:
        run_end_t = (hi_idx + win * 0.5) / sr
        low_runs.append((0.5 * (run_start_t + run_end_t), run_end_t - run_start_t, min_rms))

    if not low_runs:
        return []

    # 合并或过滤间隔小于 0.22s 的停顿谷，保留更宽/更深的谷
    merged: list[tuple[float, float, float]] = [low_runs[0]]
    for cand in low_runs[1:]:
        prev = merged[-1]
        if cand[0] - prev[0] < 0.22:
            if (cand[1], -cand[2]) > (prev[1], -prev[2]):
                merged[-1] = cand
        else:
            merged.append(cand)
    return [m[0] for m in merged]


def _nearest_local_valley(
    samples: list[float],
    sr: int,
    target_sec: float,
    min_sec: float,
    max_sec: float,
    radius: float = 0.18,
) -> float:
    lo = max(min_sec, target_sec - radius)
    hi = min(max_sec, target_sec + radius)
    if hi <= lo or not samples:
        return max(min_sec, min(max_sec, target_sec))
    win = max(1, int(0.045 * sr))
    hop = max(1, int(0.010 * sr))
    lo_idx = max(0, int(lo * sr) - win // 2)
    hi_idx = min(len(samples) - win, int(hi * sr) - win // 2)
    if hi_idx <= lo_idx:
        return max(min_sec, min(max_sec, target_sec))

    best_t = target_sec
    best_rms = float("inf")
    for i in range(lo_idx, hi_idx + 1, hop):
        rms = _window_rms(samples, i, win)
        if rms < best_rms:
            best_rms = rms
            best_t = (i + win * 0.5) / sr
    return max(min_sec, min(max_sec, best_t))


def _split_clauses_with_spans(text: str) -> list[tuple[str, int, int]]:
    """按逗号/分号/句号切分语段，返回 [(clause_text, start_char, end_char), ...]."""
    out: list[tuple[str, int, int]] = []
    pos = 0
    for m in CLAUSE_SPLIT_RE.finditer(text):
        seg = text[pos : m.start()]
        if seg.strip():
            ls = len(seg) - len(seg.lstrip())
            rs = len(seg.rstrip())
            out.append((seg.strip(), pos + ls, pos + rs))
        pos = m.end()
    if pos < len(text):
        seg = text[pos:]
        if seg.strip():
            ls = len(seg) - len(seg.lstrip())
            rs = len(seg.rstrip())
            out.append((seg.strip(), pos + ls, pos + rs))
    return out


def map_clauses_to_intervals(
    tts_text: str,
    vo_samples: list[float],
    sr: int = SR,
    clause_timing: dict | None = None,
    lead_trim_sec: float = 0.0,
) -> list[tuple[str, int, int, float, float]]:
    """将文本子句映射到音频真实时间区间 [(clause, c_start, c_end, t_start, t_end), ...]."""
    clauses = _split_clauses_with_spans(tts_text)
    if not clauses:
        return []
    dur_sec = len(vo_samples) / sr
    s_start, s_end = detect_speech_bounds(vo_samples, sr)
    if s_end <= s_start:
        s_start, s_end = 0.0, dur_sec

    # 优先使用本地 GSV 多段拼接记录的精确分句时长（当子句数一致时）
    if clause_timing and isinstance(clause_timing.get("durations"), list):
        durs = [float(x) for x in clause_timing["durations"]]
        gap = float(clause_timing.get("gapSec", 0.09))
        if len(durs) == len(clauses) and all(d > 0 for d in durs):
            intervals: list[tuple[str, int, int, float, float]] = []
            cursor = -lead_trim_sec
            for idx, (c_txt, c_s, c_e) in enumerate(clauses):
                t0 = max(0.0, min(dur_sec, cursor))
                t1 = max(t0, min(dur_sec, cursor + durs[idx]))
                intervals.append((c_txt, c_s, c_e, t0, t1))
                cursor += durs[idx] + gap
            return intervals

    if len(clauses) == 1:
        c_txt, c_s, c_e = clauses[0]
        return [(c_txt, c_s, c_e, s_start, s_end)]

    valleys = detect_pause_valleys(vo_samples, sr, s_start, s_end)
    if len(valleys) == len(clauses) - 1:
        bounds = [s_start, *valleys, s_end]
    else:
        weights = [max(1.0, sum(_char_weight(ch) for ch in c[0])) for c in clauses]
        total_w = sum(weights)
        span = max(0.1, s_end - s_start)
        bounds = [s_start]
        acc_w = 0.0
        for idx, w in enumerate(weights[:-1]):
            acc_w += w
            pred = s_start + span * (acc_w / total_w)
            min_b = bounds[-1] + 0.06
            remain = len(clauses) - 1 - idx
            max_b = max(min_b, s_end - 0.06 * remain)
            refined = _nearest_local_valley(vo_samples, sr, pred, min_b, max_b, radius=0.18)
            bounds.append(refined)
        bounds.append(s_end)

    return [
        (c_txt, c_s, c_e, bounds[i], bounds[i + 1])
        for i, (c_txt, c_s, c_e) in enumerate(clauses)
    ]


def estimate_word_onset_acoustic(
    tts_text: str,
    word: str,
    vo_samples: list[float],
    sr: int = SR,
    clause_timing: dict | None = None,
    lead_trim_sec: float = 0.0,
) -> float | None:
    """结合干声停顿谷与分句区间，计算关键词在 vo_samples 内的精确起音秒数."""
    if not tts_text or not word or not vo_samples:
        return None

    target = tts_text
    idx = target.find(word)
    if idx < 0:
        s_text = gsv_text_guard.sanitize_for_gsv(tts_text)
        s_word = gsv_text_guard.sanitize_for_gsv(word).rstrip("。！？")
        if not s_word:
            return None
        idx = s_text.find(s_word)
        if idx < 0:
            return None
        target = s_text

    intervals = map_clauses_to_intervals(
        target,
        vo_samples,
        sr=sr,
        clause_timing=clause_timing if target == tts_text else None,
        lead_trim_sec=lead_trim_sec,
    )
    for c_txt, c_s, c_e, t0, t1 in intervals:
        if c_s <= idx <= c_e:
            rel_idx = max(0, idx - c_s)
            ratio = rel_idx / max(1, len(c_txt))
            return t0 + ratio * max(0.0, t1 - t0)

    wp = estimate_word_progress(target, word)
    if wp is None:
        return None
    s_start, s_end = detect_speech_bounds(vo_samples, sr)
    return s_start + wp * max(0.0, s_end - s_start)


def calibrate_cues_and_sfx(
    sh: dict,
    tts_text: str,
    action_beats: int,
    beat_sec: float,
    speed: float,
    vo_samples: list[float] | None,
    clause_timing: dict | None = None,
    lead_trim_sec: float = 0.0,
) -> None:
    """将 cues[].atWord 与 sfx[].atCue / atWord 校准为精确的 action_beats 内 atRatio."""
    action_sec = max(0.25, action_beats * beat_sec)
    est_speak_sec = _estimate_speak_sec(tts_text, speed=speed)

    def _word_ratio(word: str) -> float | None:
        if vo_samples:
            onset_sec = estimate_word_onset_acoustic(
                tts_text,
                word,
                vo_samples,
                sr=SR,
                clause_timing=clause_timing,
                lead_trim_sec=lead_trim_sec,
            )
            if onset_sec is None:
                return None
            return round(max(0.02, min(0.95, onset_sec / action_sec)), 3)
        wp = estimate_word_progress(tts_text, word)
        if wp is None:
            return None
        word_sec = wp * est_speak_sec
        return round(max(0.02, min(0.95, word_sec / action_sec)), 3)

    cue_map: dict[str, float] = {}
    for cue in sh.get("cues", []):
        at_word = str(cue.get("atWord", "")).strip()
        if at_word:
            r = _word_ratio(at_word)
            if r is not None:
                cue["atRatio"] = r
        cid = str(cue.get("id", "")).strip()
        if cid and "atRatio" in cue:
            cue_map[cid] = float(cue["atRatio"])

    for sx in sh.get("sfx", []):
        at_cue = str(sx.get("atCue", "")).strip()
        if at_cue and at_cue in cue_map:
            sx["atRatio"] = cue_map[at_cue]
            continue
        at_word = str(sx.get("atWord", "")).strip()
        if at_word:
            r = _word_ratio(at_word)
            if r is not None:
                sx["atRatio"] = r


def fmt_srt(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_from_timeline(
    timeline_path: Path,
    mode: str = "auto",
    vo_raw_dir: Path | None = None,
    vo_out_dir: Path | None = None,
    public_audio_dir: Path | None = None,
    srt_out_path: Path | None = None,
    preset: str = "",
    speed: float = 1.08,
) -> dict:
    base_root = Path(__file__).resolve().parents[1]
    public_audio_dir = public_audio_dir or (base_root / "public" / "audio")
    public_audio_dir.mkdir(parents=True, exist_ok=True)

    tl = json.loads(timeline_path.read_text(encoding="utf-8"))
    ep_id = tl["episodeId"]
    fps = int(tl.get("fps", 30))
    bpm = float(tl.get("bpm", 120))
    beat_sec = 60.0 / bpm
    frames_per_beat = round(beat_sec * fps)
    resolved_preset = preset or tl.get("voicePreset") or "ruanmei"
    shots = tl.get("shots", [])

    effective_mode = mode
    if mode == "auto":
        has_local = bool(
            vo_raw_dir
            and vo_raw_dir.exists()
            and any((vo_raw_dir / f"{sh['shotId']}.wav").exists() for sh in shots)
        )
        effective_mode = "local-vo" if has_local else "gsv-estimate"

    clause_timings_map: dict = {}
    if vo_raw_dir and (vo_raw_dir / "_clause_timings.json").exists():
        try:
            clause_timings_map = json.loads((vo_raw_dir / "_clause_timings.json").read_text(encoding="utf-8"))
        except Exception:
            clause_timings_map = {}

    cur_beat = 0
    vo_events: list[tuple[float, list[float]]] = []
    sfx_events: list[tuple[float, list[float]]] = []
    sfx_cache: dict[str, list[float]] = {}
    srt_blocks: list[str] = []

    for idx, sh in enumerate(shots, 1):
        sid = sh["shotId"]
        hold = max(1, int(sh.get("holdBeats", 1)))
        sub_text = sh.get("subtitleText", "")
        tts_text = sh.get("ttsText") or sub_text

        vo_samples: list[float] | None = None
        lead_trim_sec = 0.0
        if effective_mode == "local-vo" and vo_raw_dir:
            cand = vo_raw_dir / f"{sid}.wav"
            if cand.exists():
                src_sr, raw_mono = read_wav_mono_float(cand)
                s48 = resample_linear(raw_mono, src_sr, SR)
                vo_samples, lead_trim_sec = trim_and_normalize_vo(s48, SR)
                if vo_out_dir and vo_samples:
                    write_wav_mono16(vo_out_dir / f"{sid}.wav", vo_samples, SR)

        if vo_samples:
            dur_sec = len(vo_samples) / SR
            audio_beats = max(2, math.ceil(dur_sec / beat_sec))
            final_beats = max(4, audio_beats + hold)
            vo_events.append((cur_beat * beat_sec, vo_samples))
        elif effective_mode == "gsv-estimate":
            final_beats = estimate_gsv_beats(tts_text, hold, speed=speed, beat_sec=beat_sec)
        else:
            final_beats = max(4, int(sh.get("beats", 8)))

        sh["beats"] = final_beats
        sh["holdBeats"] = hold
        action_beats = max(1, final_beats - hold)

        calibrate_cues_and_sfx(
            sh,
            tts_text,
            action_beats,
            beat_sec,
            speed,
            vo_samples,
            clause_timing=clause_timings_map.get(sid),
            lead_trim_sec=lead_trim_sec,
        )

        for sx in sh.get("sfx", []):
            sfx_id = sx["id"]
            ratio = max(0.0, min(1.0, float(sx.get("atRatio", 0.0))))
            onset = (cur_beat + ratio * action_beats) * beat_sec
            if sfx_id not in sfx_cache:
                sfx_cache[sfx_id] = synth_sfx_samples(sfx_id)
            sfx_events.append((onset, sfx_cache[sfx_id]))

        start_s = cur_beat * beat_sec
        end_s = (cur_beat + final_beats) * beat_sec
        if sub_text.strip():
            srt_blocks.append(
                f"{idx}\n{fmt_srt(start_s)} --> {fmt_srt(end_s - hold * beat_sec * 0.35)}\n{sub_text}\n"
            )
        cur_beat += final_beats

    total_sec = round(cur_beat * beat_sec, 2)
    total_frames = cur_beat * frames_per_beat
    tl["timingMode"] = f"local-gsv-{resolved_preset}" if vo_events else "gsv-estimate"
    tl["hasAudioTrack"] = True
    tl["totalBeats"] = cur_beat
    tl["totalSec"] = total_sec
    tl["totalFrames"] = total_frames
    timeline_path.write_text(json.dumps(tl, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    srt_target = srt_out_path or (timeline_path.parent / "subtitles.srt")
    srt_target.parent.mkdir(parents=True, exist_ok=True)
    srt_target.write_text("\n".join(srt_blocks), encoding="utf-8")

    total_samples = int(round(total_sec * SR))
    buf = [0.0] * total_samples
    pulse_gain = 0.014 if vo_events else 0.032
    for b in range(cur_beat):
        if b % 2 == 0:
            si = int(b * beat_sec * SR)
            plen = min(int(0.04 * SR), total_samples - si)
            for k in range(plen):
                t = k / SR
                buf[si + k] += pulse_gain * math.exp(-t * 60.0) * math.sin(2 * math.pi * 220 * t)

    for onset, samples in vo_events:
        si = int(onset * SR)
        for k, v in enumerate(samples):
            idx_s = si + k
            if 0 <= idx_s < total_samples:
                buf[idx_s] += v * 0.94

    for onset, samples in sfx_events:
        si = int(onset * SR)
        for k, v in enumerate(samples):
            idx_s = si + k
            if 0 <= idx_s < total_samples:
                buf[idx_s] += v * 0.20

    buf = [max(-0.98, min(0.98, x)) for x in buf]
    mix_path = public_audio_dir / f"{ep_id}_mix_48k.wav"
    write_wav_mono16(mix_path, buf, SR)

    return {
        "ok": True,
        "episodeId": ep_id,
        "timingMode": tl["timingMode"],
        "voCount": len(vo_events),
        "totalBeats": cur_beat,
        "totalSec": total_sec,
        "totalFrames": total_frames,
        "mixWav": str(mix_path),
        "srt": str(srt_target),
    }


def main():
    ap = argparse.ArgumentParser(description="V5.0 纯本地/估算以声定画校准与混音引擎")
    ap.add_argument("--timeline", required=True)
    ap.add_argument("--mode", choices=["auto", "gsv-estimate", "local-vo"], default="auto")
    ap.add_argument("--preset", default="")
    ap.add_argument("--speed", type=float, default=1.08)
    ap.add_argument("--vo-raw-dir", default="")
    ap.add_argument("--vo-out-dir", default="")
    ap.add_argument("--srt-out", default="")
    args = ap.parse_args()

    res = build_from_timeline(
        Path(args.timeline),
        mode=args.mode,
        vo_raw_dir=Path(args.vo_raw_dir) if args.vo_raw_dir else None,
        vo_out_dir=Path(args.vo_out_dir) if args.vo_out_dir else None,
        srt_out_path=Path(args.srt_out) if args.srt_out else None,
        preset=args.preset.strip(),
        speed=args.speed,
    )
    print(json.dumps(res, ensure_ascii=False))


if __name__ == "__main__":
    main()

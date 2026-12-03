#!/usr/bin/env python3
"""V5.0 本机专属：调用本地 gsv-tts (GPT-SoVITS CPU) 批量配音 + 声学词级 Cue 校准 + 双模视频合成脚本.

支持两种视频合成模式（--render-mode）：
1. rerender   : 更新 timeline.json 真实拍数与 cues → 自动刷新 Root.tsx → 本机 Chrome 序列帧渲染 + PyAV 封装（100% 逐帧声画严丝合缝，零改 TSX 代码）
2. fast-remux : 读取云端已渲染好的无声/脉冲预览 MP4 → 按每镜新旧拍数智能延展镜尾静止帧/温和变速 → PyAV 秒级重封装真声（免开 Chrome）
"""
import argparse
import copy
import fractions
import json
import os
import shutil
import subprocess
import sys
import tempfile
import wave
from array import array
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE_ROOT = HERE.parent
STUDIO_ROOT = BASE_ROOT.parent
GSV_SCRIPTS = Path(
    os.environ.get("GSV_TTS_SCRIPTS")
    or str(STUDIO_ROOT.parent / ".agents" / "skills" / "gsv-tts" / "scripts")
)

sys.path.insert(0, str(HERE))
import gen_root  # noqa: E402
import gsv_text_guard  # noqa: E402
import sync_audio_and_mix  # noqa: E402


def find_browser() -> str:
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
    raise RuntimeError("未找到本机 Chrome 或 Edge 浏览器可执行文件")


def concat_clause_wavs(wav_paths: list[Path], out_path: Path, gap_sec: float = 0.09) -> list[float]:
    """拼接分句 WAV 并返回每段原始时长（秒）列表."""
    durations: list[float] = []
    if len(wav_paths) == 1:
        with wave.open(str(wav_paths[0]), "rb") as wf:
            durations.append(wf.getnframes() / max(1, wf.getframerate()))
        shutil.copy2(wav_paths[0], out_path)
        return durations

    merged = array("h")
    sr_ref = 32000
    for idx, p in enumerate(wav_paths):
        with wave.open(str(p), "rb") as wf:
            sr_ref = wf.getframerate()
            n_frames = wf.getnframes()
            durations.append(n_frames / max(1, sr_ref))
            raw = wf.readframes(n_frames)
            pcm = array("h")
            pcm.frombytes(raw)
            merged.extend(pcm)
        if idx < len(wav_paths) - 1:
            merged.extend([0] * int(sr_ref * gap_sec))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr_ref)
        wf.writeframes(merged.tobytes())
    return durations


def synth_episode_gsv(timeline: dict, vo_raw_dir: Path, preset: str, speed: float, reuse_vo: bool):
    if not GSV_SCRIPTS.exists():
        raise RuntimeError(f"未找到本地 gsv-tts skill 目录: {GSV_SCRIPTS}")
    sys.path.insert(0, str(GSV_SCRIPTS))
    import say as gsv_say  # type: ignore
    import svc as gsv_svc  # type: ignore

    info = gsv_svc.find_live() or gsv_svc.ensure()
    if preset not in info.get("presets", []):
        raise RuntimeError(f"未知角色 `{preset}`，可用角色: {sorted(info.get('presets', []))}")

    base_url = info["base_url"]
    vo_raw_dir.mkdir(parents=True, exist_ok=True)
    manifest_file = vo_raw_dir / "_gsv_cache.json"
    timings_file = vo_raw_dir / "_clause_timings.json"
    cache = json.loads(manifest_file.read_text(encoding="utf-8")) if manifest_file.exists() else {}
    clause_timings = json.loads(timings_file.read_text(encoding="utf-8")) if timings_file.exists() else {}

    ep_id = str(timeline.get("episodeId") or "ep")
    tmp_dir = Path(tempfile.gettempdir()) / "v11_gsv_tmp" / ep_id
    tmp_dir.mkdir(parents=True, exist_ok=True)

    gap_sec = 0.09
    shots = timeline.get("shots", [])
    for i, sh in enumerate(shots, 1):
        sid = sh["shotId"]
        raw_text = sh.get("ttsText") or sh.get("subtitleText") or ""
        clauses = gsv_text_guard.split_gsv_clauses(raw_text)
        if not clauses:
            continue
        cache_key = f"{preset}|{speed}|{'/'.join(clauses)}"
        out_wav = vo_raw_dir / f"{sid}.wav"
        if reuse_vo and out_wav.exists() and cache.get(sid) == cache_key:
            print(f"  [GSV {i}/{len(shots)}] {sid} 命中缓存，跳过重算", file=sys.stderr)
            continue

        tmp_parts = []
        for ci, clause in enumerate(clauses):
            part_wav = tmp_dir / f"_{sid}_part{ci}.wav"
            r = gsv_say.synth_one(base_url, clause, preset=preset, out=str(part_wav), speed=speed, seed=42)
            if not r.get("ok"):
                # 最多重试 1 次（遵循 gsv-tts SKILL 规范）
                r = gsv_say.synth_one(base_url, clause, preset=preset, out=str(part_wav), speed=speed, seed=42)
            if not r.get("ok"):
                raise RuntimeError(f"GSV 合成失败 ({sid}): {r}")
            tmp_parts.append(part_wav)

        part_durations = concat_clause_wavs(tmp_parts, out_wav, gap_sec=gap_sec)
        for p in tmp_parts:
            p.unlink(missing_ok=True)

        clause_timings[sid] = {
            "clauses": clauses,
            "durations": [round(d, 4) for d in part_durations],
            "gapSec": gap_sec,
        }
        timings_file.write_text(json.dumps(clause_timings, ensure_ascii=False, indent=2), encoding="utf-8")

        cache[sid] = cache_key
        manifest_file.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"  [GSV {i}/{len(shots)}] {sid} 完成 -> {out_wav.name}", file=sys.stderr)


def mux_frames_iter_with_wav(frame_iter, total_frames: int, fps: int, wav_path: Path, out_mp4: Path):
    import av

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    out = av.open(str(out_mp4), mode="w", options={"movflags": "+faststart"})

    v_stream = out.add_stream("libx264", rate=fps)
    v_stream.width = 1920
    v_stream.height = 1080
    v_stream.pix_fmt = "yuv420p"
    v_stream.time_base = fractions.Fraction(1, fps)
    v_stream.options = {"crf": "18", "preset": "medium"}

    a_stream = out.add_stream("aac", rate=48000)
    a_stream.layout = "stereo"
    a_stream.bit_rate = 192000
    a_stream.time_base = fractions.Fraction(1, 48000)

    for idx, frame in enumerate(frame_iter):
        vf = frame.reformat(width=1920, height=1080, format="yuv420p")
        vf.pts = idx
        vf.time_base = fractions.Fraction(1, fps)
        for pkt in v_stream.encode(vf):
            out.mux(pkt)
    for pkt in v_stream.encode(None):
        out.mux(pkt)

    in_audio = av.open(str(wav_path))
    resampler = av.AudioResampler(format="fltp", layout="stereo", rate=48000)
    audio_pts = 0
    for af in in_audio.decode(audio=0):
        af.pts = None
        for rf in resampler.resample(af):
            rf.pts = audio_pts
            rf.time_base = fractions.Fraction(1, 48000)
            audio_pts += rf.samples
            for pkt in a_stream.encode(rf):
                out.mux(pkt)
    for rf in resampler.resample(None):
        rf.pts = audio_pts
        rf.time_base = fractions.Fraction(1, 48000)
        audio_pts += rf.samples
        for pkt in a_stream.encode(rf):
            out.mux(pkt)
    for pkt in a_stream.encode(None):
        out.mux(pkt)

    in_audio.close()
    out.close()


def ensure_local_node_modules():
    nm = BASE_ROOT / "node_modules"
    if nm.exists():
        return
    donor = Path(r"D:\agent\V11_子代理全流程总包_V3.0\_shared_公共资产与底座\Remotion_工程底座\node_modules")
    if donor.exists():
        subprocess.run(["cmd", "/c", "mklink", "/J", str(nm), str(donor)], check=True)


def render_mode_rerender(ep_id: str, total_frames: int, fps: int, mix_wav: Path, out_mp4: Path):
    import av

    ensure_local_node_modules()
    gen_root.main()
    browser = find_browser()
    seq_dir = Path(tempfile.gettempdir()) / "v11_gsv_tmp" / ep_id / "render_seq"
    if seq_dir.exists():
        shutil.rmtree(seq_dir)
    seq_dir.mkdir(parents=True, exist_ok=True)

    env = dict(os.environ)
    node_dir = r"D:\agent\node-v22.23.2-win-x64"
    if os.path.isdir(node_dir):
        env["PATH"] = node_dir + os.pathsep + env.get("PATH", "")
    env["NODE_OPTIONS"] = "--dns-result-order=ipv4first"

    npx_cmd = os.path.join(node_dir, "npx.cmd") if os.path.isfile(os.path.join(node_dir, "npx.cmd")) else "npx"
    cmd = [
        npx_cmd, "remotion", "render", "src/index.ts", ep_id, str(seq_dir),
        "--sequence", "--muted", "--image-format=png", "--overwrite",
        f"--browser-executable={browser}",
    ]
    print(f"  [Rerender] 启动本机浏览器序列帧渲染 ({total_frames} frames)...", file=sys.stderr)
    subprocess.run(cmd, cwd=str(BASE_ROOT), env=env, check=True)

    png_files = sorted(seq_dir.glob("*.png"))
    if not png_files:
        raise RuntimeError(f"未在 {seq_dir} 找到渲染序列帧 PNG")

    def iter_pngs():
        for p in png_files:
            with av.open(str(p)) as ic:
                for f in ic.decode(video=0):
                    yield f
                    break

    mux_frames_iter_with_wav(iter_pngs(), len(png_files), fps, mix_wav, out_mp4)
    shutil.rmtree(seq_dir, ignore_errors=True)


def build_elastic_frame_map(old_shots: list[dict], new_shots: list[dict], frames_per_beat: int, src_count: int) -> list[int]:
    """根据每镜新旧拍数生成帧索引映射：配音变长时优先定格延展镜尾静止帧 holdBeats，保护原速运动."""
    mapping: list[int] = []
    old_cursor = 0
    for o_sh, n_sh in zip(old_shots, new_shots):
        o_len = max(1, int(o_sh.get("beats", 8)) * frames_per_beat)
        o_hold = min(o_len - 1, max(1, int(o_sh.get("holdBeats", 1)) * frames_per_beat))
        n_len = max(1, int(n_sh.get("beats", 8)) * frames_per_beat)

        seg_start = min(old_cursor, max(0, src_count - 1))
        seg_end = min(old_cursor + o_len - 1, max(0, src_count - 1))
        avail = max(1, seg_end - seg_start + 1)

        if n_len >= avail:
            # 1:1 播放原始动作帧，超出时长精准定格在镜尾静止帧 seg_end
            for k in range(avail):
                mapping.append(seg_start + k)
            mapping.extend([seg_end] * (n_len - avail))
        else:
            # 优先裁减多余镜尾定格帧（至少保留 1 拍定格），仍超长再平滑抽样
            trim_cap = max(0, o_hold - frames_per_beat * 1)
            trimmed_avail = max(1, avail - min(trim_cap, avail - n_len))
            if trimmed_avail == n_len:
                for k in range(n_len):
                    mapping.append(seg_start + k)
            else:
                for k in range(n_len):
                    src_i = seg_start + int(round(k * (trimmed_avail - 1) / max(1, n_len - 1)))
                    mapping.append(min(seg_end, src_i))
        old_cursor += o_len
    return mapping


def render_mode_fast_remux(silent_mp4: Path, old_shots: list[dict], new_shots: list[dict], fps: int, mix_wav: Path, out_mp4: Path):
    import av

    if not silent_mp4.exists():
        raise RuntimeError(f"fast-remux 需要提供存在的云端预览视频 --silent-mp4: {silent_mp4}")

    in_v = av.open(str(silent_mp4))
    src_frames = [f.reformat(width=1920, height=1080, format="yuv420p") for f in in_v.decode(video=0)]
    in_v.close()
    if not src_frames:
        raise RuntimeError(f"无法从 {silent_mp4} 解码视频帧")

    fmap = build_elastic_frame_map(old_shots, new_shots, round(0.5 * fps), len(src_frames))
    print(f"  [Fast-Remux] 源帧 {len(src_frames)} -> 弹性对齐 {len(fmap)} 帧，正在封装...", file=sys.stderr)
    mux_frames_iter_with_wav((src_frames[i] for i in fmap), len(fmap), fps, mix_wav, out_mp4)


def main():
    ap = argparse.ArgumentParser(description="V11 V5.0 本地 gsv-tts 配音与双模合片引擎")
    ap.add_argument("--episode", required=True, help="分集号，如 Ch05-E04 或 Demo-E01")
    ap.add_argument("--chapter", default="", help="可选章节目录名，默认从集号前缀推断")
    ap.add_argument("--preset", default="ruanmei", help="gsv-tts 角色 slug（默认 ruanmei）")
    ap.add_argument("--speed", type=float, default=1.08, help="gsv-tts 语速倍率（默认 1.08 对应标准 4.0 字/秒）")
    ap.add_argument("--render-mode", choices=["rerender", "fast-remux", "audio-only"], default="rerender")
    ap.add_argument("--silent-mp4", default="", help="fast-remux 模式输入云端预览 MP4 路径")
    ap.add_argument("--reuse-vo", action="store_true", default=True, help="默认复用未改动台词的已合成干声")
    ap.add_argument("--no-reuse-vo", action="store_false", dest="reuse_vo")
    args = ap.parse_args()

    ep_id = args.episode
    chapter = args.chapter or (ep_id.split("-")[0] if "-" in ep_id else "Workspace")
    tl_path = BASE_ROOT / "src" / "episodes" / ep_id / "timeline.json"
    if not tl_path.exists():
        raise RuntimeError(f"未找到分集 timeline.json: {tl_path}")

    ws_root = STUDIO_ROOT / "workspace"
    ws_ep_dir = ws_root / chapter / ep_id
    audio_dir = ws_ep_dir / "03_本地配音与字幕"
    vo_raw_dir = audio_dir / "vo_raw"
    vo_out_dir = audio_dir / "vo"
    out_mp4 = ws_ep_dir / "04_成片交付" / f"{ep_id}_{args.preset}_1080p30.mp4"

    tl_before = json.loads(tl_path.read_text(encoding="utf-8"))
    old_shots = copy.deepcopy(tl_before.get("shots", []))
    fps = int(tl_before.get("fps", 30))

    synth_episode_gsv(tl_before, vo_raw_dir, args.preset, args.speed, args.reuse_vo)

    sync_res = sync_audio_and_mix.build_from_timeline(
        tl_path,
        mode="local-vo",
        vo_raw_dir=vo_raw_dir,
        vo_out_dir=vo_out_dir,
        srt_out_path=audio_dir / "subtitles.srt",
        preset=args.preset,
        speed=args.speed,
    )
    mix_wav = Path(sync_res["mixWav"])
    shutil.copy2(mix_wav, audio_dir / f"{ep_id}_mix_48k.wav")
    gen_root.main()

    tl_after = json.loads(tl_path.read_text(encoding="utf-8"))
    if args.render_mode == "rerender":
        render_mode_rerender(ep_id, sync_res["totalFrames"], fps, mix_wav, out_mp4)
    elif args.render_mode == "fast-remux":
        cand_mp4 = Path(args.silent_mp4) if args.silent_mp4 else (ws_ep_dir / "04_成片交付" / f"V11_{ep_id}_preview_1080p30.mp4")
        render_mode_fast_remux(cand_mp4, old_shots, tl_after["shots"], fps, mix_wav, out_mp4)

    print(json.dumps({
        "ok": True,
        "episodeId": ep_id,
        "preset": args.preset,
        "speed": args.speed,
        "renderMode": args.render_mode,
        "totalSec": sync_res["totalSec"],
        "totalFrames": sync_res["totalFrames"],
        "mixWav": str(mix_wav),
        "finalMp4": str(out_mp4) if args.render_mode != "audio-only" else None,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

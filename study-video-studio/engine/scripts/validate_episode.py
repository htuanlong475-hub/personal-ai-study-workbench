#!/usr/bin/env python3
"""Study Video Studio · 精简机器门禁脚本（支持学科 pack 扩展同音/缩写表）.
仅守 3 条真正防崩硬线：
1. 声字同源一致性 + GSV 安全朗读符号 + 单镜字数防爆；
2. 弹性时间轴合法性（beats / cues / sfx / 无硬编码全局帧）；
3. 工作台闭环字段合法性（courseKind / commonBlindspots <= 2 / readingNote）与零 Math.random。
"""
import argparse
from difflib import SequenceMatcher
import json
import re
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
REPO_ROOT = BASE.parent

BAD_TTS_RE = re.compile(
    r"[-—–]|"
    r"[→←↑↓]|"
    r"[²³⁴⁵⁶⁷⁸⁹⁰]|"
    r"[()（）\[\]【】]|"
    r"[\"'“”‘’]|"
    r"[\U0001F300-\U0001FAFF\u2600-\u27BF]"
)
CN_CHAR_RE = re.compile(r"[\u4e00-\u9fff]")

DEFAULT_HOMOPHONE_MAP = [
    ("α", "阿尔法"), ("β", "贝塔"), ("γ", "伽马"), ("δ", "德尔塔"),
    ("θ", "西塔"), ("λ", "兰姆达"), ("μ", "缪"), ("ν", "纽"),
    ("π", "派"), ("ρ", "柔"), ("σ", "西格玛"), ("Φ", "大斐"),
    ("℃", "摄氏度"), ("°", "度"), ("%", "百分之"), ("ms", "毫秒"), ("Hz", "赫兹"),
    ("≤", "小于等于"), ("≥", "大于等于"), ("≈", "约等于"), ("∝", "正比于"),
    ("5'→3'", "五撇向三撇"), ("3'→5'", "三撇向五撇"), ("5'", "五撇"), ("3'", "三撇"),
    ("Å", "埃"), ("μm", "微米"), ("nm", "纳米"), ("kDa", "千道尔顿"), ("pH", "酸碱度"),
    ("×10⁴", "乘十的四次方"), ("×10³", "乘十的三次方"),
]

DIGIT_MAP = str.maketrans("0123456789", "零一二三四五六七八九")
PUNCT_RE = re.compile(r"[\s，,。\.、；;：:！？!\?—–\-“”\"'‘’《》【】\[\]()（）]+")


def load_domain_rules(pack_name: str = "") -> tuple[list[tuple[str, str]], list[str]]:
    """按优先级加载：engine/domain_rules.json（云端打包态）→ packs/<pack>/pack.json（本地多包态）→ 合并全部 packs."""
    homophones = list(DEFAULT_HOMOPHONE_MAP)
    suffixes = ["通道", "蛋白", "复合体", "分子", "离子", "模型", "误差", "参数", "分布", "矩阵", "方程", "皮层", "通路", "网络", "范式", "假说", "理论"]

    candidates = []
    bundled = BASE / "domain_rules.json"
    if bundled.exists():
        candidates.append(bundled)
    elif pack_name:
        p = REPO_ROOT / "packs" / pack_name / "pack.json"
        if p.exists():
            candidates.append(p)
    else:
        packs_dir = REPO_ROOT / "packs"
        if packs_dir.exists():
            candidates.extend(sorted(packs_dir.glob("*/pack.json")))

    seen_h = {k for k, _ in homophones}
    seen_s = set(suffixes)
    for c in candidates:
        try:
            data = json.loads(c.read_text(encoding="utf-8"))
            for pair in data.get("homophoneMap", []):
                if isinstance(pair, list) and len(pair) == 2 and pair[0] not in seen_h:
                    homophones.append((str(pair[0]), str(pair[1])))
                    seen_h.add(str(pair[0]))
            for suf in data.get("visualParenSuffixes", []):
                if suf not in seen_s:
                    suffixes.append(str(suf))
                    seen_s.add(str(suf))
        except Exception:
            pass
    # Sort longer keys first so multi-char patterns replace before single chars
    homophones.sort(key=lambda kv: len(kv[0]), reverse=True)
    return homophones, suffixes


def make_visual_paren_re(suffixes: list[str]) -> re.Pattern:
    suf_alt = "|".join(re.escape(s) for s in suffixes)
    return re.compile(
        rf"[（(](?:简称|英文|缩写|符号)?[：:\s]*[A-Za-z0-9'²³⁴⁺⁻→·\-\s_]{{1,22}}(?:{suf_alt})?[）)]"
    )


def _int_to_cn_basic(n: int) -> str:
    digits = "零一二三四五六七八九"
    if n < 10:
        return digits[n]
    if n < 100:
        tens, ones = divmod(n, 10)
        return ("十" if tens == 1 else digits[tens] + "十") + (digits[ones] if ones else "")
    return str(n).translate(DIGIT_MAP)


def _norm_for_parity(text: str, homophones: list[tuple[str, str]], vis_re: re.Pattern, strip_visual: bool = False) -> str:
    s = text.strip()
    if strip_visual:
        s = vis_re.sub("", s)
    for k, v in homophones:
        s = s.replace(k, v)
    s = re.sub(
        r"\d+(?:\.\d+)?",
        lambda m: (_int_to_cn_basic(int(m.group(0).split(".")[0])) + "点" + m.group(0).split(".")[1].translate(DIGIT_MAP))
        if "." in m.group(0)
        else _int_to_cn_basic(int(m.group(0))),
        s,
    )
    return PUNCT_RE.sub("", s).lower()


def check_spoken_subtitle_parity(
    sub_t: str, tts_t: str, label: str, homophones: list[tuple[str, str]], vis_re: re.Pattern,
    errs: list[str], warns: list[str]
) -> None:
    if not sub_t or not tts_t:
        return
    sub_novis_raw = vis_re.sub("", sub_t)
    for k, v in homophones:
        sub_novis_raw = sub_novis_raw.replace(k, v)
    tts_lower = tts_t.lower()
    raw_tokens = re.findall(r"[A-Za-z][A-Za-z0-9]{1,}", sub_novis_raw)
    missing_acronyms = [tok for tok in raw_tokens if tok.lower() not in tts_lower]
    if missing_acronyms:
        errs.append(
            f"{label}: 声字不一致 — subtitleText 正文包含孤立英文/缩写 `{', '.join(missing_acronyms)}` 而 ttsText 未读出；"
            "请首现改为「中文全称（简称 XXX）」或保持声字同步读出"
        )
        return

    n_tts = _norm_for_parity(tts_t, homophones, vis_re, strip_visual=False)
    n_sub_full = _norm_for_parity(sub_t, homophones, vis_re, strip_visual=False)
    n_sub_novis = _norm_for_parity(sub_t, homophones, vis_re, strip_visual=True)
    if not n_tts or not n_sub_novis:
        return
    ratio = max(
        SequenceMatcher(None, n_sub_full, n_tts).ratio(),
        SequenceMatcher(None, n_sub_novis, n_tts).ratio(),
    )
    if ratio < 0.84:
        errs.append(
            f"{label}: 声字不一致 (parity={ratio:.2f} < 0.84) — subtitleText 与 ttsText 存在实质改写，请保持正文一致"
        )
    elif ratio < 0.92:
        warns.append(f"{label}: 声字略有差异 (parity={ratio:.2f})，建议复核")


COMPLEXITY_FLOOR = {
    "L1": {"min_shots": 4, "min_cn": 100, "warn_max_cn": 420},
    "L2": {"min_shots": 7, "min_cn": 220, "warn_max_cn": 750},
    "L3": {"min_shots": 12, "min_cn": 400, "warn_max_cn": 1200},
}


def resolve_complexity(data: dict) -> str:
    c = str(data.get("complexity", "")).upper()
    return c if c in COMPLEXITY_FLOOR else "L2"


def check_script_data(data: dict, homophones, vis_re) -> tuple[list[str], list[str]]:
    errs, warns = [], []
    comp = resolve_complexity(data)
    floor = COMPLEXITY_FLOOR[comp]
    segs = data.get("segments", [])

    if not segs:
        errs.append("segments is empty")
    elif len(segs) < floor["min_shots"]:
        warns.append(f"segment count={len(segs)} < soft reference {floor['min_shots']} for {comp}")

    total_cn = 0
    for i, s in enumerate(segs, 1):
        sub_t = str(s.get("subtitleText", "")).strip()
        tts_t = str(s.get("ttsText", "")).strip()
        if not sub_t or not tts_t:
            errs.append(f"segment #{i} missing subtitleText or ttsText")
            continue
        if len(tts_t) > 78:
            errs.append(f"segment #{i} ttsText exceeds 78 chars ({len(tts_t)}), split for gsv-tts stability")
        m = BAD_TTS_RE.search(tts_t)
        if m:
            errs.append(f"segment #{i} ttsText contains GSV-unsafe token `{m.group(0)}`: {tts_t}")
        check_spoken_subtitle_parity(sub_t, tts_t, f"segment #{i}", homophones, vis_re, errs, warns)
        total_cn += len(CN_CHAR_RE.findall(tts_t))

    if total_cn < floor["min_cn"]:
        warns.append(f"total Chinese chars={total_cn} < soft reference {floor['min_cn']} for {comp}")
    if total_cn > floor["warn_max_cn"]:
        warns.append(f"total Chinese chars={total_cn} exceeds soft reference {floor['warn_max_cn']} for {comp}")
    if segs and (total_cn / len(segs)) > 48:
        warns.append(f"avg chars/segment={total_cn / len(segs):.1f} > 48 (consider shorter spoken sentences)")

    if "courseKind" in data and data["courseKind"] not in ("knowledge", "skill"):
        errs.append(f"courseKind={data['courseKind']} must be 'knowledge' or 'skill'")
    closure = data.get("closureSeeds")
    if isinstance(closure, dict):
        bs = closure.get("commonBlindspots", [])
        if isinstance(bs, list) and len(bs) > 2:
            errs.append(f"closureSeeds.commonBlindspots count={len(bs)} > 2 (反焦虑上限每集 ≤ 2)")
    if "readingNote" in data and not isinstance(data["readingNote"], str):
        errs.append(f"`readingNote` must be a string")
    return errs, warns


def check_timeline_data(tl: dict, homophones, vis_re) -> tuple[list[str], list[str]]:
    errs, warns = [], []
    comp = resolve_complexity(tl)
    floor = COMPLEXITY_FLOOR[comp]
    shots = tl.get("shots", [])

    if len(shots) < floor["min_shots"]:
        errs.append(f"shot count={len(shots)} < {floor['min_shots']} floor for {comp}")

    total_cn = 0
    for sh in shots:
        sid = sh.get("shotId", "?")
        beats = sh.get("beats", 0)
        hold = sh.get("holdBeats", 1)
        if not isinstance(beats, int) or not (4 <= beats <= 28):
            errs.append(f"{sid}: beats={beats} must be int in [4, 28]")
        if not isinstance(hold, int) or hold < 1:
            errs.append(f"{sid}: holdBeats={hold} must be int >= 1")
        raw_tts = str(sh.get("ttsText", ""))
        raw_sub = str(sh.get("subtitleText", ""))
        tts_t = (raw_tts or raw_sub).strip()
        if not tts_t:
            errs.append(f"{sid}: empty text")
        if len(tts_t) > 78:
            errs.append(f"{sid}: ttsText length={len(tts_t)} > 78")
        if BAD_TTS_RE.search(tts_t) and sh.get("ttsText"):
            errs.append(f"{sid}: ttsText has GSV-unsafe symbol: {tts_t}")
        if raw_sub.strip() and raw_tts.strip():
            check_spoken_subtitle_parity(raw_sub.strip(), raw_tts.strip(), sid, homophones, vis_re, errs, warns)
        total_cn += len(CN_CHAR_RE.findall(tts_t))

        for cue in sh.get("cues", []):
            cid = str(cue.get("id", "")).strip()
            if not cid:
                errs.append(f"{sid}: cue missing id")
            try:
                cr = float(cue.get("atRatio", -1))
            except (TypeError, ValueError):
                cr = -1.0
            if not (0.0 <= cr <= 1.0):
                errs.append(f"{sid}: cue `{cid or '?'}` atRatio must be in [0, 1]")
            at_word = str(cue.get("atWord", "")).strip()
            if at_word and at_word not in raw_tts and at_word not in raw_sub:
                warns.append(f"{sid}: cue `{cid or '?'}` atWord=`{at_word}` not found in text")

    if shots and (total_cn / len(shots)) > 48:
        errs.append(f"avg chars/shot={total_cn / len(shots):.1f} > 48")
    return errs, warns


def check_code(ep_id: str, homophones, vis_re) -> tuple[list[str], list[str]]:
    errs, warns = [], []
    ep_dir = BASE / "src" / "episodes" / ep_id
    ep_tsx = ep_dir / "Episode.tsx"
    tl_json = ep_dir / "timeline.json"
    if not ep_tsx.exists():
        return [f"missing {ep_tsx}"], warns
    if not tl_json.exists():
        return [f"missing {tl_json}"], warns
    t_errs, t_warns = check_timeline_data(json.loads(tl_json.read_text(encoding="utf-8")), homophones, vis_re)
    errs.extend(t_errs)
    warns.extend(t_warns)
    for f in sorted(ep_dir.rglob("*.ts*")):
        txt = f.read_text(encoding="utf-8", errors="replace")
        for bad in ["Math.random", "Date.now"]:
            if bad in txt:
                errs.append(f"{f.name}: forbidden non-deterministic `{bad}`")
        if re.search(r"\bbeat\s*(?:>=|<=|>|<|===)\s*\d{2,}", txt):
            errs.append(f"{f.name}: hardcoded global `beat` comparison; use `shot.shotId` + `u`")
    return errs, warns


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stage", choices=["script", "timeline", "code"], required=True)
    ap.add_argument("--file", default="")
    ap.add_argument("--episode", default="")
    ap.add_argument("--pack", default="")
    args = ap.parse_args()

    homophones, suffixes = load_domain_rules(args.pack)
    vis_re = make_visual_paren_re(suffixes)

    if args.stage == "script":
        p = Path(args.file)
        errs, warns = ([f"missing {p}"], []) if not p.exists() else check_script_data(json.loads(p.read_text(encoding="utf-8")), homophones, vis_re)
    elif args.stage == "timeline":
        p = Path(args.file)
        errs, warns = ([f"missing {p}"], []) if not p.exists() else check_timeline_data(json.loads(p.read_text(encoding="utf-8")), homophones, vis_re)
    else:
        errs, warns = check_code(args.episode, homophones, vis_re)

    res = {"ok": len(errs) == 0, "stage": args.stage, "errors": errs, "warnings": warns}
    print(json.dumps(res, ensure_ascii=False, indent=2))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())

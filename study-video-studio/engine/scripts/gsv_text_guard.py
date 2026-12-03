#!/usr/bin/env python3
"""针对本地 GPT-SoVITS (gsv-tts) 纯中文模型的科学术语安全清洗与长句切分器."""
import re

# 常见分子/细胞生物学术语与符号转写（防 GPT-SoVITS 英文拼读吞字或乱码）
REPLACEMENTS = [
    ("5'→3'", "五撇向三撇"),
    ("3'→5'", "三撇向五撇"),
    ("5' 端", "五撇端"),
    ("3' 端", "三撇端"),
    ("5'端", "五撇端"),
    ("3'端", "三撇端"),
    ("5'", "五撇"),
    ("3'", "三撇"),
    ("2.4 Å", "二点四埃"),
    ("Å", "埃"),
    ("℃", "摄氏度"),
    ("μm", "微米"),
    ("nm", "纳米"),
    ("kDa", "千道尔顿"),
    ("pH 5.0", "酸碱度五点零"),
    ("pH 7.0", "酸碱度七点零"),
    ("pH", "酸碱度"),
    ("H₂O₂", "过氧化氢"),
    ("H₂O", "水分子"),
    ("Ca²⁺", "钙离子"),
    ("H⁺", "氢离子"),
    ("×10⁴", "乘十的四次方"),
    ("×10³", "乘十的三次方"),
    ("α", "阿尔法"),
    ("β", "贝塔"),
    ("γ", "伽马"),
    ("δ", "德尔塔"),
    ("σ", "西格玛"),
    ("mRNA", "信使RNA"),
    ("tRNA", "转运RNA"),
    ("rRNA", "核糖体RNA"),
    ("SRP", "信号识别颗粒"),
    ("Sec61", "易位子"),
    ("GTP", "三磷酸鸟苷"),
    ("GDP", "二磷酸鸟苷"),
]

DIGIT_MAP = str.maketrans({
    "0": "零", "1": "一", "2": "二", "3": "三", "4": "四",
    "5": "五", "6": "六", "7": "七", "8": "八", "9": "九",
})


def _num_to_cn_simple(m: re.Match) -> str:
    s = m.group(0)
    if "." in s:
        a, b = s.split(".", 1)
        return _int_to_cn(int(a)) + "点" + b.translate(DIGIT_MAP)
    return _int_to_cn(int(s))


def _int_to_cn(n: int) -> str:
    digits = "零一二三四五六七八九"
    if n < 10:
        return digits[n]
    if n < 100:
        tens, ones = divmod(n, 10)
        head = "十" if tens == 1 else digits[tens] + "十"
        return head + (digits[ones] if ones else "")
    if n < 1000:
        h, rem = divmod(n, 100)
        if rem == 0:
            return digits[h] + "百"
        if rem < 10:
            return digits[h] + "百零" + digits[rem]
        return digits[h] + "百" + _int_to_cn(rem)
    return str(n).translate(DIGIT_MAP)


def sanitize_for_gsv(text: str) -> str:
    """将 ttsText 进一步兜底清洗为 GPT-SoVITS 安全纯中文标点序列."""
    s = text.strip()
    # 移除连字符拆分写法（如 S-R-P -> SRP）后再走词表
    s = re.sub(r"\b([A-Za-z])-([A-Za-z])-([A-Za-z])\b", r"\1\2\3", s)
    for k, v in REPLACEMENTS:
        s = s.replace(k, v)
    # 去除括号备注内容或括号本身、破折号、引号
    s = re.sub(r"[（(][^）)]{1,12}[）)]", "", s)
    s = s.replace("——", "，").replace("—", "，").replace("……", "，").replace("...", "，")
    s = re.sub(r"[“”\"'‘’【】\[\]<>《》]", "", s)
    # 沉降系数如 80S / 60S / 40S -> 八十S
    s = re.sub(r"\b(\d+(?:\.\d+)?)\s*S\b", lambda m: _num_to_cn_simple(re.match(r"\d+(?:\.\d+)?", m.group(1))) + "S", s)
    s = re.sub(r"\d+(?:\.\d+)?", _num_to_cn_simple, s)
    s = re.sub(r"\s+", "", s)
    s = re.sub(r"[，,]{2,}", "，", s)
    if s and s[-1] not in "。！？":
        s = s.rstrip("，；：:") + "。"
    return s


def split_gsv_clauses(text: str, max_len: int = 68) -> list[str]:
    """确保每条送入 gsv-tts 的文本远低于 100 字上限，按自然标点语义切分."""
    cleaned = sanitize_for_gsv(text)
    if len(cleaned) <= max_len:
        return [cleaned] if cleaned else []
    parts = re.split(r"(?<=[。！？；，])", cleaned)
    chunks, cur = [], ""
    for p in parts:
        if not p:
            continue
        if len(cur) + len(p) <= max_len:
            cur += p
        else:
            if cur:
                chunks.append(cur.rstrip("，") + ("。" if cur[-1] not in "。！？" else ""))
            cur = p
    if cur:
        chunks.append(cur.rstrip("，") + ("。" if cur[-1] not in "。！？" else ""))
    return chunks

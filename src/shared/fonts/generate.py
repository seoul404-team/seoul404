"""네 글꼴의 모든 글자를 묶음으로 나눈다. 글꼴을 교체하거나 묶음을 다시 정리할 때만 실행한다.

python3 src/shared/fonts/generate.py   (Node 26, fontTools, Brotli)
"""
import hashlib
import json
import re
import subprocess
from concurrent.futures import ProcessPoolExecutor
from itertools import groupby
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[2]
FILES = HERE / "files"
PAPER = {400: "4Regular", 500: "5Medium", 600: "6SemiBold", 700: "7Bold"}
NOTO = "node_modules/@fontsource-variable/noto-sans-sc/files/noto-sans-sc-{}-wght-normal.woff2"
SOURCES = [
    *[("Paperlogy", str(w), f"paperlogy-{w}", f"src/shared/fonts/source/Paperlogy-{name}.ttf") for w, name in PAPER.items()],
    ("Pretendard", "100 900", "pretendard", "src/features/games/engine/media/PretendardVariable.woff2"),
    ("Galmuri11", "400", "galmuri", "src/shared/fonts/source/Galmuri11.ttf"),
    ("Noto Sans SC", "100 900", "noto-latin", NOTO.format("latin")),
    ("Noto Sans SC", "100 900", "noto", NOTO.format("chinese-simplified")),
]
SECTIONS = ["shared", "travel", "profile", "activity"]
REST = 900


def is_han(code):
    return 0x2E80 <= code <= 0x2FDF or 0x3400 <= code <= 0x9FFF or 0xF900 <= code <= 0xFAFF or code >= 0x20000


def is_kana(code):
    return 0x3000 <= code <= 0x30FF or 0xFF00 <= code <= 0xFFEF


def unicode_range(points):
    spans = []
    for _, group in groupby(enumerate(sorted(points)), lambda item: item[1] - item[0]):
        codes = [code for _, code in group]
        spans.append(f"U+{codes[0]:X}" if len(codes) == 1 else f"U+{codes[0]:X}-{codes[-1]:X}")
    return ",".join(spans)


def by_section(texts):
    """두 곳 이상에서 쓰는 글자는 shared에 한 번만 둔다."""
    owned = {name: set(map(ord, texts[name])) for name in SECTIONS}
    shared = set(owned["shared"])
    for i, name in enumerate(SECTIONS[1:], 1):
        for other in SECTIONS[1:i]:
            shared |= owned[name] & owned[other]
    return {"shared": shared, **{name: owned[name] - shared for name in SECTIONS[1:]}}


def chunks(family, slug, available, copy, paper):
    """겹치지 않고 빠진 글자가 없는 묶음을 만든다."""
    sections = copy["sections"]
    texts = lambda *index: {name: "".join(sections[name][i] for i in index) for name in SECTIONS}
    ascii_ = set(range(0x20, 0x7F)) | {0xA0, 0xB7, 0x2026}
    groups = {}
    if slug == "noto-latin":
        yield "all", set(available)
        return
    if slug == "noto":
        # 페이퍼로지에 없는 일본어 문장부호와 한자는 Noto로 채운다.
        japanese = set(map(ord, "".join(texts(2).values()) + "、。！？：；（）「」『』～・")) - paper
        for name, points in by_section(texts(3)).items():
            groups[f"zh-{name}"] = {c for c in points if c >= 0x80}
        groups = {"ja": {c for c in japanese if is_kana(c)}, **groups, "ja-han": {c for c in japanese if is_han(c)}}
    else:
        for name, points in by_section(texts(0, 1)).items():
            groups[name] = {c for c in points if not is_han(c) and not is_kana(c)} | (ascii_ if name == "shared" else set())
        if family == "Paperlogy":
            for name, points in by_section(texts(2)).items():
                groups[f"ja-{name}"] = {c for c in points if is_han(c) or is_kana(c)}
    left = set(available)
    for name, points in groups.items():
        points &= left
        left -= points
        if points:
            yield name, points
    if slug == "noto":
        return  # 나머지 글자는 이미 101개로 나뉜 패키지 원본을 쓴다.
    rest = sorted(left)
    for i in range(0, len(rest), REST):
        yield f"rest-{i // REST + 1}", set(rest[i:i + REST])


def leftovers(points):
    """합본에 없는 일본어 한자는 패키지의 나뉜 원본에서 그 글자만 가져온다."""
    css = (PROJECT / "node_modules/@fontsource-variable/noto-sans-sc/index.css").read_text()
    for rule in re.findall(r"@font-face \{([^}]+)\}", css):
        source, spans = re.search(r"url\(\./(files/[^)]+)\)", rule)[1], rule.split("unicode-range:")[1]
        owned = {c for a, b in re.findall(r"U\+([0-9A-Fa-f]+)(?:-([0-9A-Fa-f]+))?", spans)
                 for c in range(int(a, 16), int(b or a, 16) + 1)} & points
        if owned:
            points = points - owned
            number = re.search(r"([a-z0-9]+)\.woff2", source.replace("-wght-normal", ""))[1]
            yield f"ja-{number}", f"node_modules/@fontsource-variable/noto-sans-sc/{source}", owned


def build(job):
    family, slug, source, name, points = job
    target = FILES / f"{slug}-{name}.woff2"
    stamp = hashlib.sha256((PROJECT / source).read_bytes() + repr(sorted(points)).encode()).hexdigest()
    cache = HERE / ".cache" / f"{slug}-{name}"
    if target.exists() and cache.exists() and cache.read_text() == stamp:
        return target.stem
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.flavor = "woff2"
    with TTFont(PROJECT / source, recalcTimestamp=False) as font:
        subsetter = subset.Subsetter(options=options)
        subsetter.populate(unicodes=points)
        subsetter.subset(font)
        # OFL의 예약 글꼴 이름은 원본에만 쓴다. 저작권과 라이선스 표기는 유지한다.
        label = f"Seoul UI {slug} {name}"
        for record in font["name"].names:
            if record.nameID in {1, 3, 4, 6, 16, 21, 25}:
                value = label.replace(" ", "") if record.nameID in {6, 25} else label
                record.string = value.encode(record.getEncoding())
        font.flavor = "woff2"
        font.save(target)
    cache.write_text(stamp)
    return target.stem


def main():
    copy = json.loads(subprocess.check_output(["node", HERE / "screen-copy.mjs"], cwd=PROJECT))
    FILES.mkdir(exist_ok=True)
    (HERE / ".cache").mkdir(exist_ok=True)
    rules, jobs = [], []
    for family, weight, slug, source in SOURCES:
        with TTFont(PROJECT / source) as font:
            available = {c for c in font.getBestCmap() if c >= 0x20}
        if slug == "paperlogy-400":
            paper = available
        made = [(name, source, points) for name, points in chunks(family, slug, available, copy, paper)]
        if slug == "noto":
            japanese = {ord(c) for labels in copy["sections"].values() for c in labels[2] if is_han(ord(c))}
            made += leftovers(japanese - paper - available)
        for name, source, points in made:
            jobs.append((family, slug, source, name, points))
            rules.append((unicode_range(points), f"""@font-face {{
  font-family: "{family}";
  font-weight: {weight};
  font-display: block;
  src: url("./files/{slug}-{name}.woff2") format("woff2");
  unicode-range: {unicode_range(points)};
}}"""))
    with ProcessPoolExecutor(4) as pool:
        made = set(pool.map(build, jobs))
    for old in FILES.glob("*.woff2"):
        if old.stem not in made:
            old.unlink()
    # 굵기만 다른 묶음은 글자 범위가 같다. 붙여 두면 전송할 때 거의 한 벌 크기로 줄어든다.
    (HERE / "fonts.css").write_text("/* generate.py가 만든 파일 */\n" + "\n".join(rule for _, rule in sorted(rules)) + "\n")


if __name__ == "__main__":
    main()

"""Regenerate first-screen fonts with fontTools and Brotli, from any directory."""
import hashlib
import json
import os
import re
import subprocess
import unicodedata
from itertools import groupby
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[4]


def unicode_ranges(points):
    groups = groupby(enumerate(sorted(points)), lambda item: item[1] - item[0])
    spans = []
    for _, group in groups:
        values = [value for _, value in group]
        start, end = values[0], values[-1]
        spans.append(f"U+{start:X}" if start == end else f"U+{start:X}-{end:X}")
    return ",".join(spans)


# A face with an overbroad default range can hide the entire text run while the
# browser tries a glyph it does not actually contain (for example the play ▸).
fonts = PROJECT / "src/app/styles/fonts"
def css_points(file):
    points = set()
    for start, end in re.findall(r"U\+([0-9A-F]+)(?:-([0-9A-F]+))?", file.read_text(), re.I):
        points.update(range(int(start, 16), int(end or start, 16) + 1))
    return points


def original_file(family, filename):
    if family == "body":
        return PROJECT / "src/features/games/engine/media/PretendardVariable.woff2"
    return PROJECT / "public/v8/fonts" / (filename + ".ttf")


source_ranges = []
for family, filename in [("title", "Paperlogy-6SemiBold"), ("body", "PretendardVariable"), ("pixel", "Galmuri11")]:
    with TTFont(fonts / f"{filename}.woff2") as font:
        source_ranges.append(f'${family}: "{unicode_ranges(font.getBestCmap())}";')
    with TTFont(original_file(family, filename)) as font:
        allowed = css_points(fonts / ("_body-ranges.scss" if family == "body" else "_ranges.scss"))
        source_ranges.append(f'$extra-{family}: "{unicode_ranges(allowed.intersection(font.getBestCmap()))}";')
(fonts / "_shipped-ranges.scss").write_text("// Generated from the shipped WOFF2 character maps by generate.py\n" + "\n".join(source_ranges) + "\n")

def source_faces(face):
    if "stylesheet" not in face:
        yield face
        return
    stylesheet = PROJECT / face["stylesheet"]
    claimed = set()
    # At identical family and weight CSS gives the last matching face precedence.
    for rule in reversed(re.findall(r"@font-face\s*\{([^}]+)\}", stylesheet.read_text())):
        url = re.search(r"url\(([^)]+)\)", rule)[1]
        source = Path(os.path.normpath(stylesheet.parent / url)).relative_to(PROJECT)
        variant = source.stem.removeprefix("noto-sans-sc-").replace("-wght-normal", "")
        # Fontsource shards can overlap in their cmap. The CSS range owns each character.
        points = set()
        for start, stop in re.findall(r"U\+([0-9A-F]+)(?:-([0-9A-F]+))?", rule, re.I):
            points.update(range(int(start, 16), int(stop or start, 16) + 1))
        active = points - claimed
        claimed.update(points)
        yield {**face, "variant": variant, "source": str(source), "shard": active}


catalog = json.loads((HERE / "glyphs.json").read_text())
characters = catalog["characters"]
copy_bytes = subprocess.check_output(["node", HERE / "screen-copy.mjs"], cwd=PROJECT)
copy = json.loads(copy_bytes)
def locale_text(labels):
    ko, en, ja, zh = labels
    # Include punctuation, Latin and Hangul across translated and mixed-script UI.
    common = "".join(c for c in ko + en if ord(c) < 0x3040 or "ㄱ" <= c <= "ㅣ" or "가" <= c <= "힣")
    return {"core": common, "ja": ja, "zh": zh}


sections = {name: locale_text(labels) for name, labels in copy["sections"].items()}
for locale, text in locale_text(copy["primary"]).items():
    characters[locale] += text


def welcome_strings(language):
    fields = copy["welcome"][language]
    return {key: "".join(value) if isinstance(value, list) else value
            for key, value in fields.items() if isinstance(value, (str, list))}


korean = welcome_strings("한국어")
japanese = welcome_strings("日本語")
chinese = welcome_strings("中文")
characters["welcome-ko"] = characters["core"] + "".join(korean.values()) + locale_text(copy["mapNames"])["core"]
characters["welcome-zh"] = "".join(chinese.values()) + " SKIP"
characters["welcome-ja"] = " SKIP" + "".join(japanese.values())

faces = catalog["faces"]
for face in faces["core"]:
    if face["family"] == "Pretendard":
        face["characters"] = "welcome-ko"
# The app ships small common fonts and authorizes additional codepoints from the
# original files. Pull authored glyphs from the same original, with that CSS range.
for definition in list(faces["core"]):
    if definition.get("characters") not in ("core", "welcome-ko"):
        continue
    body = definition["family"] == "Pretendard"
    allowed = css_points(fonts / ("_body-ranges.scss" if body else "_ranges.scss"))
    original = str(original_file("body" if body else "title", Path(definition["source"]).stem).relative_to(PROJECT))
    faces["core"].append({**definition, "source": original, "variant": "extra",
                          "exclude": definition["source"], "shard": allowed})
faces["welcome"] = [
    {**face, "characters": "welcome-ja"}
    for face in faces["ja"] if face["family"] == "Paperlogy"
] + [
    {**face, "characters": "welcome-zh"}
    for face in faces["zh"] if "characters" in face
]

# Route-specific faces keep their original sources and family names. A common
# locale sheet can then stay cached when the user navigates between features.
for locale in ("ja", "zh"):
    for group, family in (("room", "Room "), ("map", "Discovery ")):
        faces[group + "-" + locale] = [face for face in faces[locale] if face["family"].startswith(family)]
        faces[locale] = [face for face in faces[locale] if not face["family"].startswith(family)]

# A character used in multiple features belongs to their shared sheet. Feature
# ranges then remain disjoint even after every tab has been visited.
for locale in ("core", "ja", "zh"):
    owned = {name: set(text[locale]) for name, text in sections.items()}
    shared = owned["shared"].copy()
    features = ["travel", "profile", "activity"]
    for i, section in enumerate(features):
        for other in features[:i]:
            shared.update(owned[section] & owned[other])
    for section in ["shared", *features]:
        name = f"{section}-{locale}"
        faces[name] = []
        additional = shared if section == "shared" else owned[section] - shared
        for face in faces[locale]:
            key = face.get("characters")
            if not key or key == "picker":
                continue
            extra_key = name + "-" + key
            characters[extra_key] = "".join(sorted(additional - set(characters[key])))
            faces[name].append({**face, "characters": extra_key})

# Latin UI, language names, default guest names and bilingual signage are shared
# even by a fully translated screen. Deliver remaining Korean hot glyphs on demand.
mixed = set("".join(copy["welcome"]) + "포포")
mixed.update(c for c in characters["core"] if ord(c) < 0x3040)
mixed.update(copy["mixed"])
mixed.update("".join(korean.values()))
faces["universal"] = []
regional_core = []
for face in faces["core"]:
    key = face.get("characters")
    if not key or key == "picker":
        faces["universal"].append(face)
        continue
    basic, korean_key = "basic-" + key, "korean-" + key
    characters[basic] = "".join(sorted(mixed.intersection(characters[key])))
    characters[korean_key] = "".join(sorted(set(characters[key]) - mixed))
    faces["universal"].append({**face, "characters": basic})
    regional_core.append({**face, "characters": korean_key})
faces["core"] = regional_core

artifacts = set()
for locale, faces in catalog["faces"].items():
    rules = []
    for face in (item for definition in faces for item in source_faces(definition)):
        with TTFont(PROJECT / face["source"], recalcTimestamp=False, recalcBBoxes=False) as font:
            points = set(font.getBestCmap())
            if "characters" in face:
                points.intersection_update(map(ord, characters[face["characters"]]))
            if "shard" in face:
                points.intersection_update(face["shard"])
            shaping = set()
            if "exclude" in face:
                # HarfBuzz may shape a mixed run with kana plus a combining mark.
                # The CSS ranges choose the face, but the font must keep that context.
                kana = "".join(chr(c) for c in points if 0x3040 <= c <= 0x30ff)
                shaping = set(map(ord, kana + unicodedata.normalize("NFD", kana)))
                with TTFont(PROJECT / face["exclude"]) as standard:
                    points.difference_update(standard.getBestCmap())
            if not points:
                continue
            family, weight = face["family"], face["weight"]
            variant = "-" + face["variant"] if "variant" in face else ""
            name = f"{locale}{variant}-{family.lower().replace(' ', '-')}-{weight.split()[0]}.woff2"
            if "characters" not in face:
                url = os.path.relpath(PROJECT / face["source"], HERE)
            else:
                options = subset.Options()
                options.retain_gids = False
                options.glyph_names = True
                options.recommended_glyphs = True
                options.notdef_outline = True
                options.prune_unicode_ranges = False
                options.prune_codepage_ranges = False
                options.layout_features = ["*"]
                options.name_IDs = ["*"]
                options.name_languages = ["*"]
                subsetter = subset.Subsetter(options=options)
                # CoreText uses Latin glyph metrics even in a Japanese-only run.
                # Keep these inside the binary without expanding the CSS character range.
                metrics = set(range(32, 128)) if face.get("variant") == "extra" else set()
                first_char, last_char = font["OS/2"].usFirstCharIndex, font["OS/2"].usLastCharIndex
                subsetter.populate(unicodes=points | metrics | shaping)
                subsetter.subset(font)
                font["OS/2"].usFirstCharIndex = first_char
                font["OS/2"].usLastCharIndex = last_char
                # Keep the upstream copyright and license records in every derivative.
                line = {"Paperlogy": "Seoul UI Title", "Galmuri11": "Seoul UI Pixel", "Pretendard": "Seoul UI Body"}.get(family, "Seoul UI Han")
                internal = f"{line} {locale}{variant} {weight.split()[0]}"
                for rec in font["name"].names:
                    if rec.nameID in {1, 3, 4, 6, 16, 21, 25}:
                        name_value = internal.replace(" ", "") if rec.nameID in {6, 25} else internal
                        rec.string = name_value.encode(rec.getEncoding())
                font.flavor = "woff2"
                font.save(HERE / name)
                artifacts.add(name)
                url = "./" + name
            alias = "Japanese Screen Title" if (locale == "ja" or locale.endswith("-ja")) and family == "Paperlogy" else family + " UI"
            if locale == "welcome":
                alias = "Welcome JP" if family == "Paperlogy" else "Welcome SC"
            # Intact local families can fall through immediately on missing code points.
            ranged = "unicode-range: " + unicode_ranges(points) + ";" if "characters" in face or locale in ("core", "universal") else ""
            rules.append(f"""@font-face {{
  font-family: "{alias}";
  font-weight: {weight};
  font-display: block;
  {ranged}
  src: url("{url}?inline") format("woff2");
}}""")
    fallback = '@import "@fontsource-variable/noto-sans-sc";\n' if locale == "zh" else ""
    (HERE / f"{locale}.css").write_text("/* Generated by generate.py */\n" + fallback + "\n".join(rules).replace("\n  \n", "\n") + "\n")

# This directory owns only generated first-paint WOFF2 files.
(HERE / "copy.sha256").write_text(hashlib.sha256(copy_bytes).hexdigest() + "\n")
for old in HERE.glob("*.woff2"):
    if old.name not in artifacts:
        old.unlink()

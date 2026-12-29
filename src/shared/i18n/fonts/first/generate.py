"""Regenerate first-screen fonts with fontTools and Brotli, from any directory."""
import json
import os
import re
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
source_ranges = []
for family, filename in [("title", "Paperlogy-6SemiBold"), ("body", "PretendardVariable"), ("pixel", "Galmuri11")]:
    with TTFont(fonts / f"{filename}.woff2") as font:
        source_ranges.append(f'${family}: "{unicode_ranges(font.getBestCmap())}";')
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
features = PROJECT / "src/features"
# Placeholder text is painted even though inputs contain no text node.
keys = set()
for component in features.glob("**/*.tsx"):
    keys.update(re.findall(r'placeholder=\{tr\("([^"]+)"\)\}', component.read_text()))
localized = {"core": list(keys), "ja": [], "zh": []}


def add_labels(english, japanese, chinese):
    for locale, text in zip(localized, (english, japanese, chinese)):
        localized[locale].append(text)


for file in [PROJECT / "src/shared/i18n/discovery.ts", features / "discover/data/guideCopy.ts"]:
    dictionary = file.read_text()
    for key in keys:
        match = re.search(r'"' + re.escape(key) + r'":\s*(\[[^\]]+\])', dictionary)
        if match:
            add_labels(*json.loads(match[1]))
country_search = re.findall(r'search:\s*"([^"]+)"', (features / "my/data/copy.ts").read_text())
localized["core"].append(country_search[0])
add_labels(*country_search[1:])
nicknames = (features / "progress/model/guestName.ts").read_text()
localized["core"].extend(re.findall(r'"([^"\n]*)"', nicknames))
for values in re.findall(r'^\s*(?:"[^"]+":\s*)?(\[\s*"[^\n\]]+\])', nicknames, re.M):
    names = json.loads(values)
    if len(names) in (3, 4):
        add_labels(*names[-3:])
for locale, labels in localized.items():
    extra = "".join(labels)
    characters[locale] += extra if locale != "core" else "".join(c for c in extra if ord(c) < 128 or "가" <= c <= "힣")

# The selection, guest and gift screens share the same copy. Keep their glyphs
# in the initial stylesheet so choosing a language never suspends the buttons.
welcome = (features / "onboarding/model/copy.ts").read_text()
def welcome_strings(language):
    section = welcome.split(f"  {language}: {{", 1)[1].split("    guide:", 1)[0]
    return {key: "".join(re.findall(r'"([^"]+)"', value)).replace(r"\n", "")
            for key, value in re.findall(r"^    (\w+): (.+),$", section, re.M)}


korean = welcome_strings("한국어")
japanese = welcome_strings("日本語")
chinese = welcome_strings("中文")
characters["welcome-ko"] = characters["core"] + "".join(korean.values())
characters["welcome-zh"] = "".join(chinese.values()) + " SKIP"
for weight, fields in [("400", ["change", "transfer", "or", "from"]),
                       ("500", ["providers", "ticket"]),
                       ("600", ["confirm", "receive"]),
                       ("700", ["question", "welcome", "guest", "gift"])]:
    characters["welcome-ja-" + weight] = " SKIP" + "".join(japanese[key] for key in fields)

faces = catalog["faces"]
for face in faces["core"]:
    if face["family"] == "Pretendard":
        face["characters"] = "welcome-ko"
faces["welcome"] = [
    {**face, "characters": "welcome-ja-" + face["weight"]}
    for face in faces["ja"] if face["family"] == "Paperlogy"
] + [
    {**face, "characters": "welcome-zh"}
    for face in faces["zh"] if "characters" in face
]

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
                points.update(shaping & set(font.getBestCmap()))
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
                options.retain_gids = locale != "welcome"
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
            alias = "Japanese Screen Title" if locale == "ja" and family == "Paperlogy" else family + " UI"
            if locale == "welcome":
                alias = "Welcome JP" if family == "Paperlogy" else "Welcome SC"
            # Intact local families can fall through immediately on missing code points.
            ranged = "unicode-range: " + unicode_ranges(points) + ";" if "characters" in face or locale == "core" else ""
            rules.append(f"""@font-face {{
  font-family: "{alias}";
  font-weight: {weight};
  font-display: block;
  {ranged}
  src: url("{url}?inline") format("woff2");
}}""")
    (HERE / f"{locale}.css").write_text("/* Generated by generate.py */\n" + "\n".join(rules).replace("\n  \n", "\n") + "\n")

# This directory owns only generated first-paint WOFF2 files.
for old in HERE.glob("*.woff2"):
    if old.name not in artifacts:
        old.unlink()

"""Refresh the game font after editing stage text (fonttools + brotli)."""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

engine = Path(__file__).resolve().parent
media = engine / "media"
sources = [engine / "frame.html", engine / "runtime.js", *sorted((engine / "stages").glob("*.js"))]
# Scores use browser-formatted numbers. The engine has no user-entered text.
characters = set(range(0xA1)) | {ord(char) for char in "…−\u202f\u3000"}
for source in sources:
    characters.update(map(ord, source.read_text(encoding="utf-8")))

options = subset.Options()
# Preserve the source glyph IDs and metrics used by the canvas rasterizer.
options.retain_gids = True
options.glyph_names = True
options.recommended_glyphs = True
options.notdef_outline = True
options.prune_unicode_ranges = False
options.prune_codepage_ranges = False
options.layout_features = ["*"]
options.name_IDs = ["*"]
options.name_languages = ["*"]
with TTFont(media / "PretendardVariable.woff2", recalcTimestamp=False, recalcBBoxes=False) as font:
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=characters)
    subsetter.subset(font)
    # The upstream OFL reserves its family name. Keep copyright and license records.
    for record in font["name"].names:
        if record.nameID in {1, 3, 4, 6, 16, 21, 25}:
            name = record.toUnicode().replace("Pretendard", "Seoul Arcade Body")
            if record.nameID in {6, 25}:
                name = name.replace(" ", "")
            record.string = name.encode(record.getEncoding())
    font.save(media / "ArcadeBody.woff2")

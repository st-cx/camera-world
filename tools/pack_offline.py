"""Bundle the static Camera World site and WebP files into one offline HTML file."""
import argparse
import base64
import json
from pathlib import Path


REPO = Path(__file__).resolve().parents[1]
SITE = REPO / "docs"
SCRIPTS = ("cards.js", "lab-state.js", "lab-motion.js", "lab-ui.js")
STYLE = '<link rel="stylesheet" href="./src/lab.css">'
START = "<!-- camera-world bundle start -->"
END = "<!-- camera-world bundle end -->"
IMAGES_PER_BANK = 48


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def read_catalogue():
    art_line, card_line = (SITE / "data" / "gallery.js").read_text(encoding="utf-8").splitlines()
    return (
        json.loads(art_line.removeprefix("const ART=").removesuffix(";")),
        json.loads(card_line.removeprefix("const EXPANDED_CARDS=").removesuffix(";")),
    )


def bundle(destination):
    artwork, cards = read_catalogue()
    html = (SITE / "index.html").read_text(encoding="utf-8")
    css = (SITE / "src" / "lab.css").read_text(encoding="utf-8")
    before, block = html.replace(STYLE, f"<style>\n{css}</style>").split(START, 1)
    after = block.split(END, 1)[1]
    code = "\n\n".join((SITE / "src" / name).read_text(encoding="utf-8") for name in SCRIPTS)
    identifiers = list(artwork)
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_suffix(destination.suffix + ".partial")
    with temporary.open("w", encoding="utf-8", newline="\n") as output:
        license_text = (REPO / "LICENSE").read_text(encoding="utf-8")
        output.write(before.replace("<html", f"<!--\n{license_text}-->\n<html", 1))
        for start in range(0, len(identifiers), IMAGES_PER_BANK):
            bank = start // IMAGES_PER_BANK
            images = {}
            for key in identifiers[start:start + IMAGES_PER_BANK]:
                asset = artwork[key]
                path = (SITE / asset.pop("src")).resolve()
                if not path.is_relative_to(SITE / "assets" / "cards") or path.suffix != ".webp":
                    raise ValueError(f"Unexpected card image path for {key}: {path}")
                images[key] = base64.b64encode(path.read_bytes()).decode("ascii")
                asset["bank"] = bank
            output.write(f'<script type="application/json" id="photo-bank-{bank}">{compact(images)}</script>\n')
        output.write(f"<script>\nconst ART={compact(artwork)};\nconst EXPANDED_CARDS={compact(cards)};\n{code}\n</script>")
        output.write(after)
    temporary.replace(destination)
    print(f"Built {destination} with {len(artwork) - 1:,} cards.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?", default=REPO / "build" / "相机世界.html")
    parsed = parser.parse_args()
    bundle(parsed.output.resolve())

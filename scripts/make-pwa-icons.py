"""Generate PWA icons for the three apps from their brand marks (run once; output is committed).

Usage: python3 -I scripts/make-pwa-icons.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
APPS = {
    # app: (source mark, background colour)
    "techverse": ("apps/techverse/public/assets/brand/techverse-emblem.png", "#05060a"),
    "housing": ("apps/housing/public/assets/brand/tg-housing-mark-white.png", "#090985"),
    "management": ("apps/management/public/assets/brand/techverse-emblem.png", "#0b0c0f"),
}


def icon(mark: Image.Image, size: int, bg: str, safe: float) -> Image.Image:
    """Mark centred on a solid square; `safe` is the share of the side the mark may use."""
    canvas = Image.new("RGBA", (size, size), bg)
    box = int(size * safe)
    m = mark.copy()
    m.thumbnail((box, box), Image.LANCZOS)
    canvas.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2))
    return canvas.convert("RGB")


for app, (src, bg) in APPS.items():
    mark = Image.open(ROOT / src).convert("RGBA")
    mark = mark.crop(mark.getbbox())
    out = ROOT / "apps" / app / "public" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    icon(mark, 192, bg, 0.72).save(out / "icon-192.png", optimize=True)
    icon(mark, 512, bg, 0.72).save(out / "icon-512.png", optimize=True)
    # Maskable: launchers may crop to a circle, so keep the mark inside the central 80 % safe zone.
    icon(mark, 512, bg, 0.56).save(out / "icon-maskable-512.png", optimize=True)
    icon(mark, 180, bg, 0.72).save(out / "apple-touch-icon.png", optimize=True)
    icon(mark, 48, bg, 0.8).save(out / "favicon-48.png", optimize=True)
    print(app, "→", out.relative_to(ROOT))

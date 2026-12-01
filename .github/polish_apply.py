from pathlib import Path
css_p = Path("pwa/src/app.css")
css = css_p.read_text()
dead = """/* Mentres Galiciana manda a páxina, vese a súa miniatura (30 nov) */
html body .page-skeleton.with-standin{background:#1b1916}
html body .page-standin{position:absolute;left:50%;top:50%;width:auto;height:auto;max-width:38%;max-height:32%;transform:translate(-50%,-50%);object-fit:contain;opacity:.9;z-index:1;pointer-events:none}
"""
if "html body .page-standin{" in css:
    if css.count(dead) != 1:
        raise SystemExit("standin")
    css = css.replace(dead, "", 1)
    print("standin")
else:
    print("standin ya")
old = "font-size:0.875rem;line-height:1.35;pointer-events:none}"
new = "font-size:var(--sp-14, 0.875rem);line-height:1.35;pointer-events:none}"
if old in css:
    if css.count(old) != 1:
        raise SystemExit("hint")
    css = css.replace(old, new, 1)
    print("hint")
else:
    print("hint ya")
css_p.write_text(css)

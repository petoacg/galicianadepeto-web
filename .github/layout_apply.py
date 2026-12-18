from pathlib import Path
css_p, tsx_p = Path("pwa/src/app.css"), Path("pwa/src/components.tsx")
css, tsx = css_p.read_text(), tsx_p.read_text()
marker = "1 dic 2026, layout"
if marker not in css:
    css += """
/* 1 dic 2026, layout. Phone only: 16px of air between the last line and the tab bar.
   From 600px the bar is a rail on the left and this padding stays 0 (the rule above). */
@media (max-width:599px){
 html{scroll-padding-bottom:calc(var(--nav,80px) + 16px)}
 html body .app:not(.reading){padding-bottom:calc(var(--nav,80px) + var(--bottom-inset,0px) + 16px)}
}
/* The two ways out of the field share its edges: Historial with the label, filters with the clear. */
html body .native-search-links{justify-content:space-between;min-height:48px;margin-top:4px}
/* A section is a group. More air before the next heading than inside the one you are in. */
html body .native-home :is(.house-recs,.native-reading,.native-saved){margin-top:32px}
html body .on-this-day{margin-top:32px}
/* A result heading uses the same step as a saved work, not 36px. */
html body .search-screen .work-title{padding-top:24px}
/* The publication name is the label of the page under it. Two lines, then the page. */
html body .archive-saved .archive-work-head h2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* The note belongs to that page: it starts with the text column, not as a second block lower down. */
html body .archive-saved .archive-native-note{margin-top:8px}
/* The one native dropdown, same row as the sheet's other controls. */
html body .folder-sheet-parent select{min-height:48px}
/* Explorar was the only tab floating in the middle. The hole under the title weighed as much as the list, and the first row started late. It now starts under the bar, like the others; the free space stays below. */
html body .app>main>.content.explore{margin-block:0}
html body .content.explore{padding-top:8px}
html body .explore .destination{padding-top:16px;padding-bottom:16px}
"""
    if not css.endswith("\n"):
        css += "\n"
    css_p.write_text(css)
    print("css")
else:
    print("css ya")
marker2 = "1 dic 2026, layout 2"
if marker2 not in css_p.read_text():
    css_p.write_text(css_p.read_text() + """
/* 1 dic 2026, layout 2. The block above added 16px on top of each screen's own
   bottom padding, so the air above the bar was 40, 48 or 56px depending on the
   page. The documented group step is 24px, and it is the same on every phone tab.
   From 600px the rail rule still sets this padding to 0. */
@media (max-width:599px){
 html{scroll-padding-bottom:calc(var(--nav,80px) + 24px)}
 html body .app:not(.reading){padding-bottom:calc(var(--nav,80px) + var(--bottom-inset,0px))}
 html body .app:not(.reading) :is(.native-home-content,.content,.archive){padding-bottom:24px}
}
/* Home sections use the group step, not 32px. */
html body .native-home :is(.house-recs,.native-reading,.native-saved){margin-top:24px}
html body .on-this-day{margin-top:24px}
/* Two groups on the day page. 36px is not on the scale. */
html body .day-page section+section{margin-top:24px}
/* Explorar starts one row under the bar. */
html body .content.explore{padding-top:16px}
/* The catalogue toolbar action matches the other 48px buttons. */
html body .catalogue-shell .toolbar .button{min-height:48px}
""")
    print("css2")
else:
    print("css2 ya")
# Polish. Four bare "html body" lines were glued onto the empty-result rule, so the
# browser dropped it. The pinch hint was cream (#f4efe6) under the bottom capsule.
# It now sits on that capsule, in a surface chip, and the stand-in is already gone.
pol = css_p.read_text()
blank = "html body \nhtml body \nhtml body \nhtml body \n"
if blank in pol:
    pol = pol.replace(blank, "", 1)
    print("empty")
hint_new = """/* A frase de achegar senta enriba da cápsula, sobre o papel. O papel é claro: vai nun recadro da superficie do visor. */
html body .native-viewer .viewer-bottom>.viewer-zoom-hint{position:absolute;left:50%;bottom:calc(100% + 8px);z-index:2;transform:translateX(-50%);width:max-content;max-width:calc(100% - 32px);margin:0;padding:8px 16px;border-radius:8px;background:var(--surface);color:var(--ink);text-align:center;font-size:var(--sp-14, 0.875rem);line-height:1.35;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.35)}
"""
hints_old = [
"""html body .viewer-zoom-hint{position:absolute;left:16px;right:16px;bottom:12px;z-index:2;margin:0;text-align:center;color:#f4efe6;font-size:var(--sp-14, 0.875rem);line-height:1.35;pointer-events:none}
""",
"""html body .viewer-zoom-hint{position:absolute;left:16px;right:16px;bottom:12px;z-index:2;margin:0;text-align:center;color:#f4efe6;font-size:0.875rem;line-height:1.35;pointer-events:none}
""",
]
# The quiet reader uses the same contrast and spacing as the zoom hint.
hint_with_turn = hint_new.replace(">.viewer-zoom-hint{", ">.viewer-zoom-hint,.native-viewer .turn-quiet{")
if hint_new in pol or hint_with_turn in pol:
    print("hint ya")
else:
    hit = next((h for h in hints_old if h in pol), None)
    if hit is None or pol.count(hit) != 1:
        raise SystemExit("polish block drifted")
    pol = pol.replace(hit, hint_new, 1)
    print("hint")
# The cream hint must not return. The miniature that waits in the page frame
# (3 dic 2026) is the only stand-in: three rules, no more.
if "#f4efe6" in pol or pol.count("page-standin") != 3:
    raise SystemExit("polish block drifted")
if pol != css_p.read_text():
    css_p.write_text(pol)
old = """const place=()=>{const a=anchor.current?.getBoundingClientRect(),el=box.current;if(!a||!el)return;
   const w=el.offsetWidth,h=el.offsetHeight,vw=document.documentElement.clientWidth,vh=innerHeight,edge=8;
   const side=align==='end'?a.right:a.left,left=Math.max(edge,Math.min(align==='end'?a.right-w:a.left,vw-w-edge));
   el.style.left=`${left}px`;
   const below=a.bottom+h<=vh-edge;el.style.top=`${below?a.bottom:Math.max(edge,a.top-h)}px`;
   // It grows out of its button: from the button's side (even when the screen edge pushes the menu over)
   // and from the edge that touches it.
   el.style.transformOrigin=`${Math.round(Math.max(0,Math.min(w,side-left)))}px ${below?'top':'bottom'}`};"""
new = """const place=()=>{const a=anchor.current?.getBoundingClientRect(),el=box.current;if(!a||!el)return;
   el.style.maxHeight='none';
   const w=el.offsetWidth,h=el.offsetHeight,vw=document.documentElement.clientWidth,vh=innerHeight,edge=8;
   const bar=innerWidth<600?document.querySelector('.app:not(.reading) .bottom-nav'):null;
   const floor=vh-edge-(bar?bar.getBoundingClientRect().height:0);
   const side=align==='end'?a.right:a.left,left=Math.max(edge,Math.min(align==='end'?a.right-w:a.left,vw-w-edge));
   el.style.left=`${left}px`;
   const roomBelow=Math.max(0,floor-a.bottom),roomAbove=Math.max(0,a.top-edge);
   const below=roomBelow>=h||roomBelow>=roomAbove;
   el.style.maxHeight=`${Math.max(48,below?roomBelow:roomAbove)}px`;
   el.style.top=`${below?a.bottom:Math.max(edge,a.top-Math.min(h,roomAbove))}px`;
   // It grows out of its button: from the button's side (even when the screen edge pushes the menu over)
   // and from the edge that touches it. On a phone it stops above the tab bar.
   el.style.transformOrigin=`${Math.round(Math.max(0,Math.min(w,side-left)))}px ${below?'top':'bottom'}`};"""
if "roomBelow" not in tsx:
    n = tsx.count(old)
    if n != 1:
        raise SystemExit(f"place {n}")
    tsx_p.write_text(tsx.replace(old, new, 1))
    print("menu")
else:
    print("menu ya")
# The sentence lived inside the page viewport, under the floating capsule (z-index 5
# over a z-index 0 parent). It belongs on the capsule, 8px above it.
viewer_p = Path("pwa/src/Viewer.tsx")
viewer = viewer_p.read_text()
hint_el = "{zoomHint&&imgReady&&!fineMouse&&!quiet&&!pdfOnly&&<p className=\"viewer-zoom-hint\" role=\"status\">{tr('Belisca ou toca dúas veces para ler de preto.','Pellizca o toca dos veces para leer de cerca.')}</p>}"
old_dom = "onDoubleClick={e=>{clearTimeout(tapTimer.current);zoomTo(zoom>1?1:2.5,{x:e.clientX,y:e.clientY})}}>" + hint_el + "<div className=\"facsimile-stage\">"
new_dom = "onDoubleClick={e=>{clearTimeout(tapTimer.current);zoomTo(zoom>1?1:2.5,{x:e.clientX,y:e.clientY})}}><div className=\"facsimile-stage\">"
old_bar = "<div className=\"viewer-bottom\" ref={bottomRef}>{marking?"
new_bar = "<div className=\"viewer-bottom\" ref={bottomRef}>" + hint_el + "{marking?"
turn_hint = '{turnStatus&&!quiet&&<p className="viewer-zoom-hint" role="status">{turnStatus}</p>}'
bar_with_turn = new_bar.replace(hint_el, turn_hint + hint_el.replace("{zoomHint", "{!turnStatus&&zoomHint"))
if (new_bar in viewer or bar_with_turn in viewer) and old_dom not in viewer:
    print("hint-dom ya")
elif viewer.count(old_dom) == 1 and viewer.count(old_bar) == 1:
    viewer_p.write_text(viewer.replace(old_dom, new_dom, 1).replace(old_bar, new_bar, 1))
    print("hint-dom")
else:
    raise SystemExit("hint dom drifted")

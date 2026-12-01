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

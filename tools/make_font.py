"""Maakt het eigen lettertype 'Spuitgasten Rond' uit lijnskeletten (pip install shapely fonttools brotli)."""
import re, sys
from shapely.geometry import LineString, Point
from shapely.ops import unary_union
from shapely.geometry.polygon import orient
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
U = 56
O10 = "M3.6 10 C-1.2 10 -1.2 0 3.6 0 C8.4 0 8.4 10 3.6 10"
def o(cx, rx, h=7): k=1.33*rx; return f"M{cx} {h} C{cx-k} {h} {cx-k} 0 {cx} 0 C{cx+k} 0 {cx+k} {h} {cx} {h}"
C = {
'A':"M0 0 L3.6 10 L7.2 0 M1.3 3 L5.9 3",'B':"M0 0 L0 10 L3 10 C6.8 10 6.8 5.4 3 5.4 L0 5.4 M3 5.4 C7.6 5.4 7.6 0 3 0 L0 0",
'C':"M6.6 8 C4.8 11 0 10.8 0 5 C0 -.8 4.8 -1 6.6 2",'D':"M0 0 L0 10 L2.4 10 C8.6 10 8.6 0 2.4 0 L0 0",
'E':"M5.4 10 L0 10 L0 0 L5.4 0 M0 5.1 L4.6 5.1",'F':"M5.4 10 L0 10 L0 0 M0 4.8 L4.6 4.8",
'G':"M6.6 8 C4.8 11 0 10.8 0 5 C0 -1.4 7 -1.4 7 4.4 L4.2 4.4",'H':"M0 0 L0 10 M6.4 0 L6.4 10 M0 5 L6.4 5",'I':"M0 0 L0 10",
'J':"M4.8 10 L4.8 3 C4.8 -1 0 -1 0 2.2",'K':"M0 0 L0 10 M6 10 L0 4.2 M2 6 L6.4 0",'L':"M0 10 L0 0 L5 0",
'M':"M0 0 L0 10 L4.2 4 L8.4 10 L8.4 0",'N':"M0 0 L0 10 L6.6 0 L6.6 10",'O':O10,'P':"M0 0 L0 10 L3 10 C7.4 10 7.4 4 3 4 L0 4",
'Q':O10+" M4.4 2.6 L7.2 -.4",'R':"M0 0 L0 10 L3 10 C7.2 10 7.2 4.4 3 4.4 L0 4.4 M3 4.4 L6.4 0",
'S':"M5.9 8.4 C4.8 10.7 .2 10.7 .2 7.6 C.2 4.4 6.2 5.8 6.2 2.5 C6.2 -.7 1.2 -.7 0 1.6",'T':"M0 10 L7 10 M3.5 10 L3.5 0",
'U':"M0 10 L0 3.6 C0 -1.2 6.6 -1.2 6.6 3.6 L6.6 10",'V':"M0 10 L3.6 0 L7.2 10",'W':"M0 10 L2.4 0 L5 7 L7.6 0 L10 10",
'X':"M0 0 L6.6 10 M0 10 L6.6 0",'Y':"M0 10 L3.5 4.8 L7 10 M3.5 4.8 L3.5 0",'Z':"M0 10 L6 10 L0 0 L6.2 0",
'0':"M3.2 10 C-1.1 10 -1.1 0 3.2 0 C7.5 0 7.5 10 3.2 10",'1':"M0 7.6 L2.8 10 L2.8 0",'2':"M.2 7.6 C.6 11 6.2 10.8 6 7.2 C5.8 4.6 1.6 2.4 0 0 L6.2 0",
'3':"M.2 8.4 C1.6 10.8 5.8 10.6 5.8 7.8 C5.8 5.6 3.8 5.4 2.6 5.4 C4.2 5.4 6.2 5 6.2 2.6 C6.2 -.8 1.2 -.8 0 1.6",
'4':"M4.8 0 L4.8 10 L0 3 L6.8 3",'5':"M5.6 10 L.8 10 L.4 5.6 C2 7 6.2 6.6 6.2 3 C6.2 -.8 1.4 -.8 0 1.4",
'6':"M5.4 9.4 C1.6 10.6 0 6.4 0 3.2 C0 -1.1 6.4 -1.1 6.4 3.1 C6.4 7 1.2 7 .1 3.6",'7':"M0 10 L6 10 L2.2 0",
'8':"M3.2 10 C-.6 10 -.6 5.5 3.2 5.4 C7 5.5 7 10 3.2 10 M3.2 5.4 C-1.3 5.3 -1.3 0 3.2 0 C7.7 0 7.7 5.3 3.2 5.4",
'9':"M1 .6 C4.8 -.6 6.4 3.6 6.4 6.8 C6.4 11.1 0 11.1 0 6.9 C0 3 5.2 3 6.3 6.4",
'+':"M0 4.6 L5.8 4.6 M2.9 1.7 L2.9 7.5",'-':"M0 4.4 L4 4.4",'×':"M0 2 L5 7 M0 7 L5 2",'%':"M.6 0 L7 10 M1 9.2 L1 8.6 M6.6 1.4 L6.6 .8",
'!':"M0 10 L0 3.6 M0 0 L0 .05",'?':"M0 8 C.6 11 5.4 10.8 5.4 7.4 C5.4 5.2 2.8 5.4 2.8 3.4 M2.8 0 L2.8 .05",'.':"M0 0 L0 .05",',':"M.6 .2 L0 -1.6",
':':"M0 .6 L0 .65 M0 5.4 L0 5.45","'":"M0 10 L0 8.2",'/':"M0 -.6 L4.6 10.6",'(':"M2 11 C-.6 8 -.6 2 2 -1",')':"M0 11 C2.6 8 2.6 2 0 -1",'"':"M0 10 L0 8.2 M2.8 10 L2.8 8.2",'–':"M0 4.4 L5.4 4.4",
}
L = {
'a':o(2.8,2.8)+" M5.6 7 L5.6 0",'b':"M0 10.6 L0 0 "+o(2.8,2.8),'c':"M5 5.6 C3.6 8 0 7.4 0 3.5 C0 -.4 3.6 -1 5 1.4",'d':o(2.8,2.8)+" M5.6 10.6 L5.6 0",
'e':"M.1 3.6 L5.6 3.6 C5.6 8.2 0 8.2 0 3.5 C0 -.6 3.6 -1 5.2 .9",'f':"M3.8 10.4 C1.4 11 1.2 9.4 1.2 8 L1.2 0 M-.6 6.6 L3.4 6.6",'g':o(2.8,2.8)+" M5.6 7 L5.6 -.6 C5.6 -4 1.4 -3.8 .5 -2.4",
'h':"M0 10.6 L0 0 M0 4 C.6 8 5.4 8 5.4 4 L5.4 0",'i':"M0 7 L0 0 M0 10.3 L0 10.35",'j':"M1.6 7 L1.6 -1 C1.6 -3 .4 -3 -.6 -2.8 M1.6 10.3 L1.6 10.35",'k':"M0 10.6 L0 0 M4.8 7 L0 2.8 M1.8 4.3 L5.2 0",
'l':"M0 10.6 L0 0",'m':"M0 7 L0 0 M0 4 C.4 7.9 4.4 7.9 4.4 4 L4.4 0 M4.4 4 C4.8 7.9 8.8 7.9 8.8 4 L8.8 0",'n':"M0 7 L0 0 M0 4 C.6 8 5.4 8 5.4 4 L5.4 0",'o':o(3,3),
'p':"M0 7 L0 -3.4 "+o(2.8,2.8),'q':o(2.8,2.8)+" M5.6 7 L5.6 -3.4",'r':"M0 7 L0 0 M0 3.8 C.4 6.4 1.8 7.2 3.4 6.8",
's':"M4.4 5.9 C3.4 7.5 .2 7.4 .2 5.3 C.2 3 4.6 4.2 4.6 1.8 C4.6 -.5 1 -.5 0 1.1",'t':"M1.4 9.6 L1.4 2 C1.4 .2 2.4 -.2 3.8 .1 M-.4 7 L3.6 7",'u':"M0 7 L0 3 C0 -1 5.4 -1 5.4 3 M5.4 7 L5.4 0",
'v':"M0 7 L2.8 0 L5.6 7",'w':"M0 7 L2 0 L4.1 5 L6.2 0 L8.2 7",'x':"M0 0 L5 7 M0 7 L5 0",'y':"M0 7 L2.9 .4 M5.8 7 L2.4 -2 C2 -3.2 1 -3.2 .2 -3",'z':"M0 7 L4.8 7 L0 0 L5 0",
}
L['é']=L['e']+" M2.6 10 L3.8 11.4"; L['è']=L['e']+" M3.4 10 L2.2 11.4"; L['ë']=L['e']+" M1.4 10.3 L1.4 10.35 M4.4 10.3 L4.4 10.35"
L['ï']="M1.4 7 L1.4 0 M-.2 10.3 L-.2 10.35 M3 10.3 L3 10.35"; L['ö']=L['o']+" M1.5 10.3 L1.5 10.35 M4.5 10.3 L4.5 10.35"; L['ü']=L['u']+" M1.2 10.3 L1.2 10.35 M4.2 10.3 L4.2 10.35"
# Turks: hoofdletters met accent, ç ğ ı ş
P2=lambda a,b,y: f" M{a} {y} L{a} {y+.05} M{b} {y} L{b} {y+.05}"
CED=lambda x: f" M{x} 0 L{x} -1.3 C{x+1.9} -1.3 {x+1.7} -3.1 {x-.7} -2.7"
C['Ç']=C['C']+CED(3.6); C['Ş']=C['S']+CED(3); C['İ']=C['I']+" M0 12.6 L0 12.65"; C['Ö']=C['O']+P2(2,5.2,12.7); C['Ü']=C['U']+P2(1.7,4.9,12.4); C['Ğ']=C['G']+" M1.9 13.2 C2.3 11.9 5.1 11.9 5.5 13.2"
L['ç']=L['c']+CED(2.8); L['ş']=L['s']+CED(2.3); L['ı']="M0 7 L0 0"; L['ğ']=L['g']+" M1 10.6 C1.5 9.1 4.3 9.1 4.8 10.6"
def strokes(p):
    t=re.findall(r'[MLC]|-?\d*\.?\d+',p); out=[]; i=0; cur=None
    while i<len(t):
        c=t[i]; i+=1
        if c=='M': cur=[(float(t[i]),float(t[i+1]))]; out.append(cur); i+=2
        elif c=='L': cur.append((float(t[i]),float(t[i+1]))); i+=2
        else:
            p0=cur[-1]; a=[float(v) for v in t[i:i+6]]; i+=6
            for k in range(1,15):
                s=k/14; m=1-s
                cur.append(tuple(m**3*p0[j]+3*m*m*s*a[j]+3*m*s*s*a[2+j]+s**3*a[4+j] for j in(0,1)))
    return out
glyphs={'.notdef':TTGlyphPen(None).glyph()}; widths={'.notdef':(400,0)}; cmap={32:'space'}
glyphs['space']=TTGlyphPen(None).glyph(); widths['space']=(230,0)
for table,sw in((C,172),(L,142)):
    for ch,p in table.items():
        sh=unary_union([LineString([(x*U,y*U) for x,y in s]).buffer(sw/2,quad_segs=6) for s in strokes(p)]).simplify(1.2)
        minx,_,maxx,_=sh.bounds; bear=26
        polys=list(sh.geoms) if sh.geom_type=='MultiPolygon' else [sh]
        pen=TTGlyphPen(None)
        for poly in polys:
            poly=orient(poly,-1)
            for ring in [poly.exterior,*poly.interiors]:
                pts=[(round(x-minx+bear),round(y+sw/2 if table is C else y+sw/2)) for x,y in list(ring.coords)[:-1]]
                pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
        n='u%04X'%ord(ch); glyphs[n]=pen.glyph(); widths[n]=(round(maxx-minx+2*bear),bear); cmap[ord(ch)]=n
fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(widths)
fb.setupHorizontalHeader(ascent=860,descent=-220); fb.setupNameTable({'familyName':'Spuitgasten Rond','styleName':'Regular'})
fb.setupOS2(sTypoAscender=860,sTypoDescender=-220,usWinAscent=1000,usWinDescent=300,sCapHeight=732); fb.setupPost()
fb.font.flavor='woff2'; fb.save(sys.argv[1] if len(sys.argv)>1 else 'public/fonts/spuitgasten.woff2')
print(len(glyphs),'glyphs')

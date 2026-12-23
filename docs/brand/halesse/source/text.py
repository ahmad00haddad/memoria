# Shape text with HarfBuzz and return outline paths (no font needed to view the SVGs)
import uharfbuzz as hb, io, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
ROOT=pathlib.Path(__file__).resolve().parents[4]/'node_modules'
_c={}
def font(p,w=None):
    k=(p,w)
    if k not in _c:
        t=TTFont(ROOT/p)
        if w: t=instantiateVariableFont(t,{'wght':w})
        t.flavor=None; b=io.BytesIO(); t.save(b); f=hb.Font(hb.Face(b.getvalue())); _c[k]=(f,f.face.upem)
    return _c[k]
def text(s,p,size,x=0,y=0,w=None,track=0,anchor='start',fill='#000'):
    f,u=font(p,w); b=hb.Buffer(); b.add_str(s); b.guess_segment_properties(); hb.shape(f,b,{})
    k=size/u; pen=0; out=''; n=len(b.glyph_infos)
    for i,(g,q) in enumerate(zip(b.glyph_infos,b.glyph_positions)):
        d=f.glyph_to_string(g.codepoint) if False else f.draw_glyph_with_pen
        from fontTools.pens.svgPathPen import SVGPathPen
        sp=SVGPathPen(None); f.draw_glyph_with_pen(g.codepoint,sp)
        c=sp.getCommands()
        if c: out+=f'<path transform="translate({(pen+q.x_offset)*k:.2f} {-q.y_offset*k:.2f}) scale({k:.5f} {-k:.5f})" d="{c}"/>'
        pen+=q.x_advance+(track*u if i<n-1 else 0)
    W=pen*k; dx=x-(W if anchor=='end' else W/2 if anchor=='middle' else 0)
    return f'<g fill="{fill}" transform="translate({dx:.2f} {y})">{out}</g>',W
CG='@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2'
JO='@fontsource-variable/jost/files/jost-latin-wght-normal.woff2'
IS='@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2'
EM='@fontsource/el-messiri/files/el-messiri-arabic-400-normal.woff2'
RK='@fontsource-variable/reem-kufi/files/reem-kufi-arabic-wght-normal.woff2'
RP='@fontsource-variable/readex-pro/files/readex-pro-arabic-wght-normal.woff2'

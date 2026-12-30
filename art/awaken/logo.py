"""Vẽ logo MẬT LỆNH 317 thành nét cố định, sinh ra Logo.tsx.

    npm pack @fontsource/saira-stencil-one   (font mở, giấy phép OFL)
    python3 art/awaken/logo.py <thư mục files của gói font>

Chữ hoa có dấu (Ậ, Ệ) mỗi máy hiện một kiểu, nên logo không dùng font của máy.
"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FONTS = [TTFont(Path(sys.argv[1])/f'saira-stencil-one-{s}-400-normal.woff2') for s in ('latin', 'vietnamese', 'latin-ext')]
def num(v):
    s = ('%.1f' % v).rstrip('0').rstrip('.')
    return '0' if s == '-0' else s

def text(s, height, left, foot, track=0., narrow=.86):
    """Nét của chữ `s`, bắt đầu đúng từ `left`; trả về nét và mép phải."""
    glyphs = FONTS[0].getGlyphSet(); box = BoundsPen(glyphs); glyphs['H'].draw(box)
    k, x, path, edge = height/box.bounds[3], None, '', left
    for ch in s:
        font = next(f for f in FONTS if ord(ch) in f.getBestCmap())
        glyphs, name = font.getGlyphSet(), font.getBestCmap()[ord(ch)]
        box = BoundsPen(glyphs); glyphs[name].draw(box); w = k*narrow
        if x is None: x = left-box.bounds[0]*w
        pen = SVGPathPen(glyphs, ntos=num)
        glyphs[name].draw(TransformPen(pen, (w, 0, 0, -k, x, foot)))
        if box.bounds: edge = x+box.bounds[2]*w
        path += pen.getCommands(); x += glyphs[name].width*w+track
    return path, edge

# Dấu mũ nhô lên trên 4, dấu nặng xuống tới 33: chữ COMMAND nằm dưới hẳn.
FOOT = 47
name, a = text('MẬT LỆNH', 24, 0, 28, .4)
ENGLISH = 'COMMAND'
_, plain = text(ENGLISH, 10, 0, FOOT, narrow=1.3)
english, _ = text(ENGLISH, 9.5, 0, FOOT, (a-plain)/(len(ENGLISH)-1), narrow=1.3)
number, b = text('317', 43, a+8, FOOT, .8, .84)

out = Path(__file__).parents[2]/'src/features/entertainment/awaken/Logo.tsx'
out.write_text(f'''import React, {{ useId }} from 'react';

// The name of the game in stencilled letters, with the English one below; both
// share the number. Drawn by art/awaken/logo.py, do not edit the paths by hand.
const NAME = '{name}';
const ENGLISH = '{english}';
const NUMBER = '{number}';

export function Logo() {{
  const id = useId();
  return <svg className="aw-logo" viewBox="0 -4 {num(b)} 52" role="img" aria-label="Mật Lệnh 317">
    <linearGradient id={{id}} x1="0" y1="4" x2="0" y2="47" gradientUnits="userSpaceOnUse"><stop stopColor="#ffe7a6"/><stop offset=".55" stopColor="#ffc253"/><stop offset="1" stopColor="#ee9a1e"/></linearGradient>
    <path d={{NAME}} fill="#fff"/><path d={{ENGLISH}} fill="#b9c8cf"/><path d={{NUMBER}} fill={{`url(#${{id}})`}}/>
  </svg>;
}}
''')
print(num(b))

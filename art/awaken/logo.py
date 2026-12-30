"""Vẽ logo MẬT LỆNH 317, sinh ra Logo.tsx:  python3 art/awaken/logo.py

Bộ chữ vẽ riêng, không dùng font: khối đặc, cạnh thẳng, góc vát như tấm giáp.
Người dùng đã chê kiểu chữ phun khuôn (cắt vụn nét) là xấu và rối.
"""
from pathlib import Path

# Mỗi chữ: bề rộng và các đa giác, trong khung cao 100, y hướng xuống.
C=13
G={
 'M':(98,[[(0,100),(0,0),(27,0),(49,41),(71,0),(98,0),(98,100),(74,100),(74,44),(57,76),(41,76),(24,44),(24,100)]]),
 'A':(94,[[(0,100),(31,0),(63,0),(94,100),(68,100),(62.500,80),(31.500,80),(26,100)],[(37.500,60),(56.500,60),(47,27)]]),
 'T':(80,[[(0,0),(80,0),(80,22),(52,22),(52,100),(28,100),(28,22),(0,22)]]),
 'L':(68,[[(0,0),(24,0),(24,78),(68,78),(68,100),(C,100),(0,100-C)]]),
 'E':(70,[[(C,0),(70,0),(70,22),(24,22),(24,39.500),(63,39.500),(63,60.500),(24,60.500),(24,78),(70,78),(70,100),(C,100),(0,100-C),(0,C)]]),
 'N':(88,[[(0,100),(0,0),(25,0),(64,57),(64,0),(88,0),(88,100),(63,100),(24,43),(24,100)]]),
 'H':(86,[[(0,0),(24,0),(24,39),(62,39),(62,0),(86,0),(86,100),(62,100),(62,61),(24,61),(24,100),(0,100)]]),
 'C':(76,[[(C,0),(76,0),(76,22),(24,22),(24,78),(76,78),(76,100),(C,100),(0,100-C),(0,C)]]),
 'O':(84,[[(C,0),(84-C,0),(84,C),(84,100-C),(84-C,100),(C,100),(0,100-C),(0,C)],[(24,22),(24,78),(60,78),(60,22)]]),
 'D':(84,[[(0,0),(84-C*1.6,0),(84,C*1.6),(84,100-C*1.6),(84-C*1.6,100),(0,100)],[(24,22),(24,78),(54,78),(60,72),(60,28),(54,22)]]),
 '3':(80,[[(0,0),(80-C,0),(80,C),(80,41),(71.500,50),(80,59),(80,100-C),(80-C,100),(0,100),(9,78),(56,78),(56,61),(16,61),(16,39),(56,39),(56,22),(0,22)]]),
 '1':(46,[[(20,0),(46,0),(46,100),(21,100),(21,27),(0,27),(0,17)]]),
 '7':(82,[[(0,0),(82,0),(82,24),(47,100),(20,100),(56,22),(9,22)]]),
}
HAT=lambda c:[(c-25,-8),(c-8,-27),(c+8,-27),(c+25,-8),(c+9,-8),(c,-18),(c-9,-8)]
DOT=lambda c:[(c-9,109),(c+9,109),(c+9,121),(c-9,121)]

SLANT = .14

def word(s, height, left, foot, gap, narrow, space=34):
    """Nét của `s` và mép phải ở chân chữ."""
    k, x, path = height/100, left, ''
    def put(points):
        nonlocal path
        path += 'M'+'L'.join(f'{round(x+px*k*narrow+(100-py)*k*SLANT,2):g} {round(foot-(100-py)*k,2):g}' for px, py in points)+'z'
    for ch in s:
        if ch == ' ': x += space*k*narrow; continue
        base = {'Ậ':'A', 'Ệ':'E'}.get(ch, ch); wide, shapes = G[base]
        for shape in shapes: put(shape)
        if ch != base:
            centre = 47 if base == 'A' else 38
            put(HAT(centre)); put(DOT(centre))
        x += (wide+gap-(4 if base in 'AT' else 0))*k*narrow
    return path, x-gap*k*narrow

name, a = word('MẬT LỆNH', 25, 0, 29, 10.5, .88)
# Tên tiếng Anh dài đúng bằng tên tiếng Việt: chữ bè ra, phần còn lại chia đều cho khoảng cách.
_, short = word('COMMAND', 8.6, 0, 47, 0, 1.55)
english, _ = word('COMMAND', 8.6, 0, 47, (a-short)/6/(.086*1.55), 1.55)
number, c = word('317', 43, a+7, 47, 11, .92)
width = round(c+43*SLANT+.5, 1)

out = Path(__file__).parents[2]/'src/features/entertainment/awaken/Logo.tsx'
out.write_text(f'''import React, {{ useId }} from 'react';

// The name of the game, with the English one below; both share the number. The
// letters are its own and are drawn by art/awaken/logo.py. Do not edit the paths
// by hand.
const NAME = '{name}';
const ENGLISH = '{english}';
const NUMBER = '{number}';

export function Logo() {{
  const id = useId();
  return <svg className="aw-logo" viewBox="0 -4 {width:g} 52" fillRule="evenodd" role="img" aria-label="Mật Lệnh 317">
    <defs>
      <linearGradient id={{id+'w'}} x1="0" y1="2" x2="0" y2="30" gradientUnits="userSpaceOnUse"><stop stopColor="#fff"/><stop offset="1" stopColor="#cfdce3"/></linearGradient>
      <linearGradient id={{id+'g'}} x1="0" y1="4" x2="0" y2="47" gradientUnits="userSpaceOnUse"><stop stopColor="#ffdc85"/><stop offset="1" stopColor="#f29a1c"/></linearGradient>
    </defs>
    <path d={{NAME}} fill={{`url(#${{id}}w)`}}/><path d={{ENGLISH}} fill="#a9bcc6"/>
    <path d={{NUMBER}} fill={{`url(#${{id}}g)`}}/>
  </svg>;
}}
''')
print(width)

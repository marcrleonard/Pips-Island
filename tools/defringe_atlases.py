"""Clean the edges of the storybook sprite atlases.

Some sprites were cut out of a white background and kept a thin pale outline plus faint white specks around them,
which shows as a bright jagged rim on the painted ground. For each atlas this:
  1. removes pale, low-saturation pixels that sit within EDGE px of transparency (the leftover outline),
  2. drops near-invisible specks (alpha below FLOOR),
  3. recolours every remaining soft-edge pixel from the nearest solid pixel, so edges fade into the art's own colour.
Mist atlases are skipped (their faint edges are the point). Only atlases whose edges are measurably paler than their insides get step 1, so white art (bellies, petals, bark)
elsewhere is left alone. Files are rewritten losslessly.

Usage:  python3 tools/defringe_atlases.py [--check]
Needs:  pip install pillow numpy scipy
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ART = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'stories', 'pips-island', 'art')
SOLID, FLOOR, EDGE = 235, 28, 4

def stats(a):
    al = a[..., 3]; lum = a[..., :3].mean(axis=2)
    edge = (al > 10) & (al < 200); inner = al >= 250
    return lum[edge].mean() if edge.any() else 0, lum[inner].mean()

def clean(a):
    a = a.copy(); al = a[..., 3].astype(np.float32)
    e, i = stats(a)
    if e - i > 25:                                         # a pale rim: strip it
        rgb = a[..., :3].astype(np.float32); mx, mn = rgb.max(2), rgb.min(2)
        sat = (mx - mn) / np.maximum(mx, 1)
        near = nd.binary_dilation(al < 128, iterations=EDGE)
        pale = near & (rgb.mean(2) > 165) & (sat < 0.3)
        al[pale] = 0
    al[al < FLOOR] = 0
    solid = al >= SOLID
    if solid.any():
        _, (iy, ix) = nd.distance_transform_edt(~solid, return_indices=True)
        soft = ~solid
        a[..., :3][soft] = a[iy[soft], ix[soft], :3]
    a[..., 3] = al.round().astype(np.uint8)
    return a

if __name__ == '__main__':
    check = '--check' in sys.argv
    man = json.load(open(os.path.join(ART, 'manifest.json')))
    for name, entry in man['atlases'].items():
        if 'mist' in name: continue          # soft vapour: its faint edges are the art, leave them alone
        p = os.path.join(ART, entry['file'])
        a = np.array(Image.open(p).convert('RGBA'))
        b = clean(a)
        print(f'{name:18s} edge/inner brightness {stats(a)[0]:5.0f}/{stats(a)[1]:3.0f} -> {stats(b)[0]:5.0f}/{stats(b)[1]:3.0f}')
        if not check: Image.fromarray(b, 'RGBA').save(p, 'WEBP', lossless=True, quality=100, method=6)

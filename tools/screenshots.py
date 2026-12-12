#!/usr/bin/env python3
"""Regenerate the README gallery with headless Chrome and macOS sips."""
import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote

from build import ROOT, build

CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
OUT = ROOT / 'docs/screenshots'

# Day, scene, Pip's position and camera zoom. Extra setup changes the scene state.
SHOTS = {
    'island': (1, 'island', 1295, 922, 0.96, ''),
    'burrow': (1, 'cave', 774, 921, 1.12, 'S.hasLantern = true;'),
    'cove': (2, 'cove', 1080, 755, 0.73, 'S.tideT = 3;'),
    'isle': (3, 'isle', 1020, 600, 0.85, "S.boat = true; S.boatAt = 'isle';"),
    'high-path': (4, 'island', 960, 365, 1.08, ''),
    'highland': (4, 'highland', 856, 2360, 1.15, ''),
    'deep': (5, 'deep', 805, 675, 0.9, ''),
}

HOOK = r"""
const setup = new URLSearchParams(location.hash.slice(1));
if (setup.has('scene')) {
  const day = +setup.get('day');
  const start = [null, null, startDay2, startDay3, startDay4, startDay5][day];
  if (start) start(true);
  document.getElementById('title').hidden = true;
  document.querySelector('.hud').hidden = true;
  S.scene = setup.get('scene');
  S.player.x = +setup.get('x');
  S.player.y = +setup.get('y');
  S.npcs.forEach(n => n.near = true);
  new Function('S', setup.get('extra'))(S);
  prepareScene(S.scene);
  function frameShot(){
    const zoom = +setup.get('zoom');
    cam.baseZ = cam.z = zoom;
    cam.vw = innerWidth / zoom;
    cam.vh = innerHeight / zoom;
    cam.snap = true;
    update(0);
    // Keep the subject and the scene's effects fixed while the paintings decode.
    running = false;
    draw();
  }
  addEventListener('resize', frameShot);
  frameShot();
}
"""


def main():
    OUT.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory(prefix='pips-screenshots-') as directory:
        page = Path(directory) / 'shot.html'
        build(page)
        marker = 'resize(); init(); requestAnimationFrame(frame);'
        html = page.read_text(encoding='utf-8')
        assert html.count(marker) == 1
        page.write_text(html.replace(marker, marker + HOOK), encoding='utf-8')
        for name, (day, scene, x, y, zoom, extra) in SHOTS.items():
            png = page.with_name(name + '.png')
            fragment = f'day={day}&scene={scene}&x={x}&y={y}&zoom={zoom}&extra={quote(extra)}'
            subprocess.run([
                CHROME, '--headless=new', '--hide-scrollbars', '--mute-audio',
                '--window-size=1280,800', '--force-device-scale-factor=1',
                '--virtual-time-budget=6000', f'--screenshot={png}', page.as_uri() + '#' + fragment,
            ], check=True, capture_output=True)
            jpg = OUT / (name + '.jpg')
            subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '82',
                            str(png), '--out', str(jpg)], check=True, capture_output=True)
            print('wrote', jpg.relative_to(ROOT), flush=True)


if __name__ == '__main__':
    main()

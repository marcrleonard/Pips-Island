"""Build a standalone local edition with recorded dialogue included."""
import base64
import json
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
subprocess.run([sys.executable, str(root / 'tools/build.py')], check=True)
html = (root / 'dist/pips-island.html').read_text()
manifest = json.loads((root / 'audio/manifest.json').read_text())
voices = {name: 'data:audio/mpeg;base64,' + base64.b64encode((root / name).read_bytes()).decode()
          for name in manifest['files']}
html = html.replace('const AUDIO_MANIFEST = ', 'const OFFLINE_VOICES = ' + json.dumps(voices) + ';\nconst AUDIO_MANIFEST = ', 1)
assert html.count('fetch(url)') == 1
html = html.replace('fetch(url)', 'fetch(OFFLINE_VOICES[path] || url)')
(root / 'dist/Pips-Island-Sunlit.html').write_text(html)
print('Included', len(voices), 'recordings')

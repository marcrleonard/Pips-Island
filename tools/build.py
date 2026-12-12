#!/usr/bin/env python3
"""Build the game. Use --hosted to emit scene assets beside the HTML."""
import argparse
import base64
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STORY_DIR = ROOT / 'stories/pips-island'


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def data_url(path, mime):
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def build(out, hosted=False, include_voices=False):
    out.parent.mkdir(parents=True, exist_ok=True)
    asset_dir = out.parent / 'assets'
    art_dir = STORY_DIR / 'art'
    art = read_json(art_dir / 'manifest.json')
    for group in ('atlases', 'terrain'):
        for entry in art[group].values():
            source = art_dir / entry.pop('file')
            if hosted:
                asset_dir.mkdir(exist_ok=True)
                shutil.copyfile(source, asset_dir / source.name)
                entry['src'] = f'assets/{source.name}'
            else:
                entry['src'] = data_url(source, 'image/webp')

    conversations = read_json(STORY_DIR / 'script.json')['conversations']
    dialogue_scenes = read_json(STORY_DIR / 'dialogue-scenes.json')
    chunks = {scene: {} for scene in dialogue_scenes}
    index = {}
    for name, conversation in conversations.items():
        matches = [(len(prefix), scene) for scene, prefixes in dialogue_scenes.items()
                   for prefix in prefixes if name == prefix or name.startswith(prefix + '.')]
        scene = max(matches, default=(0, 'island'))[1]
        chunks[scene][name] = conversation
        index[name] = scene
    if hosted:
        for scene, chunk in chunks.items():
            (asset_dir / f'dialogue-{scene}.json').write_text(encode(chunk), encoding='utf-8')

    manifest = read_json(ROOT / 'audio/manifest.json')
    data = {
        'STORY_ART': art,
        'STORY': read_json(STORY_DIR / 'story.json'),
        'DIALOGUE_INDEX': index if hosted else {},
        'EMBEDDED_DIALOGUE': {} if hosted else conversations,
        'CAST': read_json(STORY_DIR / 'cast.json'),
        'AUDIO_MANIFEST': manifest,
        'OFFLINE_VOICES': {path: data_url(ROOT / path, 'audio/mpeg') for path in manifest['files']}
                          if include_voices else {},
    }
    files = [line for line in (ROOT / 'tools/order.txt').read_text().splitlines()
             if line.strip() and not line.startswith('#')]
    body = '\n'.join(f'const {name} = {encode(value)};' for name, value in data.items())
    body += '\n' + '\n'.join(f'// ===== {file} =====\n' + (ROOT / file).read_text(encoding='utf-8')
                             for file in files)
    shell = (ROOT / 'src/shell.html').read_text(encoding='utf-8')
    html = shell.replace('<!--SCRIPTS-->', '<script>\n(() => {\n' + body + '\n})();\n</script>')
    out.write_text(html, encoding='utf-8')
    print(f'built {out} ({out.stat().st_size // 1024} KB, {len(files)} source files)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', nargs='?', type=Path, default=ROOT / 'dist/pips-island.html')
    parser.add_argument('--hosted', action='store_true')
    args = parser.parse_args()
    build(args.output, hosted=args.hosted)

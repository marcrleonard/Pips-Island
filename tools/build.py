#!/usr/bin/env python3
"""Build the game. Use --hosted to emit scene assets beside the HTML."""
import argparse
import base64
import hashlib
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


PWA = ROOT / 'src/pwa'


def write_worker(out, resources):
    hashes = {url: hashlib.sha256(path.read_bytes()).hexdigest() for url, path in resources.items()}
    worker = (PWA / 'worker.js').read_text(encoding='utf-8')
    release = hashlib.sha256((encode(hashes) + worker).encode()).hexdigest()[:20]
    constants = f'const GAME_PAGE = {encode(out.name)}, RELEASE = "{release}", FILES = {encode(hashes)};\n'
    (out.parent / 'sw.js').write_text(constants + worker, encoding='utf-8')


def build(out, hosted=False, include_voices=False, app=False):
    """hosted: the website (scene files beside the page, plus the offline service worker).
    app: the Fire tablet app (scene files beside the page, no service worker)."""
    split = hosted or app
    out.parent.mkdir(parents=True, exist_ok=True)
    asset_dir = out.parent / 'assets'
    art_dir = STORY_DIR / 'art'
    art = read_json(art_dir / 'manifest.json')
    for group in ('atlases', 'terrain'):
        for entry in art[group].values():
            source = art_dir / entry.pop('file')
            if split:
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
    if split:
        for scene, chunk in chunks.items():
            (asset_dir / f'dialogue-{scene}.json').write_text(encode(chunk), encoding='utf-8')

    manifest = read_json(ROOT / 'audio/manifest.json')
    data = {
        'STORY_ART': art,
        'STORY': read_json(STORY_DIR / 'story.json'),
        'DIALOGUE_INDEX': index if split else {},
        'EMBEDDED_DIALOGUE': {} if split else conversations,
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
    world_map = art_dir / 'world-map.webp'
    if split:
        shutil.copyfile(world_map, asset_dir / world_map.name)
        shell = shell.replace('WORLD_MAP_URL', 'assets/' + world_map.name)
    if hosted:
        resources = {entry['src']: out.parent / entry['src']
                     for group in ('atlases', 'terrain') for entry in art[group].values()}
        resources['assets/' + world_map.name] = asset_dir / world_map.name
        for scene in chunks:
            url = f'assets/dialogue-{scene}.json'
            resources[url] = out.parent / url
        for path in manifest['files']:
            version = manifest.get('versions', {}).get(path)
            resources[path + ('?v=' + version if version else '')] = ROOT / path
        for icon in ('pip-192.png', 'pip-512.png'):
            resources[icon] = out.parent / icon
            shutil.copyfile(PWA / icon, resources[icon])
        name = 'manifest.webmanifest'
        resources[name] = out.parent / name
        web_manifest = (PWA / name).read_text().replace('GAME_PAGE', out.name)
        resources[name].write_text(web_manifest, encoding='utf-8')
        shell = shell.replace('<!--PWA-->', """<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./pip-192.png">
<link rel="apple-touch-icon" href="./pip-192.png">
<meta name="theme-color" content="#426c56">""")
        shell = shell.replace('<!--OFFLINE-->', '<button class="btn ghost" id="offline" hidden></button>')
        size = sum(path.stat().st_size for path in resources.values())
        body += '\n' + (PWA / 'register.js').read_text().replace('GAME_SIZE', str(round(size / 1_000_000)))
    else:
        shell = shell.replace('WORLD_MAP_URL', data_url(world_map, 'image/webp'))
    html = shell.replace('<!--SCRIPTS-->', '<script>\n(() => {\n' + body + '\n})();\n</script>')
    out.write_text(html, encoding='utf-8')
    if hosted:
        write_worker(out, {out.name: out, **resources})
    print(f'built {out} ({out.stat().st_size // 1024} KB, {len(files)} source files)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', nargs='?', type=Path, default=ROOT / 'dist/pips-island.html')
    parser.add_argument('--hosted', action='store_true')
    args = parser.parse_args()
    build(args.output, hosted=args.hosted)

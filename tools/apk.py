"""Build a signed, offline Fire tablet APK using the Android SDK and JDK 17."""
import os
import re
import secrets
import shutil
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED

from build import ROOT, build

ANDROID = ROOT / 'android'
OUT = ROOT / 'dist/Pips-Island.apk'
SIGNING = ROOT / '.fire-signing'
KEY = SIGNING / 'pip.p12'
PASSWORD = SIGNING / 'password'


def run(*args):
    subprocess.run(args, check=True)


def setup():
    if not os.environ.get('JAVA_HOME') and Path('/opt/homebrew/opt/openjdk@17').exists():
        os.environ['JAVA_HOME'] = '/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home'
    if os.environ.get('JAVA_HOME'):
        os.environ['PATH'] = os.environ['JAVA_HOME'] + '/bin:' + os.environ['PATH']
    SIGNING.mkdir(mode=0o700, exist_ok=True)
    if not PASSWORD.exists() and not KEY.exists():
        with PASSWORD.open('x') as f:
            f.write(secrets.token_hex(24))
    if not KEY.exists():
        run('keytool', '-genkeypair', '-keystore', KEY, '-storetype', 'PKCS12',
            '-storepass:file', PASSWORD, '-alias', 'pip', '-keyalg', 'RSA',
            '-keysize', '2048', '-validity', '10000', '-dname', "CN=Pip's Island")


def add_game(apk, work):
    # The page loads each scene's paintings, dialogue and voices as separate files, like the
    # website. One page with everything embedded (over 200 MB) runs a Fire tablet out of memory.
    site = work / 'site'
    page = site / 'index.html'
    build(page, app=True)
    html = re.sub(r'<link [^>]*https://fonts\.googleapis\.com[^>]*>', '', page.read_text())
    with ZipFile(apk, 'a', ZIP_DEFLATED) as z:
        z.write(work / 'classes.dex', 'classes.dex')
        z.writestr('assets/index.html', html.encode())
        z.write(ANDROID / 'migrate.html', 'assets/migrate.html')
        for f in sorted((site / 'assets').iterdir()):
            z.write(f, 'assets/assets/' + f.name, ZIP_DEFLATED if f.suffix == '.json' else ZIP_STORED)
        for f in sorted((ROOT / 'audio/voice').rglob('*.mp3')):
            z.write(f, 'assets/' + f.relative_to(ROOT).as_posix(), ZIP_STORED)


def main():
    sdk = Path(os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT')
               or Path.home() / 'Library/Android/sdk')
    versions = [p for p in (sdk / 'build-tools').glob('*') if re.fullmatch(r'\d+\.\d+\.\d+', p.name)]
    platforms = [p for p in (sdk / 'platforms').glob('android-*') if p.name[8:].isdigit()]
    if not versions or not platforms:
        raise SystemExit('Install Android SDK Build Tools and a platform, then set ANDROID_HOME.')
    tools = max(versions, key=lambda p: tuple(map(int, p.name.split('.'))))
    jar = max(platforms, key=lambda p: int(p.name[8:])) / 'android.jar'
    setup()
    OUT.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        icon = work / 'res/drawable/pip.png'
        icon.parent.mkdir(parents=True)
        shutil.copyfile(ROOT / 'src/pwa/pip-192.png', icon)
        res = work / 'res.zip'
        apk = work / 'unsigned.apk'
        aligned = work / 'aligned.apk'
        run(tools / 'aapt2', 'compile', '--dir', work / 'res', '-o', res)
        run(tools / 'aapt2', 'link', '-I', jar, '--manifest', ANDROID / 'AndroidManifest.xml',
            '-o', apk, res)
        run('javac', '-source', '8', '-target', '8', '-bootclasspath', jar,
            '-d', work, ANDROID / 'MainActivity.java')
        # Include the WebView client, migration bridge and anonymous callbacks.
        run(tools / 'd8', '--lib', jar, '--min-api', '22', '--output', work,
            *sorted(work.rglob('*.class')))
        add_game(apk, work)
        run(tools / 'zipalign', '-f', '4', apk, aligned)
        run(tools / 'apksigner', 'sign', '--ks', KEY, '--ks-pass', 'file:' + str(PASSWORD),
            '--out', OUT, aligned)
        run(tools / 'apksigner', 'verify', OUT)
    print(OUT)


if __name__ == '__main__':
    main()

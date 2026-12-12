"""Build a standalone local edition with recorded dialogue included."""
from build import ROOT, build

if __name__ == '__main__':
    build(ROOT / 'dist/Pips-Island-Sunlit.html', include_voices=True)

"""Puts the generic parts over the unpacked engine (film/): python wb3d/engine/setup.py"""
import shutil
from pathlib import Path
R = Path(__file__).resolve().parents[2]; F, E = R / "film", R / "wb3d/engine"
shutil.copy(E / "film_any.py", F / "3D-leg/blender/film_any.py"); shutil.copy(E / "look.sh", F / "look.sh"); (F / "3D-leg/films").mkdir(exist_ok=True)
s = (F / "code/src/captions3d/index.tsx").read_text(encoding="utf-8")
for a, b in (("import {LINES, Line} from './lines';", "import type {Line} from './lines';\nimport {LINES} from '@story/lines';"), ("import TAGS from './tags.json';", "import TAGS from '@story/tags.json';"), ("LINES['11_penicillin_3d']", "LINES")):
    assert s.count(a) == 1, a; s = s.replace(a, b)
(F / "code/src/captions3d/any.tsx").write_text(s, encoding="utf-8")

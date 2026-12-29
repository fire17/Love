"""Prepare the playback build in a private directory. Keep the measured bundle intact."""
from pathlib import Path
import shutil,tempfile,subprocess,sys
root=Path(__file__).resolve().parent
site=root/'preview-site'
with tempfile.TemporaryDirectory() as stage:
    tmp=Path(stage)
    for p in root.iterdir():
        if p.is_file() and p.suffix in ('.js','.py','.html','.htm','.wasm','.json'):shutil.copy2(p,tmp/p.name)
    shutil.copytree(root/'drive',tmp/'drive')
    shutil.copytree(root/'preview',tmp,dirs_exist_ok=True)
    html=tmp/'twin.html'
    html.write_text(html.read_text().replace('<nav><button id="freeze"', '<nav><a href="http://127.0.0.1:54297/" target="_blank" rel="noopener">Native Lens ↗</a><button id="freeze"').replace('Wasm + host','Preview · Wasm + host'))
    subprocess.run([sys.executable,'-B','prepare.py',str(site),'63912'],cwd=tmp,check=True)

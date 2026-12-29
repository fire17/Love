"""Verify the installed Agent Wayz asset set used for the parity run."""
from pathlib import Path
import hashlib,os,json,sys
target=Path(__file__).resolve().parent/'host-inputs.json'
def snapshot():
    root=Path(os.getenv('WAYZ_DIR',Path.home()/'Creations/agentwayz'))/'agentwayz/page'
    if not root.is_dir():sys.exit('Set WAYZ_DIR to the Agent Wayz checkout.')
    return {p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(root.glob('*.js'))}
if __name__=='__main__':
    pins=json.loads(target.read_text())['inputs']
    actual=snapshot()
    changed=sorted(k for k in set(actual)|set(pins) if pins.get(k)!=actual.get(k))
    if changed:
        print('The following host inputs differ from the measured checkout. Rerun parity checks for this build.')
        print('\n'.join(changed))
        sys.exit(1)
    print(len(pins),'host JavaScript input hashes match')

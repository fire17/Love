"""Pair fresh server processes using the same one-drive journal, static site, and requests."""
import json,subprocess,os,hashlib,statistics,sys,http.client,time,tempfile,socket,re,platform,select
from pathlib import Path
HERE=Path(__file__).absolute().parent
WAY=Path(os.environ.get('WAYZ_DIR',Path.home()/'Creations'/'agentwayz')).absolute()
PAGE=WAY/'agentwayz'/'page'
NATIVE=Path(os.environ.get('HOST',HERE/'wayz-host')).absolute()
BOOT=sys.executable
MID=sys.argv[1]
assert re.fullmatch(r'own-[a-f0-9]{20}',MID)
SOURCE=Path(os.environ.get('AGENTWAYZ_HOME',Path.home()/'.agentwayz'))/'following'/MID
assert json.loads((SOURCE/'follow.json').read_bytes())['mid']==MID
def freeport():
    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        return s.getsockname()[1]
def timed(start):
    return (time.perf_counter_ns()-start)/1000000
def one(which,trial,home,records):
    p=freeport()
    env=dict(os.environ,AGENTWAYZ_HOME=str(home),PYTHONDONTWRITEBYTECODE='1',WAYZ_PAGE=str(PAGE))
    command=([str(NATIVE),str(PAGE),str(home),MID,str(p),str(freeport())] if which=='native' else
             [BOOT,'-B',str(HERE/'baseline.py'),str(WAY),str(p)])
    start=time.perf_counter_ns()
    proc=subprocess.Popen(command,env=env,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=sys.stderr)
    def req(name):
        conn=http.client.HTTPConnection('127.0.0.1',p,timeout=20)
        conn.request('GET',name)
        response=conn.getresponse()
        assert response.status==200,(name.split('?')[0],response.status)
        return conn,response
    def get(path):
        conn,res=req(path)
        body=res.read()
        conn.close()
        return body
    try:
        if not select.select([proc.stdout],[],[],25)[0] or not proc.stdout.readline():
            raise RuntimeError('Server startup failed')
        started=timed(start)
        shell=get('/')
        m=re.search(rb'window.LIVE="([a-f0-9]+)"',shell)
        assert m and len(m[1])==48
        key=m[1].decode()
        assert shell==((PAGE/'index.html').read_bytes().replace(b'<!--live-->',b'<script>window.LIVE="'+m[1]+b'"</script>'))
        expected=['/app.html','/page.css','/world.js','/story.js','/app.js','/live.js','/fonts/Rubik.ttf']
        responses={name:(PAGE/name[1:]).read_bytes().replace(b'<!--live-->',b'<script>window.LIVE="'+m[1]+b'"</script>') for name in expected}
        a=time.perf_counter_ns()
        for i in range(3):
            for name in expected: assert get(name)==responses[name]
        static=timed(a)
        streams=[]
        hashes=[]
        for i in range(3):
            t=time.perf_counter_ns()
            conn,res=req('/events?key='+key+'&map='+MID+'&page=bench')
            received=[]
            while True:
                line=res.readline()
                assert line
                if not line.startswith(b'data: '):continue
                item=json.loads(line[6:])
                if 'map' in item:
                    assert item['map']==MID
                    received.extend(item['events'])
                if item.get('ready'):break
            streams.append(timed(t))
            assert received==records,('journal mismatch',len(received),len(records))
            res.close()
            conn.close()
        run=timed(start)
    finally:
        proc.terminate()
        _,status,ru=os.wait4(proc.pid,0)
        proc.returncode=os.waitstatus_to_exitcode(status)
        proc.stdout.close()
    return dict(viewer=which,trial=trial,startupMs=started,assetsMs=static,streamsMs=streams,meanStreamMs=statistics.mean(streams),endMs=run,
        cpuMs=1000*(ru.ru_utime+ru.ru_stime),peakMiB=ru.ru_maxrss/(1048576 if sys.platform=='darwin' else 1024))
def run():
    raw=(SOURCE/'maps'/(MID+'.jsonl')).read_bytes()
    raw=raw[:raw.rfind(b'\n')+1]
    records=[json.loads(line) for line in raw.split(b'\n') if line]
    rows=[]
    with tempfile.TemporaryDirectory(prefix='paired-',dir=HERE/'tmp') as tmp:
        home=Path(tmp)/MID
        (home/'maps').mkdir(parents=True)
        (home/'follow.json').write_text(json.dumps(dict(mid=MID,name='test',runtime='manual',paused=False)))
        (home/'maps'/(MID+'.jsonl')).write_bytes(raw)
        rounds=int(os.getenv('ROUNDS','4'))
        for trial in range(rounds):
            for mode in (('native','python') if trial%2 else ('python','native')):
                sample=one(mode,trial,home,records)
                print(mode,trial,round(sample['cpuMs'],2),round(sample['peakMiB'],2),round(sample['endMs'],2),flush=True)
                rows.append(sample)
    summary={}
    for metric in ('startupMs','assetsMs','meanStreamMs','endMs','cpuMs','peakMiB'):
        x,y=([row[metric] for row in rows if row['viewer']==mode] for mode in ('python','native'))
        a,b=statistics.median(x),statistics.median(y)
        summary[metric]=dict(python=a,native=b,changePct=(b/a-1)*100,wins=sum(r<l for l,r in zip(x,y)))
    result=dict(platform=platform.system(),arch=platform.machine(),python=platform.python_version(),events=len(records),journalBytes=len(raw),rounds=rounds,
                order='AB BA',description='Isolated installed Python Wayz Handler vs native Love host. Identical original static files and strict journal object equality. Process lifetime includes interpreter startup, 22 static GETs and 3 SSE snapshots. No follower, writer or microphone.',rows=rows,summary=summary)
    Path(os.getenv('REPORT','hostbench.json')).write_text(json.dumps(result,indent=2))
    print(json.dumps(summary,indent=2))
if __name__=='__main__':run()

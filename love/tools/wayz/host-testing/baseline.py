"""Isolated original Agent Wayz RequestHandler. No trackers, voice capture or writers."""
import os,secrets,sys,threading,types
from http.server import ThreadingHTTPServer
from pathlib import Path
sys.path.insert(0,sys.argv[1])
from agentwayz import server,board
assert board.HOME.resolve().is_relative_to(Path(__file__).absolute().parent/'tmp')
# Bind the real handler to an inert application state instead of starting
# the App constructor, which would also launch capture and writer threads.
voice=types.SimpleNamespace(news=threading.Condition(),seq=0,since=lambda n:(0,[]),state={'mode':'off'})
server.APP=types.SimpleNamespace(key=secrets.token_hex(24),following=True,tracking='Manual',project_url='',planning={},voice=voice,
    look_at=lambda *a:None,pages=[],making={},sessions={},shown={},now=lambda:{},lying={},pace={})
with ThreadingHTTPServer(('127.0.0.1',int(sys.argv[2])),server.Handler) as host:
    print('ready',flush=True)
    host.serve_forever()

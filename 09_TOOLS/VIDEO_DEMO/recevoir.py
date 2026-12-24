import http.server,os,re,sys
D=sys.argv[1]
class H(http.server.BaseHTTPRequestHandler):
    def cors(s): s.send_header('Access-Control-Allow-Origin','http://127.0.0.1:8765'); s.send_header('Access-Control-Allow-Headers','*')
    def do_OPTIONS(s): s.send_response(204); s.cors(); s.end_headers()
    def do_POST(s):
        n=s.path.strip('/')
        ok=re.fullmatch(r'[a-z0-9_]+(/[a-z0-9_]+)?\.(jpg|png)',n)
        b=s.rfile.read(int(s.headers['Content-Length']))
        if ok:
            p=os.path.join(D,n); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(b)
        s.send_response(200 if ok else 400); s.cors(); s.end_headers()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8771),H).serve_forever()

"""Start the two web views and the notebook together. Only Python 3 required."""
import http.server
import os
from pathlib import Path
import sys
import threading
import webbrowser

def main():
    os.chdir(Path(__file__).resolve().parent)
    port = int(os.environ.get('PORT','8123'))
    class Local(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*args):
            pass
        def end_headers(self):
            self.send_header('Cache-Control','no-cache')
            super().end_headers()
    with http.server.ThreadingHTTPServer(('127.0.0.1',port),Local) as server:
        url=f'http://127.0.0.1:{server.server_port}/'
        print('Rezone DC is running at',url,flush=True)
        print('Keep this window open. Press Control-C to stop.',flush=True)
        if '--no-browser' not in sys.argv:
            threading.Timer(.35,webbrowser.open,args=[url]).start()
        try: server.serve_forever()
        except KeyboardInterrupt: pass

if __name__=='__main__':main()

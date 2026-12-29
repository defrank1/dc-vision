"""Starts the Round 9A review on this computer only. Needs Python 3, nothing else."""
import http.server, os, pathlib, sys, threading, webbrowser
os.chdir(pathlib.Path(__file__).resolve().parent)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
for port in range(8190, 8200):
    try: s = http.server.ThreadingHTTPServer(('127.0.0.1', port), H); break
    except OSError: continue
else: sys.exit('Ports 8190 to 8199 are all in use.')
url = f'http://127.0.0.1:{port}/review.html'
print('The review is open at', url); print('Leave this window open. Press Control-C to stop.')
if '--no-browser' not in sys.argv: threading.Timer(.4, webbrowser.open, args=[url]).start()
try: s.serve_forever()
except KeyboardInterrupt: pass

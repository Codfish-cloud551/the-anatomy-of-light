from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import argparse

D = Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        path_only = self.path.split('?', 1)[0]
        is_versioned_data = '/data/' in path_only and 'v=' in self.path and path_only.endswith('.js')
        self.send_header('Cache-Control', 'public, max-age=31536000, immutable' if is_versioned_data else 'no-cache')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()
    def log_message(self, *args):
        pass

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--port', type=int, default=4246)
    args = p.parse_args()
    server = ThreadingHTTPServer(('127.0.0.1', args.port), partial(Handler, directory=str(D)))
    print(f'REVIEW: http://127.0.0.1:{args.port}/REVIEW.html', flush=True)
    print(f'INDEPENDENT SHOW: http://127.0.0.1:{args.port}/index.html', flush=True)
    print(f'MUSEUM: http://127.0.0.1:{args.port}/museum/VISITOR.html', flush=True)
    server.serve_forever()

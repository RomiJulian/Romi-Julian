#!/usr/bin/env python3
"""Server lokal anti-cache untuk template praktikum.

Jalankan dari akar repo:
    python3 dev_server.py          # port bawaan 8090
    python3 dev_server.py 8080     # port lain

Lalu buka http://127.0.0.1:8090
"""
import http.server, os, socketserver, sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frontend")


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *a):
        pass

    def send_head(self):
        """Layani HTTP Range seperti GitHub Pages.

        Peta membaca satu sel kisi_titik.bin lewat Range untuk lokasi GPS.
        Tanpa ini server bawaan Python selalu mengirim berkas utuh dan peta
        mundur ke kota terdekat.
        """
        rng = self.headers.get("Range", "")
        path = self.translate_path(self.path)
        if not rng.startswith("bytes=") or not os.path.isfile(path):
            return super().send_head()
        awal, _, akhir = rng[6:].partition("-")
        ukuran = os.path.getsize(path)
        awal = int(awal or 0)
        akhir = min(int(akhir) if akhir else ukuran - 1, ukuran - 1)
        if awal > akhir:
            self.send_error(416)
            return None
        f = open(path, "rb")
        f.seek(awal)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {awal}-{akhir}/{ukuran}")
        self.send_header("Content-Length", str(akhir - awal + 1))
        self.send_header("Accept-Ranges", "bytes")
        self.end_headers()
        import io
        isi = f.read(akhir - awal + 1)
        f.close()
        return io.BytesIO(isi)


if __name__ == "__main__":
    print(f"Buka http://127.0.0.1:{PORT}")
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), H) as s:
        s.serve_forever()

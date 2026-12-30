"""Local tools for josephflack.com."""
import argparse
import os
import subprocess
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.refs = set()
        self.cards = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            key = attrs["id"]
            if key in self.ids:
                raise SystemExit(f"Duplicate id: {key}")
            self.ids.add(key)
        if tag == "article" and "card" in attrs.get("class", "").split():
            self.cards += 1
        if tag == "img" and ("alt" not in attrs or not attrs.get("src")):
            raise SystemExit("Image needs src and alt attributes")
        for key in ("src", "href"):
            if attrs.get(key):
                self.refs.add(attrs[key])


def test():
    page = Page()
    page.feed(Path("index.html").read_text(encoding="utf-8"))
    if "grid" not in page.ids or not {"styles.css", "script.js"} <= page.refs:
        raise SystemExit("Missing project grid, stylesheet or script reference")

    # Capture the generated cards without installing a browser or DOM package.
    cards = subprocess.check_output(["node", "-e", """
        const grid = {};
        global.document = {getElementById: id => id === 'grid' ? grid : null};
        require('./script.js');
        process.stdout.write(grid.innerHTML);
    """], text=True)
    page.feed(cards)
    page.close()
    if page.cards != 6:
        raise SystemExit(f"Expected six project cards, got {page.cards}")
    for ref in sorted(page.refs):
        url = urlsplit(ref)
        if url.scheme or url.netloc:
            continue
        path = Path(unquote(url.path).lstrip("/") or "index.html")
        if not path.is_file() or not path.stat().st_size:
            raise SystemExit(f"Missing or empty file: {ref}")
        if path == Path("index.html") and url.fragment and unquote(url.fragment) not in page.ids:
            raise SystemExit(f"Broken anchor: {ref}")
    print("Passed checks for six cards, local references, IDs and image attributes.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["test", "deploy-local", "deploy"])
    args = parser.parse_args()
    os.chdir(Path(__file__).resolve().parent)
    test()
    if args.command == "deploy":
        raise SystemExit("Deployment stopped. No web deployment target configured.")
    if args.command == "deploy-local":
        with ThreadingHTTPServer(("127.0.0.1", 8000), SimpleHTTPRequestHandler) as server:
            print("Preview at http://127.0.0.1:8000/ (Ctrl-C to stop)", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == "__main__":
    main()

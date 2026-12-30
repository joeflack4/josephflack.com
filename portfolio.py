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
        self.slug = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            key = attrs["id"]
            if key in self.ids:
                raise SystemExit(f"Duplicate id: {key}")
            self.ids.add(key)
            if key == "grid":
                self.slug = attrs.get("data-page", "")
        if tag == "article":
            self.cards += 1
        if tag == "img" and ("alt" not in attrs or not attrs.get("src")):
            raise SystemExit("Image needs src and alt attributes")
        for key in ("src", "href"):
            if attrs.get(key):
                self.refs.add(attrs[key])


def check_page(file, home_ids):
    page = Page()
    page.feed(file.read_text(encoding="utf-8"))
    if "grid" not in page.ids or not {"styles.css", "script.js"} <= page.refs:
        raise SystemExit("Missing project grid, stylesheet or script reference")

    # Capture the generated cards without installing a browser or DOM package.
    cards = subprocess.check_output(["node", "-e", """
        const grid = {dataset: {page: process.argv[1]}};
        global.document = {getElementById: id => id === 'grid' ? grid : null};
        require('./script.js');
        process.stdout.write(grid.innerHTML);
    """, page.slug], text=True)
    page.feed(cards)
    page.close()
    expected = 6 if file.stem in ("index", "projects") else 1
    if page.cards != expected or page.slug != ("" if file.stem == "index" else file.stem):
        raise SystemExit(f"{file}: wrong project count or page identifier")
    if file.stem == "index":
        home_ids.update(page.ids)
    for ref in sorted(page.refs):
        url = urlsplit(ref)
        if url.scheme or url.netloc:
            continue
        path = Path(unquote(url.path).lstrip("/") or "index.html")
        if not path.is_file() or not path.stat().st_size:
            raise SystemExit(f"Missing or empty file: {ref}")
        if path == Path("index.html") and url.fragment and unquote(url.fragment) not in home_ids:
            raise SystemExit(f"Broken anchor: {ref}")
    return {ref for ref in page.refs if ref.endswith(".html") and ref != "index.html"}


def test():
    home_ids = set()
    links = check_page(Path("index.html"), home_ids)
    if "projects.html" not in links or len(links) != 7:
        raise SystemExit("Expected six project links and the project directory")
    links.remove("projects.html")
    if check_page(Path("projects.html"), home_ids) != links:
        raise SystemExit("Project directory links differ from the homepage")
    for link in sorted(links):
        check_page(Path(link), home_ids)
    print("Passed checks for the homepage, project directory and six detail pages.", flush=True)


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

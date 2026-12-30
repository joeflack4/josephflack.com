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
        for key in ("src", "srcset", "href"):
            if attrs.get(key):
                self.refs.add(attrs[key])


def check_page(file, home_ids):
    page = Page()
    page.feed(file.read_text(encoding="utf-8"))
    content = "setups" if file.stem == "setups" else "grid"
    if not {content, "site-header", "site-footer"} <= page.ids or not {"styles.css", "script.js"} <= page.refs:
        raise SystemExit("Missing page content, shared header or footer, stylesheet or script reference")

    # Capture the generated markup without installing a browser or DOM package.
    rendered = subprocess.check_output(["node", "-e", """
        const nodes = {
            'site-header': {},
            'site-footer': {},
        };
        const [slug, ids] = process.argv.slice(1);
        if (ids.includes('grid')) nodes.grid = {dataset: {page: slug}};
        if (ids.includes('setups')) nodes.setups = {};
        global.document = {getElementById: id => nodes[id] ?? null};
        require('./script.js');
        process.stdout.write(Object.values(nodes).map(node => node.innerHTML).join(''));
    """, page.slug, " ".join(sorted(page.ids & {"grid", "setups"}))], text=True)
    page.feed(rendered)
    page.close()
    expected = {"index": 6, "projects": 9, "setups": 0}.get(file.stem, 1)
    if page.cards != expected or page.slug != ("" if file.stem in ("index", "setups") else file.stem):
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
    home_links = check_page(Path("index.html"), home_ids) - {"setups.html"}
    if not {"projects.html", "genonaut.html"} <= home_links or "seekr.html" in home_links:
        raise SystemExit("Expected Genonaut and the project directory on the homepage")
    catalog_links = check_page(Path("projects.html"), home_ids) - {"projects.html"}
    catalog_only = {"content-desk.html", "seekr.html", "xformtest.html"}
    if catalog_links != (home_links - {"projects.html"}) | catalog_only or home_links & catalog_only:
        raise SystemExit("Expected six homepage projects and three more in the directory")
    check_page(Path("setups.html"), home_ids)
    for link in sorted(catalog_links):
        check_page(Path(link), home_ids)
    print("Passed checks for the homepage, project directory, setups page and nine detail pages.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["test", "deploy-local", "deploy"])
    args = parser.parse_args()
    os.chdir(Path(__file__).resolve().parent)
    test()
    if args.command == "deploy":
        subprocess.run(["gh", "workflow", "run", "deploy.yml", "--ref", "main"], check=True)
    if args.command == "deploy-local":
        with ThreadingHTTPServer(("127.0.0.1", 8000), SimpleHTTPRequestHandler) as server:
            print("Preview at http://127.0.0.1:8000/ (Ctrl-C to stop)", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == "__main__":
    main()

"""Build the magic versions of the site: 1/, 2/ and 3/.

Each one is a complete set of pages made from the pages in the root, so text, projects and navigation are only edited
there. Run `python3 magic.py` after changing a page in the root, and commit the result. `make test` fails if it's stale.
"""
import re
from pathlib import Path

VERSIONS = ("1", "2", "3")
HOME, INFRA = "index.html", "setups.html"


def css(name):
    return f'<link rel="stylesheet" href="assets/scroll/{name}.css">'


def module(name):
    return f'<script type="module" src="assets/scroll/{name}.js"></script>'


def swap(page, old, new):
    if page.count(old) != 1:
        raise SystemExit(f"magic.py: expected this once in the page, found {page.count(old)}: {old[:80]}")
    return page.replace(old, new)


def add(page, before="", after="", foot=""):
    """Put tags around the shared stylesheet, and after the shared script."""
    style, script = '<link rel="stylesheet" href="styles.css">', '<script src="script.js"></script>'
    page = swap(page, style, "\n".join(filter(None, (before, style, after))))
    return swap(page, script, "\n".join(filter(None, (script, foot))))


def one_take(name, page):
    if name == INFRA:
        return page
    # Browsers read this rule before linked styles have loaded, so it can't be in the stylesheet.
    before = "<style>@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>"
    if name != HOME:
        return add(page, before, css("scroll"), module("pages"))
    preload = "".join(f'<link rel="modulepreload" href="assets/scroll/{file}.js">' for file in ("lens", "space"))
    return add(swap(page, "<body>", '<body class="home">'), before, f'{css("scroll")}\n{preload}', module("home"))


def editorial(name, page):
    # Decided before the first paint, so that nothing jumps.
    before = (
        "<script>document.documentElement.classList.toggle('motion', matchMedia('(prefers-reduced-motion: no-preference) and "
        "(min-height: 500px)').matches && CSS.supports('overflow: clip'))</script>"
    )
    page = add(page, before, f'{css("editorial")}\n<script src="assets/scroll/motion.js" defer></script>')
    # Words and lines that move on their own need elements of their own.
    for old, new in EDITORIAL_HOME if name == HOME else ():
        page = swap(page, old, new)
    return page


EDITORIAL_HOME = (
    ('data-layout="sticker"', 'data-layout="editorial"'),
    ('<div class="intro"><h1>Building software <span>with purpose.</span></h1>',
     '<div class="hero-stage"><h1><span class="line">Building </span><span class="line">software </span>'
     '<span class="line">with purpose<span class="dot">.<i></i></span></span></h1>'
     '<img class="sticker" fetchpriority="high" src="assets/joe-sticker.png" alt="Cartoon sticker of Joe giving a thumbs up">'
     '<div class="hero-foot">'),
    ('</div></div><img class="sticker" src="assets/joe-sticker.png" alt="Cartoon sticker of Joe giving a thumbs up"></section>',
     '</div></div></div></section>'),
    ("<h2>Featured Projects</h2>", "<h2><span>Featured </span><span>Projects</span></h2>"),
    ('See all projects →</a></section>',
     f'See all projects →</a><div class="bars" aria-hidden="true">{"<i></i>" * 6}</div></section>'),
    ('<figure class="about-photo"><img src="assets/joe-wave.png" alt="Joe smiling and waving"></figure><div>'
     '<!-- <p class="eyebrow">THE PERSON BEHIND THE CODE</p> --><h2>Hi, I\'m Joe.</h2>',
     '<div class="about-pin"><div class="about-stage"><h2><span>Hi, </span><span>I\'m Joe.</span></h2>'
     '<figure class="about-photo"><img loading="lazy" src="assets/joe-wave.png" alt="Joe smiling and waving"></figure>'
     '</div></div><div class="about-text">'),
    ("Full project portfolio</a>",
     '<span>Full </span><span>project </span><span>portfolio</span><svg viewBox="0 0 24 24" aria-hidden="true" '
     'focusable="false"><path d="M3 21L20 4M6 4h14v14"/></svg></a>'),
)


def signal(name, page):
    return page if name == INFRA else add(page, after=css("signal"), foot=module("signal"))


STYLES = {"1": one_take, "2": editorial, "3": signal}


def build(version, name):
    page = STYLES[version](name, Path(name).read_text(encoding="utf-8"))
    page = swap(page, '<html lang="en">', f'<html lang="en" data-magic="{version}">')
    # One folder down, shared files are one folder up. Links between pages stay inside the version.
    page = re.sub(r'((?:href|src)=")(assets/|styles\.css|script\.js)', r"\1../\2", page)
    # Search engines should list the original page.
    path = "" if name == HOME else name
    return swap(page, "</title>", f'</title>\n<link rel="canonical" href="https://josephflack.com/{path}">')


def pages():
    names = sorted(path.name for path in Path().glob("*.html"))
    return {Path(version, name): build(version, name) for version in VERSIONS for name in names}


def check():
    wanted = pages()
    stale = [path for path, page in wanted.items() if not path.is_file() or path.read_text(encoding="utf-8") != page]
    extra = [path for version in VERSIONS for path in Path(version).glob("*") if path not in wanted]
    if stale or extra:
        raise SystemExit(f"Run python3 magic.py: {', '.join(map(str, stale + extra))} out of date")


if __name__ == "__main__":
    for path, page in pages().items():
        path.parent.mkdir(exist_ok=True)
        path.write_text(page, encoding="utf-8")
    print("Built the magic versions.")

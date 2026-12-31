"""Publish a checked static release over certificate-verified FTPS."""

import io
import json
import os
import re
import ssl
import subprocess
import time
from ftplib import FTP_TLS, error_perm
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen

import magic


SITE_URL = "https://josephflack.com"
RELEASES = "portfolio-releases"
IMAGE_EXTENSIONS = {".gif", ".jpg", ".jpeg", ".png", ".svg", ".webp"}
ASSET_EXTENSIONS = IMAGE_EXTENSIONS | {".css", ".js", ".woff2"}


def public_files():
    files = [*Path().glob("*.html"), Path("styles.css"), Path("script.js")]
    files.extend(path for version in magic.VERSIONS for path in Path(version).glob("*.html"))
    files.extend(path for path in Path("assets").rglob("*") if path.suffix in ASSET_EXTENSIONS)
    for path in files:
        if not path.is_file() or path.is_symlink() or not re.fullmatch(r"[\w./-]+", path.as_posix(), re.ASCII):
            raise ValueError(f"Invalid public file: {path}")
    return sorted(files)


def routing_config(release, files):
    routes = "|".join(re.escape(path.as_posix()) for path in files)
    return (
        "ErrorDocument 404 default\n"
        '<IfModule mod_headers.c>\nHeader always set Cache-Control "no-cache"\n</IfModule>\n'
        "RewriteEngine On\n"
        r"RewriteRule ^\.well-known/(?:acme-challenge|pki-validation)/[A-Za-z0-9_.-]+$ - [END]" "\n"
        "RewriteRule ^(?:albums|biography|concerts|gallery|sample-page)/?$ / [R=301,L]\n"
        f"RewriteRule ^$ {release}/index.html [END]\n"
        f"RewriteRule ^({'|'.join(magic.VERSIONS)})$ /$1/ [R=302,L]\n"
        f"RewriteRule ^({'|'.join(magic.VERSIONS)})/$ {release}/$1/index.html [END]\n"
        f"RewriteRule ^({routes})$ {release}/$1 [END]\n"
        "RewriteRule ^ - [R=404,L]\n"
    ).encode()


def ensure_directory(ftp, directory):
    try:
        ftp.mkd(directory)
    except error_perm:
        current = ftp.pwd()
        ftp.cwd(directory)
        ftp.cwd(current)


def read_routing_config(ftp):
    if not any(Path(entry).name == ".htaccess" for entry in ftp.nlst("-a")):
        return None
    data = io.BytesIO()
    ftp.retrbinary("RETR .htaccess", data.write)
    return data.getvalue()


def install_routing_config(ftp, temporary_path, config):
    ftp.storbinary(f"STOR {temporary_path}", io.BytesIO(config))
    ftp.rename(temporary_path, ".htaccess")


def verify_release(files, release_id):
    routes = {path.as_posix(): path for path in files}
    routes[""] = Path("index.html")
    routes.update({f"{version}/": Path(version, "index.html") for version in magic.VERSIONS})
    for route, local in routes.items():
        with urlopen(f"{SITE_URL}/{route}?release={release_id}", timeout=8) as response:
            content = response.read()
            if local.suffix in IMAGE_EXTENSIONS:
                # Hostinger's CDN can resize and re-encode the published originals.
                if not content or response.headers.get_content_maintype() != "image":
                    raise ValueError(f"Live image response is invalid at /{route}")
            elif content != local.read_bytes():
                raise ValueError(f"Live content differs at /{route}")
    try:
        with urlopen(f"{SITE_URL}/wp-login.php?release={release_id}", timeout=8):
            raise ValueError("WordPress login is still served at the public URL")
    except HTTPError as error:
        if error.code != 404:
            raise


def publish(ftp, files, release_id):
    release = f"{RELEASES}/{release_id}"
    previous_config = read_routing_config(ftp)
    ensure_directory(ftp, RELEASES)
    ensure_directory(ftp, release)
    for directory in sorted({path.parent for path in files} - {Path(".")}):
        for parent in [*reversed(directory.parents), directory]:
            if parent != Path("."):
                ensure_directory(ftp, f"{release}/{parent.as_posix()}")
    for path in files:
        remote_path = f"{release}/{path.as_posix()}"
        with path.open("rb") as source:
            ftp.storbinary(f"STOR {remote_path}", source)
        with io.BytesIO() as uploaded:
            ftp.retrbinary(f"RETR {remote_path}", uploaded.write)
            if uploaded.getvalue() != path.read_bytes():
                raise ValueError(f"Staged file differs from the repository at {path}")
    print(f"Verified {len(files)} staged files over FTPS.", flush=True)

    main = subprocess.check_output(["git", "ls-remote", "origin", "refs/heads/main"], text=True)
    main_sha, _, _ = main.partition("\t")
    if main_sha != os.environ["GITHUB_SHA"]:
        print("Skipped activation because main moved to a newer commit.")
        return

    temporary_path = f"{release}/.htaccess-next"
    install_routing_config(ftp, temporary_path, routing_config(release, files))
    try:
        for attempt in range(4):
            try:
                verify_release(files, release_id)
                print(f"Verified {len(files)} published files and the homepage at {SITE_URL}.")
                return
            except (OSError, ValueError):
                if attempt == 3:
                    raise
                time.sleep(5)
    except Exception:
        if previous_config is None:
            ftp.delete(".htaccess")
        else:
            install_routing_config(ftp, temporary_path, previous_config)
        raise


def main():
    if not os.environ.get("HOSTINGER_FTPS"):
        raise SystemExit("Configure the HOSTINGER_FTPS Actions secret before deploying.")
    config = json.loads(os.environ["HOSTINGER_FTPS"])
    release_id = f"{os.environ['GITHUB_RUN_ID']}-{os.environ['GITHUB_RUN_ATTEMPT']}"
    if not re.fullmatch(r"[0-9]+-[0-9]+", release_id):
        raise SystemExit("Invalid GitHub Actions release ID.")
    files = public_files()
    with FTP_TLS(context=ssl.create_default_context(), timeout=25) as ftp:
        host = config["host"]
        try:
            ftp.connect(config.get("address", host), 21)
        except (TimeoutError, ConnectionError):
            ftp.close()
            print("Retrying FTPS using Hostinger's server hostname.", flush=True)
            ftp.connect(host, 21)
        # hPanel can list a different endpoint from the server's certificate hostname.
        ftp.host = host
        ftp.login(config["username"], config["password"])
        ftp.prot_p()
        publish(ftp, files, release_id)


if __name__ == "__main__":
    main()

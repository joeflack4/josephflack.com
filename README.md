# josephflack.com

Joe Flack’s software portfolio. The homepage features six projects, and the [project directory](projects.html) links to all nine project pages.

[![Portfolio demo showing project navigation](docs/media/pr/deploy/hostinger-static/portfolio-tour.gif)](docs/media/pr/deploy/hostinger-static/portfolio-tour.mp4)

## Local commands

Run from the repository root with Python 3.9+ and Node.js. Make is optional.
The site uses plain HTML, CSS and JavaScript with no package install or build step.

| Make | Direct CLI | Behavior |
| --- | --- | --- |
| `make test` | `python3 portfolio.py test` | Run the static site checks. |
| `make deploy-local` | `python3 portfolio.py deploy-local` | Run checks, then serve at http://127.0.0.1:8000/. Stop with Ctrl-C. |
| `make deploy` | `python3 portfolio.py deploy` | Run local checks, then request a deployment of GitHub's `main` branch. Requires an authenticated GitHub CLI. |

Checks run `script.js` in Node with stand-ins for the project grid and the shared header and footer. They verify the homepage, the project directory and all nine detail pages, in the original site and each magic version, local links and assets, page anchors, unique IDs, and image source and alt attributes. Check external destinations and responsive layouts in a browser.

## Editing the site

- Edit the project order, copy, images and destinations in `script.js`. The project directory follows that order, and `homepageProjects` in `script.js` sets the homepage cards and their order. The directory currently ends with Content Desk, Seekr, then XFormTest. A project’s slug matches both its HTML filename stem and its grid’s `data-page`.
- The homepage diagrams in `assets/diagrams/` are drawn by `docs/diagrams/build.py`. Edit that script, run `python3 docs/diagrams/build.py` and commit the SVGs. Each diagram has a wide version and a compact one for windows up to 900px.
- The Personal infrastructure section is rendered by `script.js` on the homepage and on `setups.html`, from the `setups` list. Each entry lists its 3D versions in `renders`, and those for small windows in `phoneRenders`. They live in `assets/infra/<version>/main.js` and are fetched only when a visitor switches on 3D. If one can't start, the diagram is shown instead.
- `setups.html` holds the articles. The one whose `data-article` matches the selected tab is shown.
- Add `inviteCode:` to a project to show the code in a popup before its app opens. The code is public, so change it here when it changes in the app.
- Add `video: {id: '…'}` to a project to show a YouTube player in place of its image, with optional `start` seconds and `list` playlist ID. Keep `image`: it fills in while the player loads or if YouTube fails, and it's used on the homepage card.
- Edit `socialProfiles` in `script.js` to update a social link. It renders the header icons and the labeled footer on every page, in the order listed.
- Edit the header template at the end of `script.js` to change the site name or navigation on every page.
- Published images live in `assets/`. The Content Desk image comes from its demo documentation, the Genonaut screenshot is an optimized copy of `media/genonaut/portfolio-screenshots/genonaut-gallery.jpeg` in the content repo, and the XFormTest logo is an optimized copy of `~/Desktop/XFormTest-wordmark.png`. The homepage stickers come from the content repo.
- Screenshot candidates for Seekr, CarePath and VizPilot are in `media/<project>/portfolio-screenshots/` in the content repo. The CarePath and VizPilot images are optimized copies of `carepath-screens1.png` and `vizpilot-screen.png` there. Copy a selected image into `assets/` and update the corresponding project entry when using one.

### Magic versions

The wand in the navigation opens three other versions of the site at `/1/`, `/2/` and `/3/`, each with its own scroll animation. Inside one, links stay in that version, and the wand becomes a way back to the original page.

- Edit text, projects and the navigation in the root pages, `script.js` and `styles.css` as usual. Then run `python3 magic.py`, which rebuilds the pages in the three folders, and commit them. `make test` fails if they are out of date. Don't edit those folders by hand.
- `magic.py` lists what each version adds: **1** uses `scroll.css`, `home.js`, `pages.js`, `lens.js` and `space.js` in `assets/scroll/`, **2** uses `editorial.css` and `motion.js`, and **3** uses `signal.css`, `signal.js`, `forms.js` and `gl.js`.
- To remove a version, take it out of `VERSIONS` and `STYLES` in `magic.py` and out of the list in `magicLinks` in `script.js`, then delete its folder and its files.

### Magic version 1

Its homepage plays as one camera shot. `assets/scroll/home.js` holds the camera path and its lengths, `lens.js` the maths, `space.js` the dots (plain WebGL) and `scroll.css` the layout. No library is used.

- Place things with CSS. The script puts each element in the world so that it stands exactly where CSS has it when the camera reaches its section. Change `LENGTHS` to make a part longer or shorter.
- `pages.js` is the lighter version for `projects.html` and the project pages. `magic.py` adds them to each page.
- With `prefers-reduced-motion`, while printing, after Ctrl/Cmd+F, or if the script can't run, the page is an ordinary one with the same content.

### Magic version 2

- The editorial layout and scroll animations are in `assets/scroll/editorial.css`. Its second half, under `.motion`, holds everything that moves: each element names its keyframes (`--a`), its timeline (`--tl`) and the part of the scroll it plays over (`--phase`, `--r0`, `--r1`). `motion.js` plays the same animations in browsers without CSS scroll timelines, and moves the deck when a card gets keyboard focus. A line in each page's `<head>` turns motion on, unless the visitor asks for reduced motion or the window is under 500px tall. New pages need that line, `editorial.css` and `motion.js`.
- The card deck on the homepage is laid out for six projects. If `homepageProjects` changes length, update the numbered `.card` rules and the row counts in `editorial.css`.
- Headings use Archivo ExtraBold (SIL Open Font License), cut down to basic Latin characters and its width axis. A heading with other characters shows those in the fallback font.

### Magic version 3

Its files are in `assets/scroll/`. `forms.js` holds the shapes the strands take, `signal.js` decides which strands go where at each scroll position, `gl.js` draws them, and `signal.css` has the layout and what they reveal. Without WebGL or the script, the page shows everything. Visitors who ask for reduced motion get still drawings.

## Production deploys

The production domain is [josephflack.com](https://josephflack.com/). Pull requests run the site checks. Pushes to `main` and manual deployments run the checks, upload and verify a versioned release over certificate-verified FTPS, and switch the active release after upload. The deployment checks the public pages and assets over HTTPS, allowing Hostinger’s CDN to optimize images, and restores the previous routing config if those checks fail.

GitHub Actions reads the repository secret `HOSTINGER_FTPS`. Store a JSON object with `host` (the TLS certificate hostname), `username`, `password`, and, if hPanel lists a distinct FTP endpoint, `address`. Use a dedicated Hostinger FTP account rooted at the site's `/public_html`.

To undo a site update, revert its changes in a pull request and merge. To restore WordPress, use the verified pre-cutover Hostinger files and database backup. Older static releases remain in `portfolio-releases` and can be removed from Hostinger File Manager after confirming they are no longer needed.

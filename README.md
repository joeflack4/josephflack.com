# josephflack.com

Static HTML, CSS and JavaScript starter based on the selected Technical Studio layout #4 (compact sticker, six project cards, centered waving sticker in About).

## Local commands

Run from the repository root with Python 3.9+ and Node.js. Make is optional.
The site uses plain HTML, CSS and JavaScript with no package install or build step.

| Make | Direct CLI | Behavior |
| --- | --- | --- |
| `make test` | `python3 portfolio.py test` | Run the static site checks. |
| `make deploy-local` | `python3 portfolio.py deploy-local` | Run checks, then serve at http://127.0.0.1:8000/. Stop with Ctrl-C. |
| `make deploy` | `python3 portfolio.py deploy` | Run checks, then exit with an error until a web deployment target is configured and implemented. |

Checks run the card script in Node with a stand-in for the project grid.
They verify the homepage, projects.html, six linked detail pages, local HTML and card file references, page anchors,
unique IDs and image src/alt attributes. They skip external URLs and visual layout.

## Starting point

- The design and existing assets were copied from Joe's private interactive preview.
- Edit the shared project descriptions, screenshots and links in `script.js`. Each detail page uses its filename stem as the grid's `data-page` value.
- The stickers are `07-approved.png` and `01-good-morning.png` from the content repository. All six projects use screenshots. MultiPaaS and Seekr repository links require access. SpeechCraft links to the player wiki.
- The existing WordPress site is untouched. Before a future cutover, consult the existing read-only WordPress migration inventory at `~/projects/_agent-sessions/job-hunt/site-upgrade-plan.md` to preserve legacy URLs and downloads.
- GitHub origin is https://github.com/joeflack4/josephflack.com.git. Web deployment is pending.

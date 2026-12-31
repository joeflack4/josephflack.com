# Working on josephflack.com

## Site and checks

- The portfolio is plain HTML, CSS, and JavaScript. Python and Node.js are development tools. The production site needs only a static web server and has no build step.
- Run `make test` before publishing. Run `make deploy-local` to preview at `http://127.0.0.1:8000/`. The tests exercise the project catalog and verify local file links, anchors, and image references.
- Edit shared project data and social links in `script.js`. The homepage shows six projects, and `projects.html` lists all nine. Update the catalog checks when changing those expectations.

## Portfolio pages and assets

- To add a project, add its record to `script.js` and give it a detail page with the same slug in its filename and grid’s `data-page`. The order of records controls the project directory. Add its slug to `homepageProjects` to show a card on the homepage, in that order.
- Reuse the shared `site-header` and `site-footer` placeholders on new pages. `script.js` renders both on every page, and the same social profile data supplies the header icons and the labeled footer.
- Describe the product, its features and its implementation separately. Verify technical claims in the project’s source or docs. Use generic hosting descriptions for simple deployments and distinguish a documented architecture from the live configuration.
- Use synthetic or public demo data in screenshots. Copy selected visuals into `assets/` and set accurate alt text in the project record. The [README](README.md#editing-the-site) records the source locations for the recent logos and screenshot options.
- For visible changes, check the homepage, directory and affected detail pages in a browser at desktop and phone widths. Include the directory’s **See more** links and the shared footer. The static tests do not check layout or external destinations.
- The pages in `1/`, `2/` and `3/` are built from the root pages by `magic.py`. After changing a root page, run `python3 magic.py` and commit the result. Check a visible change in the magic versions too.

## Production hosting

- Production is `https://josephflack.com/`, served by Hostinger Single Web Hosting. Reuse the existing domain and hosting plan for the static site. Changes to the registrar or DNS require a separate reason.
- WordPress was the pre-cutover production site. A full website and database backup is verified on Joe's Mac. Carry forward any old URLs or downloads that still need to work. Keep WordPress files and backup archives out of the public static site.
- Hostinger Single provides FTP access and lacks SSH and SFTP. If deploying by FTP, require TLS with server certificate verification and use a dedicated account scoped to the site. Keep credentials in GitHub Actions secrets.
- Publish only the public pages, shared CSS and JavaScript, and site assets. Keep Git metadata, development scripts, backups, and secrets out of the web root.
- The deployment contract is `make deploy` for a manual run and GitHub Actions on pushes to `main`. Both should run the site checks before publishing. Verify the live homepage, project directory, detail pages, and shared assets after cutover.

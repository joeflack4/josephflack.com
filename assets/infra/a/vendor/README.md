# Three.js 0.188.0

`three.min.js` holds only the parts of [Three.js](https://threejs.org) 0.188.0 that `../main.js` and `../model.js` use. MIT licence: see `LICENSE`.

To make it again, export the names those files import from `three` in `entry.js`, then run
`esbuild entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=three.min.js`.

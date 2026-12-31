# Vendored: Three.js 0.188.0 (MIT)

`three-0.188.0.min.js` is a tree-shaken, minified ES module with only the classes that `../gl.js`, `../shapes.js`, `../logos.js` and `../stage.js` import.
The licence is in `LICENSE-three.txt`. To rebuild it, export those names from `three/build/three.module.js` in an `entry.js`, then run
`esbuild entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=three-0.188.0.min.js`.

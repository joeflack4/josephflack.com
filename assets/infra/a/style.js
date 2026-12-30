export default `
.infra-a{--ink:#eff5f9;--muted:#a9bccd;--line:#2b4557;--teal:#60e0d9;position:relative;width:100%;overflow:hidden;color:var(--ink);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:15px;line-height:1.5;text-align:left;
  background:radial-gradient(58% 52% at 50% 50%,#142839 0,#10202f 38%,transparent 100%);-webkit-tap-highlight-color:transparent}
.infra-a *{box-sizing:border-box}
.infra-a canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab;outline:none}
.infra-a canvas:active{cursor:grabbing}
.infra-a.over canvas{cursor:pointer}
.infra-a canvas:focus-visible{box-shadow:inset 0 0 0 2px var(--teal);border-radius:12px}
.infra-a button{font:inherit;color:inherit;cursor:pointer;margin:0}
.infra-a .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.infra-a .labels{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.infra-a .label{position:absolute;left:0;top:0;padding:4px 7px;border:0;border-radius:7px;background:none;font-size:13px;font-weight:600;line-height:1.25;white-space:nowrap;text-align:center;opacity:0;pointer-events:none;transition:opacity .22s;will-change:transform;text-shadow:0 0 5px #0a111b,0 0 5px #0a111b,0 1px 2px #0a111b}
.infra-a .label.on{opacity:1;pointer-events:auto}
.infra-a .label.faint{opacity:.28}
.infra-a .label .hint{display:none;font-weight:400;font-size:12.5px;color:#c3d3e0}
.infra-a .label.hot{z-index:3;background:#0d1a27f0;box-shadow:0 0 0 1px var(--c),0 8px 24px #0009;text-shadow:none}
.infra-a .label.hot .hint{display:block}
.infra-a .label:focus-visible{opacity:1;outline:2px solid var(--teal);outline-offset:2px}
.infra-a .label.plate{font-size:15px;font-weight:700;letter-spacing:-.005em;color:var(--c);text-align:right}
.infra-a .label.plate small{display:block;font-size:12.5px;font-weight:400;color:#c3d3e0}
.infra-a .label.big{font:700 19px ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:-.01em;color:var(--ink);text-align:center}
.infra-a .label.frame{font-size:12.5px;font-weight:500;color:#8ecfd0}
.infra-a .note{position:absolute;left:4px;top:4px;max-width:min(390px,calc(100% - 8px));margin:0;font-size:13px;line-height:1.45;color:var(--muted)}
.infra-a .note{transition:opacity .25s}
.infra-a.reading .note{opacity:0}
.infra-a .variant{position:absolute;right:4px;top:4px;display:flex;padding:3px;border-radius:999px;background:#0d1926d9;box-shadow:inset 0 0 0 1px var(--line)}
.infra-a .variant[hidden]{display:none}
.infra-a .variant button{border:0;border-radius:999px;padding:7px 14px;background:none;font-size:13px;font-weight:600;color:var(--muted);transition:background .2s,color .2s}
.infra-a .variant button:hover{color:var(--ink)}
.infra-a .variant button[aria-pressed=true]{background:#1e3b4a;color:var(--ink)}
.infra-a .bar{position:absolute;left:4px;right:4px;bottom:6px;display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;pointer-events:none}
.infra-a .bar>*{pointer-events:auto}
.infra-a .tip{margin-left:4px;font-size:13px;color:var(--muted);pointer-events:none}
.infra-a .tip:empty{display:none}
.infra-a.compact .tip{width:100%;margin:0;text-align:center;order:-1}
.infra-a.compact.reading .bar,.infra-a.compact.reading .variant{visibility:hidden}
.infra-a .pill{border:0;border-radius:999px;padding:9px 16px;background:#15293a;box-shadow:inset 0 0 0 1px #3b6173;font-size:14px;font-weight:600;white-space:nowrap;transition:background .2s,box-shadow .2s}
.infra-a .pill:hover{background:#1c374a;box-shadow:inset 0 0 0 1px var(--teal)}
.infra-a .pill.main{background:var(--teal);color:#082026;box-shadow:none}
.infra-a .pill.main:hover{background:#8bf0ea}
.infra-a .pill svg{width:10px;height:11px;margin-right:8px;fill:var(--teal)}
.infra-a button:focus-visible{outline:2px solid var(--teal);outline-offset:3px}
.infra-a .say{display:flex;align-items:center;gap:10px 14px;max-width:min(800px,100%);padding:10px 12px 10px 16px;border-radius:14px;background:#0d1926f0;box-shadow:inset 0 0 0 1px #35566a,0 10px 30px #0006}
.infra-a .say[hidden]{display:none}
.infra-a .say p{margin:0;flex:1 1 auto;font-size:15px;line-height:1.4}
.infra-a .say .count{flex:none;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--teal)}
.infra-a .say .stop{border:0;background:none;padding:5px 8px;border-radius:7px;color:var(--muted);font-size:13px;font-weight:600}
.infra-a .say .stop:hover{color:var(--ink)}
.infra-a .panel{position:absolute;right:4px;top:56px;width:340px;max-height:calc(100% - 72px);overflow:auto;overscroll-behavior:auto;padding:20px 20px 18px;border-radius:16px;background:#0e1b28fa;box-shadow:inset 0 0 0 1px #35566a,0 24px 60px #000a;transform:translateX(24px);opacity:0;visibility:hidden;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s,visibility 0s .35s;scrollbar-width:thin;scrollbar-color:#35566a transparent}
.infra-a .panel.open{transform:none;opacity:1;visibility:visible;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s}
.infra-a .panel h3{margin:0 34px 2px 0;font-size:22px;line-height:1.2;letter-spacing:-.015em;font-weight:700;color:var(--ink);outline:none}
.infra-a .panel .where{margin:0 0 12px;font-size:13px;color:var(--c,var(--teal))}
.infra-a .panel p{margin:0 0 14px;font-size:15px;line-height:1.55;color:#d5e1ea}
.infra-a .panel dl{margin:0 0 14px;border-top:1px solid #22394a}
.infra-a .panel dl div{padding:8px 0;border-bottom:1px solid #22394a}
.infra-a .panel dt{font-size:12.5px;color:var(--muted)}
.infra-a .panel dd{margin:1px 0 0;font-size:14px;line-height:1.45}
.infra-a .panel h4{margin:0 0 7px;font-size:12.5px;font-weight:400;color:var(--muted)}
.infra-a .links{display:flex;flex-wrap:wrap;gap:6px}
.infra-a .links button{border:0;border-radius:8px;padding:6px 10px;background:#17303f;font-size:13px;font-weight:600}
.infra-a .links button:hover{background:#20465a}
.infra-a .panel .pill{margin:0 0 14px}
.infra-a .close{position:absolute;right:10px;top:12px;width:36px;height:36px;border:0;border-radius:10px;background:none;font-size:22px!important;line-height:1;color:var(--muted)}
.infra-a .close:hover{background:#1a3040;color:var(--ink)}
.infra-a.compact .label{font-size:12px;padding:3px 5px}
.infra-a.compact .label.plate{font-size:13px;text-align:left}
.infra-a.compact .label.big{font-size:14px}
.infra-a.compact .note{right:0;left:0;max-width:none;text-align:center;font-size:12.5px;top:0}
.infra-a.compact .variant{top:42px;right:50%;transform:translateX(50%)}
.infra-a.compact .variant button{padding:8px 16px;white-space:nowrap}
.infra-a.compact .bar{left:0;right:0;bottom:2px;justify-content:center}
.infra-a.compact .pill{padding:11px 16px}
.infra-a.compact .say{width:100%;flex-wrap:wrap;justify-content:flex-end}
.infra-a.compact .say p{flex:1 1 70%}
.infra-a.compact .panel{left:0;right:0;top:auto;bottom:0;width:auto;max-height:56%;padding:16px 16px 14px;border-radius:18px 18px 12px 12px;transform:translateY(30px)}
.infra-a.compact .panel.open{transform:none}
.infra-a.compact .panel h3{font-size:20px}
.infra-a.compact .links button{padding:9px 12px}
@media(prefers-reduced-motion:reduce){.infra-a *{transition:none!important}}
`;

// Everything is scoped under .infra-b. The host can set --infra-b-height.
export const css = `
.infra-b{--ink:#eff5f9;--muted:#a4b7c8;--teal:#60e0d9;--amber:#ffc46b;--violet:#b9a2ff;--tint:var(--teal);--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
 position:relative;width:100%;height:var(--infra-b-height,clamp(560px,78vh,800px));overflow:hidden;color:var(--ink);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
 touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab;isolation:isolate;text-align:left}
.infra-b.dragging{cursor:grabbing}
.infra-b *{box-sizing:border-box}
.infra-b [data-color=amber]{--tint:var(--amber)}.infra-b [data-color=violet]{--tint:var(--violet)}.infra-b [data-color=ink]{--tint:var(--ink)}
.infra-b canvas{position:absolute;inset:0;width:100%;height:100%;display:block;
 -webkit-mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent),linear-gradient(transparent,#000 9%,#000 91%,transparent);-webkit-mask-composite:source-in;
 mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent),linear-gradient(transparent,#000 9%,#000 91%,transparent);mask-composite:intersect}
.infra-b .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.infra-b .spots{position:absolute;inset:0;margin:0;padding:0;list-style:none;overflow:hidden}
.infra-b .spot{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;color:inherit;font:600 13px/1.2 inherit;font-family:inherit;border-radius:50%;cursor:pointer;opacity:0;transition:opacity .35s;outline:none;-webkit-tap-highlight-color:transparent}
.infra-b .spot::before{content:"";position:absolute;inset:0;border-radius:50%;border:1px solid var(--tint);opacity:0;transform:scale(1.25);transition:opacity .25s,transform .35s cubic-bezier(.2,.8,.2,1)}
.infra-b .spot:focus-visible::before{opacity:1;transform:none;border-width:2px;box-shadow:0 0 0 4px #0c131e,0 0 22px var(--tint)}
.infra-b .label{position:absolute;left:calc(50% + var(--shift,0px));top:100%;transform:translate(-50%,-2px);display:block;white-space:nowrap;text-align:center;font-size:14.5px;font-weight:600;letter-spacing:.005em;color:var(--ink);text-shadow:0 0 4px #0c131e,0 0 8px #0c131e,0 0 14px #0c131e,0 1px 2px #0c131e;transition:color .2s,opacity .3s}
.infra-b .spot.beside .label{left:100%;top:50%;transform:translate(3px,-50%);text-align:left}
.infra-b .spot.beside .hint{position:absolute;left:0;top:100%}
.infra-b .spot.title{border-radius:8px;padding:4px 8px}
.infra-b .spot.title .label{position:static;transform:none;text-align:left;font:600 12px/1.3 var(--mono);letter-spacing:.07em;text-transform:uppercase;color:var(--tint)}
.infra-b .spot.title .hint{position:absolute;left:100%;top:0;padding:4px 0 0 4px;text-transform:none;letter-spacing:0;font-family:ui-sans-serif,system-ui,sans-serif}
.infra-b .label .name{font:inherit;letter-spacing:inherit}   /* The site has a .name of its own */
.infra-b .spot.big .label{font-size:17px;font-weight:700}
.infra-b .label em{display:block;margin-top:2px;font:400 11px/1.2 var(--mono);color:var(--muted);letter-spacing:.02em}
.infra-b .hint{display:block;max-height:0;overflow:hidden;opacity:0;font-size:12.5px;font-weight:400;color:#c9d6e1;transform:translateY(-3px);transition:opacity .2s,transform .25s,max-height .25s}
.infra-b .spot.hot .label{color:var(--tint)}
.infra-b .spot.lead .hint{max-height:20px;padding-top:3px;opacity:1;transform:none}
.infra-b .spot.quiet .label{opacity:0}
.infra-b .spot.hot.lead .label{opacity:1}
.infra-b .tag{position:absolute;left:0;top:0;padding:3px 10px;border:1px solid rgba(239,245,249,.4);border-radius:20px;background:rgba(12,19,30,.85);font:600 11px/1.3 var(--mono);letter-spacing:.06em;pointer-events:none;transition:opacity .35s}
.infra-b .bar{position:absolute;left:4px;right:4px;bottom:6px;z-index:600;display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;pointer-events:none;transition:opacity .25s}
.infra-b.open .bar{opacity:0;visibility:hidden}
.infra-b .actions{display:flex;flex-wrap:wrap;gap:8px}
.infra-b .actions>*{pointer-events:auto;border:0;border-radius:999px;padding:9px 16px;background:#15293a;box-shadow:inset 0 0 0 1px #3b6173;font:600 14px/1.5 inherit;font-family:inherit;color:var(--ink);text-decoration:none;white-space:nowrap;cursor:pointer;transition:background .2s,box-shadow .2s}
.infra-b .actions>:hover{background:#1c374a;box-shadow:inset 0 0 0 1px var(--teal)}
.infra-b .actions a{display:inline-flex;align-items:center}
.infra-b .actions a svg{width:15px;height:15px;margin-left:8px;stroke:var(--teal);stroke-width:2}
.infra-b .actions .play{width:10px;height:11px;margin-right:8px;fill:var(--teal);stroke:none}
.infra-b .foot{margin:0;color:var(--muted);font-size:13px}
.infra-b.open .foot{opacity:0}
.infra-b .panel{position:absolute;right:24px;top:50%;width:348px;max-height:calc(100% - 40px);overflow:auto;padding:22px 22px 16px;border:1px solid rgba(164,183,200,.22);border-radius:18px;background:linear-gradient(160deg,rgba(20,34,50,.9),rgba(12,20,31,.93));box-shadow:0 24px 70px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.05);
 backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);opacity:0;visibility:hidden;transform:translate(18px,-50%);transition:opacity .3s,transform .45s cubic-bezier(.2,.8,.2,1),visibility 0s .3s;user-select:text;-webkit-user-select:text;cursor:auto;z-index:1000}
.infra-b.open .panel{opacity:1;visibility:visible;transform:translate(0,-50%);transition:opacity .35s .12s,transform .55s .12s cubic-bezier(.2,.8,.2,1),visibility 0s}
.infra-b .kicker{margin:0 34px 6px 0;font:600 11px/1.3 var(--mono);letter-spacing:.07em;text-transform:uppercase;color:var(--tint)}
.infra-b .panel h3{margin:0 24px 10px 0;font-size:21px;line-height:1.2;font-weight:700;letter-spacing:-.01em;color:var(--ink);outline:none}
.infra-b .panel p{margin:0 0 9px;font-size:14px;line-height:1.55;color:#d5e0e9}
.infra-b .panel a{color:var(--teal);text-underline-offset:2px}
.infra-b .panel code{font:.92em var(--mono);color:var(--ink)}
.infra-b .panel dl{margin:14px 0 0;border-top:1px solid rgba(164,183,200,.16)}
.infra-b .panel dl div{display:grid;grid-template-columns:104px 1fr;gap:12px;padding:8px 0;border-bottom:1px solid rgba(164,183,200,.16)}
.infra-b .panel dt{font-size:12.5px;line-height:1.45;color:var(--muted)}
.infra-b .panel dd{margin:0;font-size:12.5px;line-height:1.45;color:var(--ink)}
.infra-b .demo{margin:14px 0 0;padding:12px 14px 14px;border:1px solid color-mix(in srgb,var(--tint) 40%,transparent);border-radius:12px;background:color-mix(in srgb,var(--tint) 7%,transparent)}
.infra-b .demo b{display:flex;justify-content:space-between;align-items:center;font-size:13px}
.infra-b .dots{display:flex;gap:5px}
.infra-b .dots i{width:14px;height:3px;border-radius:2px;background:rgba(164,183,200,.3);transition:background .3s}
.infra-b .dots i.done{background:var(--tint)}
.infra-b .panel .demo p{margin:7px 0 10px;font-size:13px;line-height:1.5}
.infra-b .panel .demo p:empty{margin:5px 0}
.infra-b .panel button{font-family:inherit;cursor:pointer;color:var(--ink)}
.infra-b .go{padding:8px 15px;border:1px solid var(--tint);border-radius:20px;background:color-mix(in srgb,var(--tint) 14%,transparent);font-size:13px;font-weight:600;transition:background .2s}
.infra-b .go:hover{background:color-mix(in srgb,var(--tint) 28%,transparent)}
.infra-b .steps{display:flex;justify-content:space-between;align-items:center;margin-top:12px;font:400 12px/1 var(--mono);color:var(--muted)}
.infra-b .steps button,.infra-b .shut{display:grid;place-items:center;width:34px;height:34px;padding:0;border:1px solid rgba(164,183,200,.25);border-radius:50%;background:none;font-size:15px;line-height:1;transition:border-color .2s}
.infra-b .steps button:hover,.infra-b .shut:hover{border-color:var(--tint)}
.infra-b .shut{position:sticky;float:right;top:-10px;z-index:1;margin:-8px -8px 0 0;border-color:transparent;background:#142333}
.infra-b svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.infra-b .panel button:focus-visible{outline:2px solid var(--tint);outline-offset:2px}
.infra-b.phone{height:var(--infra-b-height-phone,min(660px,86vh))}
.infra-b.phone .label{font-size:11.5px}
.infra-b.phone .spot.big .label{font-size:14px}
.infra-b.phone .label em{font-size:10px}
.infra-b.phone .hint{display:none}
.infra-b.phone .bar{justify-content:center;text-align:center}
.infra-b.phone .foot{order:-1;width:100%;font-size:12px}
.infra-b.phone .panel{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:54%;padding:16px 16px 12px;transform:translateY(24px)}
.infra-b.phone.open .panel{transform:none}
.infra-b.phone .panel h3{font-size:18px;margin-bottom:7px}
.infra-b.phone .panel p{font-size:13.5px;line-height:1.5}
.infra-b.phone .panel .steps button,.infra-b.phone .shut{width:40px;height:40px}
@media(prefers-reduced-motion:reduce){.infra-b *,.infra-b *::before{transition:none!important}}
`;

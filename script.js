const projects = [
  {
    slug: 'winnowbox', name: 'Winnowbox', category: 'Productivity',
    summary: 'AI-assisted email organization',
    image: 'winnowbox.webp', alt: 'Winnowbox inbox grouped by label',
    video: {id: 'WOnUlzXhuXk', list: 'PLUnYPVBXwUWY'},
    introduction: 'A Gmail client that lets you review your inbox in groups and run your own AI workflows from the messages that need them.',
    features: 'Gmail labels become collapsible groups you can work through in batches. Suggested labels stay in a review queue until you approve them. You can reply inline, act on several messages at once, or run a Claude skill such as drafting a follow-up from a thread.',
    implementation: 'A React and TypeScript frontend uses TanStack Query to talk to a Python and FastAPI backend. Each hosted instance runs as a single service, with PostgreSQL and psycopg storing message metadata and preferences. The Gmail API supplies full message bodies on demand, with mailbox access granted through OAuth 2.0 with PKCE.',
    repo: 'joeflack4/winnowbox', action: 'Live app',
    appLinks: [{label: 'Download', url: 'https://jf4.dev/winnowbox-download'}],
    extraLinks: [{label: 'YouTube', url: 'https://www.youtube.com/@winnowbox'}]
  },
  {
    slug: 'multipaas', name: 'MultiPaaS', category: 'Infrastructure',
    summary: 'Permission-aware agent infrastructure',
    image: 'multipaas.png', alt: 'MultiPaaS demo dashboard with agent runs, approvals and costs',
    introduction: 'A platform for putting agents inside existing apps, with rules for what they can do and a record of what they actually did.',
    overview: 'MultiPaaS is an agent framework. It has libraries in Python and Node, a slot-in microservice for any app, and a control center UI.',
    features: 'Apps keep their own users, data and screens while MultiPaaS handles model calls and tool execution. Each app can set spending limits and require human approval for specific actions. The Control Center gives operators one place to check deployment health, watch costs, review approvals and trace failed runs.',
    implementation: 'Each app instance gets its own deployment of the Python and FastAPI agent service, built with Pydantic AI, plus its own PostgreSQL database, credentials and policies. The separate Control Center uses React, TypeScript, Node.js, Express and PostgreSQL. A Python library can embed the engine directly, and the Node.js and TypeScript SDK connects apps to a deployed service and exposes app actions as tools.',
    repo: 'joeflack4/MultiPaaS', live: 'multipaas-demo',
    action: 'Control Panel Demo',
    extraLinks: [{label: 'Documentation', url: 'https://multipaas.jf4.dev/docs/'}]
  },
  {
    slug: 'speechcraft', name: 'SpeechCraft', category: 'Games / AI',
    summary: 'A conversational, creative multiplayer world',
    image: 'speechcraft.jpg', alt: 'A landscape built from blocks in SpeechCraft',
    video: {id: 'ZvAyPCokiXs', start: 4},
    introduction: 'Build in a shared voxel world by telling Pip, a little lantern robot, what you want to make. Point at the spot and give it a job.',
    overview: 'Currently live with multiplayer!',
    features: 'Players can speak or type requests to build, edit or undo changes together. Pip uses where the player is standing or pointing to place the work in the world. Sessions can run in creative or survival mode over a local network or on an invite-only server.',
    implementation: 'The TypeScript client uses Three.js and a Web Worker for voxel meshing. A Node.js and Express server maintains the world, validates commands against a catalogue of actions and broadcasts block changes over WebSockets. The Electron desktop app bundles whisper.cpp for local speech transcription, and the server stores worlds as JSON with backups.',
    repo: 'joeflack4/speech-craft', action: 'Play on Web', inviteCode: 'sxtn-ce84-qwec',
    appLinks: [
      {label: 'Download', url: 'https://jf4.dev/download-speechcraft'},
      {label: 'Wiki', url: 'https://jf4.dev/speech-craft-wiki'}
    ],
    extraLinks: [
      {label: 'YouTube Playlist', url: 'https://www.youtube.com/playlist?list=PLaBQxVvU16us'},
      {label: 'YouTube Channel', url: 'https://www.youtube.com/@playspeechcraft'}
    ]
  },
  {
    slug: 'vizpilot', name: 'VizPilot', category: 'Data visualization',
    summary: 'Explore data through guided visualization',
    image: 'vizpilot.webp', alt: 'VizPilot assistant beside a sunburst chart of city populations in Africa',
    introduction: 'Explore a dataset by clicking through chart controls or asking for a change in plain language. Either way, you can step back through every edit.',
    features: 'Upload a CSV, TSV or JSON file and see which chart types fit its columns and why. The assistant can explain a chart or change its grouping, measure or filters using the same actions as the editor. You can publish a read-only chart while keeping the source dataset private.',
    implementation: 'The TypeScript app uses React for the editor, D3 and Observable Plot for rendering, and an Express API backed by PostgreSQL. The shared VizKit library defines chart types and actions for both the editor and assistant. Guests can keep their work in their browser, and a dedicated MultiPaaS service runs the hosted assistant.',
    repo: 'jiggie-labs/vizpilot', action: 'Live app'
  },
  {
    slug: 'carepath', name: 'CarePath', category: 'Health tech',
    summary: 'AI-powered health record experience',
    image: 'carepath.webp', alt: 'CarePath chat answer about a visit, the help assistant and a potassium trend in the lab results',
    introduction: 'A health-record demo where patients can ask questions about the same record that drives their charts, and clinic staff can see the evidence behind a proposed correction.',
    features: 'Growth charts, labs, the clinical timeline and chat all draw from the same FHIR R4 record. Incoming HL7 v2 lab messages feed the record. A clinic agent can investigate a rejected result, show its evidence, ask staff to approve a correction and verify that the change reached the record.',
    implementation: 'The public demo serves a React and TypeScript interface alongside Python and FastAPI APIs, with synthetic records. Terraform defines a separate AWS deployment: chat and data APIs run on Amazon EKS with MongoDB, and agent workers use Temporal backed by Amazon RDS for PostgreSQL and call Amazon Bedrock for inference. CloudFront serves the frontend from a private S3 bucket and routes API traffic through an internal Application Load Balancer. Amazon ECR stores container images, and Systems Manager Parameter Store holds configuration and secrets.',
    repo: 'joeflack4/CarePath', action: 'Demo'
  },
  {
    slug: 'genonaut', name: 'Genonaut', category: 'AI / Creative Tools',
    summary: 'Recommender system for generative art',
    image: 'genonaut.webp', alt: 'Genonaut gallery of generated llama images with search, source and tag filters',
    introduction: 'A workspace for exploring generative art across models and prompts, then finding the experiments worth building on.',
    overview: 'Rate the images you generate, and the recommender system uses those ratings to work out what to generate next.',
    features: 'Run batches of image generations and compare how different prompts and models work together. Search and filter the gallery, then rate, tag or bookmark the results you want to keep.',
    implementation: 'The React and TypeScript frontend talks to a Python and FastAPI backend. SQLAlchemy manages PostgreSQL data for the image catalogue and its metadata, and ComfyUI runs the image-generation workflows. The Python recommender engineers features from ratings, favorite tags, likes and bookmarks, and gives recent activity more weight. It can also use CLIP embeddings to find images and prompts similar to the ones you liked.',
    repo: 'joeflack4/genonaut'
  },
  {
    slug: 'content-desk', name: 'Content Desk', category: 'Publishing',
    summary: 'Plan and organize posts across platforms',
    image: 'content-desk.webp', alt: 'Content Desk showing grouped publishing batches with sample posts and priorities',
    introduction: 'A publishing workspace for turning one idea into a coordinated set of articles, social posts and videos, with the drafts and decisions in one place.',
    features: 'Group related posts into publishing batches, set their order and edit the copy for each platform. The desk flags missing links, unfinished notes and posts that exceed platform limits. You can link ideas to GitHub issues or use the local Claude Code chat to request edits with an undo option.',
    implementation: 'A React and TypeScript interface uses TanStack Table and talks to a Python and FastAPI backend with SQLAlchemy and Alembic. The local app works with Markdown files in a Git repository and uses SQLite. The hosted edition runs as a single service with separate PostgreSQL schemas for each team and an optional GitHub App integration.',
    repo: 'joeflack4/content-desk', action: 'Live app'
  },
  {
    slug: 'seekr', name: 'Seekr', category: 'Productivity',
    summary: 'A smarter job search workflow',
    image: 'seekr.png', alt: 'Seekr map of job postings grouped into role families',
    introduction: 'Turn the jobs you are actually considering into a map of related roles, and see which skills those jobs ask for most.',
    features: 'Import a spreadsheet, sync a Google Sheet or paste a job link. A role-family map groups related postings, while full-text search helps you find specific jobs. Skill-gap reports compare your skills with the requirements across your search or within a particular kind of role.',
    implementation: 'The Python app runs as a single FastAPI service with Jinja templates and a PostgreSQL database. Scikit-learn uses TF-IDF and k-means to group postings, then t-SNE to lay them out on a two-dimensional map. PostgreSQL row-level security keeps each account’s imports and results separate.',
    repo: 'joeflack4/job-hunt', restricted: true, action: 'Live app'
  },
  {
    slug: 'xformtest', name: 'XFormTest', category: 'Testing tools',
    image: 'xformtest.webp', alt: 'XFormTest wordmark with a checkmark inside the X',
    introduction: 'The only test framework I know of for XForms',
    features: 'XFormTest replays scripted answers through an Open Data Kit survey and checks the results you expect. You can write scenarios around branching, calculated answers and other rules, then rerun those scenarios as the form evolves.',
    implementation: 'The Java command-line runner uses JavaRosa, the open-source XForms engine behind ODK Collect, to load and exercise XML forms. Survey authors can start with an XLSForm spreadsheet and convert it to XML with a tool such as pyxform. The repository includes Gradle and Maven builds.',
    repo: 'PMA-2020/xform-test'
  }
];

const homepageProjects = ['winnowbox', 'multipaas', 'vizpilot', 'speechcraft', 'carepath', 'genonaut'];

// The magic versions of the site (see magic.py) are the same pages one folder down, so shared files are one folder up.
const magic = document.documentElement?.dataset.magic;
const root = magic ? '../' : '';

const grid = document.getElementById('grid');
const page = grid ? grid.dataset.page : 'setups';
function renderProject(project) {
  const {slug, name, category, summary, image, alt, video, introduction, overview, features, implementation,
    repo, restricted, live, action, inviteCode, appLinks = [], extraLinks = []} = project;
  const preview = `<img${magic === '2' && !page ? ' loading="lazy"' : ''} src="${root}assets/${image}" alt="${alt}">`;
  if (!page) {
    return `<article class="card"><a href="${slug}.html">
      <div class="thumb">${preview}</div>
      <div class="cardtext"><span class="category">${category.toUpperCase()}</span>
      <h3>${name}</h3><p>${summary}</p></div></a></article>`;
  }
  const listing = page === 'projects';
  const headingId = `project-${slug}`;
  const heading = listing
    ? `<h2 id="${headingId}"><a href="${slug}.html">${name}</a></h2>`
    : `<h1 id="${headingId}">${name}</h1>`;
  const content = `${heading}
    <div class="project-overview">
      <p class="project-introduction">${introduction}</p>
      ${video ? `<div class="project-video">${preview}<div id="video-${slug}"></div></div>` : preview}
    </div>
    <div class="project-description">
      <p class="eyebrow">${category}</p>
      ${overview ? `<p>${overview}</p>` : ''}
      <p>${features}</p>
      <p>${implementation}</p>
    </div>`;
  const links = [
    ...(listing ? [{label: 'See more', url: `${slug}.html`, title: `See more about ${name}`}] : []),
    ...(action ? [{label: action, url: `https://jf4.dev/${live || slug}`, inviteCode}] : []),
    ...appLinks,
    {label: `GitHub${restricted ? ' (private)' : ''}`, url: `https://github.com/${repo}`},
    ...extraLinks
  ];
  return `<article class="detail">
    ${listing ? `<div class="entry">${content}</div>` : content}
    <div class="actions">
      ${links.map(({label, url, title, inviteCode}, index) => `<a class="btn${index ? ' secondary' : ''}" href="${url}"${title ? ` aria-label="${title}"` : ''}${inviteCode ? ` data-invite="${inviteCode}" aria-haspopup="dialog"` : ''}>${label}</a>`).join('')}
    </div></article>`;
}

const shown = page
  ? projects.filter(project => page === 'projects' || project.slug === page)
  : homepageProjects.map(slug => projects.find(project => project.slug === slug));
if (grid) grid.innerHTML = shown
  .map(renderProject).join('');

// An app with an invite code shows it before opening.
if (grid && globalThis.window) grid.addEventListener('click', event => {
  const link = event.target.closest('[data-invite]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const code = link.dataset.invite;
  const dialog = document.createElement('dialog');
  dialog.className = 'invite';
  dialog.setAttribute('aria-labelledby', 'invite-title');
  dialog.innerHTML = `<button type="button" class="invite-close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <h2 id="invite-title">Invite Code</h2>
    <div class="invite-code"><code>${code}</code>
      <button type="button" class="invite-copy" aria-label="Copy the code" title="Copy the code">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="copy" d="M9 4H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M10 2.5h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1z"/><path class="done" d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>
    <span class="invite-status" role="status"></span>
    <p>Enter this to access game.</p>
    <a class="btn" href="${link.href}" target="_blank" rel="noopener">Play</a>`;
  dialog.addEventListener('click', async ({target}) => {
    if (target === dialog || target.closest('.invite-close, .btn')) return dialog.close();
    const copy = target.closest('.invite-copy');
    if (!copy) return;
    const status = dialog.querySelector('.invite-status');
    try {
      await navigator.clipboard.writeText(code);
      copy.classList.add('copied');
      status.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(dialog.querySelector('code'));
      status.textContent = 'Press copy on your device';
    }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    link.focus();
  });
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('.btn').focus();
});

// Each image stays visible until its YouTube player is ready, and returns if the player reports an error.
const videos = projects.filter(({slug, video}) => video && document.getElementById(`video-${slug}`));
if (videos.length) {
  window.onYouTubeIframeAPIReady = () => videos.forEach(({slug, name, video: {id, list, start}}) => {
    const frame = document.getElementById(`video-${slug}`).parentElement;
    let failed = false;
    new YT.Player(`video-${slug}`, {
      videoId: id,
      host: 'https://www.youtube-nocookie.com',
      playerVars: {rel: 0, playsinline: 1, ...(start && {start}), ...(list && {listType: 'playlist', list})},
      events: {
        onReady({target}) {
          target.getIframe().title = `${name} video`;
          frame.classList.toggle('ready', !failed);
        },
        onError() {
          failed = true;
          frame.classList.remove('ready');
        }
      }
    });
  });
  const api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  document.head.append(api);
}

const socialProfiles = [
  {
    name: 'GitHub', url: 'https://github.com/joeflack4',
    path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'
  },
  {
    name: 'YouTube', url: 'https://www.youtube.com/channel/UCCkMf_LNbbMfpGTIsd7R-Ww',
    path: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'
  },
  {
    name: 'X', url: 'https://x.com/joeflack4',
    path: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'
  },
  {
    name: 'Bluesky', url: 'https://bsky.app/profile/joeflack4.bsky.social',
    path: 'M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z'
  },
  {
    name: 'Medium', url: 'https://medium.com/@joeflack4',
    path: 'M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zM20.96 12c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z'
  },
  {
    name: 'LinkedIn', url: 'https://www.linkedin.com/in/joeflack4/',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'
  }
];

function renderSocialLinks(showLabels) {
  return socialProfiles.map(({name, url, path}) => `
    <a href="${url}"${showLabels ? '' : ` aria-label="${name}"`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"/></svg>
      ${showLabels ? `<span>${name}</span>` : ''}
    </a>`).join('');
}

const footer = document.getElementById('site-footer');
footer.innerHTML = `<nav class="social-links" aria-label="Social media">${renderSocialLinks(true)}</nav>`;

// The wand in the navigation opens the magic versions. Inside one, it's a way back to the same page of the original site.
const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
const wandIcon = icon('M3.5 20.5L14 10M16.5 2.5v5M14 5h5M20 11.5v4M18 13.5h4M8.5 3.5v3M7 5h3');
const magicLinks = magic
  ? `<a class="magic-button" href="../${page || 'index'}.html" aria-label="Back to the original site" title="Back to the original site">${icon('M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11')}</a>`
  : `<div class="magic" id="magic">
      <div class="magic-choices" id="magic-choices" hidden>
        ${[1, 2, 3].map(version => `<a href="${version}/index.html" aria-label="Magic version ${version}" title="Magic version ${version}">${wandIcon}<span>${version}</span></a>`).join('')}
        <button type="button" class="magic-button" id="magic-close" aria-label="Hide the magic versions" title="Hide">${icon('M9 5l7 7-7 7')}</button>
      </div>
      <button type="button" class="magic-button" id="magic-open" aria-expanded="false" aria-controls="magic-choices" aria-label="Magic versions of this site" title="Magic versions of this site">${wandIcon}</button>
    </div>`;

const home = page ? 'index.html' : '';
const header = document.getElementById('site-header');
header.innerHTML = `<div class="brand">
    <a class="logo" href="index.html" aria-label="Home">jf</a>
    <div class="site-identity">
      <a href="index.html"><div class="name">JOE FLACK</div><div class="role">SOFTWARE ENGINEER</div></a>
      <nav class="header-social" aria-label="Social media">${renderSocialLinks(false)}</nav>
    </div>
  </div>
  <nav class="nav-links" aria-label="Portfolio">
    ${magicLinks}
    <a href="https://jf4.dev/resume">CV</a>
    <a href="projects.html">Portfolio</a>
    <a href="${home}#about">Bio</a>
    <a href="mailto:joeflack4@gmail.com">Contact</a>
  </nav>`;

if (!magic && globalThis.window) {
  const [choices, open, close] = ['magic-choices', 'magic-open', 'magic-close'].map(id => document.getElementById(id));
  const toggle = shown => {
    choices.hidden = !shown;
    open.setAttribute('aria-expanded', shown);
  };
  open.addEventListener('click', () => toggle(choices.hidden));
  close.addEventListener('click', () => {
    toggle(false);
    open.focus();
  });
  document.getElementById('magic').addEventListener('keydown', event => {
    if (event.key === 'Escape' && !choices.hidden) close.click();
  });
}

const articleLink = id => ({label: 'Open Article', href: `setups.html?setup=${id}`});
// `renders` lists the 3D versions in assets/infra/. `phoneRenders` is the same list for small windows.
const setups = [
  {
    id: 'agentic', name: 'My agentic dev setup', image: 'agentic-setup', size: [1160, 704], phoneSize: [380, 820],
    alt: 'A laptop, a desktop and the cloud each run the same setup: a general orchestrator directs project orchestrators and their sub-agents. Context engineering feeds it with a knowledge base, skills, MCP, RAG and docs. A phone with Claude and ChatGPT, schedules and an A2A link to collaborators reach it from outside. Mission Control and project boards show the work.',
    renders: ['b'], phoneRenders: ['a'], links: [articleLink('agentic')]
  },
  {
    id: 'apps', name: 'My typical agentic app infra', image: 'agent-apps', size: [1160, 730], phoneSize: [380, 952],
    alt: 'VizPilot, CarePath and SpeechCraft each run in the cloud with a frontend, a backend, a data store and their own MultiPaaS node with a control center. The nodes use an LLM on Hugging Face. CarePath, and optionally SpeechCraft, also call the Jev decision model. GitHub Actions deploys to Cloud Run, and Terraform builds the AWS side.',
    renders: ['b'], phoneRenders: ['a'], links: [articleLink('apps')]
  },
  {
    id: 'scale', name: 'CarePath: scalability example', image: 'carepath-aws', size: [1160, 760], phoneSize: [380, 1180],
    alt: 'CarePath on AWS: CloudFront, designed but not deployed, and a load balancer lead to a Kubernetes cluster with the app, Temporal-driven agents that call Bedrock, and a data hub of Kafka, Airflow and dbt, backed by MongoDB and Postgres. Terraform builds it.',
    renders: ['a', 'b'], phoneRenders: ['a'], links: [{label: 'CarePath project page', href: 'carepath.html'}]
  }
];
const cubeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/><path class="hidden-edges" d="M12 12V2M12 12l-9 5M12 12l9 5"/></svg>';
const openIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6M21 3l-9 9M15 3h6v6"/></svg>';

const setupSection = document.getElementById('setups');
const ownPage = page === 'setups';
if (setupSection) {
  const heading = ownPage ? 'h1' : 'h2';
  setupSection.innerHTML = `<${heading}><span>Personal</span> <span>infrastructure</span></${heading}>
    <div class="setup-controls">
      <div class="setup-tabs" id="setup-tabs" role="tablist" aria-label="Personal infrastructure">
        ${setups.map(({id, name}, index) => `<button type="button" role="tab" id="tab-${id}" aria-controls="setup-panel" aria-selected="${!index}"${index ? ' tabindex="-1"' : ''}>${name}</button>`).join('')}
      </div>
      <div class="setup-options">
        <button type="button" class="setup-switch" id="setup-switch" role="switch" aria-checked="false">3D interactive</button>
        ${ownPage ? '' : `<a class="setup-page" id="setup-page" href="setups.html" target="_blank" rel="noopener" aria-label="Open on its own page" title="Open on its own page">${openIcon}</a>`}
      </div>
    </div>
    <div class="setup-renders" id="setup-renders" role="group" aria-label="3D version" hidden></div>
    <div id="setup-panel" role="tabpanel" aria-labelledby="tab-${setups[0].id}">
      ${setups.map(({id, image, size, phoneSize, alt}, index) => `<picture class="setup-diagram" id="setup-${id}"${index ? ' hidden' : ''}>
        <source media="(max-width:900px)" srcset="${root}assets/diagrams/${image}-phone.svg" width="${phoneSize[0]}" height="${phoneSize[1]}">
        <img src="${root}assets/diagrams/${image}.svg" width="${size[0]}" height="${size[1]}" loading="lazy" decoding="async" alt="${alt}"></picture>`).join('')}
      <div class="setup-stage" id="setup-stage" hidden></div>
      <div class="setup-links" id="setup-links"></div>
      <p class="setup-caption" id="setup-caption" aria-live="polite"></p>
    </div>`;
}

if (setupSection && globalThis.window) {
  const byId = id => document.getElementById(id);
  const tabs = [...byId('setup-tabs').children];
  const toggle = byId('setup-switch');
  const renderButtons = byId('setup-renders');
  const stage = byId('setup-stage');
  const small = matchMedia('(max-width: 700px)');
  const params = new URLSearchParams(location.search);
  // The article is already on this page, so only other links are needed here.
  const linksOf = ({links}) => links.filter(({href}) => !ownPage || !href.startsWith('setups.html'));
  const chosen = {};
  let setup = setups.find(({id}) => id === params.get('setup')) || setups[0];
  let interactive = false;
  let scene;
  let mounted;
  let request = 0;

  const renders = () => small.matches ? setup.phoneRenders : setup.renders;
  const render = () => renders().includes(chosen[setup.id]) ? chosen[setup.id] : renders()[0];

  const show = message => {
    const view = interactive ? render() : 'diagram';
    tabs.forEach((tab, index) => {
      const selected = setups[index] === setup;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
      byId(`setup-${setups[index].id}`).hidden = !selected || interactive;
    });
    toggle.setAttribute('aria-checked', interactive);
    byId('setup-panel').setAttribute('aria-labelledby', `tab-${setup.id}`);
    byId('setup-caption').textContent = message || '';
    byId('setup-links').innerHTML = interactive ? '' : linksOf(setup).map(({label, href}) => `<a href="${href}">${label}${openIcon}</a>`).join('');
    renderButtons.hidden = !interactive || renders().length < 2;
    renderButtons.innerHTML = renders().map((id, index) => `<button type="button" data-render="${id}" aria-pressed="${id === view}" aria-label="3D version ${index + 1}">${cubeIcon}#${index + 1}</button>`).join('');
    stage.hidden = !interactive;
    stage.dataset.version = view;
    document.querySelectorAll('[data-article]').forEach(article => { article.hidden = article.dataset.article !== setup.id; });
    const link = byId('setup-page');
    if (link) link.href = `setups.html?setup=${setup.id}&view=${view}`;
    if (ownPage) history.replaceState(null, '', `?setup=${setup.id}&view=${view}`);
  };

  const unmount = () => {
    scene?.destroy();
    scene = mounted = undefined;
    stage.replaceChildren();
  };

  // The 3D code is fetched only when 3D is switched on, so it never delays the page.
  const update = async () => {
    show();
    const wanted = interactive ? render() : undefined;
    if (wanted && wanted === mounted) return scene?.setScene(setup.id);
    const current = ++request;
    unmount();
    mounted = wanted;
    stage.dataset.loading = Boolean(wanted);
    if (!wanted) return;
    try {
      const {mount} = await import(`./assets/infra/${wanted}/main.js`);
      if (current !== request) return;
      scene = mount(stage, {scene: setup.id, links: Object.fromEntries(setups.map(item => [item.id, linksOf(item).map(link => ({...link, icon: openIcon}))]))});
      stage.dataset.loading = false;
    } catch (error) {
      if (current !== request) return;
      console.error(error);
      unmount();
      interactive = false;
      show("The 3D view couldn't start in this browser, so here is the diagram.");
    }
  };

  const chooseSetup = next => {
    setup = next;
    update();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => chooseSetup(setups[index]));
    tab.addEventListener('keydown', event => {
      const step = {ArrowRight: 1, ArrowLeft: -1}[event.key];
      if (!step) return;
      const next = (index + step + tabs.length) % tabs.length;
      chooseSetup(setups[next]);
      tabs[next].focus();
    });
  });
  toggle.addEventListener('click', () => {
    interactive = !interactive;
    update();
  });
  renderButtons.addEventListener('click', event => {
    const id = event.target.closest('button')?.dataset.render;
    if (!id) return;
    chosen[setup.id] = id;
    update();
    renderButtons.querySelector(`[data-render=${id}]`).focus();
  });
  small.addEventListener('change', update);

  const asked = params.get('view');
  show();
  if (asked && asked !== 'diagram') {
    const start = () => {
      chosen[setup.id] = asked;
      interactive = true;
      update();
    };
    if (document.readyState === 'complete') start();
    else addEventListener('load', start, {once: true});
  }
}

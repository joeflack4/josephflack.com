const projects = [
  {
    name: 'Winnowbox', category: 'Productivity', summary: 'AI-assisted email organization',
    image: 'winnowbox.webp', alt: 'Winnowbox inbox grouped by label',
    description: 'Winnowbox groups Gmail messages by label. You can review a suggested label before applying it, then run your own Claude skills directly from a message.',
    repo: 'joeflack4/winnowbox', action: 'Open Winnowbox'
  },
  {
    name: 'MultiPaaS', category: 'Infrastructure', summary: 'Permission-aware agent infrastructure',
    image: 'multipaas.png', alt: 'MultiPaaS demo dashboard with agent runs, approvals and costs',
    description: 'MultiPaaS gives each app its own agent service, database and keys. Teams can set spending limits, require human approval for specific actions and trace the steps behind a failed run.',
    repo: 'joeflack4/MultiPaaS', restricted: true, live: 'multipaas-demo', action: 'View demo (sign-in required)'
  },
  {
    name: 'VizPilot', category: 'Data visualization', summary: 'Explore data through guided visualization',
    image: 'vizpilot.png', alt: 'VizPilot assistant refining a population chart by continent',
    description: 'Upload a dataset and VizPilot suggests charts that suit its columns. You can change the grouping or measure yourself, or ask the assistant to make the same edit in plain language.',
    repo: 'jiggie-labs/vizpilot', action: 'Try VizPilot'
  },
  {
    name: 'SpeechCraft', category: 'Games / AI', summary: 'A conversational, creative multiplayer world',
    image: 'speechcraft.jpg', alt: 'A landscape built from blocks in SpeechCraft',
    description: 'SpeechCraft is a multiplayer voxel sandbox. Players can describe what they want to build to an in-game helper, which turns their words into a sequence of actions in the shared world.',
    repo: 'joeflack4/speech-craft', live: 'speech-craft-wiki', action: 'Visit the player wiki'
  },
  {
    name: 'CarePath', category: 'Health tech', summary: 'AI-powered health record experience',
    image: 'carepath.png', alt: 'CarePath growth chart inside a health record',
    description: 'CarePath brings growth charts, lab results and an AI assistant into a patient record. Clinicians can review proposed changes to lab data and inspect what an agent did before approving its work.',
    repo: 'joeflack4/CarePath', action: 'Explore the demo'
  },
  {
    name: 'Seekr', category: 'Productivity', summary: 'A smarter job search workflow',
    image: 'seekr.png', alt: 'Seekr map of job postings grouped into role families',
    description: 'Seekr turns a list of job postings into a map of related roles. Import a spreadsheet or connect a Google Sheet to search postings, compare skill requirements and decide what to learn next.',
    repo: 'joeflack4/job-hunt', restricted: true, action: 'Open Seekr'
  }
];

const grid = document.getElementById('grid');
const page = grid.dataset.page;
function renderProject(project) {
  const {name, category, summary, image, alt, description, repo, restricted, live, action} = project;
  const slug = name.toLowerCase();
  const preview = `<img src="assets/${image}" alt="${alt}">`;
  if (!page) {
    return `<article class="card"><a href="${slug}.html">
      <div class="thumb">${preview}</div>
      <div class="cardtext"><span class="category">${category.toUpperCase()}</span>
      <h3>${name}</h3><p>${summary}</p></div></a></article>`;
  }
  const listing = page === 'projects';
  const heading = listing ? `<h2>${name} →</h2>` : `<h1>${name}</h1>`;
  const content = `<p class="eyebrow">${category.toUpperCase()}</p>${heading}
    ${preview}<p class="description">${description}</p>`;
  return `<article class="detail">
    ${listing ? `<a class="entry" href="${slug}.html">${content}</a>` : content}
    <div class="actions">
      <a class="btn" href="https://jf4.dev/${live || slug}">${action}</a>
      <a class="btn secondary" href="https://github.com/${repo}">GitHub${restricted ? ' (private)' : ''}</a>
    </div></article>`;
}

grid.innerHTML = projects
  .filter(project => !page || page === 'projects' || project.name.toLowerCase() === page)
  .map(renderProject).join('');

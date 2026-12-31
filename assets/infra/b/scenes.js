// The three systems: what is in them, how the parts connect, and what each panel says.
//
// nodes  id: {shape, color, p: [x, y, z], m: phone position, r: size, part, name, tag}. A node without a name has no button.
//        `minor` hides the name until the part is in focus, `quiet` always, and `beside` puts it to the right. A `sign` is only a name. `room` is the radius to keep in view, for a long name.
// links  'from>to': {color, bend: [x, y, z], dash}. A signal can travel a link both ways.
// parts  in reading order: title, kicker, text, facts, path (the node ids that its work passes through), frame (what the camera takes in; 'block' is the whole frame),
//        demo (steps to click through; `front` brings one of the block's devices forward, `sweep` lets Mission Control scan,
//        `hold` keeps a signal waiting at a part, `lose` takes a part away, `join` brings the planned links to life)
// story  the signals that run by themselves
// block  the frame that three devices share. zone: the dashed area for context. helm: the Kubernetes floor, with Kafka's topics round its hub

const TEAL = 'teal', AMBER = 'amber', VIOLET = 'violet', INK = 'ink';

const INSIDE = ['general', 'p1', 'p2', 'p3', 's1', 's2', 's3'], CONTEXT = ['kb', 'skills', 'mcp', 'rag', 'docs'];
const fork = '<a href="https://github.com/joeflack4/mission-control-center">my fork</a>';
const board = (number, name) => `<a href="https://github.com/users/joeflack4/projects/${number}">${name}</a>`;

const agentic = {
  view: {yaw: .3, pitch: .17}, phoneView: {yaw: .12, pitch: .12},
  haze: [['general', TEAL, .09, .6], ['s2', AMBER, .05, .5], ['mcp', VIOLET, .12, .5]],
  summary: 'Joe’s agentic dev setup. A laptop, a desktop and the cloud each run the same thing: a general orchestrator hands work to one orchestrator per project, and each starts sub-agents. Context engineering feeds them with a knowledge base, skills, MCP, RAG and docs. A phone with the Claude and ChatGPT apps, schedules and an A2A link to collaborators reach them from outside. Mission Control and project boards show the work.',
  bounds: [[-8.6, 9, 1, .2], [8.6, 9, 1, .2], [0, -7.9, 1, .2]],
  block: {
    devices: ['laptop', 'desktop', 'cloud'], inside: INSIDE, at: [0, -.1], size: [17.2, 7.8, 1.6], gap: 3.4, tab: [.75, 2, 1.05],
    phone: {at: [0, 1.3], size: [11, 9.6, 1.4], gap: 2.4, tab: [.6, 1.7, .9]}
  },
  zone: {node: 'context', at: [0, 7.45, 0], size: [17.2, 2.7, 2.2], phone: {at: [0, 10.2, 0], size: [11, 2.6, 1.8]}},
  nodes: {
    laptop: {shape: 'laptop', p: [-1.75, 4.36, 0], m: [-3.5, 6.6, 0], r: .42, part: 'devices', name: 'Laptop', beside: true, steady: true},
    desktop: {shape: 'monitor', p: [2.05, 4.42, 0], m: [-.4, 6.66, 0], r: .37, part: 'devices', name: 'Desktop', beside: true, steady: true},
    cloud: {shape: 'cloud', p: [5.75, 4.32, 0], m: [2.8, 6.6, 0], r: .5, part: 'devices', name: 'Cloud', beside: true, steady: true},
    phone: {shape: 'phone', p: [-13.6, 2.7, .6], m: [-4.1, -6.1, 0], r: .95, color: INK, part: 'phone', name: 'Phone'},
    claude: {shape: 'claude', p: [-15.1, -.1, .8], m: [-5.4, -8.1, 0], r: .46, color: AMBER, part: 'phone', name: 'Claude'},
    chatgpt: {shape: 'openai', p: [-11.9, -.1, .8], m: [-2.6, -8.1, 0], r: .46, color: INK, part: 'phone', name: 'ChatGPT'},
    schedules: {shape: 'calendar', p: [-13.6, -3.1, .6], m: [0, -6.1, 0], r: .95, color: INK, part: 'schedules', name: 'Schedules'},
    general: {shape: 'mind', p: [-5.6, .1, 0], m: [0, 3.9, 0], r: 1.15, color: TEAL, part: 'general', name: 'General orchestrator'},
    p1: {shape: 'planner', p: [.3, 2.35, -.2], m: [-3.5, .6, 0], r: .8, color: TEAL, part: 'projects', name: 'Project orchestrators', quiet: true},
    p2: {shape: 'planner', p: [.9, .15, .3], m: [0, .3, .4], r: .8, color: TEAL, part: 'projects', name: 'Project orchestrators', quiet: true},
    p3: {shape: 'planner', p: [.3, -2.05, -.2], m: [3.5, .6, 0], r: .8, color: TEAL, part: 'projects', name: 'Project orchestrators'},
    s1: {swarm: 3, p: [5.6, 2.35, 0], m: [-3.5, -2, 0], r: .95, color: AMBER, part: 'helpers', name: 'Sub-agents', quiet: true, from: 'p1'},
    s2: {swarm: 3, p: [6.2, .15, .2], m: [0, -2.2, .4], r: .95, color: AMBER, part: 'helpers', name: 'Sub-agents', quiet: true, from: 'p2'},
    s3: {swarm: 3, p: [5.6, -2.05, 0], m: [3.5, -2, 0], r: .95, color: AMBER, part: 'helpers', name: 'Sub-agents', from: 'p3'},
    context: {zone: true, sign: true, p: [-8.4, 8.8, 1.1], m: [-5.5, 11.5, .9], r: .3, color: VIOLET, part: 'context', name: 'Context engineering'},
    kb: {shape: 'books', p: [-6.4, 7.65, 0], m: [-4.2, 10.4, 0], r: .72, color: VIOLET, part: 'kb', name: 'KB'},
    skills: {shape: 'wrench', p: [-3.2, 7.65, 0], m: [-2.1, 10.4, 0], r: .78, color: VIOLET, part: 'skills', name: 'Skills'},
    mcp: {shape: 'plug', p: [0, 7.65, 0], m: [0, 10.4, 0], r: .72, color: VIOLET, part: 'mcp', name: 'MCP'},
    rag: {shape: 'lens', p: [3.2, 7.65, 0], m: [2.1, 10.4, 0], r: .78, color: VIOLET, part: 'rag', name: 'RAG'},
    docs: {shape: 'pages', p: [6.4, 7.65, 0], m: [4.2, 10.4, 0], r: .62, color: VIOLET, part: 'docs', name: 'Docs'},
    watch: {shape: 'observatory', p: [-4.4, -6.3, 1.6], m: [-2.4, -10.9, 1], r: 1.1, color: TEAL, part: 'watch', name: 'Mission Control'},
    boards: {shape: 'kanban', p: [4, -6.3, 1.6], m: [2.6, -10.9, 1], r: 1, color: TEAL, part: 'boards', name: 'Project boards'},
    port: {shape: 'port', p: [8.6, .1, 0], m: [4.4, -3.5, 0], r: .3, color: TEAL, part: 'others', steady: true},
    others: {shape: 'people', p: [13.8, .1, .4], m: [4.1, -6.1, 0], r: 1.15, color: INK, part: 'others', name: 'Collaborators'}
  },
  links: {
    'phone>general': {dash: 10, bend: [0, .5, .6]}, 'schedules>general': {dash: 10, bend: [0, -.6, .6]},
    'claude>phone': {}, 'chatgpt>phone': {},
    'kb>general': {color: VIOLET, dash: 14, bend: [-.5, 0, .9]}, 'skills>general': {color: VIOLET, dash: 14, bend: [-.7, .2, .9]}, 'mcp>general': {color: VIOLET, dash: 15, bend: [-1.2, .5, .9]},
    'rag>general': {color: VIOLET, dash: 17, bend: [-1.8, .9, .9], faint: true}, 'docs>general': {color: VIOLET, dash: 19, bend: [-2.4, 1.3, .9], faint: true},
    'general>p1': {color: TEAL, bend: [0, .6, 0]}, 'general>p2': {color: TEAL, bend: [0, 0, .4]}, 'general>p3': {color: TEAL, bend: [0, -.6, 0]},
    'p1>s1': {color: AMBER, bare: true}, 'p2>s2': {color: AMBER, bare: true}, 'p3>s3': {color: AMBER, bare: true},
    'general>watch': {color: TEAL, dash: 10, bend: [-.4, 0, .5]}, 'p3>boards': {color: TEAL, dash: 7, bend: [.4, 0, .6], phoneBend: [2.4, 0, 0]},
    'others>port': {color: TEAL, dash: 7}
  },
  parts: {
    devices: {
      title: 'Laptop, desktop and cloud', kicker: 'One setup, three places', hint: 'Each runs the same thing', at: 'laptop',
      frame: ['laptop', 'desktop', 'cloud', 'block', ...INSIDE],
      text: ['I run coding agents on a laptop, a desktop and in the cloud, and each one has the same setup: a general orchestrator, project orchestrators and sub-agents.', 'So each frame here holds the same system. Everything outside the frames is shared by all three.'],
      facts: [['Kept the same', 'One of my skills keeps the others the same on every computer'], ['Shared', 'Context, schedules, Mission Control and the project boards']],
      path: INSIDE.slice(1, 4).map((id, i) => ['general', id, `s${i + 1}`, id, 'general']),
      demo: {
        title: 'Compare the three', frame: ['laptop', 'desktop', 'cloud', 'block', ...INSIDE],
        steps: [
          {button: 'Laptop', say: 'On the laptop, a general orchestrator hands work to project orchestrators, and they start sub-agents.', front: 'laptop', run: ['general', 'p1', 's1', 'p1', 'general']},
          {button: 'Desktop', say: 'The desktop comes forward, and it’s the same system inside.', front: 'desktop', run: ['general', 'p2', 's2', 'p2', 'general']},
          {button: 'Cloud', say: 'The cloud too. The place changes, and the way of working doesn’t.', front: 'cloud', run: ['general', 'p3', 's3', 'p3', 'general']}
        ]
      }
    },
    general: {
      title: 'General orchestrator', kicker: 'On every device', hint: 'Takes requests and passes them on',
      text: ['It takes a request, works out which project it belongs to and passes it on to that project’s orchestrator.', 'Requests can come from me, from a schedule or through another agent. One that comes through another agent doesn’t count as my approval.'],
      facts: [['Loads first', 'The context that the job needs, and nothing more'], ['More', '<a href="https://github.com/joeflack4/personal-projects/blob/main/docs/agent-setup.md">My agent setup notes</a>']],
      path: [['phone', 'general', 'p1', 's1', 'p1', 'general', 'phone'], ['schedules', 'general', 'p3', 's3', 'p3', 'general'], ['skills', 'general'], ['general', 'watch']],
      demo: {
        title: 'Follow one task', frame: ['phone', ...INSIDE],
        steps: [
          {button: 'Send a request', say: 'I ask from my phone. A schedule can start work too, without me.', frame: ['phone', 'schedules', 'general', 'p2'], runs: [['phone', 'general'], ['schedules', 'general']]},
          {button: 'Load the context', say: 'The agent loads what this job needs: here a skill, a guide and a note. The rest stays where it is.', frame: ['kb', 'skills', 'docs', 'general'], runs: [['skills', 'general'], ['docs', 'general'], ['kb', 'general']]},
          {button: 'Hand out the work', say: 'The project’s orchestrator plans the work, and its sub-agents each do one job.', frame: ['block', ...INSIDE], run: ['general', 'p3', 's3'], burst: 3},
          {button: 'Update the board', say: 'The results are checked, and the issue moves along on the project’s board.', frame: ['p3', 's3', 'boards', 'general'], run: ['s3', 'p3', 'boards'], burst: 3},
          {button: 'See it in Mission Control', say: 'Mission Control shows which agents ran, what they cost and what still needs me.', frame: ['watch', 'boards', 'block', ...INSIDE], run: ['general', 'watch'], sweep: true}
        ]
      }
    },
    projects: {
      title: 'Project orchestrators', kicker: 'One for each project', hint: 'Plan, hand out work, check results', at: 'p2',
      text: ['Each project has its own orchestrator that plans, hands out work and checks the results.', 'Two agents never edit the same files at once. They take turns, or work in separate copies of the repo.'],
      facts: [['The plan', 'One file with the decisions, the order of work and who does what'], ['Progress', 'Issues on the project’s board']],
      path: [['general', 'p1', 's1', 'p1', 'general'], ['general', 'p2', 's2', 'p2', 'general'], ['general', 'p3', 's3', 'p3', 'boards']]
    },
    helpers: {
      title: 'Sub-agents', kicker: 'Short-lived helpers', hint: 'One job each, then gone', at: 's2',
      text: ['Each does one job, such as building a feature, testing it or looking something up. Several run at the same time, then they’re gone.', 'They leave notes for each other in files, because a long conversation gets summarized and loses details.'],
      facts: [['On their own', 'Reading, research, drafts, and code changes that pass their tests'], ['Only with my yes', 'Contacting people, spending money, deleting things, or anything hard to undo'], ['Backstop', 'Hooks block some mistakes outright, so they don’t depend on an agent remembering a rule']],
      path: [['p2', 's2', 'p2'], ['p1', 's1', 'p1'], ['p3', 's3', 'p3']]
    },
    context: {
      title: 'Context engineering', kicker: 'What agents know', hint: 'Five sources, loaded only when needed', frame: [...CONTEXT, 'general'],
      text: ['An agent is only as good as what it knows when it starts.', 'I spread that knowledge over several sources, so that each agent loads what its job needs and nothing more. Choose one to see what it holds.'],
      facts: [['Look things up', 'KB, RAG and docs'], ['Know how', 'Skills, and the standing instructions in <code>AGENTS.md</code>'], ['Reach other services', 'MCP']],
      path: CONTEXT.map(id => [id, 'general'])
    },
    kb: {
      title: 'Knowledge base', kicker: 'Context engineering', hint: 'My notes, plans and backlog', frame: ['kb', 'general'],
      text: ['My notes, plans and backlog live mainly in WorkFlowy, where agents can look things up.', 'I’m also integrating Dynalist and Obsidian.'],
      facts: [['Holds', 'Notes, plans and the backlog'], ['Reached through', 'WorkFlowy’s MCP connection, which runs locally']],
      path: [['kb', 'general']]
    },
    skills: {
      title: 'Skills', kicker: 'Context engineering', hint: 'Instructions for tasks that come back', frame: ['skills', 'general'],
      text: ['A skill is a set of instructions for a task that comes back. A typical one covers a single job from start to finish.', 'One skill keeps the others the same on every computer.'],
      facts: [['How many', 'About 50'], ['Examples', 'Record a demo video of an app, upload a video to YouTube, file an issue in the right repo, or speak a short alert on my computer and phone']],
      path: [['skills', 'general']]
    },
    mcp: {
      title: 'MCP', kicker: 'Context engineering', hint: 'Connects agents to other services', frame: ['mcp', 'general'],
      text: ['The Model Context Protocol connects agents to other services, so they can read and act there.', 'Most of my connections run in the cloud. WorkFlowy’s runs locally.'],
      facts: [['Google', 'Gmail, Drive, Docs, Sheets and Calendar'], ['Also', 'Todoist, Notion and WorkFlowy']],
      path: [['mcp', 'general', 'mcp']]
    },
    rag: {
      title: 'RAG', kicker: 'Context engineering', hint: 'Finds the right passage, or fresh data', frame: ['rag', 'general'],
      text: ['<a href="carepath.html">CarePath</a> has retrieval in the classic sense: its guideline search finds passages in public documents by meaning.', 'I also use a more dynamic form. Agents call the APIs of my own apps and get current data at the moment they need it, instead of searching a copy.'],
      facts: [['Classic', 'LangGraph and pgvector, in CarePath'], ['Dynamic', 'Live calls to my own apps’ APIs']],
      path: [['general', 'rag', 'general']]
    },
    docs: {
      title: 'Docs and AGENTS.md', kicker: 'Context engineering', hint: 'Guides and standing instructions', frame: ['docs', 'general'],
      text: ['Longer guides are plain files, kept in each repo and in one shared folder. Skills and <code>AGENTS.md</code> files link to them, so an agent opens a guide only when the task calls for it.', '<code>AGENTS.md</code> holds the standing instructions that agents read before they start. Claude Code calls its version <code>CLAUDE.md</code>.'],
      facts: [['Root', 'Rules for every project, such as when to ask me first'], ['Repo', 'How to run, test and deploy that project'], ['Folder', 'Details for one part of a larger repo, such as <a href="genonaut.html">Genonaut</a>’s frontend, database or tests']],
      path: [['docs', 'general']]
    },
    phone: {
      title: 'Phone', kicker: 'Outside the devices', hint: 'The Claude and ChatGPT apps', frame: ['phone', 'claude', 'chatgpt', 'general'],
      text: ['From my phone, I use the Claude and ChatGPT apps. The phone itself doesn’t run agents. It’s how I reach them when I’m away from a computer.', 'An agent that gets stuck speaks a short message on my computer and phone, and only when it needs me.'],
      facts: [['Apps', 'Claude and ChatGPT'], ['Alerts', 'Short and spoken, from a skill']],
      path: [['claude', 'phone', 'general', 'phone'], ['chatgpt', 'phone']]
    },
    schedules: {
      title: 'Schedules', kicker: 'Work that starts without me', hint: 'Agents that start on time, by themselves', frame: ['schedules', 'general'],
      text: ['Scheduled agents sync files between computers, check how much of my GitHub Actions quota is used, and collect ideas for articles and videos.', 'A job that could run on two computers is claimed by one of them first, so that it runs only once.'],
      facts: [['Runs', 'On the computers and in the cloud']],
      path: [['schedules', 'general', 'p3', 's3', 'p3', 'general']]
    },
    others: {
      title: 'Collaborators', kicker: 'Outside my setup', hint: 'Other people’s agents, over A2A', frame: ['others', 'port'],
      text: ['Agent-to-agent (A2A) links are for working with other people’s agents.', 'A request that arrives through another agent doesn’t count as my approval.'],
      facts: [['Still waits for me', 'Anything that spends money, contacts people or is hard to undo']],
      path: [['others', 'port', 'others']]
    },
    watch: {
      title: 'Mission Control', kicker: 'Sees every agent', hint: 'What’s running, and what it costs', frame: ['watch', 'block', ...INSIDE],
      text: ['Mission Control shows what all these agents are doing: which sessions are running, which sub-agents they started, what needs me and what it costs.', `I use ${fork} of the open-source <a href="https://github.com/builderz-labs/mission-control">Mission Control by Builderz Labs</a>.`],
      facts: [['My fork adds', 'This tree of agents, the cost of each skill, and checks on what agents say they finished']],
      path: [['general', 'watch'], ['general', 'p1', 's1'], ['general', 'p2', 's2'], ['general', 'p3', 's3']]
    },
    boards: {
      title: 'Project boards', kicker: 'One list for each project', hint: 'Where agents pick up the next task', frame: ['boards', 'p3', 's3'],
      text: ['Every project has a GitHub board. Agents file what they find as issues, with a priority and an effort, and move them along as they work.', 'That gives me one ordered list for each project, and gives agents a place to pick up the next task.'],
      facts: [['Examples', `${board(19, 'CarePath')}, ${board(23, 'MultiPaaS')} and ${board(32, 'SpeechCraft')}`]],
      path: [['s3', 'p3', 'boards', 'p3', 's3']]
    }
  },
  tag: [{on: 'others>port', at: .56, text: 'A2A'}],
  story: [
    {run: ['phone', 'general', 'p1', 's1', 'p1', 'general', 'phone'], every: 9, wait: 1.5},
    {run: ['schedules', 'general', 'p2', 's2', 'p2', 'general'], every: 10, wait: 4},
    {run: ['general', 'p3', 's3', 'p3', 'boards'], every: 8, wait: 3},
    {run: ['skills', 'general'], every: 7, wait: 2.5}, {run: ['kb', 'general'], every: 9, wait: 5}, {run: ['docs', 'general'], every: 10, wait: 7}, {run: ['general', 'mcp', 'general'], every: 11, wait: 8.5}, {run: ['general', 'rag', 'general'], every: 13, wait: 10},
    {run: ['general', 'watch'], every: 6, wait: 5.5}, {run: ['others', 'port', 'others'], every: 7, wait: 4}
  ]
};

// Each app is a small system of its own, turning round the models that they all share
function appSystem(id, name, angle, phoneAt, shape, store, storeName) {
  const out = [Math.cos(angle), Math.sin(angle)], [x, y] = phoneAt, side = x < 0 ? -1 : 1;
  // Outward from the middle, up, and round the circle
  const at = (radius, up, along = 0) => [(out[0] * radius - out[1] * along) * 1.22, up + (angle > Math.PI ? 1.5 : 0), out[1] * radius + out[0] * along];
  const turn = angle > Math.PI ? 1 : out[0] < 0 ? -1 : 1;
  return {
    [id]: {shape, p: at(8.8, 3.3), m: [x, y + 1.7, 0], r: 1.4, color: TEAL, part: id, name, big: true},
    [`${id}-back`]: {shape: 'server', p: at(8.8, .1), m: [x + side * .5, y - .9, .6], r: .78, color: TEAL, part: id, name: 'Backend', minor: true},
    [`${id}-data`]: {shape: store, p: at(10.4, -.2, turn * -2), m: [x + side * 1.4, y + .3, -2.4], r: .74, color: TEAL, part: id, name: storeName, minor: true},
    [`${id}-node`]: {shape: 'crystal', p: at(5.2, -1), m: [x - side * 2.6, y - 1.7, .8], r: .95, color: AMBER, part: 'node', name: 'MultiPaaS node', quiet: id === 'speechcraft'},
    [`${id}-gauge`]: {shape: 'gauge', p: at(6.4, -2.9, turn * 1.9), m: [x - side * .3, y - 3.1, 1.8], r: .7, color: AMBER, part: 'control', name: 'Control center', quiet: id === 'speechcraft'}
  };
}
function appLinks(id, jev) {
  return {
    [`${id}>${id}-back`]: {color: TEAL}, [`${id}-back>${id}-data`]: {color: TEAL},
    [`${id}-back>${id}-node`]: {color: AMBER, bend: [0, -.5, 0]}, [`${id}-node>${id}-gauge`]: {color: AMBER, dash: 6},
    [`${id}-node>llm`]: {color: VIOLET, bend: [0, -.6, 0]}, ...(jev && {[`${id}-back>jev`]: {color: VIOLET, ...(jev === 'optional' && {dash: 8}), bend: [0, 1, 0], phoneBend: [0, 1.4, -2.5]}})
  };
}
const loop = id => [id, `${id}-back`, `${id}-node`, 'llm', `${id}-node`, `${id}-back`, id];

const apps = {
  view: {yaw: .1, pitch: .36}, phoneView: {yaw: .12, pitch: .16}, free: true,
  haze: [['llm', VIOLET, .13, .55], ['carepath-node', AMBER, .04, .5], ['vizpilot', TEAL, .07, .6]],
  disc: {radii: [3, 6, 9.4, 13], y: -4.8},
  summary: 'The shared pattern behind Joe’s agent-powered apps. VizPilot, CarePath and SpeechCraft each have a frontend, a backend, a data store and their own MultiPaaS node with a control center. The nodes call a language model on Hugging Face, and CarePath, and SpeechCraft when it’s set up, also ask the Jev decision model. GitHub Actions deploys the live apps to Google Cloud Run. Terraform builds CarePath’s AWS side, which the other two don’t have.',
  nodes: {
    ...appSystem('vizpilot', 'VizPilot', 2.62, [-1.9, 7.6], 'charts', 'postgres', 'Postgres'),
    ...appSystem('carepath', 'CarePath', .52, [1.9, 0.2], 'pulse', 'postgres', 'Postgres'),
    ...appSystem('speechcraft', 'SpeechCraft', 4.5, [-1.9, -7.6], 'voxels', 'island', 'Worlds'),
    llm: {shape: 'huggingface', p: [-.6, -1.1, 1.4], m: [-3.7, 1.6, -1.5], r: 1.5, color: VIOLET, part: 'llm', name: 'LLM', tag: 'Hugging Face'},
    jev: {shape: 'chooser', p: [3.3, 1, -2.4], m: [3.9, -4.4, -1.5], r: 1, color: VIOLET, part: 'jev', name: 'Jev'},
    actions: {shape: 'actions', p: [.5, -3.6, 8.6], m: [-3.6, -13.4, 1], r: .95, color: TEAL, part: 'actions', name: 'GitHub Actions', tag: 'Cloud Run'},
    terraform: {shape: 'terraform', p: [13.8, -2.4, 6.2], m: [2, -13.4, 1], r: .85, color: INK, part: 'terraform', name: 'Terraform', tag: 'AWS, only for CarePath'}
  },
  links: {...appLinks('vizpilot'), ...appLinks('carepath', true), ...appLinks('speechcraft', 'optional'),
    'actions>vizpilot-back': {dash: 16, bend: [-1.5, -1, 1.6]}, 'actions>carepath-back': {dash: 13, bend: [1.5, -1.2, 1]}, 'actions>speechcraft-back': {dash: 24, bend: [-1.6, -1.6, 0], faint: true},
    'terraform>carepath-back': {dash: 9, bend: [0, -.6, .6]}
  },
  parts: {
    vizpilot: {
      title: 'VizPilot', kicker: 'Data visualization', hint: 'Shape charts by clicking or asking',
      text: ['Shape charts of your own data by clicking, or by asking an assistant. Its changes are the same actions as your clicks, and each is a step in a saved history.', 'The assistant runs on VizPilot’s own copy of MultiPaaS.'],
      facts: [['Frontend', 'React, D3 and Observable Plot'], ['Backend', 'Express API in TypeScript'], ['Data', 'Postgres']],
      path: [[...loop('vizpilot')], ['vizpilot-back', 'vizpilot-data']]
    },
    carepath: {
      title: 'CarePath', kicker: 'Health tech demo', hint: 'An agent that fixes rejected lab results',
      text: ['A health-record demo with made-up patients. Its clinic agent looks into a rejected lab result, shows its evidence and asks staff to approve a fix.', 'Then the record is checked, to see that the fix really worked.'],
      facts: [['Frontend', 'React and TypeScript'], ['Backend', 'Python and FastAPI'], ['Second opinion', 'Jev may ask for a person to look at a new lab result. It can’t wave one through']],
      path: [[...loop('carepath')], ['carepath-back', 'jev', 'carepath-back'], ['carepath-back', 'carepath-data']]
    },
    speechcraft: {
      title: 'SpeechCraft', kicker: 'Multiplayer voxel world', hint: 'Build by talking to a small robot',
      text: ['A voxel world you change by talking to Pip, a small lantern robot. Pip picks from a fixed catalogue of actions, and never writes code.', 'Its MultiPaaS node runs a help assistant that answers from the player wiki, with links to its sources.'],
      facts: [['Frontend', 'TypeScript and Three.js'], ['Backend', 'Node.js, with block changes sent over WebSockets'], ['Worlds', 'Saved as JSON files']],
      path: [[...loop('speechcraft')], ['speechcraft-back', 'jev', 'speechcraft-back'], ['speechcraft-back', 'speechcraft-data']]
    },
    node: {
      title: 'MultiPaaS node', kicker: 'The agent service', hint: 'Runs the agent, within the rules', at: 'carepath-node',
      text: ['Each app has its own copy, with its own database and keys. It calls the model, applies the rules, waits for a person where needed, limits the cost and keeps the history.', 'The app keeps its users, its data and its screens.'],
      facts: [['Every tool', 'Is on, off, or set to ask a person first'], ['Way back in', 'A signed, short-lived pass for each run. The app decides what it may read'], ['Built with', 'Python, FastAPI and Pydantic AI']],
      path: [['carepath-back', 'carepath-node', 'llm', 'carepath-node', 'carepath-back'], ['carepath-node', 'carepath-gauge'], ['vizpilot-back', 'vizpilot-node', 'llm', 'vizpilot-node'], ['speechcraft-back', 'speechcraft-node', 'llm', 'speechcraft-node']],
      demo: {
        title: 'Try a risky action', frame: ['carepath', 'carepath-back', 'carepath-data', 'carepath-gauge', 'llm'],
        steps: [
          {button: 'Start a run', say: 'The app’s server asks for a run. The node calls the model, and the model picks a tool.', run: ['carepath', 'carepath-back', 'carepath-node', 'llm', 'carepath-node']},
          {button: 'Use the tool', say: 'This tool is set to ask. The run is saved and stops here until a person decides. Nothing has changed yet.', run: ['carepath-node', 'carepath-gauge'], hold: 'carepath-node'},
          {button: 'Approve it', say: 'The approval continues the run. The node calls the app back with a signed pass for this run.', run: ['carepath-gauge', 'carepath-node', 'carepath-back', 'carepath-data']},
          {button: 'Check it worked', say: 'The app checks the result against its own data, and the node records the outcome.', run: ['carepath-data', 'carepath-back', 'carepath-node', 'carepath-gauge']}
        ]
      }
    },
    control: {
      title: 'Control center', kicker: 'For the people in charge', hint: 'What agents did, and what waits', at: 'carepath-gauge',
      text: ['It answers a few plain questions: is the agent doing its job, what needs a person, what does it cost, and what changed?', 'With the right role, someone can approve or refuse an action, stop a run or pause an agent.'],
      facts: [['Record', 'Keeps who did what'], ['Control across apps', 'Can make an agent’s rules stricter, never looser']],
      path: [['carepath-node', 'carepath-gauge', 'carepath-node'], ['vizpilot-node', 'vizpilot-gauge', 'vizpilot-node'], ['speechcraft-node', 'speechcraft-gauge', 'speechcraft-node']]
    },
    llm: {
      title: 'Language model', kicker: 'Hosted through Hugging Face', hint: 'Does the reading and the wording',
      text: ['One open model does the reading, tool choices and wording for all three apps.', 'Each app’s node has its own spending limits, so a busy agent can’t run up another app’s bill.'],
      facts: [['Model', 'DeepSeek V4.1 Flash'], ['Backup', 'A node can switch to a second provider']],
      path: [['carepath-node', 'llm', 'carepath-node'], ['vizpilot-node', 'llm', 'vizpilot-node'], ['speechcraft-node', 'llm', 'speechcraft-node']]
    },
    jev: {
      title: 'Jev', kicker: 'Decision model', hint: 'Picks from options, and fast',
      text: ['A small model from TypeSafe that picks from a list of options instead of writing text.', 'SpeechCraft can use it to turn what you say into an action from the catalogue; its online copy uses simple offline rules instead. In CarePath it gives a second opinion on new lab results.'],
      facts: [['Speed', 'About 0.1 to 0.2 seconds in SpeechCraft'], ['If it’s unavailable', 'SpeechCraft tries the language model next, and CarePath’s own rules stand']],
      path: [['speechcraft', 'speechcraft-back', 'jev', 'speechcraft-back'], ['carepath-back', 'jev', 'carepath-back']]
    },
    actions: {
      title: 'GitHub Actions', kicker: 'Deploying', hint: 'Puts the live apps on Cloud Run', frame: ['actions', 'vizpilot', 'carepath', 'speechcraft'],
      text: ['The live apps run on Google Cloud Run, and GitHub Actions deploys them.', 'Services scale down when nobody is using them, which keeps small apps cheap.'],
      facts: [['Deploys to', 'Google Cloud Run'], ['Used by', 'All three apps']],
      path: [['actions', 'vizpilot-back', 'vizpilot'], ['actions', 'carepath-back', 'carepath'], ['actions', 'speechcraft-back', 'speechcraft']]
    },
    terraform: {
      title: 'Terraform', kicker: 'Only for CarePath', hint: 'Builds CarePath’s AWS side', frame: ['terraform', 'carepath', 'carepath-back', 'carepath-data'],
      text: ['CarePath also has a larger setup on AWS. Terraform describes its network, its Kubernetes cluster and its databases.', 'All of it can be created for a test and taken down again. VizPilot and SpeechCraft don’t have an AWS side.'],
      facts: [['Builds', 'The network, the Kubernetes cluster and the databases'], ['See it', 'In the CarePath tab above']],
      path: [['terraform', 'carepath-back']]
    }
  },
  story: [
    {run: loop('carepath'), every: 7, wait: 1.4}, {run: loop('vizpilot'), every: 8, wait: 3.2}, {run: loop('speechcraft'), every: 9, wait: 5},
    {run: ['speechcraft', 'speechcraft-back', 'jev', 'speechcraft-back', 'speechcraft-data'], every: 5, wait: 2}, {run: ['carepath-back', 'jev', 'carepath-back'], every: 8, wait: 6},
    {run: ['vizpilot', 'vizpilot-back', 'vizpilot-data', 'vizpilot-back', 'vizpilot'], every: 6, wait: 4}, {run: ['carepath-node', 'carepath-gauge'], every: 7, wait: 5.5},
    {run: ['actions', 'vizpilot-back'], every: 12, wait: 4.5}, {run: ['actions', 'carepath-back'], every: 12, wait: 8.5}, {run: ['actions', 'speechcraft-back'], every: 12, wait: 12.5}, {run: ['terraform', 'carepath-back'], every: 11, wait: 6.5}
  ]
};

// CarePath stands on the Kubernetes helm. Kafka is its hub, what many services share is close to it, and the way in is at the edge
const scale = {
  view: {yaw: .05, pitch: .42}, phoneView: {yaw: .06, pitch: .62}, free: true, swing: .12,
  haze: [['kafka', VIOLET, .15, .5], ['temporal', AMBER, .05, .5], ['data', TEAL, .07, .5]],
  helm: {y: -3.6, wide: 1.25, plate: 10.6, network: 13.2, topics: [{r: 3.2, y: -2.1, color: VIOLET}, {r: 4.1, y: -2.1, color: TEAL}, {r: 5, y: -2.1, color: AMBER}]},
  summary: 'CarePath’s scalable AWS setup, with synthetic data only. Kafka is the hub in the middle: the Hub API publishes lab results, eligibility files and claims to three topics, and Airflow subscribes to them. Dashed boxes mark future services that could publish or subscribe too. Round it on a Kubernetes cluster are the Chat API, the Data API and MongoDB, the agents with Temporal and a worker, and dbt. Two separate Postgres databases, a load balancer and the private network surround the cluster. The browser, CloudFront, which is designed but not deployed, and Amazon Bedrock are at the edge. Terraform builds it.',
  nodes: {
    browser: {shape: 'browser', p: [-17, -1.4, 8.4], r: 1.05, color: INK, part: 'browser', name: 'Browser'},
    edge: {shape: 'edge', p: [-17.4, -0.2, 3.2], r: 1.15, color: TEAL, part: 'edge', name: 'CloudFront', tag: 'designed, not deployed'},
    bucket: {shape: 'bucket', p: [-17.6, 1.2, -2.4], r: .95, color: TEAL, part: 'edge', name: 'Web page (S3)'},
    balancer: {shape: 'balancer', p: [-13.6, -0.4, 0.6], r: 1, color: TEAL, part: 'balancer', name: 'Load balancer'},
    chat: {shape: 'chat', p: [-10.8, 2.2, -5.2], r: 1.1, color: TEAL, part: 'chat', name: 'Chat API'},
    data: {shape: 'chart', p: [-8.8, 0.3, 0.4], r: 1.3, color: TEAL, part: 'data', name: 'Data API', big: true},
    mongo: {shape: 'mongodb', p: [-9.8, -1.3, 5], r: 1.15, color: TEAL, part: 'mongo', name: 'MongoDB'},
    hub: {shape: 'intake', p: [-5, -0.9, 6.6], r: 1.1, color: VIOLET, part: 'hub', name: 'Hub API'},
    kafka: {shape: 'kafka', p: [0, 2.1, 0], r: 2.6, color: VIOLET, part: 'kafka', name: 'Kafka', big: true},
    hl7: {shape: 'flask', p: [-4, -1.3, 0.6], r: .72, color: VIOLET, part: 'topics', name: 'Lab results', steady: true},
    eligibility: {shape: 'card', p: [-0.6, -1.3, 4.2], r: .72, color: TEAL, part: 'topics', name: 'Eligibility', steady: true},
    claims: {shape: 'claim', p: [5.3, -1.3, -2.6], r: .72, color: AMBER, part: 'topics', name: 'Claims', steady: true},
    airflow: {shape: 'airflow', p: [8, 0.1, 3.2], r: 1.25, color: VIOLET, part: 'airflow', name: 'Airflow'},
    dbt: {shape: 'dbt', p: [5.8, -1.3, 7.6], r: 1.05, color: VIOLET, part: 'dbt', name: 'dbt'},
    hubdb: {shape: 'drum', p: [0, -1.4, 11.6], r: 1.15, color: VIOLET, part: 'databases', name: 'Data hub’s Postgres'},
    agent: {shape: 'robot', p: [-5.4, 3.2, -8.4], r: 1, color: AMBER, part: 'agent', name: 'Agent API'},
    temporal: {shape: 'temporal', p: [0, 4.9, -9.6], r: 1.4, color: AMBER, part: 'temporal', name: 'Temporal'},
    worker: {shape: 'gear', p: [6, 3.4, -8], r: 1.1, color: AMBER, part: 'worker', name: 'Worker'},
    casesdb: {shape: 'drum', p: [4.4, 6.6, -13], r: 1.1, color: AMBER, part: 'databases', name: 'Temporal’s Postgres'},
    bedrock: {shape: 'bedrock', p: [13.6, 4, -10.4], r: 1.25, color: AMBER, part: 'bedrock', name: 'Bedrock'},
    next1: {shape: 'future', room: 1.9, p: [11.2, 2.2, -5.4], r: .8, color: INK, part: 'future', name: 'Future service', tag: 'planned'},
    next2: {shape: 'future', room: 1.9, p: [12.2, 0.5, -0.6], r: .8, color: INK, part: 'future', name: 'Future service', tag: 'planned'},
    next3: {shape: 'future', room: 1.9, p: [11.6, -1.2, 4.2], r: .8, color: INK, part: 'future', name: 'Future service', tag: 'planned'},
    helm: {shape: 'helm', p: [-7.6, -2.2, 9.6], r: 1, color: TEAL, part: 'cluster', name: 'Kubernetes (EKS)'},
    network: {sign: true, p: [6.4, -3.6, 11.6], r: .3, color: INK, part: 'network', name: 'AWS private network'},
    terraform: {shape: 'terraform', p: [13.8, -1.8, 8.4], r: 1.1, color: VIOLET, part: 'terraform', name: 'Terraform'},
    registry: {shape: 'freight', p: [16.6, -1.6, 4.8], r: .8, color: TEAL, part: 'registry', name: 'Image registry'},
    secrets: {shape: 'padlock', p: [17.6, -1, 1], r: .8, color: TEAL, part: 'secrets', name: 'Secrets'},
    logs: {shape: 'audit', p: [17.4, -0.2, -3], r: .75, color: TEAL, part: 'logs', name: 'Audit log'}
  },
  links: {
    'browser>edge': {dash: 9}, 'edge>bucket': {dash: 9}, 'edge>balancer': {dash: 8},
    'balancer>chat': {color: TEAL, bend: [0, .9, 0]}, 'balancer>data': {color: TEAL, bend: [0, -.3, .5]}, 'chat>data': {color: TEAL, bend: [.6, .3, 0]}, 'data>mongo': {color: TEAL, bend: [.4, 0, .3]},
    'data>agent': {color: AMBER, bend: [0, 1, -.8]}, 'agent>temporal': {color: AMBER, bend: [0, .5, -.4]}, 'temporal>worker': {color: AMBER, bend: [0, .5, -.4]}, 'temporal>casesdb': {color: AMBER, bend: [0, .4, 0]},
    'worker>bedrock': {color: AMBER, bend: [0, 1.2, 0]}, 'worker>data': {color: AMBER, dash: 22, bend: [0, 4.4, 1]},
    'data>hub': {color: VIOLET, bend: [-.2, 0, 1]}, 'hub>kafka': {color: VIOLET, bend: [0, .6, 0]}, 'kafka>airflow': {color: VIOLET, bend: [0, .7, 0]},
    'hub>hubdb': {color: VIOLET, bend: [-.6, -.2, 1.4]}, 'airflow>dbt': {color: VIOLET, bend: [.8, 0, .4]}, 'dbt>hubdb': {color: VIOLET, bend: [.4, -.2, 1.2]}, 'airflow>hubdb': {color: VIOLET, bend: [-1.6, -.3, 1.4]},
    'kafka>next1': {dash: 14, bend: [0, 1, 0], planned: true}, 'kafka>next2': {dash: 14, bend: [0, .9, 0], planned: true}, 'next3>kafka': {dash: 14, bend: [0, 1.4, 1], planned: true},
    'terraform>registry': {dash: 6, faint: true}
  },
  parts: {
    kafka: {
      title: 'Kafka', kicker: 'The hub', hint: 'Services publish here, and others subscribe',
      text: ['Every record from outside passes through here. The Hub API publishes it to a topic, and Airflow picks it up from there. Neither has to know about the other.', 'So another service could publish or subscribe without a change to the ones that are here.'],
      facts: [['Publisher today', 'The Hub API'], ['Subscriber today', 'Airflow'], ['If a step crashes', 'The message is read again, and the record isn’t loaded twice'], ['Brokers', 'One']],
      path: [['hub', 'kafka', 'airflow']], also: ['hl7', 'eligibility', 'claims'], frame: ['kafka', 'hub', 'airflow'],
      demo: {
        title: 'Follow a lab file', frame: ['data', 'hub', 'kafka', 'airflow'],
        steps: [
          {button: 'Send a file', say: 'The Data API passes on a file of made-up lab messages. Only it may call the Hub API.', frame: ['data', 'hub', 'mongo'], run: ['data', 'hub']},
          {button: 'Store it first', say: 'The Hub API cuts the file into records and stores each one in Postgres, so nothing that it accepted gets lost.', frame: ['hub', 'hubdb'], run: ['hub', 'hubdb'], burst: 3},
          {button: 'Publish it', say: 'Then each record is published to the topic for lab results.', frame: ['hub', 'kafka', 'hl7', 'eligibility', 'claims'], run: ['hub', 'kafka'], burst: 3},
          {button: 'Pick it up', say: 'New messages start an Airflow run: consume, validate, map to FHIR, load.', frame: ['kafka', 'airflow', 'eligibility', 'claims'], run: ['kafka', 'airflow'], burst: 3},
          {button: 'Load and test it', say: 'What passes is loaded into Postgres, and dbt tests the records against each other. A person fixes what fails, and replays it.', frame: ['airflow', 'dbt', 'hubdb'], runs: [['airflow', 'hubdb'], ['airflow', 'dbt', 'hubdb']]}
        ]
      }
    },
    topics: {
      title: 'Three topics', kicker: 'Kafka', hint: 'Lab results, eligibility and claims', at: 'eligibility', frame: ['hl7', 'eligibility', 'claims', 'kafka'],
      text: ['Each kind of health data has a topic of its own, drawn as a ring around Kafka. Messages wait there in order until a subscriber reads them.', 'All of the data is synthetic.'],
      facts: [['Lab results', 'HL7 v2 messages'], ['Eligibility', 'CSV files that say who is covered'], ['Claims', 'X12-style claims, a part of the 837P format']],
      path: [['hub', 'kafka', 'airflow']]
    },
    future: {
      title: 'Future services', kicker: 'Planned, not built', hint: 'Room for more publishers and subscribers', at: 'next2', frame: ['kafka', 'next1', 'next2', 'next3'],
      text: ['These don’t exist yet. They mark where CarePath is meant to grow: new services that publish to Kafka or subscribe to it.', 'Today there is one publisher and one subscriber.'],
      facts: [['Status', 'Planned. Nothing here is built'], ['Why it would be easy', 'A new subscriber reads the same messages, and the Hub API stays as it is']],
      path: [['kafka', 'next1'], ['kafka', 'next2'], ['next3', 'kafka']],
      demo: {
        title: 'Add a future service', frame: ['kafka', 'hub', 'airflow', 'next1', 'next3'],
        steps: [
          {button: 'Today', say: 'One publisher and one subscriber: the Hub API sends, and Airflow reads.', frame: ['hub', 'kafka', 'airflow'], run: ['hub', 'kafka', 'airflow'], burst: 2},
          {button: 'A second subscriber', say: 'A new service would read the same messages at its own pace. Nothing changes for the Hub API or Airflow.', join: true, runs: [['hub', 'kafka', 'airflow'], ['hub', 'kafka', 'next1']]},
          {button: 'A second publisher', say: 'Another could publish messages of its own, for whichever services want them.', join: true, runs: [['next3', 'kafka', 'airflow'], ['next3', 'kafka', 'next1'], ['next3', 'kafka', 'next2']]}
        ]
      }
    },
    hub: {
      title: 'Hub API', kicker: 'Data hub', hint: 'Takes files in and publishes records', frame: ['hub', 'kafka', 'hubdb'],
      text: ['Takes in three kinds of health data and cuts each file into records.', 'It stores every record in Postgres first and publishes it to Kafka second, so nothing that it accepted gets lost.'],
      facts: [['Called by', 'The Data API only'], ['Rejected records', 'A person can fix and replay them, with the old text kept']],
      path: [['data', 'hub', 'kafka'], ['hub', 'hubdb']]
    },
    airflow: {
      title: 'Airflow', kicker: 'Data hub', hint: 'Consume, validate, map, load',
      text: ['New messages start a run with four steps: consume, validate, map to FHIR, load.', 'A record that fails a check waits for a person, with the reason. Each step can safely run twice.'],
      facts: [['Pipelines', 'One for each topic, and one that checks what was loaded'], ['Format', 'FHIR R4, in Postgres']],
      path: [['kafka', 'airflow', 'dbt'], ['airflow', 'hubdb']]
    },
    dbt: {
      title: 'dbt', kicker: 'Data hub', hint: 'Tests what was loaded',
      text: ['Builds typed tables from the FHIR data and tests the rules that span records, such as “every claim has a known patient”.', 'A record that breaks one is taken out again and rejected with the reason.'],
      facts: [['Rules about one record', 'In Python, before loading'], ['Rules between records', 'In dbt, after loading']],
      path: [['airflow', 'dbt', 'hubdb']]
    },
    data: {
      title: 'Data API', kicker: 'App', hint: 'The only door to the record and the agents',
      text: ['Holds the record, the sign-in and the access checks. It’s the only service that may call the Agent API and the Hub API.', 'The agent’s worker comes back here too: its tools are calls to this API, each with a signed pass.'],
      facts: [['Built with', 'Python and FastAPI'], ['Opens the way to', 'MongoDB, the agents and the data hub']],
      path: [['balancer', 'data', 'mongo'], ['chat', 'data'], ['data', 'agent', 'temporal'], ['data', 'hub', 'kafka'], ['worker', 'data']]
    },
    chat: {
      title: 'Chat API', kicker: 'App', hint: 'Answers questions about a record',
      text: ['Answers a patient’s questions from their own record.', 'It asks the Data API for what it needs, and can’t reach the database, the agents or Temporal.'],
      facts: [['Built with', 'Python and FastAPI'], ['Gets data from', 'The Data API only']],
      path: [['balancer', 'chat', 'data', 'mongo', 'data', 'chat', 'balancer']]
    },
    mongo: {
      title: 'MongoDB', kicker: 'App', hint: 'The patient records, all synthetic',
      text: ['Holds the FHIR record, lab messages and chat history as documents. It runs inside the cluster.', 'A network policy decides which services may connect.'],
      facts: [['Reached by', 'The Data API'], ['Patients', 'All made up']],
      path: [['chat', 'data', 'mongo', 'data']]
    },
    agent: {
      title: 'Agent API', kicker: 'Agents', hint: 'Starts cases and passes on decisions',
      text: ['Starts a case as a Temporal workflow, and passes on a person’s decision.', 'It has the same API as the agent service on Cloud Run, so the app doesn’t need to know which one it has.'],
      facts: [['Called by', 'The Data API only'], ['Public', 'No, it’s internal']],
      path: [['data', 'agent', 'temporal']]
    },
    temporal: {
      title: 'Temporal', kicker: 'Agents that can wait', hint: 'Remembers every step of a case',
      text: ['Runs one workflow for each case: ask the model, apply the rules, use a tool, repeat. Every step is saved in Postgres.', 'A step that needs a person waits inside the workflow, for as long as the case’s time limit allows.'],
      facts: [['An approval', 'Names one exact action. A second one changes nothing'], ['If a worker stops', 'The case stays where it is, and carries on when one is back']],
      path: [['data', 'agent', 'temporal', 'worker', 'bedrock', 'worker', 'data'], ['temporal', 'casesdb']],
      demo: {
        title: 'Follow a clinic case', frame: ['agent', 'temporal', 'worker', 'casesdb'],
        steps: [
          {button: 'Start a case', say: 'A lab result was rejected. Staff ask the agent to look into it, and the case starts as a Temporal workflow.', frame: ['data', 'agent', 'temporal'], run: ['data', 'agent', 'temporal', 'casesdb']},
          {button: 'Let the agent look', say: 'A worker takes the next step. It asks the model on Bedrock, then reads the lab’s message through the Data API with a signed pass.', frame: ['temporal', 'worker', 'bedrock', 'data'], run: ['temporal', 'worker', 'bedrock', 'worker', 'data']},
          {button: 'Ask for approval', say: 'The agent has a fix. Changing the record needs a person’s yes, so the case waits inside Temporal.', run: ['worker', 'temporal'], hold: 'temporal'},
          {button: 'Take the worker away', say: 'No worker is running now. The case still waits, with every step kept in Postgres.', run: ['temporal', 'casesdb'], hold: 'temporal', lose: 'worker'},
          {button: 'Approve the fix', say: 'The approval arrives while nothing can act on it. Temporal keeps that too.', frame: ['data', 'agent', 'temporal', 'worker'], run: ['data', 'agent', 'temporal'], hold: 'temporal', lose: 'worker'},
          {button: 'Bring a worker back', say: 'A worker carries on from the same step and makes the approved change, once. The record is checked before the case counts as fixed.', frame: ['temporal', 'worker', 'data', 'mongo'], run: ['temporal', 'worker', 'data', 'mongo']}
        ]
      }
    },
    worker: {
      title: 'Worker', kicker: 'Agents', hint: 'The only one that may call the model',
      text: ['Does the steps: asks the model, applies the rules, and uses the Data API’s tools with short-lived signed passes.', 'The rules run in code, outside the model. “Fixed” is accepted only after the record is checked.'],
      facts: [['Access to the model', 'A role of its own, for one model'], ['Stored AWS keys', 'None']],
      path: [['temporal', 'worker', 'bedrock', 'worker', 'data', 'worker', 'temporal']]
    },
    bedrock: {
      title: 'Amazon Bedrock', kicker: 'The agent’s model', hint: 'Reads the case and picks the next step',
      text: ['Amazon’s hosted models, outside the cluster. The one in use here is Amazon Nova 2 Lite.', 'It picks the next tool. The worker decides whether the rules allow it.'],
      facts: [['Called by', 'The worker only']],
      path: [['worker', 'bedrock', 'worker']]
    },
    databases: {
      title: 'Two Postgres databases', kicker: 'On Amazon RDS', hint: 'One for Temporal, one for the data hub', at: 'hubdb',
      text: ['They’re separate on purpose. One keeps every step of Temporal’s workflows.', 'The other holds the data hub’s records and FHIR data, along with Airflow’s own tables.'],
      facts: [['Temporal’s', 'The state of each case'], ['Data hub’s', 'Records, FHIR resources, dbt’s tables and Airflow’s tables']],
      path: [['temporal', 'casesdb'], ['hub', 'hubdb'], ['airflow', 'hubdb'], ['dbt', 'hubdb']]
    },
    cluster: {
      title: 'Kubernetes on EKS', kicker: 'What everything stands on', hint: 'Network rules and a role for each service',
      frame: ['chat', 'mongo', 'temporal', 'worker', 'dbt', 'next2', 'helm'], also: ['chat', 'data', 'mongo', 'agent', 'temporal', 'worker', 'hub', 'kafka', 'airflow', 'dbt'],
      text: ['The seven-sided floor is one Amazon EKS cluster. Network policies decide which services may talk to each other.', 'Each service has a role of its own and can read only its own secrets.'],
      facts: [['Inside', 'The app, the agents and the data hub'], ['Copies', 'Mostly one of each service. It shows the way, not the scale']],
      path: [['chat', 'data', 'mongo'], ['data', 'agent', 'temporal', 'worker'], ['data', 'hub', 'kafka', 'airflow', 'dbt']]
    },
    network: {
      title: 'AWS private network', kicker: 'The dashed line', hint: 'The cluster and what stands next to it', frame: ['balancer', 'hubdb', 'casesdb', 'next2'],
      text: ['The cluster, the load balancer and both Postgres databases sit in one private network. The load balancer and the databases have no public address.', 'The design lets visitors in through CloudFront only.'],
      facts: [['Inside', 'The cluster, the load balancer and Postgres on RDS']],
      path: [['balancer', 'chat', 'data'], ['balancer', 'data']], also: ['hubdb', 'casesdb', 'helm']
    },
    balancer: {
      title: 'Load balancer', kicker: 'The way in', hint: 'Reaches two services and no others',
      text: ['An internal load balancer that passes each request to the Chat API or the Data API. It can’t reach anything else.', 'The Agent API, Temporal and the data hub stay inside the cluster.'],
      facts: [['Reaches', 'Chat API and Data API'], ['Public address', 'None']],
      path: [['balancer', 'chat', 'data'], ['balancer', 'data']]
    },
    edge: {
      title: 'CloudFront and the web page', kicker: 'Designed, not deployed', hint: 'The public entrance, on paper only', frame: ['browser', 'edge', 'bucket', 'balancer'],
      text: ['CloudFront would be the only public address, for the page and the APIs. The page itself would sit in a private S3 bucket.', 'It’s written in Terraform but was never deployed, so its links are dashed.'],
      facts: [['Status', 'Designed, not deployed']],
      path: [['browser', 'edge', 'balancer'], ['edge', 'bucket']]
    },
    browser: {
      title: 'Browser', kicker: 'Where a request starts', hint: 'The same page on both setups', frame: ['browser', 'edge', 'balancer'],
      text: ['The page is the same React app here and on Google Cloud Run, where the live demo runs. Only settings differ.'],
      facts: [['Data', 'Synthetic, all of it']],
      path: [['browser', 'edge', 'balancer', 'data']]
    },
    terraform: {
      title: 'Terraform', kicker: 'Builds all of it', hint: 'The whole setup, as code',
      text: ['Describes the network, the cluster, the databases and every service, so that all of it can be created and taken down again.', 'Switches choose where the app, the agents and the data hub run: on AWS, or on Google Cloud Run. Only the chosen parts are made.'],
      facts: [['Up and down', 'One command each']],
      path: [['terraform', 'registry']]
    },
    registry: {
      title: 'Image registry', kicker: 'Foundation', hint: 'A container image for each service',
      text: ['A private registry, Amazon ECR, holds an image for each service that runs.', 'The same code runs on Cloud Run, where the live demo is.'],
      facts: [['On AWS', 'Amazon ECR']], path: [['terraform', 'registry']]
    },
    secrets: {
      title: 'Secrets', kicker: 'Foundation', hint: 'Each service reads only its own',
      text: ['Secrets are kept in AWS Parameter Store, and out of Terraform’s state.', 'Each service’s role can read only its own.'],
      facts: [['On AWS', 'Systems Manager Parameter Store']], path: []
    },
    logs: {
      title: 'Audit log', kicker: 'Foundation', hint: 'Who asked the cluster to do what',
      text: ['The cluster’s audit log records who asked it to do what.'],
      facts: [['Kept', 'For 7 days']], path: []
    }
  },
  story: [
    {run: ['hub', 'kafka', 'airflow'], every: 3.6, wait: 1.6}, {run: ['data', 'hub', 'kafka'], every: 7, wait: 3}, {run: ['airflow', 'dbt', 'hubdb'], every: 6, wait: 4.4}, {run: ['airflow', 'hubdb'], every: 7, wait: 6}, {run: ['hub', 'hubdb'], every: 5.5, wait: 2.4},
    {run: ['balancer', 'chat', 'data', 'mongo', 'data', 'chat', 'balancer'], every: 7.5, wait: 2}, {run: ['balancer', 'data', 'mongo'], every: 6, wait: 5},
    {run: ['data', 'agent', 'temporal', 'worker', 'bedrock', 'worker', 'data'], every: 8, wait: 2.8}, {run: ['temporal', 'casesdb'], every: 4.6, wait: 5}, {run: ['terraform', 'registry'], every: 9, wait: 7}
  ]
};
// Windows this narrow show another version. Here the parts only move closer together
for (const node of Object.values(scale.nodes)) node.m = [node.p[0] * .42, node.p[1] - node.p[2] * .75, node.p[2] * .2];

export const scenes = {agentic, apps, scale};

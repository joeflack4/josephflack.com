// The three systems: what is in them, how the parts connect, and what each panel says.
//
// nodes  id: {shape, color, p: [x, y, z], m: phone position, r: size, part, name, tag}. `minor` hides the name until the part is in focus.
// links  'from>to': {color, bend: [x, y, z], dash}. A signal can travel a link both ways.
// parts  in reading order: title, kicker, text, facts, path (the node ids that its work passes through), demo (steps to click through)
// story  the signals that run by themselves

const TEAL = 'teal', AMBER = 'amber', VIOLET = 'violet', INK = 'ink';

const agentic = {
  view: {yaw: -.3, pitch: .24}, phoneView: {yaw: -.12, pitch: .3},
  haze: [['general', TEAL, .1, .6], ['s2', AMBER, .05, .55], ['memory', VIOLET, .08, .5]],
  summary: 'Joe’s agentic dev setup. A phone, a laptop and a desktop reach a general orchestrator. It hands work to one orchestrator per project, and each starts sub-agents. A knowledge base informs them, Mission Control watches them, and an agent-to-agent link reaches collaborators outside the setup.',
  ring: {node: 'watch', radius: 10.8, phoneRadius: 6.9, center: [1.2, -.4, 0], phoneCenter: [0, .6, 0], tilt: .1},
  nodes: {
    phone: {shape: 'phone', p: [-7.4, 2.9, 1.2], m: [-3.9, 8.6, 0], r: .8, part: 'devices', name: 'Phone'},
    laptop: {shape: 'laptop', p: [-8, -.1, 3], m: [0, 9.1, 0], r: .95, part: 'devices', name: 'Laptop'},
    desktop: {shape: 'monitor', p: [-6.6, -3.1, 1.8], m: [3.9, 8.6, 0], r: .95, part: 'devices', name: 'Desktop'},
    general: {shape: 'mind', p: [-1.9, 0, 0], m: [-.9, 4.1, 0], r: 1.35, color: TEAL, part: 'general', name: 'General orchestrator'},
    memory: {shape: 'pages', p: [-.6, 5.3, -3], m: [3.7, 4.5, -2], r: 1.05, color: VIOLET, part: 'memory', name: 'Knowledge base'},
    p1: {shape: 'planner', p: [3.6, 3.3, -2.2], m: [-3.7, -.6, 0], r: 1, color: TEAL, part: 'projects', name: 'Project orchestrators', quiet: true},
    p2: {shape: 'planner', p: [4.7, .1, 1.6], m: [0, -.9, 1.5], r: 1, color: TEAL, part: 'projects', name: 'Project orchestrators'},
    p3: {shape: 'planner', p: [2.6, -3.5, -.8], m: [3.7, -.6, 0], r: 1, color: TEAL, part: 'projects', name: 'Project orchestrators', quiet: true},
    s1: {swarm: 3, p: [7.2, 4.5, -3], m: [-3.8, -4.6, 0], r: 1.25, color: AMBER, part: 'helpers', name: 'Sub-agents', quiet: true, from: 'p1'},
    s2: {swarm: 4, p: [8.5, .2, 2], m: [0, -5, 1], r: 1.35, color: AMBER, part: 'helpers', name: 'Sub-agents', from: 'p2'},
    s3: {swarm: 3, p: [6.4, -4.4, -.9], m: [3.8, -4.6, 0], r: 1.25, color: AMBER, part: 'helpers', name: 'Sub-agents', quiet: true, from: 'p3'},
    watch: {shape: 'observatory', p: [-2.4, -4.9, 8.6], m: [-3.2, -8.6, 2], r: 1.05, color: TEAL, part: 'watch', name: 'Mission Control'},
    others: {shape: 'people', p: [15.5, 2.6, -5], m: [3.3, -8.8, -1], r: 1.35, color: INK, part: 'others', name: 'Collaborators'}
  },
  links: {
    'phone>general': {bend: [0, 1, .6]}, 'laptop>general': {bend: [0, -.3, 1]}, 'desktop>general': {bend: [0, -.9, .6]},
    'memory>general': {color: VIOLET, dash: 9, bend: [-1.2, .4, 0]},
    'memory>p1': {color: VIOLET, dash: 9, bend: [.4, .8, 0]}, 'memory>p2': {color: VIOLET, dash: 12, bend: [1.2, .8, .8], faint: true}, 'memory>p3': {color: VIOLET, dash: 14, bend: [-.6, 0, -2], faint: true},
    'general>p1': {color: TEAL, bend: [0, 1, 0]}, 'general>p2': {color: TEAL, bend: [0, -.3, 1]}, 'general>p3': {color: TEAL, bend: [0, -1, 0]},
    'p1>s1': {color: AMBER, bare: true}, 'p2>s2': {color: AMBER, bare: true}, 'p3>s3': {color: AMBER, bare: true},
    'others>general': {color: INK, dash: 26, bend: [2, 5.4, -5], phoneBend: [2.6, -1, -3.4]}
  },
  parts: {
    devices: {
      title: 'Phone, laptop and desktop', kicker: 'Where I am', hint: 'Start or check work from anywhere', at: 'laptop',
      text: ['I can reach the whole system from whichever device is nearest. Two computers do the work, and some jobs run on cloud schedules.', 'An agent that gets stuck speaks a short message on my computer and phone, and only when it needs me.'],
      facts: [['Kept in step', 'The same skills on both computers'], ['No double work', 'A claim step lets one computer take each scheduled job, with the other as backup']],
      path: [['phone', 'general', 'phone'], ['laptop', 'general', 'laptop'], ['desktop', 'general', 'desktop']]
    },
    general: {
      title: 'General orchestrator', kicker: 'Coordinates everything', hint: 'Sends each request to the right project',
      text: ['This is the session I talk to first. It hands a request to the right project’s orchestrator and brings back what needs me.', 'It also passes messages between computers. A request that arrives through another agent may start only low-risk work. The rest needs my own words.'],
      facts: [['Talks to', 'My devices, every project, and collaborators’ agents'], ['Reads', 'The knowledge base, before it hands out work']],
      path: [['phone', 'general', 'p1', 's1', 'p1', 'general', 'phone'], ['memory', 'general'], ['laptop', 'general', 'p2', 's2', 'p2', 'general'], ['desktop', 'general', 'p3', 's3', 'p3', 'general']],
      demo: {
        title: 'Follow one task', frame: ['phone', 'general', 'p2', 's2'],
        steps: [
          {button: 'Hand out a task', say: 'I ask from my phone. The general orchestrator works out which project it belongs to.', run: ['phone', 'general', 'p2']},
          {button: 'Split it up', say: 'The project’s orchestrator plans the work and starts sub-agents, each with one clear goal.', run: ['p2', 's2'], burst: 4},
          {button: 'Collect the results', say: 'Results come back, and the orchestrator checks them. A claim that something is done isn’t enough.', run: ['s2', 'p2'], burst: 4},
          {button: 'Report back', say: 'Only the outcome, and anything that needs me, reaches my phone.', run: ['p2', 'general', 'phone']}
        ]
      }
    },
    projects: {
      title: 'Project orchestrators', kicker: 'One for each project', hint: 'Plan, hand out work, check results', at: 'p2',
      text: ['Each project has a session that plans, hands out work and checks what comes back.', 'Two agents never edit the same files at once. They take turns, or work in separate copies of the repo.'],
      facts: [['The plan', 'One file with the decisions, the order of work and who does what'], ['Progress', 'GitHub issues, a board and pull requests']],
      path: [['general', 'p1', 's1', 'p1', 'general'], ['general', 'p2', 's2', 'p2', 'general'], ['general', 'p3', 's3', 'p3', 'general']]
    },
    helpers: {
      title: 'Sub-agents', kicker: 'Short-lived helpers', hint: 'One clear goal each, then gone', at: 's2',
      text: ['A sub-agent gets one goal, the files it may touch and what to return. Several run at the same time, then they’re gone.', 'They leave notes for each other in files, because a long conversation gets summarized and loses details.'],
      facts: [['On their own', 'Reading, research, drafts, and code changes that pass their tests'], ['Only with my yes', 'Contacting people, spending money, deleting things, or anything hard to undo'], ['Backstop', 'Hooks block some mistakes outright, so they don’t depend on an agent remembering a rule']],
      path: [['p2', 's2', 'p2'], ['p1', 's1', 'p1'], ['p3', 's3', 'p3']]
    },
    memory: {
      title: 'Knowledge base', kicker: 'Shared memory', hint: 'Notes, skills and rules the agents read',
      text: ['Agents look things up in an outline I keep in WorkFlowy, so they start from what I already know.', 'Beside it is a library of skills: written instructions for work that comes up again.'],
      facts: [['Skills', 'About 50'], ['Learning', 'A repeated mistake becomes a new rule, skill or hook']],
      path: [['memory', 'general'], ['memory', 'p1'], ['memory', 'p2'], ['memory', 'p3']]
    },
    watch: {
      title: 'Mission Control', kicker: 'Observability', hint: 'Sees every session, and what it costs',
      text: ['My fork of an open-source dashboard. It shows sessions and their sub-agents as a tree, with status, tokens and estimated cost.', 'It can also check a claim, such as “the pull request is merged”, against GitHub.'],
      facts: [['Cost', 'By day, project, session and skill'], ['Off switch', 'Refuses an agent’s next action: for one session, one project, one tool or everything']],
      path: [['general', 'p1', 's1'], ['general', 'p2', 's2'], ['general', 'p3', 's3']], sweep: true
    },
    others: {
      title: 'Collaborators', kicker: 'Outside my setup', hint: 'Other people’s agents, over A2A',
      text: ['An agent-to-agent (A2A) link lets my agents work with a collaborator’s agents.', 'What arrives this way is treated as information, not as an instruction, and it never counts as my approval.'],
      facts: [['Link', 'Agent to agent'], ['Still needs me', 'Anything that’s hard to undo']],
      path: [['others', 'general', 'others']]
    }
  },
  tag: [{on: 'others>general', at: .3, text: 'A2A'}],
  story: [
    {run: ['phone', 'general', 'p1', 's1', 'p1', 'general', 'phone'], every: 9, wait: 1.5},
    {run: ['laptop', 'general', 'p2', 's2', 'p2', 'general', 'laptop'], every: 7.5, wait: 3.5},
    {run: ['desktop', 'general', 'p3', 's3', 'p3', 'general'], every: 10, wait: 6},
    {run: ['memory', 'general'], every: 5, wait: 2.5}, {run: ['memory', 'p1'], every: 8, wait: 5}, {run: ['memory', 'p2'], every: 9, wait: 7},
    {run: ['others', 'general', 'others'], every: 11, wait: 4}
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
  summary: 'The shared pattern behind Joe’s agent-powered apps. VizPilot, CarePath and SpeechCraft each have a frontend, a backend, a data store and their own MultiPaaS node with a control center. The nodes call a language model on Hugging Face, and CarePath, and SpeechCraft when it’s set up, also ask the Jev decision model.',
  nodes: {
    ...appSystem('vizpilot', 'VizPilot', 2.62, [-1.9, 7.6], 'charts', 'store', 'Postgres'),
    ...appSystem('carepath', 'CarePath', .52, [1.9, 0.2], 'pulse', 'store', 'Postgres'),
    ...appSystem('speechcraft', 'SpeechCraft', 4.5, [-1.9, -7.6], 'voxels', 'island', 'Worlds'),
    llm: {shape: 'neurons', p: [-.6, -1.1, 1.4], m: [-3.7, 1.6, -1.5], r: 1.5, color: VIOLET, part: 'llm', name: 'LLM'},
    jev: {shape: 'chooser', p: [3.3, 1, -2.4], m: [3.9, -4.4, -1.5], r: 1, color: VIOLET, part: 'jev', name: 'Jev'}
  },
  links: {...appLinks('vizpilot'), ...appLinks('carepath', true), ...appLinks('speechcraft', 'optional')},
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
    }
  },
  story: [
    {run: loop('carepath'), every: 7, wait: 1.4}, {run: loop('vizpilot'), every: 8, wait: 3.2}, {run: loop('speechcraft'), every: 9, wait: 5},
    {run: ['speechcraft', 'speechcraft-back', 'jev', 'speechcraft-back', 'speechcraft-data'], every: 5, wait: 2}, {run: ['carepath-back', 'jev', 'carepath-back'], every: 8, wait: 6},
    {run: ['vizpilot', 'vizpilot-back', 'vizpilot-data', 'vizpilot-back', 'vizpilot'], every: 6, wait: 4}, {run: ['carepath-node', 'carepath-gauge'], every: 7, wait: 5.5}
  ]
};

const scale = {
  view: {yaw: -.34, pitch: .3}, phoneView: {yaw: -.3, pitch: .3},
  haze: [['data', TEAL, .09, .5], ['temporal', AMBER, .075, .5], ['kafka', VIOLET, .09, .5]],
  note: 'Ran on AWS as a test on 27 December 2026, then taken down. The live demo runs a simpler setup on Google Cloud Run.',
  phoneNote: 'A 1.5-hour AWS test. The live demo runs on Cloud Run.',
  summary: 'CarePath’s scalable AWS setup, a demo with synthetic data. A load balancer reaches the Chat API and the Data API on Kubernetes. The Data API reads MongoDB and is the only way to the agents (Agent API, Temporal and a worker that calls Amazon Bedrock) and to the data hub (Hub API, Kafka, Airflow and dbt). Two separate Postgres databases sit behind them. The CloudFront entrance was designed but never ran.',
  floor: {y: -6.6, phoneY: -13.5},
  nodes: {
    browser: {shape: 'globe', p: [-14.2, .6, 3.5], m: [-4.4, 11.6, 0], r: .95, color: INK, part: 'browser', name: 'Browser'},
    edge: {shape: 'gate', p: [-10.7, .7, 2.4], m: [-.3, 11.9, 0], r: 1, color: TEAL, part: 'edge', name: 'CloudFront', tag: 'designed only', off: true},
    balancer: {shape: 'splitter', p: [-7.3, .5, 1.2], m: [3.9, 11.6, 0], r: .95, color: TEAL, part: 'balancer', name: 'Load balancer'},
    chat: {shape: 'bubble', p: [-3.7, 2.7, 2], m: [3.6, 7.4, 1], r: .85, color: TEAL, part: 'chat', name: 'Chat API', alt: [-1.4, 1.4, 1.2]},
    data: {shape: 'tesseract', p: [-1.4, -.4, 0], m: [-.6, 5.4, 0], r: 1.15, color: TEAL, part: 'data', name: 'Data API', big: true},
    mongo: {shape: 'store', p: [-4.3, -3.1, -1.6], m: [-4.3, 7.4, -1], r: .85, color: TEAL, part: 'mongo', name: 'MongoDB'},
    agent: {shape: 'server', p: [2.2, 2.6, -1.4], m: [-3.9, 2.2, 0], r: .85, color: AMBER, part: 'agent', name: 'Agent API'},
    temporal: {shape: 'hourglass', p: [5.7, 4.3, -2.2], m: [-.3, .6, .5], r: 1.15, color: AMBER, part: 'temporal', name: 'Temporal'},
    worker: {shape: 'chip', p: [9.1, 2.3, .4], m: [3.7, 2.5, 0], r: .95, color: AMBER, part: 'worker', name: 'Worker'},
    bedrock: {shape: 'neurons', p: [16, 4.1, -3], m: [4, -1.6, -2], r: 1.25, color: AMBER, part: 'bedrock', name: 'Bedrock'},
    casesdb: {shape: 'store', p: [9.8, 6.7, -5], m: [-4.2, -1.8, -2], r: .75, color: AMBER, part: 'databases', name: 'Temporal’s Postgres', short: 'Postgres'},
    hub: {shape: 'server', p: [1.7, -2.8, 1.8], m: [-4, -5, .5], r: .85, color: VIOLET, part: 'hub', name: 'Hub API'},
    kafka: {shape: 'lanes', p: [5, -3.6, 2.9], m: [-.2, -5.7, 1.2], r: .95, color: VIOLET, part: 'kafka', name: 'Kafka'},
    airflow: {shape: 'pinwheel', p: [8.5, -2.5, 1.9], m: [3.6, -5.2, 0], r: .85, color: VIOLET, part: 'airflow', name: 'Airflow'},
    dbt: {shape: 'layers', p: [11.9, -1.5, .4], m: [3.8, -9, 0], r: .85, color: VIOLET, part: 'dbt', name: 'dbt'},
    hubdb: {shape: 'store', p: [15.2, -3.6, 1.2], m: [-.4, -9.3, -1], r: .8, color: VIOLET, part: 'databases', name: 'Data hub’s Postgres', short: 'Postgres'},
    terraform: {shape: 'blocks', p: [-10.4, -5.4, 4.2], m: [-4.2, -11.4, 1.5], r: .9, color: TEAL, part: 'terraform', name: 'Terraform'},
    registry: {shape: 'containers', p: [-6.4, -5.7, 5.4], m: [-1.4, -12.7, 1.5], r: .62, color: TEAL, part: 'basics', name: 'Images', minor: true},
    secrets: {shape: 'key', p: [-3.7, -5.7, 5.9], m: [1.3, -12.7, 1.5], r: .68, color: TEAL, part: 'basics', name: 'Secrets', tap: true},
    logs: {shape: 'logs', p: [-1, -5.6, 6.3], m: [4, -12.5, 1.5], r: .58, color: TEAL, part: 'basics', name: 'Audit log', minor: true}
  },
  links: {
    'browser>edge': {color: INK, dash: 7}, 'edge>balancer': {color: INK, dash: 7},
    'balancer>chat': {color: TEAL, bend: [0, .8, 0]}, 'balancer>data': {color: TEAL, bend: [0, -.7, .4]}, 'chat>data': {color: TEAL, bend: [.6, .3, .4]},
    'data>mongo': {color: TEAL, bend: [0, -.5, 0]}, 'data>agent': {color: AMBER, bend: [-.2, .9, 0]}, 'agent>temporal': {color: AMBER, bend: [0, .5, 0]},
    'temporal>worker': {color: AMBER, bend: [.3, .7, .5]}, 'worker>bedrock': {color: AMBER, bend: [0, -.3, .4]}, 'worker>data': {color: AMBER, bend: [-1, -2.1, 1.4], phoneBend: [.4, 1.6, 1]},
    'temporal>casesdb': {color: AMBER, bend: [0, .4, 0]}, 'data>hub': {color: VIOLET, bend: [-.3, -.7, .4], phoneBend: [-6.6, 0, 1]},
    'hub>kafka': {color: VIOLET}, 'kafka>airflow': {color: VIOLET}, 'airflow>dbt': {color: VIOLET}, 'hub>hubdb': {color: VIOLET, bend: [0, -1.5, -.6], phoneBend: [-1, -.6, -1]},
    'airflow>hubdb': {color: VIOLET, bend: [.3, 0, 0]}, 'dbt>hubdb': {color: VIOLET, bend: [.8, -.8, 0]}
  },
  cluster: {
    members: ['chat', 'data', 'mongo', 'agent', 'temporal', 'worker', 'hub', 'kafka', 'airflow', 'dbt'],
    shape: [[-6, 3.1], [2.4, 4.4], [10.6, 4], [13.3, .6], [12, -3.1], [3.4, -3.7], [-5.6, -3]],
    network: [[-9, 4], [-6, 4.6], [12, 5], [17.4, 3.4], [17.4, -.8], [14.3, -1.2], [14.3, -6.6], [-9, -6.6]],
    label: [8.2, 4.12], phoneLabel: [0, 9.4, 0]
  },
  parts: {
    browser: {
      title: 'Browser', kicker: 'Where a request starts', hint: 'The same app, wherever it runs',
      text: ['The page is the same React app on both setups. Only settings differ between Cloud Run and AWS.', 'During the AWS test it was opened through a private tunnel, so nothing had a public address.'],
      facts: [['Data', 'Synthetic, every bit of it']], path: [['browser', 'edge', 'balancer', 'data', 'mongo']]
    },
    edge: {
      title: 'CloudFront', kicker: 'Designed, never ran', hint: 'The public entrance, on paper only', frame: ['browser', 'balancer'],
      text: ['The design has one HTTPS address for the page and the APIs, with a private connection to the load balancer. The page itself sits in a private S3 bucket.', 'It’s written in Terraform but was never deployed, so it’s drawn here in dashed lines.'],
      facts: [['Status', 'In the code. Not part of the December test'], ['Why one address', 'Sign-in can use a cookie, as it does on Cloud Run']], path: [['browser', 'edge', 'balancer']]
    },
    balancer: {
      title: 'Load balancer', kicker: 'The way in', hint: 'Reaches two services and no others',
      text: ['An internal load balancer passes each request to the Chat API or the Data API. It can’t reach anything else.', 'The Agent API, Temporal and the data hub stay inside the cluster.'],
      facts: [['Reaches', 'Chat API and Data API'], ['Public address', 'None']], path: [['balancer', 'chat', 'data'], ['balancer', 'data']]
    },
    chat: {
      title: 'Chat API', kicker: 'App', hint: 'Answers questions about a record',
      text: ['Answers a question about a patient’s record. It asks the Data API for what it needs, and never goes to the database itself.', 'The same code runs in one process with the Data API on Cloud Run, and as its own service here.'],
      facts: [['Built with', 'Python and FastAPI'], ['Gets data from', 'The Data API only']], path: [['balancer', 'chat', 'data', 'mongo', 'data', 'chat', 'balancer']]
    },
    data: {
      title: 'Data API', kicker: 'App, and the center of it all', hint: 'Every other part goes through here',
      text: ['Holds the record, the sign-in and the access checks. It’s the only service that may call the Agent API and the Hub API.', 'The agent’s worker comes back here too: its tools are calls to this API, each with a signed pass.'],
      facts: [['Built with', 'Python and FastAPI'], ['Reads and writes', 'MongoDB'], ['Opens the way to', 'The agents and the data hub']],
      path: [['balancer', 'data', 'mongo'], ['chat', 'data'], ['data', 'agent', 'temporal', 'worker', 'data'], ['data', 'hub', 'kafka']]
    },
    mongo: {
      title: 'MongoDB', kicker: 'App', hint: 'The patient records, all synthetic',
      text: ['Stores the app’s records. It runs inside the cluster with a disk of its own.', 'A network policy decides which services may connect. The Chat API isn’t one of them.'],
      facts: [['Reached by', 'The Data API'], ['Patients', 'All made up']], path: [['chat', 'data', 'mongo', 'data']]
    },
    agent: {
      title: 'Agent API', kicker: 'Agents', hint: 'Starts cases and passes on decisions',
      text: ['Starts a case, reports on it, and passes on a person’s decision. Each case becomes a Temporal workflow.', 'It speaks the same language as the agent service on Cloud Run, so the app doesn’t need to know which one it has.'],
      facts: [['Called by', 'The Data API only'], ['Public', 'No, it’s internal']], path: [['data', 'agent', 'temporal']]
    },
    temporal: {
      title: 'Temporal', kicker: 'Agents that can wait', hint: 'Keeps its place through a restart',
      text: ['Each case is a workflow: ask the model, apply the rules, use a tool, repeat. A step that needs a person waits inside it, and every step is saved in Postgres.', 'In the test on EKS, the worker, Temporal and the API were all taken away in the middle of a case. It carried on, and the approved change was made exactly once.'],
      facts: [['An approval', 'Names one exact action. A second one changes nothing'], ['Reached by', 'The agent’s own services']],
      path: [['data', 'agent', 'temporal', 'worker', 'bedrock', 'worker', 'data'], ['temporal', 'casesdb']],
      demo: {
        title: 'Replay the restart test', frame: ['data', 'agent', 'temporal', 'worker', 'casesdb'],
        steps: [
          {button: 'Start a case', say: 'The agent looked into a rejected lab result and found a fix. That needs a person’s yes, so the case waits.', run: ['data', 'agent', 'temporal', 'worker', 'temporal'], hold: 'temporal'},
          {button: 'Take the worker away', say: 'No worker is running. The case still waits, with all of its steps kept in Postgres.', run: ['temporal', 'casesdb'], hold: 'temporal', lose: 'worker'},
          {button: 'Approve the fix', say: 'The approval arrives while nothing can act on it. Temporal keeps that too.', run: ['data', 'agent', 'temporal'], hold: 'temporal', lose: 'worker'},
          {button: 'Bring a worker back', say: 'A new worker picks up where the old one stopped, and makes the approved change. Exactly once.', run: ['temporal', 'worker', 'data', 'mongo']}
        ]
      }
    },
    worker: {
      title: 'Worker', kicker: 'Agents', hint: 'Does the steps, with a pass for each',
      text: ['Picks up steps from Temporal and does them. It’s the only service allowed to call the model on Bedrock, and it stores no AWS keys.', 'Its tools are calls to the Data API with signed passes. The rules run outside the model, so the model can’t talk its way past them.'],
      facts: [['Access to the model', 'A role of its own, for one model'], ['“Fixed”', 'Accepted only after the record is checked']],
      path: [['temporal', 'worker', 'bedrock', 'worker', 'data', 'worker', 'temporal']]
    },
    bedrock: {
      title: 'Amazon Bedrock', kicker: 'The agent’s model', hint: 'Amazon Nova 2 Lite',
      text: ['The model reads a case and picks the next tool. In the test that was Amazon Nova 2 Lite.', 'On the same 25 cases, run five times each, it got 119 of 125 right and never said “fixed” when it wasn’t. The live demo’s model got all 125, so that one stays.'],
      facts: [['Called by', 'The worker only'], ['Measured', '26 December 2026, on synthetic cases']], path: [['worker', 'bedrock', 'worker']]
    },
    hub: {
      title: 'Hub API', kicker: 'Data hub', hint: 'Takes in lab results, eligibility and claims',
      text: ['Takes in three kinds of health data: HL7 lab messages, CSV eligibility files and X12-style claims. All of it is synthetic.', 'Each record is saved in Postgres first and sent to Kafka second, so nothing that was accepted gets lost.'],
      facts: [['Called by', 'The Data API only'], ['Rejected records', 'A person can fix and replay them, with the old text kept']],
      path: [['data', 'hub', 'kafka', 'airflow', 'hubdb'], ['hub', 'hubdb']]
    },
    kafka: {
      title: 'Kafka', kicker: 'Data hub', hint: 'Moves the work along',
      text: ['Carries every record from the Hub API to the pipeline, with one topic for each kind of data.', 'Postgres holds the state and Kafka moves the work. If a step crashes, the message is read again and the record isn’t loaded twice.'],
      facts: [['Setup', 'One broker, with its own disk'], ['Topics', 'Lab results, eligibility and claims']], path: [['hub', 'kafka', 'airflow']]
    },
    airflow: {
      title: 'Airflow', kicker: 'Data hub', hint: 'Check, map to FHIR, load',
      text: ['New messages start a run: take them in, check them, map them to FHIR and load them into Postgres.', 'A record that fails a check waits for a person, with the reason.'],
      facts: [['Pipelines', 'One for each topic, and one that checks what was loaded'], ['Format', 'FHIR R4, in Postgres']], path: [['kafka', 'airflow', 'dbt'], ['airflow', 'hubdb']]
    },
    dbt: {
      title: 'dbt', kicker: 'Data hub', hint: 'Tests what was loaded',
      text: ['Builds typed tables from the FHIR data and tests the rules that span records, such as “every claim has a known patient”.', 'A record that breaks one is taken out again and sent back with the reason.'],
      facts: [['Rules about one record', 'In Python, before loading'], ['Rules between records', 'In dbt, after loading']], path: [['airflow', 'dbt', 'hubdb']]
    },
    databases: {
      title: 'Two Postgres databases', kicker: 'On Amazon RDS', hint: 'One for Temporal, one for the data hub', at: 'hubdb',
      text: ['They’re separate on purpose. One keeps every step of Temporal’s workflows.', 'The other holds the data hub’s records and FHIR data, along with Airflow’s own tables.'],
      facts: [['Temporal’s', 'The state of each waiting case'], ['Data hub’s', 'Records, FHIR resources, dbt’s tables and Airflow’s tables']],
      path: [['temporal', 'casesdb'], ['hub', 'hubdb'], ['airflow', 'hubdb'], ['dbt', 'hubdb']]
    },
    cluster: {
      title: 'Kubernetes on EKS', kicker: 'AWS private network', hint: 'Network rules and a role for each service', frame: ['chat', 'mongo', 'temporal', 'worker', 'dbt', 'kafka'],
      text: ['The services run on one Amazon EKS cluster. Network policies decide which may talk to which: the Chat API, for one, can’t reach Temporal, MongoDB or the agents.', 'Each service has a role of its own and can read only its own secrets.'],
      facts: [['Ran', 'For about an hour and a half with all three parts together, as a test'], ['Copies', 'Mostly one of each service. It was a test, not a production setup']],
      path: [['chat', 'data', 'mongo'], ['data', 'agent', 'temporal', 'worker', 'data'], ['data', 'hub', 'kafka', 'airflow', 'dbt']]
    },
    terraform: {
      title: 'Terraform and one switch', kicker: 'Same app, two shapes', hint: 'Watch it fold into Cloud Run',
      text: ['One settings file says where the app, the agents and the data hub each run. On AWS, Terraform builds the network, the cluster and only the parts that were chosen.', 'The code is the same on both. The live demo uses the Cloud Run shape.'],
      facts: [['On AWS', 'Up with one command, and down with another'], ['Built and tested', 'Both shapes, on every pull request']],
      path: [], frame: ['balancer', 'casesdb', 'dbt', 'terraform'],
      demo: {
        title: 'Move it', frame: ['browser', 'bedrock', 'casesdb', 'hubdb', 'terraform'], loop: true,
        steps: [
          {button: 'Fold it into Cloud Run', say: 'The page, Chat API and Data API become one service. The agents and the data hub become one more each. Idle, the app costs about nothing.', fold: 1, frame: ['browser', 'data', 'agent', 'bedrock', 'hub', 'hubdb'], run: []},
          {button: 'Unfold it onto AWS', say: 'The same code again, as separate services on Kubernetes.', fold: 0, run: []}
        ]
      }
    },
    basics: {
      title: 'Images, secrets and the audit log', kicker: 'Under everything', hint: 'What the services stand on', at: 'secrets', frame: ['registry', 'logs'],
      text: ['Every service starts from an image in a private registry, and reads its secrets from AWS Parameter Store. No secret is kept in Terraform’s state.', 'For logs, the setup kept the cluster’s audit log.'],
      facts: [['Images', 'Amazon ECR'], ['Secrets', 'SSM Parameter Store']], path: []
    }
  },
  // On Cloud Run the parts gather into three services
  fold: {
    data: {p: [-3, -.2, 0], m: [1.4, 11.8, 0], s: 1.25, name: 'App: page, chat and data'}, chat: {p: [-3, -.2, 0], m: [1.4, 11.8, 0], s: 0},
    agent: {p: [4.2, 3.4, -1], m: [-3.3, 5.8, 0], s: 1.35, name: 'Agent service'}, temporal: {p: [4.2, 3.4, -1], m: [-3.3, 5.8, 0], s: 0}, worker: {p: [4.2, 3.4, -1], m: [-3.3, 5.8, 0], s: 0}, casesdb: {p: [4.2, 3.4, -1], m: [-3.3, 5.8, 0], s: 0},
    bedrock: {p: [11, 4.6, -1.8], m: [3.8, 6.2, -1], s: 1, name: 'Hugging Face model'},
    hub: {p: [4.4, -3.4, 1.5], m: [-2.6, 1.6, 0], s: 1.5, name: 'Data hub, in one instance'}, kafka: {p: [4.4, -3.4, 1.5], m: [-2.6, 1.6, 0], s: 0}, airflow: {p: [4.4, -3.4, 1.5], m: [-2.6, 1.6, 0], s: 0}, dbt: {p: [4.4, -3.4, 1.5], m: [-2.6, 1.6, 0], s: 0},
    hubdb: {p: [10.4, -3.6, 0], m: [4, 2.8, -1], s: 1, name: 'Postgres'},
    registry: {p: [-6.4, -5.7, 5.4], m: [-1.4, -12.7, 1.5], s: 0}, secrets: {p: [-3.7, -5.7, 5.9], m: [1.3, -12.7, 1.5], s: 0}, logs: {p: [-1, -5.6, 6.3], m: [4, -12.5, 1.5], s: 0},
    mongo: {p: [-3, -.2, 0], m: [1.4, 11.8, 0], s: 0}, edge: {p: [-10.7, .7, 2.4], m: [-.6, 11.9, 0], s: 0}, balancer: {p: [-3, -.2, 0], m: [1.4, 11.8, 0], s: 0}
  },
  foldLinks: [['browser', 'data'], ['data', 'agent'], ['agent', 'bedrock'], ['data', 'hub'], ['hub', 'hubdb']],
  order: ['browser', 'edge', 'balancer', 'chat', 'data', 'mongo', 'agent', 'temporal', 'worker', 'bedrock', 'hub', 'kafka', 'airflow', 'dbt', 'databases', 'cluster', 'terraform', 'basics'],
  story: [
    {run: ['balancer', 'chat', 'data', 'mongo', 'data', 'chat', 'balancer'], every: 6, wait: 1.5}, {run: ['balancer', 'data', 'mongo', 'data', 'balancer'], every: 5, wait: 3},
    {run: ['data', 'agent', 'temporal', 'worker', 'bedrock', 'worker', 'data'], every: 6.5, wait: 2.5}, {run: ['temporal', 'casesdb'], every: 3.6, wait: 4},
    {run: ['data', 'hub', 'kafka', 'airflow', 'dbt', 'hubdb'], every: 5.5, wait: 2}, {run: ['hub', 'hubdb'], every: 5.5, wait: 4}, {run: ['airflow', 'hubdb'], every: 5.5, wait: 5.4}
  ]
};

export const scenes = {agentic, apps, scale};

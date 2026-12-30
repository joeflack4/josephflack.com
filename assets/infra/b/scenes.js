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

export const scenes = {agentic, apps};

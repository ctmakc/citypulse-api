// Answers instead of the language models, so that tests spend no quota. It labels numbers by the words next to them.
import { createServer } from 'node:http';

const WORDS = [['rearYardM', /rear (?:yard|lot line)/i], ['sideYardM', /side (?:yard|lot line)/i], ['lotCoveragePct', /coverage/i], ['frontLandscapePct', /landscap/i], ['parkingSpaces', /parking|spaces/i], ['heightM', /height|high/i]];
const SHEET = 'Site Plan\n27 Example Crescent, City of Meridian (invented address)\nSide yard 1.8 m\nRear yard 4.8 m\nAddition 3.2 m deep\nExisting house\nBuilding height 8.6 m\nFront yard 7.5 m\nSide yard 1.25 m\nLot coverage 43.9%\nParking: 2 spaces\nLot 15.0 m x 27.4 m, 411 m2\nScale 1:200, metric';

function answer({ messages }) {
  const [system, user] = messages.map((m) => m.content);
  if (Array.isArray(user)) return SHEET;
  const list = user.split('\nNUMBERS\n').pop().split('\n').flatMap((l) => { const m = /^(\d+)\. (.*)$/.exec(l); return m ? [{ n: Number(m[1]), is: WORDS.find(([, re]) => re.test(m[2]))?.[0] ?? 'other' }] : []; });
  return JSON.stringify(system.includes('"document":D') ? { document: null, numbers: list } : { numbers: list, summary: 'A test application.' });
}

/** `refuse` maps a model to a status, or to "text" for a reply that is not JSON. */
export async function fakeModel() {
  const state = { refuse: {}, asked: [] };
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => (body += d));
    req.on('end', () => {
      const question = JSON.parse(body), bad = state.refuse[question.model] ?? state.refuse['*'];
      state.asked.push({ model: question.model, picture: Array.isArray(question.messages[1].content) });
      if (typeof bad === 'number') return res.writeHead(bad).end('refused');
      res.setHeader('content-type', 'application/json');
      res.end(bad === 'text' ? 'not json' : JSON.stringify({ choices: [{ message: { content: answer(question) } }] }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { state, url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

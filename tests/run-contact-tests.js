const path = require('path');

async function runNetlify() {
  const fn = require(path.join('..','netlify','functions','contact.js'));
  const event = { httpMethod: 'POST', body: JSON.stringify({ name: 'Test User', email: 'test@example.com', message: 'Hello from test' }) };
  const res = await fn.handler(event, {});
  console.log('Netlify function result:', res);
}

async function runVercel() {
  const fn = require(path.join('..','api','contact.js'));
  const req = { method: 'POST', body: { name: 'Test User', email: 'test@example.com', message: 'Hello from test' } };
  const res = {
    status(code){ this._status = code; return this; },
    json(obj){ this._body = obj; return this; }
  };
  await fn(req, res);
  console.log('Vercel API result:', { status: res._status, body: res._body });
}

(async ()=>{
  process.env.TEST_MODE = '1';
  console.log('Running contact tests with TEST_MODE=1 (no emails will be sent)');
  await runNetlify();
  await runVercel();
})();

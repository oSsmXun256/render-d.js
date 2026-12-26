const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const { once } = require('node:events');

const source = readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

// Run the documented server entry point with real HTTP, but never import the live Discord client.
function boot(token) {
    let server, botLoads = 0, port;
    const exit = new Error('process.exit');
    try {
        vm.runInNewContext(source, {
            require(id) {
                if (id === 'node:querystring') return require(id);
                if (id === './index.js') { botLoads++; return {}; }
                assert.equal(id, 'http');
                return { createServer(fn) {
                    server = http.createServer(fn);
                    return { listen(p) {
                        port = p;
                        if (token) server.listen(0, '127.0.0.1');
                    } };
                } };
            },
            console: { log() {} },
            process: { env: { TOKEN: token }, exit() { throw exit; } },
        });
        return { server, botLoads, port, exited: false };
    } catch (err) {
        if (err !== exit) throw err;
        return { server, botLoads, port, exited: true };
    }
}

test('missing token exits before loading the bot', () => {
    for (const token of [undefined, '']) {
        const s = boot(token);
        assert.equal(s.exited, true);
        assert.equal(s.botLoads, 0);
    }
});

test('serves health GET and accepts wake form POST', async t => {
    const s = boot('fixture');
    assert.equal(s.botLoads, 1);
    assert.equal(s.port, 3000);
    t.after(() => new Promise(resolve => { s.server.close(resolve); s.server.closeAllConnections?.(); }));
    await once(s.server, 'listening');
    const url = 'http://127.0.0.1:' + s.server.address().port;
    const get = await fetch(url, { signal: AbortSignal.timeout(3000) });
    assert.equal(get.status, 200);
    assert.match(get.headers.get('content-type'), /text\/plain/);
    assert.match(await get.text(), /Discord Bot/);
    for (const [body, empty] of [['type=wake', true], ['', false]]) {
        const post = await fetch(url, { method: 'POST', body, signal: AbortSignal.timeout(3000) });
        assert.equal(post.status, 200);
        assert.equal((await post.text()).length === 0, empty);
    }
});

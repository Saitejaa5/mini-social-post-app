/**
 * End-to-end smoke test for the Mini Social API.
 *
 * Boots an in-memory MongoDB (mongodb-memory-server), starts the Express
 * server against it, then exercises every REST endpoint and asserts the
 * expected HTTP status codes.
 *
 * Run with:  npm run test:smoke
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = 5099;
const BASE = `http://localhost:${PORT}/api`;

let passed = 0;
let failed = 0;

const check = (label, condition, extra = '') => {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${label}`);
  } else {
    failed += 1;
    console.log(`  ✗ ${label} ${extra}`);
  }
};

const call = async (method, urlPath, { token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  return { status: res.status, data };
};

const main = async () => {
  console.log('Starting in-memory MongoDB…');
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri('mini-social');

  console.log('Starting backend server…');
  const server = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    cwd: ROOT,
    env: {
      ...process.env,
      MONGO_URI: uri,
      JWT_SECRET: 'test-secret-for-smoke-tests',
      JWT_EXPIRES_IN: '1h',
      PORT: String(PORT),
      CLIENT_URL: 'http://localhost:5173',
      NODE_ENV: 'test',
      // Blank these so dotenv cannot pull real credentials from backend/.env —
      // this test asserts the "not configured" error path. dotenv never
      // overrides variables that already exist in process.env.
      CLOUDINARY_CLOUD_NAME: '',
      CLOUDINARY_API_KEY: '',
      CLOUDINARY_API_SECRET: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', (d) => process.stdout.write(`[server] ${d}`));
  server.stderr.on('data', (d) => process.stderr.write(`[server] ${d}`));

  // Wait for the server to accept connections.
  let ready = false;
  for (let i = 0; i < 60 && !ready; i += 1) {
    try {
      const res = await fetch(`${BASE}/health`);
      ready = res.ok;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  if (!ready) throw new Error('Server did not start');

  const stamp = Date.now();
  const alice = { username: `alice_${stamp}`, email: `alice${stamp}@test.com`, password: 'secret123' };
  const bob = { username: `bob_${stamp}`, email: `bob${stamp}@test.com`, password: 'secret123' };

  try {
    // ---------- Health ----------
    console.log('\n1. Health');
    const health = await call('GET', '/health');
    check('GET /api/health → 200', health.status === 200);

    // ---------- Auth ----------
    console.log('\n2. Authentication');
    const signupA = await call('POST', '/auth/signup', { body: alice });
    check('signup Alice → 201 + token + user', signupA.status === 201 && Boolean(signupA.data.token) && signupA.data.user?.username === alice.username);
    check('signup response has no password field', signupA.data.user && !('password' in signupA.data.user));
    const tokenA = signupA.data.token;
    const idA = signupA.data.user._id;

    const signupB = await call('POST', '/auth/signup', { body: bob });
    check('signup Bob → 201', signupB.status === 201);
    const tokenB = signupB.data.token;
    const idB = signupB.data.user._id;

    const dup = await call('POST', '/auth/signup', { body: alice });
    check('duplicate signup → 409', dup.status === 409);

    const badSignup = await call('POST', '/auth/signup', { body: { username: 'x', email: 'nope', password: '123' } });
    check('invalid signup → 400', badSignup.status === 400);

    const loginOk = await call('POST', '/auth/login', { body: { email: alice.email, password: alice.password } });
    check('login → 200 + token', loginOk.status === 200 && Boolean(loginOk.data.token));

    const loginBad = await call('POST', '/auth/login', { body: { email: alice.email, password: 'wrongpass' } });
    check('wrong password → 401', loginBad.status === 401);

    const me = await call('GET', '/auth/me', { token: tokenA });
    check('GET /auth/me → 200 with user', me.status === 200 && me.data.user?.email === alice.email);
    check('GET /auth/me never returns password', !('password' in (me.data.user || {})));

    const meNoAuth = await call('GET', '/auth/me');
    check('GET /auth/me without token → 401', meNoAuth.status === 401);

    // ---------- Posts ----------
    console.log('\n3. Posts');
    const textPost = await call('POST', '/posts', { token: tokenA, body: { text: 'Hello world, my first post!' } });
    check('text-only post → 201', textPost.status === 201 && textPost.data.post?.text.length > 0);
    const textPostId = textPost.data.post._id;

    const imagePost = await call('POST', '/posts', {
      token: tokenB,
      body: { image: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' },
    });
    check('image-only post → 201', imagePost.status === 201 && Boolean(imagePost.data.post.image));

    const mixedPost = await call('POST', '/posts', {
      token: tokenA,
      body: { text: 'With a photo', image: 'https://res.cloudinary.com/demo/image/upload/dog.jpg' },
    });
    check('text + image post → 201', mixedPost.status === 201 && Boolean(mixedPost.data.post.text) && Boolean(mixedPost.data.post.image));

    const emptyPost = await call('POST', '/posts', { token: tokenA, body: { text: '   ', image: '' } });
    check('empty post → 400', emptyPost.status === 400);

    const noAuthPost = await call('POST', '/posts', { body: { text: 'anonymous' } });
    check('post without token → 401', noAuthPost.status === 401);

    const feed = await call('GET', '/posts', { token: tokenA });
    check('GET /posts → 200 with 3 posts', feed.status === 200 && feed.data.posts?.length === 3);
    check('posts are sorted newest first', feed.data.posts?.[0].createdAt >= feed.data.posts?.[1].createdAt);
    check('post author is populated (username)', Boolean(feed.data.posts?.[0].user?.username));

    const single = await call('GET', `/posts/${textPostId}`, { token: tokenA });
    check('GET /posts/:id → 200', single.status === 200 && single.data.post?._id === textPostId);

    const badId = await call('GET', '/posts/not-an-id', { token: tokenA });
    check('GET /posts/invalid-id → 400', badId.status === 400);

    const missing = await call('GET', '/posts/64b000000000000000000000', { token: tokenA });
    check('GET /posts/unknown-id → 404', missing.status === 404);

    // ---------- Likes ----------
    console.log('\n4. Likes');
    const like1 = await call('POST', `/posts/${textPostId}/like`, { token: tokenA });
    check('first like → liked: true, count 1', like1.status === 200 && like1.data.liked === true && like1.data.likeCount === 1);

    const like2 = await call('POST', `/posts/${textPostId}/like`, { token: tokenA });
    check('second like toggles off → count 0', like2.status === 200 && like2.data.liked === false && like2.data.likeCount === 0);

    const like3 = await call('POST', `/posts/${textPostId}/like`, { token: tokenA });
    const like4 = await call('POST', `/posts/${textPostId}/like`, { token: tokenB });
    check('no duplicate likes from same user', like3.data.likeCount === 1 && like4.data.likeCount === 2);
    check('different user can like too', like4.data.liked === true);

    const likeBadId = await call('POST', '/posts/xyz/like', { token: tokenA });
    check('like with invalid id → 400', likeBadId.status === 400);

    // ---------- Comments ----------
    console.log('\n5. Comments');
    const comment1 = await call('POST', `/posts/${textPostId}/comments`, { token: tokenB, body: { text: 'Nice post!' } });
    check('add comment → 201 with comment + count', comment1.status === 201 && comment1.data.comment?.username === bob.username && comment1.data.commentCount === 1);

    const comment2 = await call('POST', `/posts/${textPostId}/comments`, { token: tokenA, body: { text: 'Thanks!' } });
    check('second comment → count 2', comment2.status === 201 && comment2.data.commentCount === 2);

    const emptyComment = await call('POST', `/posts/${textPostId}/comments`, { token: tokenA, body: { text: '   ' } });
    check('empty comment → 400', emptyComment.status === 400);

    const feedAfter = await call('GET', '/posts', { token: tokenA });
    const target = feedAfter.data.posts.find((p) => p._id === textPostId);
    check('comments stored inside post document', target?.comments?.length === 2 && target.comments[0].username === bob.username);

    // ---------- Authorization / deletion ----------
    console.log('\n6. Authorization & deletion');
    const wrongDelete = await call('DELETE', `/posts/${textPostId}`, { token: tokenB });
    check('non-author delete → 403', wrongDelete.status === 403);

    const badDelete = await call('DELETE', '/posts/abc', { token: tokenA });
    check('delete invalid id → 400', badDelete.status === 400);

    const noAuthDelete = await call('DELETE', `/posts/${textPostId}`);
    check('delete without token → 401', noAuthDelete.status === 401);

    const goodDelete = await call('DELETE', `/posts/${textPostId}`, { token: tokenA });
    check('author delete → 200', goodDelete.status === 200);

    const feedFinal = await call('GET', '/posts', { token: tokenA });
    check('deleted post gone from feed', feedFinal.data.posts?.length === 2);

    // ---------- Upload (unconfigured Cloudinary → clear 500 message) ----------
    console.log('\n7. Upload');
    const form = new FormData();
    form.append('image', new Blob([Buffer.from('fake-image')], { type: 'image/png' }), 'test.png');
    const uploadHeaders = { Authorization: `Bearer ${tokenA}` };
    const uploadRes = await fetch(`${BASE}/upload`, { method: 'POST', headers: uploadHeaders, body: form });
    const uploadData = await uploadRes.json().catch(() => null);
    check('upload without Cloudinary config → 500 + clear message', uploadRes.status === 500 && /not configured/i.test(uploadData?.message || ''));
  } finally {
    server.kill();
    await mongod.stop();
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
};

main().catch((err) => {
  console.error('Smoke test crashed:', err);
  process.exit(1);
});

// Integration tests: auth, ownership, sharing and permissions (uses mongodb-memory-server).
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';

let mongod;
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
afterEach(async () => {
  await mongoose.connection.db.dropDatabase();
});

async function signup(name) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email: `${name.toLowerCase()}@test.com`, password: 'secret123' });
  return { token: res.body.token, auth: { Authorization: `Bearer ${res.body.token}` }, user: res.body.user };
}

describe('auth', () => {
  test('register, duplicate email and login', async () => {
    await signup('Ann');
    const dup = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ann', email: 'ann@test.com', password: 'secret123' });
    expect(dup.status).toBe(409);
    const ok = await request(app).post('/api/auth/login').send({ email: 'ann@test.com', password: 'secret123' });
    expect(ok.status).toBe(200);
    const bad = await request(app).post('/api/auth/login').send({ email: 'ann@test.com', password: 'wrong' });
    expect(bad.status).toBe(401);
  });
});

describe('documents', () => {
  test('create, rename, save content and reopen', async () => {
    const ann = await signup('Ann');
    const { body } = await request(app).post('/api/documents').set(ann.auth).send({});
    expect(body.title).toBe('Untitled document');
    await request(app)
      .patch(`/api/documents/${body._id}`)
      .set(ann.auth)
      .send({ title: 'Plan', content: '<h1>Hi</h1><p><strong>x</strong><script>1</script></p>' });
    const res = await request(app).get(`/api/documents/${body._id}`).set(ann.auth);
    expect(res.body.title).toBe('Plan');
    expect(res.body.content).toBe('<h1>Hi</h1><p><strong>x</strong></p>');
    expect(res.body.role).toBe('owner');
  });

  test('missing document returns 404', async () => {
    const ann = await signup('Ann');
    const res = await request(app).get(`/api/documents/${new mongoose.Types.ObjectId()}`).set(ann.auth);
    expect(res.status).toBe(404);
  });

  test('import a markdown file creates an owned document', async () => {
    const ann = await signup('Ann');
    const res = await request(app)
      .post('/api/documents/import')
      .set(ann.auth)
      .attach('file', Buffer.from('# Hello\n\ntext'), 'hello.md');
    expect(res.status).toBe(201);
    const doc = await request(app).get(`/api/documents/${res.body._id}`).set(ann.auth);
    expect(doc.body.title).toBe('hello');
    expect(doc.body.content).toContain('<h1>Hello</h1>');
  });
});

describe('sharing', () => {
  async function setup() {
    const ann = await signup('Ann');
    const bob = await signup('Bob');
    const cat = await signup('Cat');
    const { body: doc } = await request(app).post('/api/documents').set(ann.auth).send({ title: 'Secret' });
    return { ann, bob, cat, id: doc._id };
  }

  test('unshared users cannot see a document (404) or list it', async () => {
    const { bob, id } = await setup();
    expect((await request(app).get(`/api/documents/${id}`).set(bob.auth)).status).toBe(404);
    const list = await request(app).get('/api/documents').set(bob.auth);
    expect(list.body).toHaveLength(0);
  });

  test('editor can read and edit but not delete or share', async () => {
    const { ann, bob, cat, id } = await setup();
    const share = await request(app).post(`/api/documents/${id}/share`).set(ann.auth).send({ email: 'bob@test.com', role: 'editor' });
    expect(share.status).toBe(200);

    const list = await request(app).get('/api/documents').set(bob.auth);
    expect(list.body[0].role).toBe('editor');
    expect(list.body[0].owner.name).toBe('Ann');

    expect((await request(app).patch(`/api/documents/${id}`).set(bob.auth).send({ content: '<p>edit</p>' })).status).toBe(200);
    expect((await request(app).delete(`/api/documents/${id}`).set(bob.auth)).status).toBe(403);
    expect((await request(app).post(`/api/documents/${id}/share`).set(bob.auth).send({ email: cat.user.email })).status).toBe(403);
  });

  test('viewer can read but not edit', async () => {
    const { ann, bob, id } = await setup();
    await request(app).post(`/api/documents/${id}/share`).set(ann.auth).send({ email: 'bob@test.com', role: 'viewer' });
    expect((await request(app).get(`/api/documents/${id}`).set(bob.auth)).body.role).toBe('viewer');
    expect((await request(app).patch(`/api/documents/${id}`).set(bob.auth).send({ title: 'x' })).status).toBe(403);
  });

  test('share validation: unknown user, self, bad role', async () => {
    const { ann, id } = await setup();
    const post = (b) => request(app).post(`/api/documents/${id}/share`).set(ann.auth).send(b);
    expect((await post({ email: 'nobody@test.com' })).status).toBe(404);
    expect((await post({ email: 'ann@test.com' })).status).toBe(400);
    expect((await post({ email: 'ann@test.com', role: 'admin' })).status).toBe(400);
  });

  test('owner can revoke access', async () => {
    const { ann, bob, id } = await setup();
    await request(app).post(`/api/documents/${id}/share`).set(ann.auth).send({ email: 'bob@test.com' });
    const del = await request(app).delete(`/api/documents/${id}/share/${bob.user.id}`).set(ann.auth);
    expect(del.body.sharedWith).toHaveLength(0);
    expect((await request(app).get(`/api/documents/${id}`).set(bob.auth)).status).toBe(404);
  });
});

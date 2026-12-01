import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import { z } from 'zod';
// Isolated test only: no real credentials and no database queries.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:1/test';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.JWT_EXPIRES_IN = '7d';
process.env.PORT = '5000';
process.env.CORS_ORIGIN = 'http://localhost:3000';
const {default: app} = await import('../dist/server.js');
assert.equal(typeof app,'function');
assert.equal(typeof pg.Pool,'function');
const hash=await bcrypt.hash('smoke-test-password',10);
assert.ok(await bcrypt.compare('smoke-test-password',hash));
const token=jwt.sign({id:1,role:'attendee'},process.env.JWT_SECRET,{expiresIn:'1m'});
assert.equal(jwt.verify(token,process.env.JWT_SECRET).id,1);
assert.ok(z.number().safeParse(1).success);
const server=app.listen(0,'127.0.0.1');
try {
  await once(server,'listening');
  const base=`http://127.0.0.1:${server.address().port}`;
  for(const [path,status] of [['/',200],['/api/v1/bookings',401],['/does-not-exist',404]]) {
    const r=await fetch(base+path); assert.equal(r.status,status); await r.json();
  }
  const r=await fetch(base+'/api/v1/auth/signup',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  assert.equal(r.status,400); assert.equal((await r.json()).success,false);
  console.log('PASS: module loading, bcrypt native binding, JWT, Zod, Express HTTP routing and error response. No DB writes.');
} finally { await new Promise((done,reject)=>server.close(err=>err?reject(err):done())); }

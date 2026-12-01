import dotenv from 'dotenv';
import pg from 'pg';
import assert from 'node:assert/strict';
dotenv.config({quiet:true});
const url=process.env.DATABASE_URL;
assert.ok(url && /^postgres(?:ql)?:\/\//.test(url),'Set a real PostgreSQL DATABASE_URL');
assert.ok(process.env.JWT_SECRET && process.env.JWT_SECRET.length>=32 && !process.env.JWT_SECRET.startsWith('replace-with-'),'Set a fresh JWT_SECRET of at least 32 characters');
const pool=new pg.Pool({connectionString:url,max:1,connectionTimeoutMillis:5000});
try {
  const result=await pool.query("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=ANY($1::text[])",[['users','events','bookings']]);
  const columns={users:['id','name','email','password','role','created_at','updated_at'],events:['id','title','description','category','date','location','total_seats','available_seats','price','organizer_id','created_at','updated_at'],bookings:['id','event_id','attendee_id','tickets_booked','total_price','status','created_at','updated_at']};
  const seen=new Set(result.rows.map(r=>`${r.table_name}.${r.column_name}`));
  for(const [table,fields] of Object.entries(columns)) for(const field of fields) assert.ok(seen.has(`${table}.${field}`),`Missing ${table}.${field}; apply schema.sql`);
  console.log('PASS: PostgreSQL connectivity and all 27 expected columns. Read-only check.');
} catch(error){ console.error('Database check failed:',error.code??error.message); process.exitCode=1; } finally { await pool.end(); }

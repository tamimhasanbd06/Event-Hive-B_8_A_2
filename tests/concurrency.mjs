// Run against a dedicated test database with the API server already running.
import assert from 'node:assert/strict';
const base = process.env.BASE_URL || 'http://localhost:5000';
const run = Date.now();
async function call(method,path,body,token) {
 const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return {status:res.status,body:await res.json()};
}
async function account(role, suffix) {
 const email=`concurrency-${run}-${suffix}@example.com`,password='TestPassword123!';
 assert.equal((await call('POST','/api/v1/auth/signup',{name:suffix,email,password,role})).status,201);
 const login=await call('POST','/api/v1/auth/login',{email,password});
 assert.equal(login.status,200); return login.body.data.token;
}
const organizer=await account('organizer','organizer');
const a=await account('attendee','a'), b=await account('attendee','b');
const ev=await call('POST','/api/v1/events',{title:'Concurrency '+run,description:'Test only',category:'tech',date:new Date(Date.now()+86400000).toISOString(),location:'Dhaka',total_seats:10,price:10.25},organizer);
assert.equal(ev.status,201); const id=ev.body.data.id;
const [x,y]=await Promise.all([call('POST','/api/v1/bookings',{event_id:id,tickets_booked:8},a),call('POST','/api/v1/bookings',{event_id:id,tickets_booked:5},b)]);
assert.deepEqual([x.status,y.status].sort(),[201,400]);
const winner=x.status===201?x:y, token=x.status===201?a:b, qty=winner.body.data.tickets_booked;
assert.equal((await call('GET',`/api/v1/events/${id}`)).body.data.available_seats,10-qty);
const path=`/api/v1/bookings/${winner.body.data.id}/cancel`;
const cancels=await Promise.all([call('PATCH',path,undefined,token),call('PATCH',path,undefined,token)]);
assert.deepEqual(cancels.map(r=>r.status).sort(),[200,409]);
assert.equal((await call('GET',`/api/v1/events/${id}`)).body.data.available_seats,10);
assert.equal((await call('DELETE',`/api/v1/events/${id}`,undefined,organizer)).status,200);
console.log('PASS: concurrent booking, concurrent cancellation and seat restoration. Test accounts remain.');

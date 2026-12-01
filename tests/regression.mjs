// Run only against a disposable local/preview database. Test accounts remain.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base = (process.env.BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
if (process.env.ALLOW_TEST_WRITES !== '1') throw new Error('Set ALLOW_TEST_WRITES=1 only for an isolated test database.');
const run = randomUUID();
const root = '/api/v1';
let passed = 0;
const exact = (obj, keys) => assert.deepEqual(Object.keys(obj).sort(), [...keys].sort());
const date = value => assert.equal(value, new Date(value).toISOString());
const events = ['id','title','description','category','date','location','total_seats','available_seats','price','organizer_id','created_at','updated_at'];
const bookings = ['id','event_id','attendee_id','tickets_booked','total_price','status','created_at','updated_at'];
async function call(label, method, path, status, body, token, check, raw = false) {
    const response = await fetch(base + root + path, {
        method, headers: {'Content-Type':'application/json', ...(token ? {Authorization:raw ? token : `Bearer ${token}`} : {})},
        ...(body === undefined ? {} : {body:JSON.stringify(body)})
    });
    const json = await response.json();
    assert.equal(response.status,status,`${label}: ${JSON.stringify(json)}`);
    assert.equal(json.success,status < 400,label);
    assert.equal(typeof json.message,'string',label);
    if (status < 400) exact(json,['success','message','data']);
    else { assert.ok(!('stack' in json)); assert.ok(!('data' in json)); }
    if (check) check(json.data,json);
    console.log(`PASS ${++passed}: ${label}`);
    return json.data;
}
async function account(suffix,role) {
    const email = `${run}-${suffix}@example.com`, password='Regression123!';
    const u=await call(`signup ${suffix}`,'POST','/auth/signup',201,{name:suffix,email,password,...(role?{role}:{})},undefined,(d,r)=>{
        exact(d,['id','name','email','role','created_at','updated_at']); assert.equal(d.role,role||'attendee'); assert.equal(r.message,'User registered successfully'); date(d.created_at); date(d.updated_at);
    });
    const login=await call(`login ${suffix}`,'POST','/auth/login',200,{email,password},undefined,(d,r)=>{
        exact(d,['token','user']); exact(d.user,['id','name','email','role']); assert.equal(r.message,'Login successful');
        const payload=JSON.parse(Buffer.from(d.token.split('.')[1],'base64url').toString()); assert.equal(payload.id,u.id); assert.equal(payload.role,u.role); assert.ok(payload.exp>payload.iat);
    });
    return login.token;
}
const owner=await account('owner','organizer');
const other=await account('other','organizer');
const attendee=await account('attendee');
const future = new Date(Date.now()+86400000*7).toISOString();
const past = new Date(Date.now()-86400000).toISOString();
const e=await call('create with raw token','POST','/events',201,{title:`Contract ${run}`,description:`Description ${run}`,category:'tech',date:future,location:'Dhaka',total_seats:10,price:10.25},owner,(d,r)=>{exact(d,events);assert.equal(d.available_seats,10);assert.equal(d.price,'10.25');assert.equal(r.message,'Event created successfully');date(d.date);},true);
const ep=`/events/${e.id}`;
await call('resource first missing event','PATCH','/events/2147483647',404,{},attendee);
await call('resource first wrong owner','PATCH',ep,403,{},other);
await call('empty patch owner','PATCH',ep,400,{},owner,(_,r)=>assert.ok(Array.isArray(r.errors)));
await call('public detail','GET',ep,200,undefined,undefined,(d,r)=>{exact(d,[...events,'organizer']);exact(d.organizer,['id','name','email']);assert.equal(d.organizer.id,d.organizer_id);assert.equal(r.message,'Event retrieved successfully');});
await call('description search case insensitive','GET',`/events?search=${encodeURIComponent(`DESCRIPTION ${run}`)}`,200,undefined,undefined,d=>assert.ok(d.some(x=>x.id===e.id)));
await call('parameterized injection-like search','GET',`/events?search=${encodeURIComponent("' OR 1=1 --")}`,200,undefined,undefined,d=>assert.ok(Array.isArray(d)));
await call('owner cannot book','POST','/bookings',403,{event_id:e.id,tickets_booked:1},owner);
const b=await call('book exact decimal price','POST','/bookings',201,{event_id:e.id,tickets_booked:3},attendee,(d,r)=>{exact(d,bookings);assert.equal(d.total_price,'30.75');assert.equal(r.message,'Tickets booked successfully');});
const bp=`/bookings/${b.id}/cancel`;
await call('seat decrement','GET',ep,200,undefined,undefined,d=>assert.equal(d.available_seats,7));
await call('capacity below sold','PATCH',ep,400,{total_seats:2},owner);
await call('delete confirmed forbidden','DELETE',ep,400,undefined,owner);
await call('update capacity and price','PATCH',ep,200,{total_seats:12,price:20},owner,(d,r)=>{exact(d,events);assert.equal(d.available_seats,9);assert.equal(d.price,'20.00');assert.equal(r.message,'Event updated successfully');});
await call('booking history exact shape and ISO date','GET','/bookings',200,undefined,attendee,(d,r)=>{assert.equal(r.message,'Bookings retrieved successfully');const row=d.find(x=>x.id===b.id);exact(row,['id','event','tickets_booked','total_price','status','created_at']);exact(row.event,['id','title','date','location']);assert.equal(row.event.date,future);date(row.event.date);assert.equal(row.total_price,'30.75');});
await call('other history empty','GET','/bookings',200,undefined,other,d=>assert.deepEqual(d,[]));
await call('unlisted booking detail route absent','GET',`/bookings/${b.id}`,404,undefined,attendee);
await call('other user cancellation forbidden','PATCH',bp,403,undefined,other);
await call('move event into past','PATCH',ep,200,{date:past},owner);
await call('past cancellation blocked','PATCH',bp,400,undefined,attendee);
await call('past booking blocked','POST','/bookings',400,{event_id:e.id,tickets_booked:1},other);
await call('restore event date','PATCH',ep,200,{date:future},owner);
await call('cancel exact shape','PATCH',bp,200,undefined,attendee,(d,r)=>{exact(d,bookings);assert.equal(d.status,'cancelled');assert.equal(r.message,'Booking cancelled successfully');});
await call('repeat cancel','PATCH',bp,409,undefined,attendee);
await call('seats restored once','GET',ep,200,undefined,undefined,d=>assert.equal(d.available_seats,12));
await call('delete after cancel','DELETE',ep,200,undefined,owner,(d,r)=>{assert.equal(d,null);assert.equal(r.message,'Event deleted successfully');});
await call('cascade removed booking','GET','/bookings',200,undefined,attendee,d=>assert.deepEqual(d,[]));
await call('deleted event missing','GET',ep,404);
await call('invalid token','GET','/bookings',401,undefined,'not-a-token');
await call('missing token','GET','/bookings',401);
console.log(`${passed} regression checks passed. Test accounts remain; run only on isolated database.`);

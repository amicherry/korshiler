// Рейтинг по ЖК/районам/городам и вход через Telegram с проверкой номера в E-KNOT (заглушка сервера).
const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{ const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1200,height:675}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/fonts.googleapis.com/**', r=>r.abort());
 await pg.addInitScript({content: fs.readFileSync('widefont.js','utf8')});
 await pg.goto('file://'+process.cwd()+'/index.html?stable'); await pg.waitForTimeout(1500);
 const r = await pg.evaluate(async()=>{
   const H = MockServer.handle, out = {};
   const tg = (id, phone, fn) => ({ lang:'kz', tg:{ initData:'user='+encodeURIComponent(JSON.stringify({id, first_name: fn})), phone } });
   const a = await H('POST','/auth',{ body: tg(501,'+7 701 123 45 67','Ami') }); out.eknotUser = [a.user.eknot, a.user.name, a.user.complex && a.user.complex.name, a.user.apartment];
   const b = await H('POST','/auth',{ body: tg(502,'+77770001111','Nick_K') }); out.newUser = [b.user.eknot, b.user.name, b.user.complex];
   out.needHome = (await H('GET','/leaderboard',{ session:b.session, query:{ scope:'district' } })).needHome;
   out.sug = (await H('GET','/complexes',{ query:{ city:'Астана', district:'esil', q:'нурлы' } })).complexes.map(c=>c.name+'/'+c.players);
   const h1 = await H('PUT','/home',{ session:b.session, body:{ city:'Астана', district:'esil', complexName:'жк Нұрлы' } }); out.sameCx = h1.complex.id;   // нашёл существующий
   const h2 = await H('PUT','/home',{ session:b.session, body:{ city:'Астана', district:'nura', complexName:'Жаңа Үй' } }); out.newCx = [h2.complex.name, h2.complex.verified];
   let e1=null; try { await H('PUT','/home',{ session:a.session, body:{ city:'Астана', district:'esil', complexName:'X' } }); } catch(e){ e1=e.code; } out.eknotLocked = e1;
   const run = await H('POST','/tours/start',{ session:b.session, body:{ tourId:'L1' } }); MockServer.debugDB().runs[run.runId].startedAt -= 60000;
   const ev=[]; for (let apt=5; apt<=20; apt++) ev.push({ t:'yes', apt, via:'door' });
   await H('POST','/tours/finish',{ session:b.session, body:{ runId: run.runId, events: ev } });
   for (const sc of ['complex','district','city']) { const L = await H('GET','/leaderboard',{ session:b.session, query:{ scope:sc } });
     out[sc] = L.top.map(t=>t.rank+'.'+t.name+(t.players!=null?'('+t.players+')':'')+':'+t.best+(t.me?'*':'')).join(' | '); }
   return out; });
 console.log(JSON.stringify(r,null,1));
 const ok = r.eknotUser[0]===true && r.eknotUser[1]==='Әмина' && r.newUser[0]===false && r.newUser[1]==='Nick_K' && r.newUser[2]===null && r.needHome && r.sameCx==='c-17' && r.newCx[1]===false && r.eknotLocked==='from_eknot' && /\*/.test(r.district) && /\*/.test(r.city);
 // экраны
 await pg.evaluate(async()=>{ const a = await MockServer.handle('POST','/auth',{ body:{ lang:'kz', tg:{ initData:'user='+encodeURIComponent(JSON.stringify({id:502,first_name:'Nick_K'})), phone:'+77770001111' } } });
   API.session = a.session; USER = a.user; });
 await pg.evaluate(()=>go('home',{next:'leaderboard'})); await pg.waitForTimeout(400);
 await pg.fill('#homeInput','Нұр'); await pg.waitForTimeout(1200); await pg.screenshot({ path:'shots/home.png' });
 await pg.evaluate(()=>{ go('leaderboard', { scope:'district' }); }); await pg.waitForTimeout(1200); await pg.screenshot({ path:'shots/rating_district.png' });
 await pg.evaluate(()=>{ go('leaderboard', { scope:'city' }); }); await pg.waitForTimeout(1200); await pg.screenshot({ path:'shots/rating_city.png' });
 console.log(ok ? 'OK' : 'FAIL', 'errors', errs.slice(0,3)); await b.close(); })();

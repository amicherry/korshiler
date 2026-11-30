// Достижения: сервер (заглушка) открывает их по событиям, не дублирует, пишет «боту» в Telegram только тем, кто разрешил.
const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{ const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1200,height:675}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/fonts.googleapis.com/**', r=>r.abort());
 await pg.addInitScript({content: fs.readFileSync('widefont.js','utf8')});
 await pg.goto('file://'+process.cwd()+'/index.html?stable'); await pg.waitForTimeout(1500);
 const r = await pg.evaluate(async()=>{
   const H = MockServer.handle, db = MockServer.debugDB(), log = [];
   // игрок из Telegram с разрешением писать
   const a = await H('POST','/auth',{ body:{ lang:'kz', tg:{ initData:'user='+encodeURIComponent(JSON.stringify({id:777,first_name:'Әмина'})), phone:'+7700' } } });
   const s = a.session; await H('POST','/tg/write',{ session:s, body:{ allowed:true, lang:'kz' } });
   const run = await H('POST','/tours/start',{ session:s, body:{ tourId:'L1' } }); db.runs[run.runId].startedAt -= 60000;
   const ev = []; for (let apt=5; apt<=20; apt++) ev.push({ t:'yes', apt, via: apt<=15 ? 'notify' : 'door' });
   const f1 = await H('POST','/tours/finish',{ session:s, body:{ runId: run.runId, events: ev } }); log.push(['tour', f1.success, f1.achievements]);
   const run2 = await H('POST','/tours/start',{ session:s, body:{ tourId:'L1' } }); db.runs[run2.runId].startedAt -= 60000;
   const f2 = await H('POST','/tours/finish',{ session:s, body:{ runId: run2.runId, events: ev } }); log.push(['again', f2.achievements]);
   const q = await H('POST','/quiz/finish',{ session:s, body:{ tourId:'L1', firstTry:5, second:0, hardFirst:0, total:5, wrong:0, seconds:60 } }); log.push(['quiz', q.achievements]);
   const list = await H('GET','/achievements',{ session:s });
   // гость: достижения есть, но бот не пишет
   const g = await H('POST','/auth',{ body:{ deviceId:'g-1', lang:'ru' } }); const rg = await H('POST','/tours/start',{ session:g.session, body:{ tourId:'L1' } }); db.runs[rg.runId].startedAt -= 60000;
   const fg = await H('POST','/tours/finish',{ session:g.session, body:{ runId: rg.runId, events: ev.slice(0,3) } });
   return { log, n: list.achievements.length, outbox: db.tgOutbox.map(m => m.chat_id + ': ' + m.text.split('\n')[0]), guest: fg.achievements };
 });
 console.log(JSON.stringify(r, null, 1));
 // экран: рейтинг → вкладка достижений
 await pg.evaluate(async()=>{ USER = await API.auth(); go('leaderboard'); scenes.leaderboard.scope='ach'; scenes.leaderboard.fetch(); await new Promise(r=>setTimeout(r,800)); scenes.leaderboard.data.achievements=[{id:'first_yes'},{id:'first_win'},{id:'digital_10'}]; });
 await pg.waitForTimeout(1500); await pg.screenshot({ path: 'shots/ach_tab.png' });
 await pg.evaluate(()=>{ achShow(['first_win']); }); await pg.waitForTimeout(500); await pg.screenshot({ path: 'shots/ach_toast.png' });
 console.log('errors', errs.slice(0,3)); await b.close(); })();

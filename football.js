// Egern Generic script | Football Calendar v4.1 (ESPN)
// Widget env: TEAM=PSG/FCB/ESP/FRA/ALL; MODE=NEXT/CALENDAR;
// TIME=MY/LOCAL/BOTH (BOTH = NEXT only, my time + venue time); MY_TZ=DEVICE or IANA timezone (e.g. Asia/Shanghai);
// MONTH=0 (current), 1 (next), or YYYY-MM. ESPN only.

const TEAMS={PSG:{fm:9847,espn:160,name:'PSG',color:'#6EACFF',slug:'paris-saint-germain'},FCB:{fm:8634,espn:83,name:'FC Barcelona',color:'#F57B9F',slug:'barcelona'},ESP:{fm:6720,espn:164,name:'Spain',color:'#F2BF57',slug:'spain'},FRA:{fm:6723,espn:478,name:'France',color:'#A5A2FF',slug:'france'}};

const W='#F7F9FF',M='#9EADC3',BG='#101827',CARD='#202D42';
const ES='https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/';
const pad=n=>String(n).padStart(2,'0');

const tx=(text,size=12,color=W,weight='medium',extra={})=>({type:'text',text:String(text),font:{size,weight},textColor:color,maxLines:1,minScale:0.65,...extra});

const stack=(direction,children,gap=0,extra={})=>({type:'stack',direction,alignItems:'center',gap,children,...extra});

const row=(a,g=0,e={})=>stack('row',a,g,e),col=(a,g=0,e={})=>stack('column',a,g,e);

const sp=(length)=>length===undefined?{type:'spacer'}:{type:'spacer',length};

const read=(ctx,k)=>{try{return ctx.storage.getJSON(k)}catch(_){return null}};
const save=(ctx,k,v)=>{try{ctx.storage.setJSON(k,v)}catch(_){}};

function validZone(z){
 if(!z||typeof z!=='string')return false;
 try{
  new Intl.DateTimeFormat('en',{timeZone:z}).format(0);
  return true
 }catch(_){return false}
}

function parts(ms,zone){
 const d=new Date(ms);
 if(zone==='DEVICE'){
  return {y:d.getFullYear(),m:d.getMonth()+1,d:d.getDate(),h:d.getHours(),min:d.getMinutes()};
 }
 if(zone==='UTC'){
  return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours(),min:d.getUTCMinutes()};
 }
 const a={};
 for(const p of new Intl.DateTimeFormat('en-GB',{
  timeZone:zone,
  year:'numeric',
  month:'2-digit',
  day:'2-digit',
  hour:'2-digit',
  minute:'2-digit',
  hourCycle:'h23'
 }).formatToParts(d))a[p.type]=p.value;
 return {y:+a.year,m:+a.month,d:+a.day,h:+a.hour%24,min:+a.minute};
}

const dateKey=p=>`${p.y}-${pad(p.m)}-${pad(p.d)}`;
const clock=p=>`${pad(p.h)}:${pad(p.min)}`;
const fmt=(p)=>`${pad(p.m)}/${pad(p.d)} · ${clock(p)}`;

const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');

const known=(source,id)=>Object.keys(TEAMS).find(k=>String(TEAMS[k][source==='FM'?'fm':'espn'])===String(id));

function short(n,provided){
 const x=String(n||'TBD');
 const s=norm(x);
 const map={
  parissaintgermain:'PSG',
  psg:'PSG',
  barcelona:'FCB',
  fcbarcelona:'FCB',
  spain:'ESP',
  france:'FRA',
  atleticomadrid:'ATM',
  realmadrid:'RMA',
  manchestercity:'MCI',
  manchesterunited:'MUN',
  celtavigo:'CEL'
 };
 return map[s]||(
  provided&&String(provided).length<=4
  ?String(provided).toUpperCase()
  :x.replace(/[^A-Za-zÀ-ÿ0-9 ]/g,'').split(/\s+/).filter(Boolean).length>1
  ?x.split(/\s+/).map(a=>a[0]).join('').slice(0,4).toUpperCase()
  :x.slice(0,3).toUpperCase()
 );
}

function side(t,src){
 if(typeof t==='string')t={name:t};
 t=t||{};
 const id=String(t.id||''),
 k=known(src,id),
 n=k?TEAMS[k].name:(t.shortDisplayName||t.shortName||t.name||t.displayName||t.longName||'TBD');

 return {
  id,
  k:k||'',
  name:n,
  abbr:k||short(n,t.abbreviation),
  logo:src==='FM'&&/^\d+$/.test(id)
   ?`https://images.fotmob.com/image_resources/logo/teamlogo/${id}_small.png`
   :((t.logos||[])[0]?.href||t.logo||(/^[0-9]+$/.test(id)?`https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`:''))
 };
}

function league(n){
 const name=typeof n==='string'?n:(n?.name||n?.shortName||n?.leagueName||'Football');
 return ({
  spanishlaliga:'La Liga',
  frenchligue1:'Ligue 1',
  uefachampionsleague:'Champions League',
  spanishcopadelrey:'Copa del Rey',
  frenchcoupedefrance:'Coupe de France',
  uefanationsleague:'Nations League',
  fifaworldcup:'World Cup',
  internationalfriendly:'International Friendly',
  spanishsupercopa:'Supercopa',
  frenchtropheedeschampions:'Trophée des Champions'
 })[norm(name)]||name;
}

function parseES(j,key){
 if(!Array.isArray(j.events))throw Error('ESPN schema');

 return j.events.flatMap(e=>{
  const c=e.competitions?.[0],
  s=c?.status?.type||e.status?.type||{},
  a=c?.competitors||[],
  h=side(a.find(x=>x.homeAway==='home')?.team,'ES'),
  v=side(a.find(x=>x.homeAway==='away')?.team,'ES'),
  time=Date.parse(e.date||c?.date||'');

  if(!Number.isFinite(time)||!e.id||(h.k!==key&&v.k!==key))return [];

  return [{
   id:'ES'+e.id,
   raw:String(e.id),
   src:'ES',
   time,
   home:h,
   away:v,
   league:league(e.league||e.leagues?.[0]||e.season?.name),
   finished:!!s.completed||s.state==='post',
   started:s.state==='in',
   cancelled:/postpon|cancel|abandon/i.test(s.name||''),
   tbd:e.timeValid===false||c?.timeValid===false,
   zone:venueZone(c?.venue),
   url:e.links?.[0]?.href||teamURL(key)
  }];
 });
}

const teamURL=k=>`https://www.espn.com/soccer/team/fixtures/_/id/${TEAMS[k].espn}`;

const headers={
 'Accept':'application/json',
 'Accept-Language':'en'
};

async function getJSON(ctx,url){
 const r=await ctx.http.get(url,{headers,timeout:6500});
 if(r.status!==200)throw Error('HTTP '+r.status);
 return r.json();
}

async function load(ctx,key,now,prefer){
 const base=ES+TEAMS[key].espn+'/schedule';

 async function fetchPart(future){
  const k='football-v3-schedule-'+key+'-'+(future?'future':'past'),
  old=read(ctx,k);

  if(old&&Array.isArray(old.matches)&&now-old.at<45*60000)
   return {...old,stale:false};

  try{
   const d=await getJSON(ctx,base+(future?'?fixture=true':''));

   if(d.team?.id&&String(d.team.id)!==String(TEAMS[key].espn))
    throw Error('Wrong team');

   const matches=parseES(d,key);

   if(d.events.length&&!matches.length)
    throw Error('No matching rows');

   const data={
    matches,
    at:now,
    source:'ES',
    stale:false
   };

   save(ctx,k,data);
   return data;

  }catch(e){
   console.log(key+' '+(future?'fixtures':'past')+': '+e.message);

   if(old&&Array.isArray(old.matches)&&now-old.at<7*864e5)
    return {...old,stale:true};

   return {
    matches:[],
    failed:true,
    source:'ES'
   };
  }
 }

 const [past,future]=await Promise.all([
  fetchPart(false),
  fetchPart(true)
 ]);

 const merged=new Map();

 for(const m of [...future.matches,...past.matches]){
  const old=merged.get(m.id);

  if(!old||m.finished||m.started||m.cancelled)
   merged.set(m.id,m);
 }

 return {
  matches:[...merged.values()],
  source:'ES',
  stale:past.stale||future.stale,
  failed:past.failed||future.failed
 };
}

// Stadium-local timezone mapping

const COUNTRY={
 france:'Europe/Paris',
 fra:'Europe/Paris',
 germany:'Europe/Berlin',
 deu:'Europe/Berlin',
 ger:'Europe/Berlin',
 italy:'Europe/Rome',
 ita:'Europe/Rome',
 england:'Europe/London',
 eng:'Europe/London',
 unitedkingdom:'Europe/London',
 uk:'Europe/London',
 gbr:'Europe/London',
 scotland:'Europe/London',
 sco:'Europe/London',
 wales:'Europe/London',
 wal:'Europe/London',
 ireland:'Europe/Dublin',
 irl:'Europe/Dublin',
 netherlands:'Europe/Amsterdam',
 ned:'Europe/Amsterdam',
 nld:'Europe/Amsterdam',
 belgium:'Europe/Brussels',
 bel:'Europe/Brussels',
 switzerland:'Europe/Zurich',
 sui:'Europe/Zurich',
 che:'Europe/Zurich',
 austria:'Europe/Vienna',
 aut:'Europe/Vienna',
 denmark:'Europe/Copenhagen',
 den:'Europe/Copenhagen',
 dnk:'Europe/Copenhagen',
 norway:'Europe/Oslo',
 nor:'Europe/Oslo',
 sweden:'Europe/Stockholm',
 swe:'Europe/Stockholm',
 poland:'Europe/Warsaw',
 pol:'Europe/Warsaw',
 czechia:'Europe/Prague',
 czechrepublic:'Europe/Prague',
 cze:'Europe/Prague',
 croatia:'Europe/Zagreb',
 cro:'Europe/Zagreb',
 hrv:'Europe/Zagreb',
 turkey:'Europe/Istanbul',
 turkiye:'Europe/Istanbul',
 tur:'Europe/Istanbul',
 greece:'Europe/Athens',
 gre:'Europe/Athens',
 grc:'Europe/Athens',
 azerbaijan:'Asia/Baku',
 aze:'Asia/Baku',
 saudiarabia:'Asia/Riyadh',
 ksa:'Asia/Riyadh',
 sau:'Asia/Riyadh',
 qatar:'Asia/Qatar',
 qat:'Asia/Qatar',
 japan:'Asia/Tokyo',
 jpn:'Asia/Tokyo'
};

// Stadium-name fragments -> IANA zone. Matched against the normalised
// stadium + city string, so a venue given as only {name:'Estadio de
// Mestalla'} still resolves. Deliberately no team names here.
const STADIUM_ZONES={
 // Spain
 mestalla:'Europe/Madrid',
 sanmames:'Europe/Madrid',
 sanchezpizjuan:'Europe/Madrid',
 benitovillamarin:'Europe/Madrid',
 metropolitano:'Europe/Madrid',
 wanda:'Europe/Madrid',
 lacartuja:'Europe/Madrid',
 riazor:'Europe/Madrid',
 balaidos:'Europe/Madrid',
 elmolinon:'Europe/Madrid',
 montilivi:'Europe/Madrid',
 anoeta:'Europe/Madrid',
 realearena:'Europe/Madrid',
 elsadar:'Europe/Madrid',
 martinezvalero:'Europe/Madrid',
 loscarmenes:'Europe/Madrid',
 sonmoix:'Europe/Madrid',
 zorrilla:'Europe/Madrid',
 butarque:'Europe/Madrid',
 coliseum:'Europe/Madrid',
 vallecas:'Europe/Madrid',
 cornella:'Europe/Madrid',
 campnou:'Europe/Madrid',
 montjuic:'Europe/Madrid',
 bernabeu:'Europe/Madrid',
 // France
 parcdesprinces:'Europe/Paris',
 stadefrance:'Europe/Paris',
 velodrome:'Europe/Paris',
 groupama:'Europe/Paris',
 pierremauroy:'Europe/Paris',
 allianzriviera:'Europe/Paris',
 matmutatlantique:'Europe/Paris',
 beaujoire:'Europe/Paris',
 geoffroyguichard:'Europe/Paris',
 mosson:'Europe/Paris',
 abbedechamps:'Europe/Paris',
 roazhonpark:'Europe/Paris',
 // England
 wembley:'Europe/London',
 emirates:'Europe/London',
 stamfordbridge:'Europe/London',
 etihad:'Europe/London',
 anfield:'Europe/London',
 oldtrafford:'Europe/London',
 tottenhamhotspur:'Europe/London',
 villapark:'Europe/London',
 stjamespark:'Europe/London',
 londonstadium:'Europe/London',
 // Germany / Italy / Netherlands / Belgium
 allianzarena:'Europe/Berlin',
 signalidunapark:'Europe/Berlin',
 westfalenstadion:'Europe/Berlin',
 sansiro:'Europe/Rome',
 giuseppemeazza:'Europe/Rome',
 stadioolimpico:'Europe/Rome',
 allianzstadium:'Europe/Rome',
 sanpaolo:'Europe/Rome',
 maradona:'Europe/Rome',
 johancruijffarena:'Europe/Amsterdam',
 kuip:'Europe/Amsterdam',
 philipsstadion:'Europe/Amsterdam',
 constantvandenstock:'Europe/Brussels',
 janbreydel:'Europe/Brussels'
};

// Known host cities -> IANA zone, used when only a city is given.
const CITY_ZONES={
 valencia:'Europe/Madrid',
 madrid:'Europe/Madrid',
 barcelona:'Europe/Madrid',
 sevilla:'Europe/Madrid',
 seville:'Europe/Madrid',
 bilbao:'Europe/Madrid',
 vigo:'Europe/Madrid',
 gijon:'Europe/Madrid',
 girona:'Europe/Madrid',
 getafe:'Europe/Madrid',
 leganes:'Europe/Madrid',
 pamplona:'Europe/Madrid',
 valladolid:'Europe/Madrid',
 elche:'Europe/Madrid',
 almeria:'Europe/Madrid',
 granada:'Europe/Madrid',
 mallorca:'Europe/Madrid',
 palma:'Europe/Madrid',
 santander:'Europe/Madrid',
 sansebastian:'Europe/Madrid',
 donostia:'Europe/Madrid',
 cadiz:'Europe/Madrid',
 malaga:'Europe/Madrid',
 murcia:'Europe/Madrid',
 zaragoza:'Europe/Madrid',
 cordoba:'Europe/Madrid',
 burgos:'Europe/Madrid',
 oviedo:'Europe/Madrid',
 coruna:'Europe/Madrid',
 lacoruna:'Europe/Madrid',
 paris:'Europe/Paris',
 marseille:'Europe/Paris',
 lyon:'Europe/Paris',
 lille:'Europe/Paris',
 nice:'Europe/Paris',
 lens:'Europe/Paris',
 nantes:'Europe/Paris',
 bordeaux:'Europe/Paris',
 toulouse:'Europe/Paris',
 saintdenis:'Europe/Paris',
 rennes:'Europe/Paris',
 strasbourg:'Europe/Paris',
 montpellier:'Europe/Paris',
 london:'Europe/London',
 manchester:'Europe/London',
 liverpool:'Europe/London',
 birmingham:'Europe/London',
 newcastle:'Europe/London',
 leeds:'Europe/London',
 lisbon:'Europe/Lisbon',
 lisboa:'Europe/Lisbon',
 porto:'Europe/Lisbon',
 berlin:'Europe/Berlin',
 munich:'Europe/Berlin',
 munchen:'Europe/Berlin',
 dortmund:'Europe/Berlin',
 hamburg:'Europe/Berlin',
 rome:'Europe/Rome',
 roma:'Europe/Rome',
 milan:'Europe/Rome',
 milano:'Europe/Rome',
 turin:'Europe/Rome',
 torino:'Europe/Rome',
 naples:'Europe/Rome',
 napoli:'Europe/Rome',
 amsterdam:'Europe/Amsterdam',
 rotterdam:'Europe/Amsterdam',
 eindhoven:'Europe/Amsterdam',
 brussels:'Europe/Brussels',
 bruxelles:'Europe/Brussels',
 brugge:'Europe/Brussels',
 zurich:'Europe/Zurich',
 vienna:'Europe/Vienna',
 wien:'Europe/Vienna'
};

function venueZone(v){
 // ESPN sometimes returns the venue as a bare string.
 if(typeof v==='string')v={name:v};
 if(!v||typeof v!=='object')return null;

 for(const z of [
  v.timezone,
  v.timeZone,
  v.timezone?.name,
  v.timezone?.id,
  v.timeZone?.name,
  v.timeZone?.id
 ]){
  if(typeof z==='string'&&z.includes('/')&&validZone(z))
   return z;
 }

 const city=norm(v.city||v.address?.city||''),
 name=norm(v.name||v.fullName||v.shortName||v.displayName||v.stadium||''),
 country=norm(v.country?.name||v.country||v.address?.country||''),
 combined=city+name;

 if(/laspalmas|tenerife|grancanaria|canary|santacruzdetenerife/.test(combined))
  return 'Atlantic/Canary';

 if(/azores|pontadelgada/.test(combined))
  return 'Atlantic/Azores';

 if(/madeira|funchal/.test(combined))
  return 'Atlantic/Madeira';

 // Stadium names, keyed by name fragment, not by team: a stadium in
 // Valencia is Europe/Madrid wherever the visiting team comes from.
 for(const [frag,zone] of Object.entries(STADIUM_ZONES)){
  if(combined.includes(frag))return zone;
 }

 // City alone, without a country field, is enough when the city is known.
 if(CITY_ZONES[city])return CITY_ZONES[city];

 if(['spain','esp'].includes(country)&&city)
  return 'Europe/Madrid';

 if(['portugal','por','prt'].includes(country)&&city)
  return 'Europe/Lisbon';

 if(COUNTRY[country]&&city)
  return COUNTRY[country];

 if(/barcelona|campnou|montjuic|madrid|bernabeu/.test(combined))
  return 'Europe/Madrid';

 if(/paris|parcdesprinces|stadefrance|saintdenis|toulouse/.test(combined))
  return 'Europe/Paris';

 return null;
}

function extractVenue(j){
 const box=j.content?.matchFacts?.infoBox||{},
 stad=box.Stadium||box.stadium||j.general?.venue||j.general?.stadium;

 return venueZone(stad)||venueZone(j.general?.venue)||venueZone(j.general?.stadium);
}

// Confirmed venues ESPN does not (yet) return. Keyed by ESPN event id
// (m.raw) AND kickoff time, so an id can never apply it to another
// match. This is a per-match fact, not a guess from the home team's
// nationality: Spain's home games are not all in Madrid.
// 401936104: Spain vs France, 2027-03-25 19:45Z, UEFA Nations League QF
// 1st leg, Estadio de Mestalla, Valencia, 20:45 local (RFEF / UEFA).
// Checked 2026-12-04: ESPN's schedule and summary JSON for this event
// contain no venue field at all (gameInfo is {}), which is why it
// showed VENUE TIME Unavailable. The 2nd leg (401936101, 2027-03-28,
// France home) has no confirmed venue in the material given, so it is
// deliberately NOT listed here and stays Unavailable rather than guessed.
const KNOWN_VENUES={
 '401936104':{zone:'Europe/Madrid',time:'2027-03-25T19:45:00Z'}
};

async function ensureZone(ctx,m,now){
 if(m.zone&&validZone(m.zone))return m;

 const key='football-v3-zone-'+m.id,
 old=read(ctx,key);

 if(old&&now-old.at<7*864e5&&validZone(old.zone))
  return {...m,zone:old.zone};

 const known=KNOWN_VENUES[m.raw];

 if(known&&validZone(known.zone)&&m.time===Date.parse(known.time)){
  save(ctx,key,{zone:known.zone,at:now});
  return {...m,zone:known.zone};
 }

 try{
  let z=null;

  {
   const j=await getJSON(
    ctx,
    'https://site.api.espn.com/apis/site/v2/sports/soccer/all/summary?event='+m.raw
   );

   z=venueZone(j.gameInfo?.venue)||venueZone(j.header?.venue)||venueZone(j.header?.competitions?.[0]?.venue)||venueZone(j.venue);
  }

  if(z&&validZone(z)){
   save(ctx,key,{zone:z,at:now});
   return {...m,zone:z};
  }

 }catch(_){}

 return m;
}

function dedupe(a){
 const d=new Map();

 for(const m of a){
  const k=m.id;

  const same=[...d.values()].find(x=>
   x.home.k&&x.away.k&&
   x.home.k===m.home.k&&
   x.away.k===m.away.k&&
   Math.abs(x.time-m.time)<3600000
  );

  if(!same&&!d.has(k))
   d.set(k,m);
 }

 return [...d.values()].sort((a,b)=>a.time-b.time);
}

// Team crests and caching

function base64(bytes){
 const c='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 let o='';

 for(let i=0;i<bytes.length;i+=3){
  let a=bytes[i],
  b=bytes[i+1]||0,
  d=bytes[i+2]||0,
  n=(a<<16)|(b<<8)|d;

  o+=c[n>>18]+c[(n>>12)&63]+
  (i+1<bytes.length?c[(n>>6)&63]:'=')+
  (i+2<bytes.length?c[n&63]:'=');
 }

 return o;
}

async function crest(ctx,t,now){
 if(!t.logo||!/^https:\/\/(images\.fotmob\.com|a\.espncdn\.com)\//i.test(t.logo))
  return null;

 const k='football-v3-logo-'+t.logo,
 old=read(ctx,k);

 if(old&&now-old.at<30*864e5)
  return old.uri;

 try{
  const r=await ctx.http.get(t.logo,{timeout:4500});

  if(r.status!==200)
   return old?.uri||null;

  const b=new Uint8Array(await r.arrayBuffer());

  if(b.length>300000||b.length<8)
   return null;

  const png=b[0]===137&&b[1]===80,
  jpg=b[0]===255&&b[1]===216;

  if(!png&&!jpg)return null;

  const uri=`data:image/${png?'png':'jpeg'};base64,`+base64(b);

  save(ctx,k,{uri,at:now});

  return uri;

 }catch(_){
  return old?.uri||null;
 }
}

const abbr=s=>s.abbr||s.name.slice(0,3).toUpperCase();
const sideColor=s=>TEAMS[s.k]?.color||'#BAC9DA';

function emblem(t,src,size){
 return src?{
  type:'image',
  src,
  width:size,
  height:size,
  resizeMode:'contain'
 }:col([
  tx(abbr(t),Math.round(size*.30),sideColor(t),'bold',{
   textAlign:'center'
  })
 ],0,{
  width:size,
  height:size,
  backgroundColor:CARD,
  borderRadius:10
 });
}

function mparts(m,local,my){
 return parts(m.time,local?(m.zone||'UTC'):my);
}

function mlabel(m,local,my){
 return (m.tbd?'TBD':clock(mparts(m,local,my)))+
 (local&&!m.zone&&!m.tbd?' UTC':'');
}

function keyLabel(k){
 return k==='ALL'?'ALL TEAMS':k;
}

function zoneLabel(local,my){
 return local?'VENUE TIME*':
 my==='DEVICE'?'MY TIME':
 my==='Asia/Shanghai'?'BEIJING':my;
}

const MONTH_ABBR=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const dateStr=p=>`${MONTH_ABBR[p.m-1]} ${pad(p.d)}`;

// BOTH (NEXT only): my time + venue time, from the same epoch.
// Both dates are computed separately with parts(), so Intl applies each
// zone's DST rules and a cross-day kickoff shows two different dates.
// Venue time is only computed when m.zone is a valid IANA zone: never
// fall back to UTC here (mparts with local=true would), so an unknown
// venue zone stays explicitly unavailable instead of looking local.
function dualTimes(m,my){
 const mp=parts(m.time,my),
 venueKnown=!!(m.zone&&validZone(m.zone)),
 vp=venueKnown?parts(m.time,m.zone):null;

 return {
  myDate:dateStr(mp),
  myTime:m.tbd?'TBD':clock(mp),
  venueDate:vp?dateStr(vp):null,
  venueTime:m.tbd?'TBD':vp?clock(vp):null,
  venueKnown
 };
}

function top(k,right){
 return row([
  tx(keyLabel(k),12,TEAMS[k]?.color||W,'bold'),
  sp(),
  tx(right,9,M,'semibold')
 ],4);
}

function statusNote(results){
 if(results.some(x=>x.failed))
  return 'Partial / unavailable';

 if(results.some(x=>x.stale))
  return 'Cached data';

 return [...new Set(
  results.map(x=>x.source==='FM'?'FotMob':'ESPN')
 )].join(' + ');
}

// NEXT MATCH

function nextWidget(root,k,m,local,my,f,logos,note,opts,both){

 const small=f==='systemSmall',
 compact=f.startsWith('accessory');

 if(!m){
  return {
   ...root,
   children:[
    top(k,'NEXT MATCH'),
    sp(),
    tx(
     note.includes('unavailable')?'Data unavailable':'No scheduled match',
     13,W,'bold'
    ),
    sp(),
    tx(note==='ESPN'?'Schedule not published':note,9,M)
   ]
  };
 }

 const p=mparts(m,local,my),
 time=mlabel(m,local,my),
 date=`${[
  'JAN','FEB','MAR','APR','MAY','JUN',
  'JUL','AUG','SEP','OCT','NOV','DEC'
 ][p.m-1]} ${pad(p.d)}`;

 if(compact){
  if(both){
   const d=dualTimes(m,my);

   // Lock Screen circular / inline are too small for two zones: keep
   // the primary (my) time only, as in MY mode. Rectangular fits both.
   if(f==='accessoryCircular'||f==='accessoryInline'){
    return {
     ...root,
     padding:2,
     children:[
      tx(
       `${abbr(m.home)} v ${abbr(m.away)} · ${date} ${time}`,
       12,W,'semibold',{maxLines:2}
      )
     ]
    };
   }

   const venueLabel=d.venueKnown
    ?`${d.venueDate} ${d.venueTime} VENUE`
    :m.tbd?'TBD VENUE':'VENUE N/A';

   return {
    ...root,
    padding:2,
    children:[
     tx(
      `${abbr(m.home)} v ${abbr(m.away)}`,
      12,W,'semibold',{maxLines:1}
     ),
     tx(
      `${d.myDate} ${d.myTime} MY · ${venueLabel}`,
      11,M,'semibold',{maxLines:1}
     )
    ]
   };
  }

  return {
   ...root,
   padding:2,
   children:[
    tx(
     `${abbr(m.home)} v ${abbr(m.away)} · ${date} ${time}`,
     12,W,'semibold',{maxLines:2}
    )
   ]
  };
 }

 const size=small?37:58,
 label=t=>opts.short||small?abbr(t):t.name;

 const side=(t,i)=>col([
  emblem(t,logos[i],size),
  tx(label(t),small?11:12,W,'bold',{
   textAlign:'center'
  }),
  tx(i?'AWAY':'HOME',8,M)
 ],2,{flex:1});

 const countdown=opts.countdown&&!m.tbd?{
  type:'date',
  date:new Date(m.time).toISOString(),
  format:'relative',
  font:{
   size:9,
   weight:'medium'
  },
  textColor:M,
  textAlign:'center'
 }:null;

 const center=both?(()=>{
  const d=dualTimes(m,my);

  const venueBlock=d.venueKnown?[
   tx(d.venueDate,small?8:8,M,'semibold'),
   tx(d.venueTime,small?11:14,small?W:M,small?'semibold':'medium',{
    textAlign:'center'
   }),
   tx('VENUE TIME',small?7:7,M)
  ]:m.tbd?[
   tx('TBD',small?11:14,small?W:M,small?'semibold':'medium',{
    textAlign:'center'
   }),
   tx('VENUE TIME',small?7:7,M)
  ]:[
   // Venue zone unknown: say so. Never show a UTC clock as local time.
   tx('Unavailable',small?10:12,W,'semibold',{
    textAlign:'center'
   }),
   tx('VENUE TIME',small?7:7,M)
  ];

  return col([
   tx(d.myDate,small?8:9,M,'semibold'),
   tx(d.myTime,small?15:30,W,'bold',{
    textAlign:'center'
   }),
   tx('MY TIME',small?7:7,M),
   ...venueBlock,
   ...(!small&&countdown?[countdown]:[])
  ],1,{
   width:small?64:112
  });
 })():col([
  tx(date,small?9:11,M,'semibold'),
  tx(time,small?15:25,W,'bold',{
   textAlign:'center'
  }),
  ...(!small&&countdown?[countdown]:[])
 ],3,{
  width:small?42:88
 });

 const teams=row([
  side(m.home,0),
  center,
  side(m.away,1)
 ],small?1:4);

 const footer=row([
  tx(both?'MY + VENUE':zoneLabel(local,my).replace('*',''),8,M,'medium'),
  sp(),
  ...(note!=='ESPN'
   ?[tx(note,8,M)]
   :small&&countdown
   ?[countdown]
   :[tx('NEXT MATCH',8,M,'medium')])
 ]);

 return {
  ...root,
  url:m.url,
  padding:small?10:12,
  gap:3,
  children:[
   row([
    sp(),
    tx(m.league,small?10:11,M,'semibold',{
     textAlign:'center'
    }),
    sp()
   ]),
   sp(),
   teams,
   sp(),
   footer
  ]
 };
}

// Calendar legend (ALL mode only): coloured short dash + team abbreviation.
// The dash carries the team colour, the text uses the secondary colour;
// themed() converts both for light/dark, so no theme-specific code here.
function teamLegend(small){
 return row(
  Object.keys(TEAMS).map(t=>
   col([
    row([
     {type:'stack',width:small?6:10,height:small?2:3,backgroundColor:TEAMS[t].color,borderRadius:2,children:[]},
     tx(t,small?7:9,M,'semibold')
    ],small?1:3)
   ],0,{flex:1,alignItems:'center'})
  ),small?1:4);
}

// MATCH CALENDAR

function monthFor(now,my,raw){
 const p=parts(now,my);

 if(/^\d{4}-\d{2}$/.test(raw)){
  const [y,m]=raw.split('-').map(Number);

  if(y>=2000&&y<=2100&&m>=1&&m<=12)
   return {y,m};
 }

 const n=Number(raw),
 off=Number.isFinite(n)
  ?Math.max(-12,Math.min(12,Math.trunc(n)))
  :0;

 const d=new Date(Date.UTC(p.y,p.m-1+off,1));

 return {
  y:d.getUTCFullYear(),
  m:d.getUTCMonth()+1
 };
}

function calendarWidget(root,k,all,local,my,f,month,now,note,logos={}){

 const small=f==='systemSmall',
 large=f==='systemLarge'||f==='systemExtraLarge',
 today=dateKey(parts(now,my)),
 y=month.y,
 m=month.m,
 first=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7,
 days=new Date(Date.UTC(y,m,0)).getUTCDate(),
 weeks=Math.ceil((first+days)/7);

 const by={};
 let utcMissing=false;

 for(const x of all){
  if(x.cancelled)continue;

  const p=mparts(x,local,my);

  if(p.y!==y||p.m!==m)continue;

  (by[p.d]??=[]).push(x);

  if(local&&!x.zone)
   utcMissing=true;
 }

 const cell=(children,extra={})=>col(children,0,{
  flex:1,
  alignItems:'center',
  ...extra
 });

 const header=row(
  ['M','T','W','T','F','S','S'].map(x=>
   cell([tx(x,9,M,'semibold')])
  ),2
 );

 const rows=[];

 for(let w=0;w<weeks;w++){
  const cells=[];

  for(let j=0;j<7;j++){

   const day=w*7+j-first+1;

   if(day<1||day>days){
    cells.push(cell([tx(' ',10)],{
     height:large?36:small?14:15
    }));
    continue;
   }

   const a=by[day]||[],
   isToday=today===`${y}-${pad(m)}-${pad(day)}`,
   up=a.some(x=>x.time>=now&&!x.finished);

   const firstMatch=a[0];

   const color=firstMatch?(
    TEAMS[k]?.color||
    TEAMS[firstMatch.home.k]?.color||
    TEAMS[firstMatch.away.k]?.color||
    W
   ):W;

   let inner=[
    tx(
     day,
     small?10:11,
     a.length?color:isToday?'#9DE9D2':W,
     isToday||a.length?'bold':'medium'
    )
   ];

   if(a.length){

    if(large){

     const x=firstMatch;
     const opponent=x.home.k===k?x.away:x.home;

     const tag=k==='ALL'
      ?`${abbr(x.home)}–${abbr(x.away)}`
      :abbr(opponent);

     const logo=k!=='ALL'?logos[opponent.id]:null;

     inner.push(
      logo?row([
       emblem(opponent,logo,11),
       tx(tag+(a.length>1?' +':''),8,up?W:M,'semibold')
      ],1):
      tx(
       tag+(a.length>1?' +':''),
       8,up?W:M,'semibold',
       {textAlign:'center'}
      ),
      tx(mlabel(x,local,my),8,M)
     );

    }else{

     inner.push({
      type:'stack',
      direction:'row',
      height:3,
      gap:2,
      children:a.slice(0,3).map(x=>({
       type:'stack',
       width:small?3:5,
       height:3,
       backgroundColor:
        TEAMS[k]?.color||
        TEAMS[x.home.k]?.color||
        TEAMS[x.away.k]?.color||
        W,
       borderRadius:2,
       children:[]
      }))
     });

    }

   }

   cells.push(cell(inner,{
    height:large?36:small?14:15,
    backgroundColor:isToday
     ?'#30445E'
     :a.length?'#1D2C40':'#101827',
    borderRadius:4,
    ...(firstMatch?{url:firstMatch.url}:{})
   }));

  }

  rows.push(row(cells,2));

 }

 const games=Object.values(by).flat().sort((a,b)=>a.time-b.time);

 const up=games.filter(x=>
  x.time>=now&&!x.finished&&!x.started
 );

 const foot=utcMissing
  ?'* Unknown venue = UTC'
  :note==='ESPN'?'':note;

 const tail=[];

 if(large){

  const upcoming=up.slice(0,Math.max(1,6-weeks+2));

  for(const x of upcoming){

   const p=mparts(x,local,my);

   tail.push(row([
    tx(`${pad(p.m)}/${pad(p.d)}`,10,M),
    tx(`${abbr(x.home)} v ${abbr(x.away)}`,11,W,'semibold'),
    sp(),
    tx(mlabel(x,local,my),11,W,'bold')
   ],5,{url:x.url}));

  }

  if(!upcoming.length){

   tail.push(tx(
    games.length
     ?'No upcoming matches listed'
     :note.includes('unavailable')
     ?'Data unavailable'
     :'No matches listed',
    11,M
   ));

  }

 }

 return {
  ...root,
  gap:small?1:2,
  padding:small?10:12,
  children:[
   top(k,`${[
    'JAN','FEB','MAR','APR','MAY','JUN',
    'JUL','AUG','SEP','OCT','NOV','DEC'
   ][m-1]} ${y}`),

   header,
   ...rows,

   ...(large?[
    sp(2),
    ...tail
   ]:[]),

   // Team legend, ALL mode only, at the bottom. This replaces the old
   // large-calendar row of coloured abbreviations, so it is not shown twice.
   ...(k==='ALL'?[teamLegend(small)]:[]),

   sp(),

   row([
    tx(
     small?`${games.length} games`:
     `${games.length} games · ${zoneLabel(local,my).replace('*','')}`,
     8,M
    ),
    sp(),
    tx(
     small?(utcMissing?'UTC*':note==='ESPN'?'':note):foot,
     8,M
    )
   ],1)
  ]
 };
}

// Appearance: light, dark, auto

const LIGHT_COLORS={
 '#F7F9FF':'#142033',
 '#9EADC3':'#5F6D80',
 '#101827':'#F5F7FB',
 '#202D42':'#E2E8F2',
 '#30445E':'#D9E9FF',
 '#1D2C40':'#E7EDF7',
 '#9DE9D2':'#08785B',
 '#6EACFF':'#1454AE',
 '#F57B9F':'#B51D50',
 '#F2BF57':'#926000',
 '#A5A2FF':'#4944AF',
 '#BAC9DA':'#526176'
};

function themed(node,theme){

 if(theme==='DARK')return node;

 const o={...node};

 for(const prop of [
  'textColor',
  'backgroundColor',
  'borderColor',
  'color'
 ]){

  const v=o[prop],
  l=LIGHT_COLORS[v];

  if(l)
   o[prop]=theme==='LIGHT'?l:{light:l,dark:v};

 }

 if(o.children)
  o.children=o.children.map(x=>themed(x,theme));

 return o;
}

// Egern entry point

export default async function(ctx){

 const e=ctx.env||{},
 now=Date.now(),
 f=ctx.widgetFamily||'systemMedium';

 const mode=String(e.MODE||'NEXT').toUpperCase(),
 cal=mode==='CALENDAR';

 // Independent settings for each layout

 let k=String(
  e.FIXED_TEAM||
  (cal?e.CALENDAR_TEAM:e.NEXT_TEAM)||
  e.TEAM||
  (cal?'ALL':'FCB')
 ).toUpperCase();

 if(!TEAMS[k]&&k!=='ALL')
  k=cal?'ALL':'FCB';

 const timeMode=String(
  (cal?e.CALENDAR_TIME:e.NEXT_TIME)||
  e.TIME||
  'MY'
 ).toUpperCase(),
 // BOTH is a NEXT-only mode; the calendar never uses it, so it stays
 // on its own MY/LOCAL setting and is untouched by this change.
 both=!cal&&timeMode==='BOTH',
 local=timeMode==='LOCAL';

 let my=String(e.MY_TZ||'DEVICE');

 if(my!=='DEVICE'&&!validZone(my))
  my='DEVICE';

 const theme=String(e.THEME||'AUTO').toUpperCase();

 const opts={
  short:String(e.TEAM_NAME||'FULL').toUpperCase()==='SHORT',
  countdown:String(e.COUNTDOWN||'true')==='true'
 };

 const keys=k==='ALL'?Object.keys(TEAMS):[k];

 const results=await Promise.all(
  keys.map(x=>load(ctx,x,now,'ESPN'))
 );

 let all=dedupe(
  results.flatMap(x=>x.matches)
 );

 const next=all.find(x=>
  x.time>=now&&
  !x.finished&&
  !x.started&&
  !x.cancelled
 );

 const month=monthFor(now,my,String(e.MONTH||'0'));

 const root={
  type:'widget',
  backgroundColor:BG,
  padding:12,
  gap:5,
  refreshAfter:new Date(
   Math.min(now+3600000,next?.time||Infinity)
  ).toISOString(),
  ...(k!=='ALL'?{url:teamURL(k)}:{})
 };

 const note=statusNote(results);

 if(cal&&!f.startsWith('accessory')){

  const center=Date.UTC(month.y,month.m-1,1),
  end=Date.UTC(month.y,month.m,1);

  const list=all.filter(x=>
   !x.cancelled&&
   x.time>=center-864e5&&
   x.time<end+864e5
  );

  if(local){

   const resolved=await Promise.all(
    list.slice(0,24).map(x=>ensureZone(ctx,x,now))
   );

   const map=new Map(
    resolved.map(x=>[x.id,x])
   );

   all=all.map(x=>map.get(x.id)||x);

  }

  let logos={};

  if(k!=='ALL'&&['systemLarge','systemExtraLarge'].includes(f)){

   const opponents=new Map();

   for(const x of list){
    const t=x.home.k===k?x.away:x.home;
    if(t.id)opponents.set(t.id,t);
   }

   logos=Object.fromEntries(
    await Promise.all(
     [...opponents.entries()].slice(0,12).map(
      async ([id,t])=>[id,await crest(ctx,t,now)]
     )
    )
   );

  }

  return themed(
   calendarWidget(
    root,k,all,local,my,f,month,now,note,logos
   ),
   theme
  );

 }

 const m=(local||both)&&next
  ?await ensureZone(ctx,next,now)
  :next;

 const logos=m&&!f.startsWith('accessory')
  ?await Promise.all([
   crest(ctx,m.home,now),
   crest(ctx,m.away,now)
  ])
  :[];

 return themed(
  nextWidget(
   root,k,m,local,my,f,logos,note,opts,both
  ),
  theme
 );

}

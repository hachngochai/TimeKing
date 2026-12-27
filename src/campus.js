'use strict';
// Relative coordinates and approximate passages traced from the supplied campus diagram.
// Nodes represent access points, not GPS positions or surveyed entrances.
const campusNodes={
  west:[146,805],westC:[146,660],westD:[295,805],c9:[400,660],c2:[400,495],
  c1:[400,385],garden:[581,385],g1:[581,466],g2:[581,555],g3:[581,656],g4:[581,805],
  c3:[738,466],c4:[738,555],c5:[738,656],c10:[746,805],
  center:[889,805],c6:[889,463],c7:[889,555],c8:[889,656],corner:[889,385],
  d4:[295,976],d6:[480,976],d8:[480,1137],lake:[646,1052],south:[646,1137],
  cross:[646,805],lib:[855,1052],tv:[646,948],d3:[855,857],d5:[855,965],d9:[758,1052],
  d7:[961,1052],d35:[1025,805],gate:[1134,805],southGate:[1134,936],
  b6:[1134,450],b7:[1134,553],b7x:[1134,650],b8:[1134,729],
  b5:[1328,450],b9:[1328,553],bCourt:[1328,805],bTop:[1328,397],bWest:[1134,397],
  b13:[1495,397],b4:[1495,555],b3:[1495,645],b10:[1495,705],
  fork:[1415,805],b1:[1335,805],a15:[1500,918],f:[1500,995],
  a17:[1572,1060],e:[1664,1178],t:[1900,1178],pool:[1392,1090],sport:[1267,1210],
  field:[1552,1335],se:[1600,1280]
};
const campusBlocks=[
  ['C1',502,338,410,54,'c1'],['C2',302,501,71,196,'c2'],['C9',265,661,200,74,'westC'],
  ['C3',743,425,235,43,'c3'],['C4',743,515,235,43,'c4'],['C5',743,612,235,43,'c5'],['C10',755,713,190,65,'c10'],
  ['C6',974,500,127,65,'c6'],['C7',989,605,153,65,'c7'],['C8',989,723,153,65,'c8'],
  ['D3',943,854,118,50,'d3'],['D5',943,968,118,50,'d5'],['D3-5',1044,901,70,120,'d35'],
  ['D4',207,991,140,94,'d4'],['D6',391,1028,141,48,'d6'],['D8',391,1104,141,42,'d8'],
  ['D7',920,1021,90,38,'d7'],['D9',757,1113,165,58,'d9'],['TV',751,952,140,135,'tv'],
  ['B1',1319,920,170,105,'b1'],['B6',1234,449,135,42,'b6'],['B7',1234,553,135,42,'b7'],
  ['B7bis',1234,650,135,43,'b7x'],['B8',1234,726,135,43,'b8'],['B5',1410,449,114,42,'b5'],
  ['B9',1410,553,114,42,'b9'],['B13',1570,423,125,45,'b13'],['B4',1665,556,100,44,'b4'],
  ['B3',1570,644,125,44,'b3'],['B10',1570,722,125,44,'b10'],['A15',1570,938,96,60,'a15'],
  ['A17',1620,1025,105,45,'a17'],['F',1410,1004,80,43,'f'],['E',1750,1115,95,56,'e'],
  ['T',1905,1000,121,170,'t'],['TC',1327,1320,140,113,'sport'],['SVĐ',1650,1470,253,186,'field'],
  ['Bể bơi',1494,1171,128,53,'pool']
];
const passages=[
 'westC west westD g4 cross c10 center d35 gate bCourt b1 fork',
 'c1 c2 c9 g4','c1 garden corner c6 c7 c8 center','garden g1 g2 g3 g4',
 'g1 c3 c6','g2 c4 c7','g3 c5 c8','westD d4 d6 d8 south lake tv cross',
 'center d3 d5 lib d7 southGate gate','lib d9 lake',
 'gate b8 b7x b7 b6 bWest bTop b13 b4 b3 b10 fork a15 f a17 e t',
 'bTop b5 b9 bCourt','f pool sport','e se field'
].map(s=>s.split(' '));
const gateways=new Map(campusBlocks.map(([code,,,,,node])=>[code,node]));
const buildingCache=new Map(), routeCache=new Map();
function building(room){
  if(buildingCache.has(room))return buildingCache.get(room);
  const s=fold(room).replace(/[–—]/g,'-').replace(/^(?:phong|p[.]?|nha|toa)(?:\s+|(?=[a-z]\d))/,'').trim();
  let b='';
  if(/^(?:san van dong|svd)\b/.test(s))b='SVĐ';
  else if(/^(?:be boi|ho boi)\b/.test(s))b='Bể bơi';
  else if(/^(?:thu vien|tv|tqb|ta quang buu)\b/.test(s))b='TV';
  else if(/^d3\s*-\s*5(?:\D|$)/.test(s))b='D3-5';
  else if(/^b7\s*bis\b/.test(s))b='B7bis';
  else b=(s.match(/^(?:([abcd]\d{1,2}|tc)(?=$|[\s./_-])|([eft])(?=$|[\s./_-]))/)?.slice(1).find(Boolean)||'').toUpperCase();
  if(!gateways.has(b))b='';
  buildingCache.set(room,b);
  return b;
}
// Construct the graph once. Each source is expanded at most once per session.
const walkGraph=new Map(Object.keys(campusNodes).map(n=>[n,[]]));
for(const line of passages)for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],[x,y]=campusNodes[a],[u,v]=campusNodes[b];
  const length=Math.hypot(u-x,v-y);
  walkGraph.get(a).push([b,length]);walkGraph.get(b).push([a,length]);
}
function campusRoute(from,to){
  const start=gateways.get(from),end=gateways.get(to);
  if(!start||!end)return null;
  if(!routeCache.has(start)){
    const best=new Map([[start,{length:0,path:[start]}]]),open=new Set([start]);
    while(open.size){
      let n;
      for(const k of open)if(n===undefined||best.get(k).length<best.get(n).length)n=k;
      open.delete(n);
      const info=best.get(n);
      for(const [next,dist] of walkGraph.get(n)){
        const length=info.length+dist;
        if(!best.has(next)||length<best.get(next).length){
          best.set(next,{length,path:[...info.path,next]});open.add(next);
        }
      }
    }
    routeCache.set(start,best);
  }
  return routeCache.get(start).get(end);
}
function walkMinutes(a,b,pace=5){
  const path=campusRoute(a,b);
  return path?(a===b?0:Math.max(1,Math.round(path.length*pace/campusRoute('D3','D9').length))):null;
}
// Use the same teaching weeks for alternatives with and without week data.
function teachingWeeks(courses,codes){
  const weeks=new Set();
  for(const code of codes)for(const o of courses.get(code)?.options||[])
    for(const m of o.meetings)for(const w of m.weeks)weeks.add(w);
  return [...weeks].sort((a,b)=>a-b);
}
// Build each week's real order before pairing consecutive classes. A missing week list
// is assumed to repeat over the observed teaching weeks, just as for collision checks.
function walking(plan,pace=5,week=0,detail=true,term=[]){
  const ms=plan.flatMap(o=>o.meetings).sort((a,b)=>a.day-b.day||a.start-b.start);
  const allWeeks=new Set(), days=new Map();
  let assumed=false;
  for(const m of ms){
    if(!days.has(m.day))days.set(m.day,[]);
    days.get(m.day).push(m);
    if(!m.weeks.length)assumed=true;
    for(const w of m.weeks)allWeeks.add(w);
  }
  if(assumed)for(const w of term)allWeeks.add(w);
  const weekly=!allWeeks.size, weeks=week?[week]:weekly?[0]:[...allWeeks].sort((a,b)=>a-b);
  let minutes=0,missing=0,late=0,legs=0;
  const routes=[];
  for(const entries of days.values()){
    if(entries.length<2)continue;
    const byPair=new Map();
    for(const w of weeks){
      let last=-1;
      for(let i=0;i<entries.length;i++){
        const m=entries[i];
        if(m.weeks.length&&!m.weeks.includes(w))continue;
        if(last>=0){
          const id=last*entries.length+i;
          let hop=byPair.get(id);
          if(!hop){
            const prev=entries[last],a=building(prev.room),b=building(m.room);
            const time=walkMinutes(a,b,pace);
            hop={prev,m,a,b,time,gap:m.start-prev.end,weeks:[]};
            byPair.set(id,hop);
            if(detail)routes.push(hop);
          }
          if(detail)hop.weeks.push(w);
          legs++;
          if(hop.time===null)missing++;
          else {minutes+=hop.time;if(hop.time>hop.gap)late++;}
        }
        last=i;
      }
    }
  }
  return {minutes,missing,late,legs,routes,weekly,assumed};
}

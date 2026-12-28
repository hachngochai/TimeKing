// Cloudflare Worker. Bind DB to timeking-boards and set FIREBASE_CONFIG to
// the Firebase public Web app configuration. Never put admin keys here.
const site='https://hachngochai.github.io';
const maxBytes=950000;
const headers={
  'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers':'authorization, content-type','Cache-Control':'no-store',
  'X-Content-Type-Options':'nosniff','Vary':'Origin'
};
const reply=(value,status=200)=>Response.json(value,{status,headers});
const problem=(error,status)=>reply({error},status);
function publicConfig(env){
  try{
    const {projectId,authDomain,appId,apiKey}=typeof env.FIREBASE_CONFIG==='string'?
      JSON.parse(env.FIREBASE_CONFIG):env.FIREBASE_CONFIG;
    if(/^[a-z][a-z0-9-]{4,29}$/.test(projectId)&&authDomain===projectId+'.firebaseapp.com'&&
      typeof apiKey==='string'&&apiKey.startsWith('AIza')&&typeof appId==='string'&&appId.includes(':web:'))
      return {projectId,authDomain,appId,apiKey};
  }catch{}
  return null;
}
async function identify(request,config){
  const match=request.headers.get('authorization')?.match(/^Bearer ([\w-]+\.([\w-]+)\.[\w-]+)$/i);
  if(!match||match[1].length>12000)return null;
  // These checks only reject unexpected credentials. Authentication comes
  // from Google's server-side validation of the original ID token below.
  let claims;
  try{claims=JSON.parse(atob(match[2].replace(/-/g,'+').replace(/_/g,'/')));}catch{return null;}
  const now=Math.floor(Date.now()/1000);
  if(claims?.aud!==config.projectId||claims.iss!=='https://securetoken.google.com/'+config.projectId||
     typeof claims.sub!=='string'||!claims.sub||claims.sub.length>128||claims.firebase?.tenant||
     claims.firebase?.sign_in_provider!=='google.com'||claims.email_verified!==true||
     !Number.isInteger(claims.exp)||claims.exp<=now||!Number.isInteger(claims.iat)||claims.iat>now+30||
     !Number.isInteger(claims.auth_time)||claims.auth_time>now+30)return null;
  const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(config.apiKey),{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:match[1]}),
    redirect:'error',signal:AbortSignal.timeout(8000)
  });
  if(response.status===400||response.status===401)return null;
  if(!response.ok)throw Error('auth-unavailable');
  const [user]= (await response.json()).users||[];
  if(!user||user.localId!==claims.sub||user.disabled||!user.emailVerified||
    Number(user.validSince||0)>claims.auth_time)return null;
  return user.localId;
}
async function handle(request,env){
  const origin=request.headers.get('Origin');
  if(origin&&origin!==site)return problem('origin',403);
  const path=new URL(request.url).pathname;
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  const config=publicConfig(env);
  if(path==='/v1/config'&&request.method==='GET')return reply(config&&env.DB?config:{configured:false});
  if(path==='/v1/health'&&request.method==='GET'){
    await env.DB.prepare('SELECT owner, revision, body, updated_at FROM boards LIMIT 0').all();
    return reply({storage:true,configured:!!config});
  }
  if(path!=='/v1/board')return problem('not-found',404);
  if(!['GET','PUT'].includes(request.method))return problem('method',405);
  if(!config||!env.DB)return problem('board-config',503);
  const uid=await identify(request,config);
  if(!uid)return problem('board-session',401);
  if(request.method==='GET'){
    const since=Number(new URL(request.url).searchParams.get('since'));
    const previous=Number.isSafeInteger(since)&&since>0?since:0;
    const row=await env.DB.prepare('SELECT revision, CASE WHEN revision != ? THEN body END AS body, updated_at AS updatedAt FROM boards WHERE owner=?').bind(previous,uid).first();
    return reply(row||{revision:0,body:null});
  }
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return problem('type',415);
  if(!request.body)return problem('board-format',400);
  const reader=request.body.getReader(),decoder=new TextDecoder();
  let bytes=0,text='';
  for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    bytes+=value.length;
    if(bytes>2000000){await reader.cancel();return problem('board-size',413);}
    text+=decoder.decode(value,{stream:true});
  }
  let revision,body;
  try{
    const data=JSON.parse(text+decoder.decode());
    if(Object.keys(data).some(k=>!['revision','body'].includes(k)))throw Error();
    ({revision,body}=data);
    if(!Number.isSafeInteger(revision)||revision<0||typeof body!=='string')throw Error();
    if(new TextEncoder().encode(body).length>maxBytes)return problem('board-size',413);
    const board=JSON.parse(body);
    if(board.schema!==1||!board.workspace||!board.progress||!Array.isArray(board.saved)||
      typeof board.name!=='string'||typeof board.title!=='string')throw Error();
  }catch{return problem('board-format',400);}
  const updatedAt=Date.now();
  const stmt=revision===0?
    env.DB.prepare('INSERT INTO boards(owner,revision,body,updated_at) VALUES (?,1,?,?) ON CONFLICT(owner) DO NOTHING').bind(uid,body,updatedAt):
    env.DB.prepare('UPDATE boards SET revision=revision+1,body=?,updated_at=? WHERE owner=? AND revision=?').bind(body,updatedAt,uid,revision);
  const result=await stmt.run();
  return result.meta.changes===1?reply({revision:revision+1,updatedAt}):problem('board-conflict',409);
}
export default {
  async fetch(request,env){
    try{return await handle(request,env);}
    catch{return problem('board-unavailable',503);}
  }
};

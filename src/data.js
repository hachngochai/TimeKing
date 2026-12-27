'use strict';
// Đọc CSV và bảng tính Open XML tại máy. Không thực thi macro hoặc công thức.
const clean = x => String(x ?? '').trim();
const fold = x => clean(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const key = x => fold(x).replace(/[^a-z0-9]/g,'');
const normCode = x => clean(x).toUpperCase().replace(/[\s._-]/g,'');
const pad = n => String(n).padStart(2,'0');
const clock = n => pad(Math.floor(n / 60)) + ':' + pad(n % 60);
const dayName = d => d === 8 ? 'Chủ nhật' : 'Thứ ' + d;

function csvRows(source) {
  const lines = source.replace(/^\ufeff/,'').split(/\r?\n/).slice(0,40);
  const score = c => Math.max(...lines.map(line=>line.split(c).length));
  const sep = ['\t',';',','].sort((a,b)=>score(b)-score(a))[0];
  const rows = [];
  let field = '', row = [], quoted = false;
  for (let i=0;i<=source.length;i++) {
    const c = source[i] ?? '\n';
    if (c === '"') {
      if (quoted && source[i+1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (c===sep || c==='\n' || c==='\r')) {
      row.push(field.trim()); field = '';
      if(c!==sep) {
        if(row.some(Boolean)) rows.push(row);
        if(c==='\r' && source[i+1]==='\n') i++;
        row=[];
      }
    } else field += c;
    if(rows.length > 110000 || row.length > 2000) throw Error('Bảng quá lớn. Hãy tách thành các bảng nhỏ hơn.');
  }
  if(quoted) throw Error('Có ô CSV chưa đóng dấu ngoặc kép.');
  return rows;
}

const utf8 = new TextDecoder();
function xlsxArchive(buffer) {
  const data = new DataView(buffer);
  const u16=i=>data.getUint16(i,true), u32=i=>data.getUint32(i,true);
  let end=buffer.byteLength-22;
  while(end>=Math.max(0,buffer.byteLength-65557) && u32(end)!==0x06054b50) end--;
  if(end<0 || u32(end)!==0x06054b50) throw Error('Tệp Excel không hợp lệ hoặc đang được bảo vệ bằng mật khẩu. Hãy lưu lại dưới dạng XLSX hoặc CSV.');
  const entries = new Map();
  let offset=u32(end+16), budget = 120*1024*1024;
  for(let i=0; i<u16(end+10); i++) {
    if(u32(offset)!==0x02014b50) throw Error('Không đọc được cấu trúc tệp Excel.');
    const len=u16(offset+28);
    const name=utf8.decode(new Uint8Array(buffer,offset+46,len));
    entries.set(name,{method:u16(offset+10),length:u32(offset+20),size:u32(offset+24),pos:u32(offset+42)});
    offset+=46+len+u16(offset+30)+u16(offset+32);
  }
  async function read(name) {
    const entry=entries.get(name);
    if(!entry) return '';
    const {pos,length,size,method}=entry;
    if(size>budget) throw Error('Dữ liệu Excel vượt 120 MB sau giải nén. Hãy tách bớt các trang.');
    const bytes=new Uint8Array(buffer,pos+30+u16(pos+26)+u16(pos+28),length);
    if(!method && size===length){budget-=size;return utf8.decode(bytes);}
    if(method!==8 || typeof DecompressionStream==='undefined') throw Error('Hãy mở bằng Chrome hoặc Edge mới, hoặc dùng CSV.');
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const decoded=new TextDecoder();
    let xml='',received=0;
    for (;;) {
      const {done,value}=await reader.read();
      if(done) break;
      if((received+=value.length)>size) {await reader.cancel();throw Error('Kích thước tệp Excel không hợp lệ.');}
      xml+=decoded.decode(value,{stream:true});
    }
    budget-=received;
    return xml+decoded.decode();
  }
  return {entries,read};
}
function xmlText(s) {
  return s.replace(/&(amp|lt|gt|quot|apos|#x[0-9A-Fa-f]+|#[0-9]+);/g,(_,t)=>
    ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[t] ?? String.fromCodePoint(t[1]==='x'?parseInt(t.slice(2),16):+t.slice(1)));
}
const xmlRuns = s => [...s.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>xmlText(m[1])).join('');
function colIndex(label) {
  let col=0;
  for(const ch of label) col=col*26+ch.charCodeAt(0)-64;
  return col-1;
}
async function excelRows(buffer) {
  const zip=xlsxArchive(buffer);
  const strings=await zip.read('xl/sharedStrings.xml');
  const shared=Array.from(strings.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g),m=>xmlRuns(m[1]));
  const tables=[];
  for(const name of zip.entries.keys()) {
    if(!/^xl\/worksheets\/sheet\d+\.xml$/i.test(name)) continue;
    const xml=await zip.read(name), rows=[], byRow=new Map();
    for(const match of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      if(!match[2]) continue;
      const row=[];
      for(const cell of match[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        if(!cell[2]) continue;
        const ref=cell[1].match(/\br="([A-Z]+)\d+"/);
        const index=ref?colIndex(ref[1]):row.length;
        if(index>500) continue;
        const type=cell[1].match(/\bt="(\w+)"/)?.[1];
        const v=cell[2].match(/<v\b[^>]*>([\s\S]*?)<\/v>/)?.[1]??'';
        row[index]=clean(type==='s'?shared[+v]:type==='inlineStr'?xmlRuns(cell[2]):xmlText(v));
      }
      if(row.some(Boolean)){
        byRow.set(+(match[1].match(/\br="(\d+)"/)?.[1]||rows.length+1),row);
        rows.push(row);
      }
      if(rows.length>110000) throw Error('Trang Excel vượt 110.000 dòng.');
    }
    for(const range of xml.matchAll(/<mergeCell\b[^>]*ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/g)) {
      const col=colIndex(range[1]), base=+range[2], last=+range[4];
      if(range[1]!==range[3] || last-base>3000) continue;
      for(let j=base+1;j<=last;j++) {
        const row=byRow.get(j);
        if(row && !row[col]) row[col]=byRow.get(base)?.[col]||'';
      }
    }
    tables.push(rows);
  }
  return tables;
}

const fields={
  code:['mahp','mahocphan','mamonhoc','monhocid','mahpkt','coursecode','courseid','subjectcode','mamon'],
  title:['tenhocphan','tenhp','tenmonhoc','tenlop','tenmon','coursename','tenhocphantiengviet'],
  id:['malop','malophoc','malophocphan','malopdangky','classid','classcode','lop'],
  link:['malopkem','lopkem','maloplt','malopchinh','malopkemtheo','malopkemlt','kemtheolop','parentclass'],
  type:['loailop','kieulop','hinhthuc','loai','classtype'],
  credits:['sotinchi','tinchi','sotc','tc','credits','khoiluong','sotcht'],
  day:['thu','thuhoc','ngayhoc','day','weekday','thutrongtuan'],
  time:['thoigian','giohoc','thoigianhoc','time','lichhoc','thoikhoabieu','khunggio','gio','tkb'],
  start:['giobatdau','giobd','batdau','start','starttime','tugio'],
  end:['gioketthuc','giokt','ketthuc','end','endtime','dengio'],
  first:['tietbatdau','tietbd','tietbat','tietdau','tutiet'],
  last:['tietketthuc','tietkt','tietket','tietcuoi','dentiet'],
  part:['buoi','buoihoc','kip'], weeks:['tuanhoc','tuan','tuanhocdukien','weeks','week'],
  room:['phong','phonghoc','giangduong','diadiem','room'],
  teacher:['giangvien','canbogd','giaovien','canbogiangday','gv','teacher'],
  group:['nhom','nhomlop','lopnhom','ghichu','group'],
  program:['chuongtrinh','chuongtrinhhoc','chuongtrinhdaotao','tenchuongtrinh','ctdt','hedaotao','he','program','programme']
};
function programName(value){
  const k=key(value);
  if(['ctchuan','chuan','chuongtrinhchuan','standard','hechuan','daotaochuan'].includes(k))return 'CT Chuẩn';
  if(['elitech','ctelitech','chuongtrinhelitech'].includes(k))return 'Elitech';
  if(['sie','ctsie','chuongtrinhsie'].includes(k))return 'SIE';
  return clean(value);
}
function columns(row) {
  const labels=row.map(key), cols={};
  for(const [field,names] of Object.entries(fields)) {
    const pos=names.map(n=>labels.indexOf(n)).find(p=>p>=0);
    if(pos!==undefined) cols[field]=pos;
  }
  return 'code' in cols && 'id' in cols && ('time' in cols || 'start' in cols || 'first' in cols) ? cols:null;
}
function parseDay(value) {
  const t=fold(value);
  if(/\b(cn|chu nhat|sunday|sun)\b/.test(t)) return 8;
  const v=t.match(/(?:^|\b)(?:thu\s*|t)?([2-8]|hai|ba|tu|nam|sau|bay|mon|tue|wed|thu|fri|sat)\b/)?.[1];
  return ({hai:2,ba:3,tu:4,nam:5,sau:6,bay:7,mon:2,tue:3,wed:4,thu:5,fri:6,sat:7})[v]||+v||0;
}
// Quyết định 80/QĐ-ĐHBK-ĐT, dùng khi bảng chỉ có tiết. Ưu tiên giờ thực ghi trong tệp.
const periods=[[405,450],[450,495],[505,550],[560,605],[615,660],[660,705],[750,795],[795,840],[850,895],[905,950],[960,1005],[1005,1050],[1065,1110],[1110,1155]];
function minute(v) {
  const s=clean(v).replace(/\s/g,'');
  if(/^0[.,]\d+$/.test(s)) return Math.round(+s.replace(',','.')*1440);
  const m=s.match(/^(\d{1,2})[:hH.](\d{1,2})$/)||s.match(/^(\d{1,2})(\d{2})$/);
  return m && +m[1]<24 && +m[2]<60?+m[1]*60 + +m[2]:NaN;
}
function parseTime(get) {
  const value=fold(get('time')).replace(/[–—−~]/g,'-');
  const pair=value.match(/(\d{1,2}\s*[:h.]\s*\d{1,2}|\d{3,4})\s*(?:-|den|to)\s*(\d{1,2}\s*[:h.]\s*\d{1,2}|\d{3,4})/);
  let start=minute(pair?.[1]||get('start')), end=minute(pair?.[2]||get('end'));
  const day=parseDay(get('day'))||parseDay(value);
  if(!Number.isFinite(start+end)) {
    const slots=value.match(/(?:tiet\s*)?(\d{1,2})\s*-\s*(\d{1,2})(?!\d)/);
    const first=+(get('first')||slots?.[1]),last=+(get('last')||slots?.[2]);
    const part=fold(get('part'));
    const shift=first<=6 && /chieu|^c$|^pm$|^2$/.test(part)?6:first<=2 && /toi|^3$/.test(part)?12:0;
    if(first>0 && first<=last && !pair) {
      start=periods[first-1+shift]?.[0]; end=periods[last-1+shift]?.[1];
    }
  }
  return day && start>=0 && end>start && end<=1440?{day,start,end}:null;
}
function weeksOf(text) {
  const weeks=new Set(), value=fold(text).replace(/[–—−]/g,'-');
  const parity=/\b(le|odd)\b/.test(value)?1:/\b(chan|even)\b/.test(value)?0:-1;
  for(const m of value.matchAll(/(\d+)(?:\s*(?:-|den)\s*(\d+))?/g)) {
    const a=+m[1],b=+(m[2]||a);
    if(a<1||b>60||a>b) return [];
    for(let n=a;n<=b;n++) if(parity===-1 || n%2===parity) weeks.add(n);
  }
  if(!weeks.size && parity!==-1) for(let i=1;i<=60;i++) if(i%2===parity) weeks.add(i);
  return [...weeks];
}
function overlaps(a,b) {
  return a.day===b.day && a.start<b.end && b.start<a.end &&
    (!a.weeks.length || !b.weeks.length || a.weeks.some(w=>b.weeks.includes(w)));
}
const collide=(a,b)=>a.meetings.some(x=>b.meetings.some(y=>overlaps(x,y)));

function catalog(tables) {
  const courses=new Map(), issues=[];
  let validRows=0, unknownWeeks=0, skippedSheets=0;
  for(const rows of tables) {
    let cols=null, previous=null;
    for(const row of rows) {
      if(!cols || row.some(x=>/^m[aã]\s*(h[pP]|học phần)$/i.test(clean(x)))) {
        const found=columns(row);
        if(found){cols=found;previous=null;continue;}
        if(!cols) continue;
      }
      const get=k=>clean(row[cols[k]]);
      let id=get('id').replace(/\.0$/,''),code=normCode(get('code'));
      const when=parseTime(get);
      if(!id && !code && !when) continue;
      if(!id && previous && (!code || previous.code===code) && when) id=previous.id;
      if(!code && previous && previous.id===id) code=previous.code;
      if(!id || !/^[A-Z]{1,8}\d[A-Z\d]{1,12}$/.test(code)) {
        if(id||code) issues.push((code||'Thiếu mã HP')+' · '+(id||'thiếu mã lớp'));
        continue;
      }
      previous={code,id};
      if(!courses.has(code)) courses.set(code,{code,title:get('title')||code,credits:0,sections:new Map()});
      const course=courses.get(code);
      if(course.title===code && get('title')) course.title=get('title');
      if(!course.credits) course.credits=parseFloat(get('credits').replace(',','.'))||0;
      if(!course.sections.has(id)) course.sections.set(id,{id,code,links:[],meetings:[],invalid:false});
      const section=course.sections.get(id);
      for(const ref of get('link').split(/[\s,;+/|]+/)) if(ref && ref!==id && ref!=='0' && ref!=='-' && !section.links.includes(ref)) section.links.push(ref);
      if(!when) {
        section.invalid=true;issues.push(code+' · '+id+' — thiếu thứ hoặc giờ hợp lệ');continue;
      }
      const raw=get('weeks'),weeks=weeksOf(raw);
      if(!weeks.length) unknownWeeks++;
      const meeting={...when,weeks,raw,room:get('room'),kind:get('type'),teacher:get('teacher'),group:get('group'),program:programName(get('program')),id,code};
      if(!section.meetings.some(m=>m.day===meeting.day && m.start===meeting.start && m.end===meeting.end && m.raw===raw)) section.meetings.push(meeting);
      validRows++;
    }
    if(!cols && rows.length) skippedSheets++;
  }
  if(!validRows) throw Error('Chưa đọc được lớp nào. Cần các cột Mã HP, Mã lớp, Thứ và Thời gian (ví dụ 0645-0910). Kiểm tra lại tệp hoặc tải bảng mẫu.');
  for(const course of courses.values()) {
    const options=new Map(), linked=new Set();
    const offer=parts=>{
      if(parts.some(p=>p.invalid))return;
      const ids=parts.map(p=>p.id).sort(), label=ids.join(' + ');
      const meetings=parts.flatMap(p=>p.meetings);
      if(meetings.some((m,i)=>meetings.slice(i+1).some(n=>overlaps(m,n)))) {
        issues.push(course.code+' · '+label+' — trùng trong cùng nhóm lớp');return;
      }
      options.set(label,{code:course.code,label,ids,meetings});
    };
    const children=new Map();
    for(const s of course.sections.values()) for(const link of s.links) {
      linked.add(s.id);
      const partner=course.sections.get(link);
      if(!partner) { issues.push(course.code+' · '+s.id+' — thiếu lớp kèm '+link);continue; }
      linked.add(link);
      // Gom lớp kèm theo loại để ghép một lớp BT và một lớp TN với cùng lớp LT.
      const isLecture=p=>p.meetings.some(m=>/^(lt|lythuyet)$/.test(key(m.kind)));
      const [base,child]=isLecture(s)&&!isLecture(partner)?[s,partner]:[partner,s];
      if(!children.has(base.id)) children.set(base.id,new Map());
      const groups=children.get(base.id),kind=key(child.meetings[0]?.kind)||'other';
      if(!groups.has(kind)) groups.set(kind,new Set());
      groups.get(kind).add(child);
    }
    for(const [base,group] of children) {
      let groups=[[course.sections.get(base)]];
      for(const choices of group.values()) {
        if(groups.length*choices.size>2500) {groups=[];issues.push(course.code+' — quá nhiều nhóm lớp kèm');break;}
        groups=groups.flatMap(parts=>[...choices].map(p=>parts.concat(p)));
      }
      groups.forEach(offer);
    }
    for(const s of course.sections.values()) if(!linked.has(s.id)) offer([s]);
    course.options=[...options.values()];
    delete course.sections;
  }
  return {courses,issues,unknownWeeks,skippedSheets,validRows};
}
async function loadTable(file) {
  if(file.size>30*1024*1024) throw Error('Vui lòng chọn tệp dưới 30 MB.');
  const buf=await file.arrayBuffer(), header=new Uint8Array(buf);
  if(header[0]===80 && header[1]===75) return catalog(await excelRows(buf));
  if(header[0]===208 && header[1]===207) throw Error('Tệp XLS cũ cần lưu lại thành XLSX hoặc CSV trong Excel.');
  const encoding=header[0]===255&&header[1]===254?'utf-16le':header[0]===254&&header[1]===255?'utf-16be':'utf-8';
  return catalog([csvRows(new TextDecoder(encoding).decode(buf))]);
}

'use strict';
// Bộ nhận dạng cục bộ cho ảnh chụp màn hình, không cần tải mô hình.
function binaryImage(rgba,w,h,readRow=false) {
  const pix=new Uint8Array(w*h);
  let total=0,peak=0;
  for(let i=0;i<pix.length;i++) {
    const p=4*i;
    pix[i]=(rgba[p]*3+rgba[p+1]*6+rgba[p+2])/10;
    total+=pix[i];
    if(pix[i]>peak)peak=pix[i];
  }
  const mean=total/pix.length,dark=mean<115;
  // A tighter edge threshold separates adjacent digits, especially light text on dark tables.
  const cutoff=dark?(readRow?Math.min(186,mean+.72*(peak-mean)):120):Math.min(readRow?148:184,mean-26);
  for(let i=0;i<pix.length;i++) pix[i]=dark?+(pix[i]>cutoff):+(pix[i]<cutoff);
  return pix;
}
function glyph(pix,w,x,y,right,bottom) {
  let x0=right,y0=bottom,x1=x,y1=y;
  for(let j=y;j<bottom;j++) for(let i=x;i<right;i++) if(pix[j*w+i]) {
    x0=Math.min(x0,i);x1=Math.max(x1,i);
    y0=Math.min(y0,j);y1=Math.max(y1,j);
  }
  const width=x1-x0+1,height=y1-y0+1;
  if(width<1||height<1) return null;
  const data=new Float32Array(12*18);
  for(let sy=0;sy<36;sy++) {
    const pos=(y0+Math.floor((sy+.5)*height/36))*w+x0;
    for(let sx=0;sx<24;sx++) data[(sy>>1)*12+(sx>>1)]+=pix[pos+Math.floor((sx+.5)*width/24)]*.25;
  }
  return {data,aspect:width/height,height,width};
}
function shapeGap(a,b) {
  let dist=0;
  for(let i=0;i<a.data.length;i++) dist+=Math.abs(a.data[i]-b.data[i]);
  return dist/a.data.length+Math.min(.24,Math.abs(a.aspect-b.aspect)*.26);
}
let templates;
function glyphTemplates() {
  if(templates) return templates;
  const canvas=document.createElement('canvas'),w=canvas.width=64,h=canvas.height=64;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  templates={};
  for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') {
    templates[c]=[];
    for(const font of ['Arial','Segoe UI','Times New Roman','Calibri','Roboto','Tahoma','monospace'])
      for(const weight of [400,700]) {
        ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
        ctx.font=weight+' 42px '+font;ctx.fillStyle='#000';ctx.fillText(c,4,46);
        templates[c].push(glyph(binaryImage(ctx.getImageData(0,0,w,h).data,w,h),w,0,0,w,h));
      }
  }
  return templates;
}
function runs(n,active) {
  const out=[];
  let start=-1;
  for(let i=0;i<=n;i++) {
    if(i<n&&active(i)) {if(start<0) start=i;}
    else if(start>=0) {out.push([start,i]);start=-1;}
  }
  return out;
}
function readPixels(pix,w,h,letters,readRow=false) {
  // Xóa đường kẻ bảng dài trước khi phân dòng, rồi tách từng ký tự.
  for(let y=0;y<h;y++) {
    const row=y*w;
    for(const [a,b] of runs(w,x=>pix[row+x])) if(b-a>Math.max(55,w*.14)) pix.fill(0,row+a,row+b);
  }
  for(let x=0;x<w;x++)
    for(const [a,b] of runs(h,y=>pix[y*w+x])) if(b-a>Math.max(75,h*.22))
      for(let y=a;y<b;y++) pix[y*w+x]=0;
  const lines=runs(h,y=>{
    let cnt=0;
    for(let x=0;x<w;x++) if(pix[y*w+x]&&++cnt>=2) return true;
    return false;
  });
  const results=[];
  function decode(group) {
    if(group.length<4||group.length>12||group.some(g=>!g || g.aspect>1.8))return;
    if(Math.min(...group.map(g=>g.height))<Math.max(...group.map(g=>g.height))*.64)return;
    if(readRow)return readRegistrationWord(group,letters);
    let word='',cost=0;
    for(let i=0;i<group.length;i++){
      let min=Infinity,which='';
      for(const c of Object.keys(letters)) {
        if(i<2 && /\d/.test(c))continue;
        if(i>=2 && /[IO]/.test(c) && group.length>=6) continue;
        if(i>=2 && i<group.length-1 && /\d/.test(word) && /[A-Z]/.test(c))continue;
        let v=Infinity;
        for(const sample of letters[c]) v=Math.min(v,shapeGap(group[i],sample));
        if((i===group.length-1 || i===2) && /[0-9]/.test(c)) v-=.032;
        if(v<min){which=c;min=v;}
      }
      word+=which;cost+=min;
      if(cost/(i+1)>.27) return;
    }
    if(cost/group.length<.205 && /\d/.test(word)) results.push(word);
  }
  for(const [top,bottom] of lines) {
    const size=bottom-top;
    if(size<7||size>160)continue;
    const columns=runs(w,x=>{
      for(let y=top;y<bottom;y++)if(pix[y*w+x])return true;
      return false;
    });
    let group=[],prev=-1;
    const words=[];
    function finish(){
      const word=decode(group);
      if(word)words.push(word);
      group=[];
    }
    // Scaled screenshots can join neighbouring glyphs at their edges.
    // Only cut wide components where a thin vertical seam actually exists.
    function append(a,b){
      const width=b-a;
      if(readRow&&width>size*1.24&&width<size*5){
        let split=0,best=size*.38;
        const margin=Math.ceil(size*.49);
        for(let x=a+margin;x<b-margin;x++){
          let ink=0;
          for(let y=top;y<bottom;y++)ink+=pix[y*w+x];
          const score=ink+Math.abs((a+b)/2-x)*.18;
          if(score<best){best=score;split=x;}
        }
        if(split){append(a,split);append(split,b);return;}
      }
      group.push(glyph(pix,w,a,top,b,bottom));
    }
    for(const [a,b] of columns) {
      if(a-prev>size*(readRow ? .45 : .61))finish();
      append(a,b);prev=b;
    }
    finish();
    if(words.length)results.push(words.join(' '));
  }
  return results.join('\n');
}
async function prepareImage(file) {
  if(file.size>16*1024*1024) throw Error('Ảnh vượt 16 MB. Hãy cắt riêng phần mã học phần.');
  const image=await createImageBitmap(file);
  const scale=Math.min(2,3000/Math.max(image.width,image.height),Math.sqrt(5500000/(image.width*image.height)));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();
  return canvas;
}
function quickScan(canvas,readRow=false) {
  const w=canvas.width,h=canvas.height;
  const pix=binaryImage(canvas.getContext('2d').getImageData(0,0,w,h).data,w,h,readRow);
  return readPixels(pix,w,h,glyphTemplates(),readRow);
}
function loadRecognitionEngine() {
  if(window.Tesseract) return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
    tag.crossOrigin='anonymous';
    tag.onload=resolve;
    tag.onerror=()=>reject(Error('Không tải được bộ quét kỹ. Kiểm tra mạng hoặc điền thêm mã vào ô bên dưới.'));
    document.head.appendChild(tag);
  });
}
async function fullScan(canvases,progress,isCancelled,pageMode='11') {
  let worker,timer,finished=false;
  try {
    const job=async()=>{
      await loadRecognitionEngine();
      if(finished||isCancelled())return '';
      worker=await Tesseract.createWorker('eng',1,{
        workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js',
        corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0',
        langPath:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int',
        logger:m=>{if(m.status==='recognizing text')progress(Math.round(m.progress*100)+'%');}
      });
      if(finished||isCancelled()){worker.terminate();worker=null;return '';}
      await worker.setParameters({tessedit_pageseg_mode:pageMode,preserve_interword_spaces:'1'});
      const output=[];
      for(const canvas of canvases) {
        if(finished||isCancelled()) break;
        const r=await worker.recognize(canvas);
        output.push(r.data.text);
      }
      return output.join('\n');
    };
    return await Promise.race([job(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Quét kỹ quá lâu. Hãy thử ảnh nhỏ hơn hoặc nhập mã thủ công.')),90000);
    })]);
  } finally {finished=true;clearTimeout(timer);if(worker)worker.terminate();}
}

import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const path=name=>fileURLToPath(new URL(name,import.meta.url));
const read=name=>readFileSync(path(name),'utf8').replaceAll('\r\n','\n');
let html=read('../index.html');
const patch=(from,to)=>{
  if(!html.includes(from))throw Error('Missing web integration point: '+from.slice(0,55));
  html=html.replace(from,()=>to);
};
const substitute=(name,marker,code)=>{
  const source=read('../src/'+name+'.js');
  if(!source.includes(marker))throw Error(name);
  patch(source,source.slice(0,source.indexOf(marker))+code+'\n');
};
substitute('scan','function loadRecognitionEngine()',read('adapter.js'));
substitute('cloud','function cloudDriver','');
patch('initial-scale=1','initial-scale=1,viewport-fit=cover');
patch('</style>',read('phone.css')+'\n</style>');
patch('<main class="wrap">','<main class="wrap">\n<section id="today" hidden></section><section id="personal" hidden></section>');
patch('</main>','</main>\n<nav id="dock" aria-label="Điều hướng điện thoại"></nav>');
patch('function showPage(page){','function showPage(page){\n  mobilePage(page);');
patch("if(openRegister)openRegistration();else home();","if(openRegister)openRegistration();else if(['today','personal'].includes(screenName))showPage(screenName);else home();");
patch("['header','main']","['header','main','#dock']");
patch("for(const id of ['cloudState','regCloud','profileStatus'])","for(const id of ['cloudState','regCloud','profileStatus','phoneSync'])");
patch("'board-local':'Mở TimeKing trên GitHub Pages để đăng nhập Google.',",`'board-local':'Đăng nhập Google khả dụng trong ứng dụng Android.',
    'android-login':'Chưa đăng nhập được. Kiểm tra kết nối, tài khoản Google trên máy và Dịch vụ Google Play rồi thử lại.',`);
patch('function download(name,data,type){',`function download(name,data,type){
  if(window.TKNative){
    window.TKNative.saveDocument({name,text:data}).then(()=>toast('Đã lưu tệp.')).catch(e=>{if(e.message!=='cancel')toast('Chưa lưu được tệp. Vui lòng thử lại.');});
    return;
  }`);
patch("$('register').addEventListener('click',openPortalWindow);",'');
html=html.replace(/<button class="picker" data-act="print">.*?<\/button>/,'')
  .replaceAll('sessionStorage.','localStorage.')
  .replaceAll('khi tải lại thẻ này','khi mở lại ứng dụng').replaceAll('trong thẻ này','trên máy này')
  .replaceAll('trình duyệt này','thiết bị này').replaceAll('trình duyệt','ứng dụng')
  .replaceAll('in PDF hoặc ','hoặc ').replaceAll('Ctrl + V để dán bảng lớp','Nhấn giữ để dán bảng lớp')
  .replaceAll('Hoặc kéo thả, dán ảnh · ','').replaceAll('Quét kỹ hơn (cần mạng)','Quét kỹ trên máy')
  .replaceAll('Quét kỹ cần Internet để tải bộ nhận dạng.','Chọn Quét kỹ hơn để đọc lại bằng ML Kit.')
  .replaceAll('Cần mạng để tải bộ nhận diện.','Nhận diện bằng ML Kit.')
  .replaceAll('Quét kỹ cần tải Tesseract.js từ mạng, quá trình đọc ảnh diễn ra trên thiết bị.','Quét kỹ sử dụng ML Kit ngay trên điện thoại.')
  .replaceAll('Kiểm tra kết nối, thử lại hoặc thêm dòng.','Thử ảnh rõ hơn hoặc thêm dòng.')
  .replaceAll('Đang tải bộ nhận diện','Đang mở bộ nhận diện');
patch('startPlanner();\nresumeAccount();',read('phone.js'));
const code=html.split('<script>')[1].split('</script>')[0];
new vm.Script(code);
if(/cdn\.jsdelivr|gstatic\.com|signInWithPopup|Tesseract/.test(html))throw Error('External scripts are not allowed');
mkdirSync(path('www'),{recursive:true});
if(!process.argv.includes('--preview')){
  const {build}=await import('esbuild');
  await build({entryPoints:[path('native.js')],bundle:true,format:'iife',outfile:path('www/native.js')});
  patch('<script>','<script src="native.js"></script>\n<script>');
}
writeFileSync(path('www/index.html'),html);
console.log('Mobile UI compiled');

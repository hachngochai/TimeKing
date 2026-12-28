'use strict';
const paths={
 bolt:'M13 2 4 14h7l-1 8 10-12h-8z',
 external:'M14 4h6v6m0-6L10 14m0-9H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
 star:'m12 3 2.9 5.8 6.4 1-4.7 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.7-4.5 6.4-1z',
 square:'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z',
 route:'M9 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm12 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM9 5h8a3.5 3.5 0 1 1 0 7H7a3.5 3.5 0 1 0 0 7h8',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
 sidebar:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm4 0v16M5.8 8h.5m-.5 4h.5',
 eye:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 hand:'M7 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 4l-4-7a1.7 1.7 0 0 1 3-1l2 3Z',
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 undo:'M4 10h10a6 6 0 0 1 0 12h-3M9 5l-5 5 5 5',
 redo:'M20 10H10a6 6 0 0 0 0 12h3M15 5l5 5-5 5',
 grip:'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M7.5 14h.01M12 14h.01m4.5 0h.01M7.5 17.5h.01m4.5 0h.01',
 bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01',
 moon:'M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 cap:'m2 9 10-5 10 5-10 5-10-5Zm4 3v5q6 5 12 0v-5m4-3v7',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 upload:'M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 scan:'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M7 8h10v9H7zM7 15l3-3 2 2 2-2 3 3M14 10h.01',
 sheet:'M5 3h10l4 4v14H5V3Zm9 0v5h5M8 11h8v7H8zM8 14.5h8m-4-3v6',
 plus:'M5 12h14M12 5v14',x:'m6 6 12 12M6 18 18 6',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
 wand:'m4 17 12-12 3 3L7 20H4Zm9-9 3 3M6 3v6M3 6h6m10 7v6m-3-3h6',
 sliders:'M4 6h5m4 0h7M4 12h9m4 0h3M4 18h3m4 0h9M9 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
 grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
 list:'M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h11',
 shield:'m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6ZM8.5 12l2.5 2.5 4.5-5',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7.5 12l3 3 6-6',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',
 layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
 math:'M18 7V4H6l7 8-7 8h12v-3',
 pc:'M3 4h18v13H3zM8 21h8m-4-4v4M9 9l-2 2 2 2m6-4 2 2-2 2',
 atom:'M12 12h.01M19.78 4.22c3 3-1 9-4.9 12.6s-9 5-10.66 3S5 12 8.8 8.2s9-6 10.98-3.98ZM4.22 4.22c-3 3 1 9 4.9 12.6s9 5 10.66 3S19 12 15.2 8.2s-9-6-10.98-3.98Z',
 flask:'M9 3h6m-5 0v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M8 14h8',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c5 5 5 15 0 20-5-5-5-15 0-20Z',
 coffee:'M3 9h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Zm14 1h2a3 3 0 0 1 0 6h-2M6 3v2m4-2v2m4-2v2',
 print:'M6 8V3h12v5M6 18H3V8h18v10h-3M6 14h12v7H6Zm11-3h1',
 copy:'M9 9h12v12H9zM15 6V3H3v12h3',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
};
function icon(name,size=18) {
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
const colors=[
 ['#5940bb','#efeaff','#8b69ef'],['#1c61b5','#e3f0ff','#4b93f4'],
 ['#08765e','#dff7ef','#26b391'],['#b05216','#fff0dd','#fa9444'],
 ['#b52f6d','#ffe8f3','#ec67a7'],['#16758e','#def4fa','#2eb5cf'],
 ['#5351b3','#e8eaff','#6f77ed'],['#57741c','#eff7d9','#9fc345'],
 ['#aa4141','#ffe7e7','#e96569'],['#7c3eb4','#f6e6fc','#b05cdf']
];
function tones(index) {
  const [tone,wash,stripe]=colors[index%colors.length];
  return '--tone:'+tone+';--wash:'+wash+';--stripe:'+stripe;
}
function courseIcon(code,index){
  const name=/^MI/.test(code)?'math':/^IT/.test(code)?'pc':/^PH/.test(code)?'atom':/^CH/.test(code)?'flask':/^FL/.test(code)?'globe':'book';
  return '<span class="courseIcon" style="'+tones(index)+'">'+icon(name,20)+'</span>';
}

'use strict';
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||location.origin!=='https://hachngochai.github.io'||
    !location.pathname.startsWith('/TimeKing/')||!document.getElementById('enrollment'))return;
  if(message.type==='locate'){
    reply({ready:true});return;
  }
  if(message.type==='timeking:preview-enrollment'){
    window.postMessage({type:message.type,term:message.term,text:message.text},location.origin);
    reply({sent:true});
  }
});

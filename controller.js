const target=document.getElementById("target");
const statusEl=document.getElementById("status");
const seek=document.getElementById("seek");
const timeEl=document.getElementById("time");
let tabs=[];
const fmt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
async function refresh(){
 tabs=await chrome.tabs.query({url:["https://www.youtube.com/*","https://m.youtube.com/*"]});
 tabs.sort((a,b)=>(b.lastAccessed||0)-(a.lastAccessed||0));
 target.replaceChildren();
 tabs.forEach(t=>{const o=document.createElement("option");o.value=t.id;o.textContent=(t.title||"YouTube").slice(0,90);target.append(o)});
 statusEl.textContent=tabs.length?"操作対象を選んでください。":"YouTubeのタブが見つかりません。通常のYouTubeを開いてください。";
}
function selected(){return Number(target.value)}
async function run(action,value){
 const tabId=selected();if(!tabId){statusEl.textContent="先にYouTube画面を選択してください。";return}
 try{
  const result=await chrome.scripting.executeScript({target:{tabId},func:(a,v)=>{
   const video=document.querySelector("video");
   if(!video)return {error:"動画プレーヤーが見つかりません"};
   const player=document.querySelector("#movie_player");
   const click=(s)=>{const e=document.querySelector(s);if(e){e.click();return true}return false};
   switch(a){
    case "toggle": video.paused?video.play():video.pause();break;
    case "back": video.currentTime=Math.max(0,video.currentTime-10);break;
    case "forward": video.currentTime=Math.min(video.duration||Infinity,video.currentTime+10);break;
    case "mute": video.muted=!video.muted;break;
    case "next": if(!click(".ytp-next-button"))return {error:"次の動画がありません（再生リスト等で利用できます）"};break;
    case "prev": if(!click(".ytp-prev-button"))return {error:"前の動画がありません"};break;
    case "seek": video.currentTime=(video.duration||0)*v/1000;break;
    case "state": return {paused:video.paused,current:video.currentTime,duration:video.duration||0,muted:video.muted};
   }
   return {ok:true};
  },args:[action,value]});
  const r=result?.[0]?.result;if(r?.error)statusEl.textContent=r.error;else statusEl.textContent="操作しました。";
 }catch(e){statusEl.textContent="操作できません。YouTubeページを再読み込みしてください。"}
}
document.querySelectorAll("button[data-action]").forEach(b=>b.addEventListener("click",()=>run(b.dataset.action)));
document.getElementById("refresh").addEventListener("click",refresh);
seek.addEventListener("change",()=>run("seek",Number(seek.value)));
async function update(){
 if(!selected())return;
 try{
  const r=await chrome.scripting.executeScript({target:{tabId:selected()},func:()=>{const v=document.querySelector("video");return v?{paused:v.paused,current:v.currentTime,duration:v.duration||0,muted:v.muted}:null}});
  const s=r?.[0]?.result;if(s&&s.duration){if(document.activeElement!==seek)seek.value=Math.round(s.current/s.duration*1000);timeEl.textContent=fmt(s.current)+" / "+fmt(s.duration)}
 }catch{}
}
refresh();setInterval(update,1000);setInterval(refresh,8000);
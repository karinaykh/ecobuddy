// Explore gallery and interactive product viewer
;(()=>{

const T=EcoBuddyThree

// Explore mounts into an isolated component so the host app can retain its navigation.
const paths={
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',pause:'M9 5v14M15 5v14',play:'M7 4l12 8-12 8Z',
 reset:'M4 11a8 8 0 1 1 2 6M4 4v7h7', close:'M6 6l12 12M6 18L18 6',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 hide:'M3 3l18 18M3 11Q6 5 10 6M14 6Q20 8 22 12L19 16M15 18Q7 21 2 12',
 in:'M3 5v14M21 5v14M2 12h7l-3-3M9 12l-3 3M22 12h-7l3-3M15 12l3 3',
 out:'M12 4v16M8 12H2l3-3M2 12l3 3M16 12h6l-3-3M22 12l-3 3',
 spin:'M5 10C-5 19 30 19 19 10M7 13l2 4-4 2M12 3v9',
 star:'M12 2l3 6.6 7 .9-5.2 5 1.5 7L12 18l-6.3 3.5 1.5-7L2 9.5l7-.9Z',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5Z',
 check:'M4 12l5 5L20 6'}
const icon=n=>`<svg viewBox="0 0 24 24" class="ic" fill="${n==='star'?'currentColor':'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`
const btn=(id,n,label)=>`<button id="${id}" title="${label}" aria-label="${label}">${icon(n)}</button>`
const layout=`<style>
:host{display:block;color:#fafaff;font:800 16px Nunito,system-ui,sans-serif;--lime:#bdff55;--navy:#0e1530;color-scheme:dark}
*{box-sizing:border-box}button{cursor:pointer}button{border:0;background:#222e50;color:inherit;font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:background .2s,transform .2s;border-radius:40px;min-width:42px;height:42px;padding:0 11px}button:hover{background:#394a75;transform:translateY(-2px)}button:active{transform:scale(.95)}:focus-visible{outline:3px solid #fff26a;outline-offset:3px}
.ic{width:20px;height:20px;flex:none}.wrap{width:min(1220px,94%);margin:auto;padding-bottom:22px}
header,.row,.brand,.nav,.meter,.tool,.stageTop,.pager,.tabs,.hint{display:flex;align-items:center;gap:10px}
header{height:82px}.brand,h1,h2,h3,.tile{font:700 32px/1.06 Fredoka,system-ui;margin:0}.brand>svg{width:45px}.nav{margin-left:14px;color:var(--lime);border-left:2px solid #354362;padding-left:22px;font-size:19px}
.meter{margin-left:auto;font-size:15px}.meter .ic{color:#ffdc58}.bar{width:100px;height:9px;border-radius:10px;background:#2b375a;overflow:hidden}.bar i{display:block;background:var(--lime);height:100%;transition:width .4s}
#pause{margin-left:10px}
#stage{position:relative;isolation:isolate;border-radius:32px;background:radial-gradient(ellipse at 52% 40%,#ffffff1c,transparent 65%),linear-gradient(158deg,transparent 40%,#09123a68),var(--bg,#6935d6);overflow:hidden;box-shadow:inset 0 1px 0 #ffffff36}
#stage:before{content:'';position:absolute;inset:0;background:radial-gradient(#fff3 1px,transparent 1.3px) center/21px 21px;z-index:-1}
.stageTop,.row{justify-content:space-between}.stageTop{padding:22px 28px 0}h1{font-size:clamp(32px,3.45vw,49px)}#count{color:white;font-size:14px}.dots{display:flex;gap:4px}.dots i{width:9px;height:9px;background:#ffffff4a;border-radius:50%}.dots .done{background:var(--lime)}
.pager{font-variant-numeric:tabular-nums;gap:14px}.pager button{background:#12193d88}.pager button:hover{background:var(--navy)}
#view{position:relative;height:clamp(360px,46vh,510px);min-width:0;flex:1;touch-action:pan-y;user-select:none;cursor:grab}
#view:active{cursor:grabbing}canvas,#lines,#tags{position:absolute;inset:0;width:100%;height:100%}#lines,#tags{pointer-events:none}.shadow{position:absolute;bottom:13%;left:50%;height:6%;background:#120b4045;border-radius:50%;transform:translateX(-50%);filter:blur(3px)}
.tag{position:absolute;left:0;top:0;will-change:translate;pointer-events:auto;font-size:16px;background:#101632;box-shadow:0 5px 11px #090f371f;white-space:nowrap;height:37px;padding:0 14px;gap:7px}.tag b{color:var(--lime)}.tag.active{box-shadow:0 0 0 4px #c5ff4240}.tag.active,.primary,.primary:hover,.tabs .on,.tag:hover{color:var(--navy);background:var(--lime)}.tag.active b,.tag:hover b{color:inherit}
#area{display:flex;align-items:center}.foot{display:flex;align-items:center;justify-content:center;position:relative;padding:12px 20px 22px}.tool{border-radius:44px;padding:6px;background:#0e1530ef;gap:5px}.tool button:not(.primary){background:transparent}.tool button:hover:not(.primary){background:#ffffff1c}.primary{padding:0 20px}.hint{position:absolute;left:28px;font-size:14px;gap:6px}
#reset{border-left:1px solid #ffffff26;border-radius:0 30px 30px 0}
h2{font-size:28px}.row{margin:24px 0 12px}.tabs{margin-left:auto;gap:5px}.tabs button{height:34px;font-size:14px;padding:0 15px;background:transparent;color:#b7c3e3}.tabs button.on{background:#293954;color:var(--lime)}.tabs button:hover{color:white;background:#293954}
#rail{display:flex;gap:12px;overflow:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:5px 1px 10px}#rail::-webkit-scrollbar{display:none}
.tile{scroll-snap-align:start;flex:0 0 calc((100% - 72px)/7);height:148px;display:flex;flex-direction:column;gap:0;border-radius:21px;position:relative;font-size:17px;padding:0 3px 11px;background:radial-gradient(ellipse at 50% 33%,#fff3,transparent 70%),linear-gradient(150deg,transparent,#080c385e),var(--tile);border:3px solid transparent;background-origin:border-box}
.tile img{height:108px;width:100%;object-fit:contain;pointer-events:none}.tile.current{border-color:var(--lime)}.tile span{position:absolute;top:7px;right:7px;color:#0f1933;background:var(--lime);border-radius:100%;display:grid;place-items:center;width:21px;height:21px}.tile .ic{width:15px}
aside{padding:22px;background:#111a39;border-radius:22px;margin:10px 24px 10px 0;width:min(340px,33%);box-shadow:0 12px 28px #10153038;font-size:16px}
aside .row{position:sticky;top:-1px;background:#111a39;z-index:2;margin:0}
aside{scrollbar-width:thin;scrollbar-color:#647198 transparent}
#chem{font-size:14px;line-height:1.35;font-weight:800}
#chem h4{margin:14px 0 6px;font-size:14px;color:#c6d5fa}
.substance{display:grid;grid-template-columns:36% 1fr;gap:10px;align-items:center;background:#223057;border-radius:13px;padding:8px;margin-bottom:5px;overflow-wrap:anywhere}
.substance>div:first-child{color:#75f4ed;text-align:center}
.substance strong{font:800 16px system-ui,sans-serif}
.substance:has(strong){container-type:inline-size}
@container (max-width:270px){.substance strong{font-size:13px}}
.substance small{display:block;font-size:12px;color:#ccdaff;margin-top:2px}
.note{font-size:12px;color:#c2cdea;font-weight:650}
.trivia{margin:12px 0;color:#f6f7ff;padding-left:12px;border-left:3px solid #bff732;font-weight:700}
.trivia b{color:var(--lime)}
aside .row{display:grid;grid-template-columns:62px 1fr auto;gap:9px;padding-bottom:6px}
#partPic,.substance img{width:62px;height:62px;border-radius:15px;background:radial-gradient(circle,#4865a0,#172344)}
h3{font-size:clamp(18px,2vw,25px);line-height:1.1;overflow-wrap:anywhere}
.substance{grid-template-columns:62px minmax(0,1fr)}
.substance strong{color:#72f7ea}.substance span{font-size:11px;color:#b4c9ee}
.substance .example{color:#ffdc89}
@media(max-width:900px){aside .row,.substance{grid-template-columns:48px 1fr}aside .row{grid-template-columns:48px 1fr auto}#partPic,.substance img{width:48px;height:48px}}
@media(max-height:540px) and (max-width:760px){aside{padding:8px}aside .row{grid-template-columns:31px 1fr auto;gap:3px}#partPic{width:31px;height:31px}h3{font-size:15px}.substance{display:block}}
@media(prefers-reduced-motion:no-preference){aside{animation:enter .28s ease-out}@keyframes enter{from{opacity:.15;transform:translateY(12px)}}}#material{color:var(--lime);font-size:14px}p{font-weight:700;line-height:1.45;margin:12px 0}#action{background:#233053;border-radius:14px;padding:12px;font-size:15px}#action b{display:block;color:#ffde70;margin-bottom:3px}#nextpart{width:100%}[hidden]{display:none!important}
@media(max-width:1050px){.hint{display:none}.tile{flex-basis:calc((100% - 48px)/5)}.tag{font-size:14px;padding:0 10px}.bar{display:none}}
@media(max-width:820px){#area{display:block}aside{width:auto;margin:12px;padding:16px}.tile{flex-basis:134px}.row{flex-wrap:wrap}.tabs{order:3;width:100%;margin:0}.wrap{width:96%}.stageTop{padding:16px 16px 0}.nav{font-size:16px}.tag{height:34px;font-size:13px}.pager{gap:6px}.row>h2{margin-right:auto}}
@media(max-width:600px){header{height:62px;gap:5px}.brand{font-size:23px;gap:5px}.brand>svg{width:32px}.meter{font-size:13px;gap:5px}.meter span,.nav,.pager span,.dots{display:none}#stage{border-radius:21px}h1{font-size:28px}.stageTop>div:first-child{flex-direction:column;gap:3px!important;align-items:start}#count{font-size:12px}#view{height:clamp(316px,42svh,385px)}.foot{padding:5px 4px 14px}.tool{padding:4px;gap:0}.primary{font-size:14px;padding:0 12px;gap:5px}.tag{font-size:12px;gap:3px;padding:0 4px;height:35px}.row{margin:15px 0 4px}.tabs{gap:0;justify-content:space-between}.tabs button{font-size:13px;padding:0 8px}h2{font-size:22px}.tile{height:120px;font-size:15px;flex-basis:118px}.tile img{height:85px}#rail{gap:8px}.ic{width:18px}#pause{margin-left:4px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
.wrap{width:100%;padding-bottom:8px}
header{height:60px;padding:0 2px 12px}header h2{font-size:30px}
#stage{--navy:#0e1530}
@media(max-width:600px){header h2{font-size:22px}header{height:52px}#view{height:clamp(290px,39svh,360px)}}
@media(max-width:360px){header h2{font-size:19px}.tabs button{padding:0 5px}.tag{font-size:11px}}
@media(min-width:821px){#view{height:clamp(334px,42vh,480px)}}
#related,#askPart{width:100%;margin-top:8px}
:host(.still) *{transition:none!important;animation:none!important}
:host(.immersive){position:fixed;inset:0;z-index:1000;background:var(--navy)}
.wrap,#stage{height:100%;width:100%;max-width:none;margin:0;padding:0}
#stage{border-radius:0;display:flex;flex-direction:column;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.stageTop{padding:clamp(14px,3vh,32px) 3vw 10px;display:grid;grid-template-columns:1fr auto 1fr;gap:12px}
.navTitle{flex-direction:column;gap:6px!important;text-align:center}
#title{font-size:clamp(28px,3.8vw,58px)}
#count{font-size:15px}.dots{display:none}
#exit,.pager button,.aux button{background:#101631b8}
#exit{justify-self:start;padding:0 18px 0 12px}
.pager{justify-self:end}
#area{position:relative;min-height:0;flex:1;align-items:stretch;margin:0 2vw}
#view{height:auto;touch-action:none}
aside{width:min(360px,36%);flex:none;align-self:center;max-height:96%;overflow:auto;overscroll-behavior:contain;margin:0 0 0 10px}
.foot{padding:15px 3vw clamp(16px,3.6vh,40px)}
.aux{position:absolute;right:3vw;display:flex;gap:8px}.hint{left:3vw}
#exit:hover,.aux button:hover{background:var(--navy)}
@media(min-width:900px){.tag{font-size:clamp(16px,1.25vw,22px);height:44px;padding:0 18px}.tool{gap:8px;padding:8px}}
@media(max-width:899px){#area{display:flex}.hint{display:none}.foot{justify-content:space-between}.aux{position:static}.stageTop{padding:12px 12px 7px}.pager{gap:6px}.pager span{display:none}#exit{font-size:14px;padding:0 10px}}
@media(max-width:820px) and (orientation:portrait){
 #area{flex-direction:column}aside{width:98%;max-height:46%;margin:6px 0 0;padding:14px}aside p{font-size:15px;margin:7px 0}aside .row{margin:0}#related,#nextpart{width:100%}
 .stageTop{grid-template-columns:1fr auto;gap:10px}.navTitle{grid-row:2;grid-column:1/-1;flex-direction:row!important;align-items:center!important;justify-content:space-between;flex-wrap:wrap;padding:0 5px}#count{font-size:13px}#title{font-size:clamp(23px,6vw,34px)}
 .pager span{display:inline}#exit{font-size:15px;padding:0 15px}
 .foot{justify-content:center;gap:5px;padding:10px 5px 18px}.aux{gap:4px}
}
@media(max-width:480px){.aux #expand{display:none}.tool button,.aux button{min-width:37px;padding:0 9px}.tag{font-size:12px}}
@media(max-height:520px){.tag{font-size:11px;height:27px;padding:0 5px;gap:3px}.stageTop{padding:5px 10px}.foot{padding:5px 10px}#title{font-size:21px}#count{font-size:12px}}
@media(max-width:355px){.tool .primary .ic{display:none}#count{font-size:11px}.tag{font-size:11px}}
@media(max-height:540px){.stageTop{padding:5px 12px;display:flex}.navTitle{flex-direction:row;align-items:center!important}.dots,#count,.hint{display:none}#title{font-size:22px}#area{display:flex;flex-direction:row}.foot{padding:4px 10px}.tool{padding:3px}.tag{height:29px;font-size:12px;padding:0 7px}.tool button,.pager button,#exit,.aux button{height:35px}aside{width:39%;font-size:14px}.aux{position:static}.foot{justify-content:space-between}}
#tags .tag{font-size:clamp(20px,1.62vw,32px);height:clamp(50px,3.9vw,68px);gap:.34em;padding:0 .74em;line-height:1;font-weight:900}
#tags .tag b{font-size:1.24em;font-weight:1000;font-variant-numeric:tabular-nums}
@media(max-width:1050px){#tags .tag{font-size:18px;height:44px;padding:0 10px}}
@media(max-width:680px){#tags .tag{font-size:16px;height:40px;padding:0 8px}}
@media(max-width:360px),(max-height:540px){#tags .tag{font-size:15px;height:35px;padding:0 7px}}
#tags.compact .tag{height:32px;font-size:15px}
#tags.compact .tag:not(.active){min-width:32px;padding:0 6px}
#tags.compact .tag:not(.active) span{display:none}
.tag.discovered:not(.active) b{text-decoration:underline;text-underline-offset:3px}
#title{font-size:clamp(36px,5.1vw,86px);letter-spacing:-.018em}
#count{font-size:17px}
@media(max-width:820px) and (orientation:portrait){
 #title{font-size:clamp(29px,8vw,54px)}
 #count{font-size:14px}
 .navTitle{row-gap:3px!important}
}
@media(max-height:540px){#title{font-size:clamp(24px,4.6vw,36px)}}
#area{--sheet:min(51%,740px);--pad:clamp(18px,1.75vw,32px)}
#area aside{
 position:absolute;inset:0 0 0 auto;width:var(--sheet);height:100%;max-height:none;
 display:flex;flex-direction:column;overflow:hidden;z-index:4;margin:0;padding:0;
 border-radius:32px;border:1px solid #ffffff63;
 background:linear-gradient(145deg,#ffffff24,transparent 35%,#78b3ff14),#09153798;
 backdrop-filter:blur(16px) saturate(135%);-webkit-backdrop-filter:blur(16px) saturate(135%);
 box-shadow:inset 0 1px 2px #ffffff70,inset 0 -1px 1px #fff2,0 16px 42px #09102655;
 font-size:clamp(18px,1.4vw,23px)
}
#area aside .row{position:static;flex:none;padding:var(--pad);margin:0;grid-template-columns:74px minmax(0,1fr) auto;gap:14px;background:linear-gradient(105deg,#ffffff0c,#fff0);border-bottom:1px solid #fff3}
aside h3{font-size:clamp(28px,2.6vw,44px);line-height:1.06}
#material{font-size:.96em;line-height:1.25;margin-top:5px}
#partPic,.substance img{width:74px;height:74px;border-radius:21px;background:radial-gradient(circle,#d3f5ff40,#ffffff0c);box-shadow:inset 0 1px 2px #fff5}
#close,#prevpart{height:46px;width:46px;border:1px solid #fff4;background:#ffffff20}
#prevpart:disabled{opacity:.45;cursor:default}
#close:hover,#prevpart:hover{background:#ffffff40}
#reading{padding:0 var(--pad) calc(18px + var(--pad));mask-image:linear-gradient(black calc(100% - 18px),transparent);min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#ffffff72 transparent}
#chem,aside p,#action{font-size:1em;line-height:1.43}
#chem h4{font-size:1.05em;color:white;margin:16px 0 10px}
.substance{display:grid;grid-template-columns:74px minmax(0,1fr);border-radius:19px;padding:13px;gap:16px;margin-bottom:10px;line-height:1.3;background:#0c153c80;border:1px solid #ffffff2b}
.substance strong{font-size:1.2em;color:#81fff2}
.substance small,.note,.substance span{color:#e4edff;font-size:.84em}
.substance span{margin-left:6px}
.substance .example{color:#ffe398}
.trivia{margin:20px 0}
#action{background:#0d123780;border:1px solid #fff2;padding:16px;border-radius:18px}
#related{background:#ffffff20;font-size:.94em}
.partNav{padding:13px var(--pad);display:flex;gap:12px;align-items:center;border-top:1px solid #fff3;background:#0b103527}
#nextpart{flex:1;height:46px;font-size:1em}
#prevpart{flex:none}
#partNo{font-size:.94em;white-space:nowrap}
#area .depth{pointer-events:none;filter:blur(5px) brightness(.77);opacity:.82}
#area.inspect #view{background:radial-gradient(ellipse at 27% 50%,#ffffff28,transparent 53%);border-radius:25px}
.inspect .shadow{opacity:.28}
.inspect #view>canvas:not(.depth){filter:drop-shadow(0 14px 14px #0c083e60)}
@media(max-width:1024px){
 #area{--sheet:54%;--pad:16px}
 #area aside .row,.substance{grid-template-columns:56px minmax(0,1fr);gap:10px}
 #area aside .row{grid-template-columns:56px minmax(0,1fr) auto}
 #partPic,.substance img{width:56px;height:56px;border-radius:15px}
}
@media(max-width:820px) and (orientation:portrait){
 #area aside{inset:auto 0 0;width:100%;height:71%;border-radius:25px;font-size:18px}
 #area{--pad:14px}
 #area aside .row{padding:10px var(--pad)}
 aside h3{font-size:26px}
 .substance{padding:9px}
 .partNav{padding:8px var(--pad)}
 #area.inspect #view{background:radial-gradient(ellipse at 50% 18%,#fff2,transparent 48%)}
}
@media(max-height:540px),(max-width:365px){
 #area{--pad:10px}
 #area aside{font-size:16px;border-radius:20px}
 #area aside .row{padding:7px 10px;grid-template-columns:42px minmax(0,1fr) auto;gap:7px}
 aside h3{font-size:21px}
 #material{margin-top:2px;font-size:14px}
 #partPic,.substance img{width:42px;height:42px}
 .substance{grid-template-columns:42px minmax(0,1fr);padding:7px}
 .partNav{gap:6px;padding:6px 10px}
 #prevpart,#nextpart,#close{height:37px}
}
@media(max-width:820px) and (orientation:portrait){
 #stage:has(.inspect) .foot{padding:5px 4px 7px}
 #stage:has(.inspect) .stageTop{padding-block:7px 3px;row-gap:4px}
 #stage:has(.inspect) #area{margin-inline:1vw}
 #area.inspect aside{box-shadow:inset 0 1px 2px #fff8,0 8px 24px #0b113e55}
}
@media(max-height:540px) and (orientation:landscape){
 #area{--sheet:56%}
 #stage:has(.inspect) .foot{padding-block:2px}
}
#dropMap{background:#c0ff51;color:#101631;font-weight:900;gap:5px}
#dropMap:hover{background:white}
@media(max-width:560px){#dropMap span{display:none}#pause{margin-left:0}.foot{justify-content:space-between}}
@media(max-width:390px){.tool button,.aux button{padding-inline:6px;min-width:35px}.tool .primary{padding-inline:10px}}
</style>
<div class="wrap">
<section id="stage"><div class="stageTop"><button id="exit">${icon('left')} Objects</button><div class="navTitle" style="display:flex;align-items:center;gap:14px"><h1 id="title"></h1><div id="count"></div><div class="dots"></div></div><div class="pager">${btn('prev','left','Previous object')}<span id="index"></span>${btn('next','right','Next object')}</div></div>
<div id="area"><div id="view" tabindex="0" role="group" aria-label="3D viewer. Drag or use arrow keys to rotate 360 degrees. Press Home to reset."><div class="shadow"></div><svg id="lines" aria-hidden="true"></svg><div id="tags"></div></div>
<aside hidden aria-label="Part details"><div class="row"><img id="partPic" alt=""><div aria-live="polite"><h3></h3><div id="material"></div></div>${btn('close','close','Close story')}</div><div id="reading" tabindex="0"><div id="chem"></div><p id="story"></p><p id="action"></p><button id="related"></button><button id="askPart">Ask Buddy</button></div><div class="partNav">${btn('prevpart','left','Previous part')}<span id="partNo"></span><button class="primary" id="nextpart"></button></div></aside></div>
<div class="foot"><div class="hint">${icon('spin')} Drag 360° · Tap a part</div><div class="tool"><button class="primary" id="toggle"></button>${btn('labels','eye','Hide labels')}${btn('reset','reset','Reset orientation (Home)')}</div><div class="aux">${btn('pause','pause','Pause motion')}${btn('expand','expand','Enter browser full screen')}<button id="dropMap" aria-label="Find drop-off locations on map" title="Find drop-off locations">${icon('pin')}<span>Map</span></button></div></div></section></div>`


const V=(...v)=>new T.Vector3(...v),pi=Math.PI, navy=0x182547,ink=0x101a3a,cyan=0x04dce6,sky=0x19bfff,lime=0xc2ff25,metal=0xb1c0e0,lav=0xb49bf9,gold=0xffbf24,red=0xff374e,white=0xffffff,green=0x0ab66f,cream=0xffe6ad
const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const materials=new Map(),geos=new Map()
function geo(key,create){if(!geos.has(key))geos.set(key,create());return geos.get(key)}
// Build the two flat faces explicitly. Keep Three's bevel and side walls.
// The frame joins corresponding inner and outer points, leaving the centre open.
function capped(shape,opts,triangles){
 const shell=new T.ExtrudeGeometry(shape,opts)
 const walls=shell.groups[1].start
 const points=shape.extractPoints(opts.curveSegments||12)
 function ring(list){
  if(list[0].equals(list.at(-1)))list.pop()
  return list
 }
 const outer=ring(points.shape),inner=points.holes.length?ring(points.holes[0]):[]
 const coords=[],n=outer.length,bevel=opts.bevelEnabled===false?0:opts.bevelThickness
 function face(a,b,c){
  if((b.x-a.x)*(c.y-a.y)<(b.y-a.y)*(c.x-a.x))[b,c]=[c,b]
  for(const p of [a,b,c])coords.push(p.x,p.y,opts.depth+bevel)
  for(const p of [c,b,a])coords.push(p.x,p.y,-bevel)
 }
 if(triangles){
  for(const [a,b,c] of triangles)face(outer[a],outer[b],outer[c])
 }else for(let i=0;i<n;i++){
  const j=(i+1)%n
  if(inner.length){
   face(outer[i],outer[j],inner[i])
   face(inner[i],outer[j],inner[j])
  }else face({x:0,y:0},outer[i],outer[j])
 }
 const pos=shell.attributes.position.array
 for(let i=walls*3;i<pos.length;i++)coords.push(pos[i])
 const solid=new T.BufferGeometry()
 solid.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 solid.computeVertexNormals()
 solid.setIndex(Array.from({length:coords.length/3},(_,i)=>i))
 solid.userData.panel=true
 return solid
}
function mesh(g,shape,c,x=0,y=0,z=0,a=1){
 let key=c+':'+a
 if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:c,roughness:c===metal?.32:.55,metalness:c===metal?.32:0,transparent:a<1,opacity:a,depthWrite:a===1,side:a<1?T.DoubleSide:T.FrontSide}))
 let m=new T.Mesh(shape,materials.get(key))
 // Add a subtle colour ramp to the polished display faces.
 if((c===cyan||c===lav||c===green||c===navy||c===lime)&&shape.userData.panel){
  if(!shape.attributes.color){
   shape.computeBoundingBox()
   let b=shape.boundingBox,attr=shape.attributes.position,colors=[]
   for(let j=0;j<attr.count;j++){
    let f=(attr.getY(j)-b.min.y)/(b.max.y-b.min.y)
    colors.push(.69+.4*f,.76+.31*f,1.12-.16*f)
   }
   shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  }
  if(!materials.has(key+'v')){let mat=m.material.clone();mat.vertexColors=true;materials.set(key+'v',mat)}
  m.material=materials.get(key+'v')
 };g.add(m);m.position.set(x,y,z);return m
}
function box(g,c,x,y,z,w,h,d,r=.035,a=1){
 r=Math.min(r,w/2,h/2,d/2)
 let b=geo([w,h,d,r].join(),()=>{
 let m=new T.BoxGeometry(w,h,d,r?6:1,r?6:1,r?6:1)
 if(r){let v=m.attributes.position,n=m.attributes.normal,b=V(w/2-r,h/2-r,d/2-r),lo=b.clone().negate()
 for(let i=0;i<v.count;i++){let pt=V().fromBufferAttribute(v,i),base=pt.clone().clamp(lo,b),dir=pt.sub(base).normalize();n.setXYZ(i,...dir);v.setXYZ(i,...base.addScaledVector(dir,r))}}
 return m})
 return mesh(g,b,c,x,y,z,a)
}
function slab(g,c,w,h,d,r,z=0,x=0,y=0,a=1){
 let shape=geo('s'+[w,h,d,r],()=>{let s=new T.Shape(),u=w/2,v=h/2
 s.moveTo(-u+r,-v);s.lineTo(u-r,-v);s.quadraticCurveTo(u,-v,u,-v+r);s.lineTo(u,v-r);s.quadraticCurveTo(u,v,u-r,v);s.lineTo(-u+r,v);s.quadraticCurveTo(-u,v,-u,v-r);s.lineTo(-u,-v+r);s.quadraticCurveTo(-u,-v,-u+r,-v)
 return capped(s,{depth:d,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:6}).translate(0,0,-d/2)})
 return mesh(g,shape,c,x,y,z,a)
}
function ball(g,c,x,y,z,w,h=w,d=w,a=1){let m=mesh(g,geo('ball',()=>new T.SphereGeometry(1,26,18)),c,x,y,z,a);m.scale.set(w,h,d);return m}
function cyl(g,c,x,y,z,r,h,b=r,a=1){return mesh(g,geo('c'+[r,h,b],()=>new T.CylinderGeometry(r,b,h,48)),c,x,y,z,a)}
function disk(g,c,x,y,z,r,d){let m=cyl(g,c,x,y,z,r,d);m.rotation.x=pi/2;return m}
function line(g,c,pts,r=.018){let geo2=geo('l'+pts.flat().join()+r,()=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>V(...v))),16,r,7));return mesh(g,geo2,c)}
function face(g,x,y,z,r=.47,base=lime){
 let f=group(g,x,y,z);f.scale.setScalar(r)
 if(base)disk(f,base,0,0,0,1,.04)
 for(let i of [-1,1]){
 let eye=group(f,i*.43,.07,.04);eye.name='blink';ball(eye,ink,0,0,0,.115,.17,.046);ball(eye,white,-.028,.072,.044,.038)
 ball(f,0xff7792,i*.62,-.14,.04,.15,.084,.022)}
 line(f,ink,[[-.18,-.1,.05],[0,-.23,.05],[.18,-.1,.05]],.047)
 return f
}
function bolt(g,z,s=1){
 let f=group(g,0,0,z);f.scale.setScalar(s)
 let pts=[[.2,.65],[-.37,-.07],[.01,-.07],[-.18,-.65],[.38,.12],[.02,.12]]
 mesh(f,geo('bolt',()=>capped(new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y))),{depth:.015,bevelEnabled:false},[[0,1,2],[0,2,5],[2,3,4],[2,4,5]])),lime)
}
function board(g,w,h){
 slab(g,green,w,h,.09,.12)
 for(let j of [-1,1])for(let i=-2;i<=2;i++){
 let x=w*i*.15;box(g,gold,x,j*h*.41,.066,w*.066,.13,.025)
 line(g,gold,[[x,j*h*.4,.066],[x,j*h*.26,.066],[x*.55,j*h*.18,.066],[x*.55,0,.066]],.015)}
 for(let i=-2;i<=2;i++)box(g,metal,0,i*.09,.089,w*.58,.04,.04)
 slab(g,navy,w*.43,.56,.095,.06,.115)
 box(g,0x40527a,0,.03,.174,w*.31,.35,.018)
}
function cell(g){cyl(g,navy,0,0,0,.28,1.44);for(let i of [-1,1])cyl(g,metal,0,.71*i,0,.286,.12);cyl(g,gold,0,.81,0,.11,.1);bolt(g,.29,.61)}
function shape(g,c,points,d,a=1){
 let s=new T.Shape(points.map(v=>new T.Vector2(...v)))
 return mesh(g,geo('p'+points.flat()+d,()=>capped(s,{depth:d,bevelThickness:.028,bevelSize:.028,bevelSegments:3},[[0,1,2],[0,2,3],[0,3,4],[0,4,5],[0,5,9],[9,5,6],[9,6,7],[9,7,8]]).center()),c,0,0,0,a)}
function bag(g){
 shape(g,0x69e4ff,[[-1,-1.25],[-.95,1.25],[-.58,1.25],[-.53,.62],[-.4,.46],[.4,.46],[.53,.62],[.58,1.25],[.95,1.25],[1,-1.25]],.36,.66)
 for(let i of [-1,1]){line(g,0xb5f9ff,[[i*.76,1.22,.22],[i*.9,.35,.25],[i*.78,-.69,.27],[i*.96,-1.21,.23]],.024);line(g,white,[[i*.63,1.19,.22],[i*.59,.75,.22],[i*.49,.51,.22]],.018)}
 box(g,0x3fbfea,0,-1.22,.21,1.95,.05,.02)
}
function spoon(g,fork){
 box(g,white,0,-.24,0,.135,1.4,.086,.04)
 if(fork){box(g,white,0,.4,0,.43,.28,.095);for(let i=0;i<4;i++)box(g,white,(i-1.5)*.12,.72,0,.072,.5,.08)}
 else ball(g,white,0,.59,0,.26,.4,.09)
}
function packet(g){box(g,red,0,0,0,.86,1.09,.145,.07);for(let i of [-1,1])box(g,0xbc132b,0,i*.51,.076,.82,.06,.02);face(g,0,0,.085,.28,gold)}
function teaPrint(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024
 const c=canvas.getContext('2d'),cream='#ffebcb'
 let seed=439
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const bg=c.createLinearGradient(0,0,0,1024)
 bg.addColorStop(0,'#182956');bg.addColorStop(.54,'#102153');bg.addColorStop(1,'#3b548e')
 c.fillStyle=bg;c.fillRect(0,0,2048,1024)
 c.fillStyle=c.strokeStyle=cream
 for(let i=0;i<13000;i++){c.globalAlpha=.2+.7*rand();let s=rand()**5*3+.6;c.fillRect(rand()*2048,rand()*1024,s,s)}
 function twig(x,y,l,a,d){
  const X=x+l*Math.sin(a),Y=y+l*Math.cos(a)
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=d*.6;c.stroke()
  if(d)for(let k of [-1,1])twig(X,Y,l*(.57+.26*rand()),a+k*(.24+.68*rand()),d-1)
 }
 for(let i=0;i<140;i++){c.globalAlpha=.12+.42*rand();twig(rand()*2048,i%2?0:1024,24+rand()*69,i%2?0:pi,6)}
 for(let x of [0,1024,2048]){
 c.save();c.translate(x,528)
 c.lineWidth=1.6
 for(let r of [210,236,280]){c.globalAlpha=.38;c.beginPath();c.arc(0,0,r,0,pi*2);c.stroke()}
 c.globalAlpha=1;c.font='900 109px Arial,sans-serif';c.textAlign='center';c.fillText('CHAGEE',0,36,572)
 c.fill(new Path2D('M -71 -122 Q -12 -102 75 -133 Q 15 -66 -71 -122 M 0 -125 L 0 -208 Q 37 -187 51 -138 L 5 -134 L 5 -125 M -8 -194 L -8 -135 L -57 -142 Z'))
 for(let i of [-1,1]){
 c.save();c.scale(i,1)
 for(let j=0;j<3;j++){c.beginPath();c.lineWidth=6;c.moveTo(77,-130-j*13);c.bezierCurveTo(131,-163-j*13,144,-82-j*13,189,-116-j*13);c.stroke()}
 c.restore()
 }
 for(let j=-2;j<=2;j++){
 c.save();c.rotate(j*.4);c.translate(0,168)
 for(let k=0;k<6;k++){c.rotate(pi/3);c.beginPath();c.ellipse(0,18,8,15,0,0,pi*2);c.fill()}
 c.restore()
 }
 c.restore()
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex
}
function model(id){
 let root=new T.Group(),parts=[],g,tilt=.2,turn=.43,flat=0
 // Local rotations allow small components to fold into their host.
 function part(a,b,anchor=[0,0,0],r=[0,0,0],openRot=r){
 g=group(root);let p={g,a:V(...a),b:V(...b),anchor:V(...anchor),r:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Quaternion().setFromEuler(new T.Euler(...openRot))}
 g.userData.index=parts.length;parts.push(p);return g}
 if(id==='phone'){
 tilt=.17;turn=-.52
 part([0,0,.23],[-4.25,-.29,.5],[0,.83,.11])
 slab(g,ink,1.82,3.55,.145,.29);slab(g,cyan,1.68,3.39,.024,.23,.087)
 slab(g,ink,.54,.106,.015,.055,.12,0,1.52);face(g,0,-.13,.125,.68);slab(g,white,.57,.032,.01,.015,.12,0,-1.53)
 part([0,0,.04],[-2.63,-.14,.24],[0,1.7,0])
 let frame=new T.Shape()
 function rounded(s,w,h,r){s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h)}
 rounded(frame,.91,1.77,.27);let hole=new T.Path();rounded(hole,.795,1.66,.2);frame.holes.push(hole)
 mesh(g,geo('frame',()=>capped(frame,{depth:.21,bevelThickness:.025,bevelSize:.018,bevelSegments:3})),metal,0,0,-.105)
 for(let y of [.4,.9])box(g,navy,.92,y,0,.045,.32,.1)
 part([0,-.31,.075],[-1,-.04,.08],[0,-.88,.09])
 slab(g,gold,1.43,2.45,.13,.14);slab(g,0x243354,1.39,2.34,.04,.12,.079);bolt(g,.119)
 for(let x of [-.46,-.24,-.02])box(g,gold,x,1.15,.107,.14,.1,.01)
 part([0,0,-.057],[.69,.12,-.08],[0,.86,.08]);board(g,1.42,2.76)
 for(let i of [-1,1])box(g,navy,.48*i,.91*i,.09,.26,.41,.1)
 part([-.48,1.17,-.215],[2.14,.92,-.19],[0,.34,.15]);slab(g,0x455685,.72,1.12,.17,.19)
 for(let y of [-.25,.25]){disk(g,ink,0,y,0,.235,.32);disk(g,0x233e70,0,y,.17,.153,.03);ball(g,0x81ccff,-.04,y+.05,.2,.039)}
 part([-.41,-1.45,0],[1.86,-1.04,.03],[0,0,.13]);slab(g,metal,.79,.42,.23,.1);for(let y of [-.075,.075])for(let i=-2;i<=2;i++)disk(g,ink,i*.136,y,.125,.046,.02)
 part([.16,-1.62,0],[2.97,-.87,-.1],[0,0,.15]);slab(g,metal,.75,.39,.29,.09);slab(g,ink,.56,.22,.02,.08,.16);for(let i=-2;i<=2;i++)box(g,gold,i*.072,0,.19,.04,.055,.018)
 part([0,0,-.19],[4.39,.29,-.38],[.22,-.72,.08]);slab(g,lav,1.82,3.54,.12,.28)
 for(let y of [.92,1.42])disk(g,0x574790,-.48,y,0,.21,.16)
 }else if(id==='laptop'){
 tilt=.42;turn=.52
 part([0,1.1,-1.23],[1.52,1.51,-.55],[0,.54,.09],[-.17,0,0])
 slab(g,navy,3.58,2.15,.12,.14);slab(g,cyan,3.37,1.92,.024,.09,.078);face(g,0,0,.12,.75)
 part([0,.04,0],[.44,.19,0],[-1.22,.1,.56]);box(g,lav,0,0,0,3.6,.176,2.22,.08)
 for(let i=0;i<10;i++)for(let j=0;j<4;j++)box(g,navy,(i-4.5)*.326,.105,-.84+j*.32,.282,.066,.266,.03)
 box(g,0x8777d6,0,.132,.67,1.12,.02,.57)
 part([0,-.05,-.55],[-.28,-.65,0],[-.92,.1,0],[-pi/2,0,0]);board(g,2.96,1.07)
 part([0,-.05,.49],[-1.1,-1.32,0],[-.92,0,0],[-pi/2,0,0]);slab(g,navy,2.8,1.04,.1,.09);bolt(g,.08,.68)
 part([0,-.189,0],[-1.9,-2.12,.12],[.62,0,.55]);box(g,lav,0,.031,0,3.61,.245,2.24,.08);box(g,0x8074cf,0,.152,0,3.41,.018,2.04)
 // A modular laptop. Small service parts expand for inspection.
 part([3.86,.07,.4],[0,0,0],[0,.06,.29],[0,-.22,0],[0,-.1,.09])
 box(g,white,0,0,0,1.28,.88,.64,.16)
 box(g,0xccc9ef,-.46,0,0,.036,.86,.625,.01)
 for(let y of [-.2,.2])box(g,metal,-.81,y,0,.4,.09,.14)
 box(g,metal,-.82,0,-.22,.46,.13,.12)
 disk(g,navy,.1,0,.32,.317,.03);bolt(group(g,.1,0,0),.36,.39)
 line(g,white,[[.56,0,0],[.99,.06,0],[1.12,-.58,0],[.64,-.85,0],[-.48,-.75,0],[-1.13,-.75,0]],.055)
 box(g,navy,-1.18,-.75,0,.32,.22,.24);box(g,metal,-1.42,-.75,0,.18,.1,.18)
 part([0,-.109,.78],[0,0,0],[.69,0,.14],[-pi/2,0,0],[-.32,0,0])
 for(let x of [-.68,.68]){
  slab(g,ink,1.13,.92,.19,.26,0,x)
  disk(g,0x485581,x,0,.11,.39,.08);disk(g,navy,x,0,.17,.315,.05)
  disk(g,0xefa255,x,0,.2,.184,.035);ball(g,gold,x,0,.22,.118,.118,.05)
  for(let j of [-1,1])disk(g,metal,x+.44*j,.28,.105,.037,.022)
 }
 part([.81,-.09,-.59],[0,0,0],[0,0,.12],[-pi/2,0,0],[-.5,0,0])
 slab(g,0x147a9a,2.54,.81,.095,.07)
 for(let i=0;i<4;i++)box(g,navy,i*.51-.77,.064,.09,.42,.44,.1)
 for(let i=0;i<22;i++)if(i!==9)box(g,gold,i*.107-1.12,-.32,.061,.079,.16,.025)
 part([-.79,-.1,-.49],[0,0,0],[.28,.02,.14],[-pi/2,0,0],[-.47,0,0])
 slab(g,green,2.16,.78,.1,.08)
 for(let x of [-.45,.22])box(g,ink,x,0,.1,.57,.56,.1)
 for(let i=0;i<7;i++)box(g,gold,.98,i*.09-.27,.065,.22,.062,.02)
 disk(g,metal,-.93,0,.06,.109,.02);disk(g,navy,-.93,0,.09,.07,.02)
 box(g,white,.21,0,.16,.42,.3,.02)
 for(let i=0;i<4;i++)box(g,ink,.1+i*.067,0,.18,.035,.19,.01)
 part([1.32,-.096,.38],[0,0,0],[0,0,.21],[-pi/2,0,0],[-.55,0,0])
 slab(g,navy,1.48,1.48,.18,.24);disk(g,ink,0,0,.1,.674,.04)
 for(let i=0;i<11;i++){let arm=group(g);arm.rotation.z=i*2*pi/11;ball(arm,0x87c4ee,.436,0,.145,.215,.08,.052).rotation.z=.48}
 disk(g,metal,0,0,.17,.267,.12);disk(g,0xf38943,0,0,.24,.15,.034)
 line(g,0xf3924a,[[.38,.64,0],[.84,.44,0],[.95,-.5,0],[1.42,-.5,0]],.087)
 }else if(id==='mouse'){
 tilt=.49;turn=-.53
 part([0,0,0],[1.57,1.25,0],[.32,.58,.3]);let cap=mesh(g,geo('mouse',()=>new T.SphereGeometry(1,48,22,0,2*pi,0,pi/2)),sky);cap.scale.set(1.07,.92,1.72);face(g,0,.82,.86,.43).rotation.x=-1.12
 box(g,navy,0,.735,-.79,.3,.09,.66).rotation.x=-.32
 part([0,.61,-.79],[.22,.67,0],[0,.2,0],[0,0,pi/2]);cyl(g,gold,0,0,0,.36,.23);cyl(g,navy,0,0,0,.16,.25)
 part([0,.12,0],[-.28,-.15,0],[.52,0,0],[-pi/2,0,0]);board(g,1.29,2.16)
 part([0,.38,.18],[-.98,-.96,0],[0,0,.25],[0,0,pi/2]);cell(g)
 part([0,-.02,0],[-1.76,-1.59,.1],[-.16,0,1]);let base=cyl(g,navy,0,-.13,0,1.06,.29,.99);base.scale.z=1.61
 for(let i of [-1,1])box(g,metal,.57*i,.045,0,.08,.08,.87)


 }else if(id==='buds'){
 tilt=.16;turn=.47
 function bud(g){ball(g,cyan,0,0,0,.74,.8,.69);box(g,cyan,.24,-.87,0,.45,1.8,.48,.215);face(g,.15,.09,.686,.44);box(g,navy,.235,-1.13,.24,.1,.36,.04)}
 part([-1.47,.6,0],[-4.52,0,.2],[0,.41,0],[0,0,pi/2]);cyl(g,white,0,0,0,.65,.58,.41);cyl(g,0xa799c0,0,.29,0,.28,.04)
 part([-.91,.6,0],[-3.24,.06,0],[0,-.39,0],[0,0,pi/2]);cyl(g,navy,0,0,0,.69,.42);cyl(g,0xe27730,0,.25,0,.58,.15);cyl(g,ink,0,.34,0,.33,.1);cyl(g,green,0,-.31,0,.75,.16);box(g,navy,0,-.415,0,.75,.08,.65)
 part([-1.01,.6,0],[-1.88,.18,0],[0,.44,0],[0,0,pi/2]);cyl(g,gold,0,0,0,.68,.29);cyl(g,metal,0,.15,0,.63,.065)
 part([-.79,.6,0],[-.65,.33,0],[.12,-1.35,.1]);bud(g)
 part([0,-.54,0],[3.6,-.16,0],[0,-.26,.73]);box(g,cyan,0,0,0,3.14,1.45,1.8,.57);box(g,navy,0,.68,0,2.77,.13,1.45,.06);for(let i of [-1,1]){cyl(g,ink,i*.74,.76,0,.54,.09);for(let j of [-1,1])ball(g,gold,i*.74+j*.15,.82,0,.08)}
 let lid=group(g,0,1.24,-.78);lid.rotation.x=-.25;box(lid,cyan,0,0,0,3.1,1.45,.55,.26);box(lid,0x008ea3,0,0,.28,2.63,1.05,.05);box(g,lime,0,0,.92,.43,.09,.04)
 part([.76,.6,0],[1.1,.3,0]);g.userData.index=3;bud(g);ball(g,white,.68,0,0,.38)
 }else if(id==='bag'){
 turn=-.51;part([0,0,0],[.79,.08,0],[.49,.64,.2]);bag(g)
 part([0,-.38,.25],[-1.03,-.17,.4],[0,-.22,0]);face(g,0,0,0,.63)
 }else if(id==='bear'){
 turn=-.17;tilt=.11
 let fur=0xd78330,pad=0xffce8d
 part([0,0,0],[.23,.02,0],[.84,1.6,0])
 ball(g,fur,0,.98,0,1.17,1,.94);ball(g,fur,0,-.68,0,1,1.15,.8);ball(g,pad,0,-.71,.53,.72,.81,.32)
 for(let i of [-1,1]){
 ball(g,fur,i*.9,1.66,0,.46,.46,.29);ball(g,pad,i*.9,1.66,.19,.31,.31,.14)
 ball(g,fur,i*1.02,-.54,0,.39,.76,.39).rotation.z=i*.51
 ball(g,fur,i*.77,-1.57,.53,.57,.62,.57);ball(g,pad,i*.77,-1.57,.94,.41,.45,.2)
 for(let j of [-1,0,1])ball(g,fur,i*.77+.16*j,-1.42,.1+1.02,.076,.1,.054)
 ball(g,fur,i*.77,-1.73,1.12,.2,.14,.04);ball(g,0xff8996,i*.7,.82,.757,.17,.085,.04)}
 ball(g,pad,0,.78,.87,.55,.38,.21);ball(g,0x5b281c,0,.91,1.083,.17,.115,.08);line(g,ink,[[-.2,.74,1.08],[0,.63,1.08],[.2,.74,1.08]],.031)
 part([0,1.15,.88],[.19,1.15,1],[.48,0,0]);for(let i of [-1,1]){ball(g,ink,i*.484,0,0,.132,.17,.093);ball(g,white,i*.484-.03,.045,.084,.04)}
 part([0,.024,.91],[-1.71,.02,.87]);for(let i of [-1,1])ball(g,cyan,i*.31,0,0,.34,.24,.15).rotation.z=i*.27;ball(g,0x16ab99,0,0,.04,.19,.2,.2)
 part([0,-.68,0],[2.36,-.72,0],[.27,0,0]);for(let i=0;i<14;i++)ball(g,i%3?white:0xf3eeff,Math.sin(7*i)*.47,Math.cos(i*3)*.35,Math.sin(i)*.3,.43)
 }else if(id==='lunch'){
 turn=.42;tilt=.39
 part([0,-.26,0],[-4.23,-.52,.3],[0,0,1]);box(g,0xff8410,0,0,0,2.54,.85,1.95,.18);box(g,0xffbb21,0,.395,0,2.66,.14,2.04,.07);box(g,0xc75310,0,.47,0,2.39,.014,1.8);face(g,0,-.03,1,.355)
 part([0,.23,0],[-1.8,-.01,0],[0,.3,0]);box(g,white,0,0,0,2.21,.23,1.65,.11)
 for(let i=0;i<46;i++)ball(g,i%5?white:0xffedc5,-.95+(i%5)*.194,.17+(i%3)*.024,-.68+(i%9)*.17,.14,.13,.13)
 for(let j=0;j<4;j++){box(g,0xc75b20,.69,.22,j*.38-.56,.61,.35,.35,.09);ball(g,0x42ac18,.19,.25,j*.39-.58,.24);ball(g,0xff9122,.4,.22,j*.39-.43,.16)}
 part([0,.52,0],[.19,.27,0],[0,.03,0],[0,0,0],[.93,0,-.08]);box(g,0xadf6ff,0,0,0,2.68,.11,2.07,.052,.48)
 for(let i of [-1,1]){box(g,white,i*1.23,.062,0,.033,.04,1.94);box(g,white,0,.062,i*.94,2.49,.04,.03)}
 part([-.7,.65,0],[1.91,.01,0],[0,-.27,0],[-pi/2,0,0],[0,0,-.17]);packet(g)
 for(let i=0;i<2;i++){part([i*.62,.745,0],[2.88+i*.78,.18,0],[0,i?-.5:.46,0],[-pi/2,0,0],[0,0,-.19]);spoon(g,!i)}
 part([0,.23,0],[5.04,.28,0],[.65,.83,.19]);bag(g);parts.at(-1).wide=true
 }else if(['coffee','tea','noodles'].includes(id)){
 let cup=(c,a=1)=>{cyl(g,c,0,0,0,.93,1.97,.698,a);cyl(g,white,0,1,0,.965,.085,.96,a);cyl(g,c===cream?0xe4c59b:c===red?0xffd5b0:0xacedef,0,1.052,0,.884,.01,.884,a);face(g,0,.11,.865,.44).rotation.x=-.115}
 tilt=.29;turn=.28
 if(id==='coffee'){
 part([0,1.19,0],[2.13,1.03,0],[0,.14,0]);cyl(g,white,0,0,0,.84,.25,1);cyl(g,0xe1dfee,0,-.1,0,1.04,.11);ball(g,ink,0,.123,.61,.17,.03,.068)
 part([0,.8,0],[1.11,.37,0]);cyl(g,0x8b4120,0,0,0,.852,.39,.8);let latte=group(g,0,.2,0);for(let i=0;i<3;i++)ball(latte,cream,0,.007*i,.27-.21*i,.34-i*.075,.012,.16)
 part([0,0,0],[-.17,-.06,0],[.48,.41,.4]);cup(cream)
 part([0,-.59,0],[-1.49,-.94,0]);cyl(g,0xc58948,0,0,0,.83,.66,.76);for(let i=0;i<44;i++)cyl(g,0xd49752,Math.cos(i*pi/22)*.78,0,Math.sin(i*pi/22)*.78,.026,.64)
 }else if(id==='tea'){
 tilt=.17;turn=-.22
 const dark=0x191c2c,edge=0x343a54,bone=0xfff2d7
 function rim(y,r,t,c){mesh(g,geo('ring'+[r,t],()=>new T.TorusGeometry(r,t,10,72)),c,0,y,0).rotation.x=pi/2}
 part([-.84,.05,-.45],[0,0,0],[0,.65,0],[0,0,.14],[0,0,-.26])
 const straw=mesh(g,geo('wide-straw',()=>new T.CylinderGeometry(.111,.111,2.96,32,1,true)),white);straw.material=straw.material.clone();straw.material.side=T.DoubleSide
 rim(1.48,.103,.009,white);rim(-1.48,.103,.009,white)
 part([0,1.33,0],[0,0,0],[0,.17,.88])
 cyl(g,dark,0,0,0,1,.146,1.018);rim(.05,.98,.068,edge);rim(-.065,1,.028,dark)
 cyl(g,dark,0,.197,0,.861,.27,.89);rim(.325,.828,.052,edge)
 cyl(g,0x303a62,0,.331,0,.795,.016)
 ball(g,0x070708,0,.34,.61,.205,.014,.084)
 box(g,edge,0,.175,.88,.25,.31,.059)
 const tab=group(g,0,.344,-.24);tab.rotation.x=-.25
 box(tab,dark,0,.035,0,.55,.085,.16)
 box(tab,edge,0,.18,0,.32,.32,.089)
 for(let i of [-1,1])box(tab,dark,i*.163,.462,0,.115,.31,.14,.05)
 for(let y of [.336,.592])box(tab,dark,0,y,0,.43,.115,.14,.05)
 part([0,0,0],[0,0,0],[0,.71,.82])
 cyl(g,0xffac50,0,-.045,0,.896,2.29,.667)
 for(let i=0;i<23;i++){
  const t=i*2.4,y=-1.055+.195*(i%2)+.056*Math.sin(i),r=.68+.1*(y+1.05)
  ball(g,0x352148,r*Math.sin(t),y,r*Math.cos(t),.117)
 }
 for(let i=0;i<7;i++){let a=i*2.4;box(g,0xffdfaa,.54*Math.cos(a),1.11,.54*Math.sin(a),.38,.29,.36,.06,.78).rotation.set(.32,a,.34)}
 part([0,0,0],[0,0,0],[0,-.76,.8])
 const skin=geo('tea-wrap',()=>new T.CylinderGeometry(.965,.73,2.52,96,1,true,pi+.22))
 let wrap=mesh(g,skin,white)
 wrap.material=new T.MeshStandardMaterial({map:teaPrint(),roughness:.69})
 const liner=mesh(g,geo('tea-inner',()=>new T.CylinderGeometry(.953,.716,2.52,96,1,true)),bone)
 liner.material=liner.material.clone();liner.material.side=T.BackSide
 cyl(g,bone,0,-1.26,0,.733,.117,.717);rim(1.26,.966,.033,bone)
 part([0,-.03,0],[0,0,0],[.75,-.94,0])
 const blue=0x47d6ff
 cyl(g,blue,0,-1.12,0,.821,.49,.79,.38)
 for(let y of [-1.353,-.89])rim(y,y< -1?.788:.819,.022,blue)
 for(let i of [-1,1])ball(g,blue,.82*i,-1,0,.058,.109,.109)
 const strap=mesh(g,geo('tea-strap',()=>new T.TubeGeometry(new T.CatmullRomCurve3([[-.822,-1,0],[-1,.22,0],[-.84,1.06,0],[0,1.56,0],[.84,1.06,0],[1,.22,0],[.822,-1,0]].map(a=>V(...a))),64,.074,10)),blue,0,0,0,.72)
 strap.rotation.x=-.06
 }else{
 part([0,0,0],[-3.9,-.36,0],[0,.41,.79]);cyl(g,0xc9feff,0,0,0,1,2.26,.75,.29)
 part([0,0,0],[-2.05,-.1,0],[0,-.46,.8]);cup(red)
 part([0,.12,0],[-.25,.04,0],[0,.41,0]);cyl(g,0xffb42c,0,0,0,.76,.85)
 for(let i=0;i<9;i++)line(g,i%2?gold:0xffdd56,Array.from({length:60},(_,k)=>[Math.cos(k*.107)*.758,i*.103-.42+.04*Math.sin(k*1.2+i),Math.sin(k*.107)*.758]),.068)
 for(let i=0;i<11;i++)box(g,i%2?0x73cc21:0xff6231,.49*Math.cos(i*2),.53,.45*Math.sin(i),.16,.19,.17)
 part([0,1.084,0],[1.37,.13,0],[0,0,.08],[0,0,0],[1.19,0,0]);cyl(g,metal,0,0,0,.976,.05)
 part([0,.74,0],[2.94,.23,0],[0,.38,0],[-pi/2,0,0],[0,0,-.2]);packet(g)
 part([0,1.24,0],[4.19,.4,0],[0,-.53,0],[-pi/2,0,0],[0,0,-.13]);for(let i of [-1,1])spoon(group(g,i*.32,0,0),i===1)
 }
 if(id==='coffee'){part([0,0,0],[-2.99,-.18,0],[-.3,-.4,0]);bag(g);parts.at(-1).carrier=true}
 }else if(id==='bottle'){
 part([0,1.53,0],[1.47,1.27,0],[0,.14,0]);cyl(g,lime,0,0,0,.44,.53)
 for(let j=0;j<30;j++)cyl(g,0x95d42a,.435*Math.cos(j*pi/15),0,.435*Math.sin(j*pi/15),.022,.47)
 part([0,0,0],[0,0,0],[0,.4,.6]);let water=0x36daff
 cyl(g,water,0,-.37,0,.8,2.26,.8,.6);cyl(g,water,0,.96,0,.348,.4,.8,.64);cyl(g,water,0,1.31,0,.344,.32,.344,.6)
 for(let y of [-1.39,-1.23,-1.07,1.2,1.32])cyl(g,0x97eeff,0,y,0,y<0?.814:.39,.06,y<0?.814:.39,.68)
 part([0,-.29,0],[-1.61,-.73,0],[0,-.36,.71]);cyl(g,0x00b4c8,0,0,0,.823,1.27);face(g,0,0,.84,.49,white)
 }else if(id==='can'){
 part([0,0,0],[1.97,.46,0],[0,.64,.71]);cyl(g,red,0,0,0,.902,2.31);face(g,0,0,.91,.54,gold)
 ball(g,green,.11,.55,.94,.24,.095,.05)
 part([0,0,0],[0,0,0],[0,.25,.7]);cyl(g,metal,0,0,0,.88,2.32)
 for(let i of [-1,1]){cyl(g,metal,0,i*1.23,0,i===1?.736:.88,.16,i===1?.88:.736);cyl(g,white,0,i*1.33,0,.757,.066)}
 ball(g,navy,0,1.37,.31,.225,.023,.225);box(g,metal,0,1.418,-.03,.31,.08,.61)
 part([0,0,0],[-1.98,-.47,0],[0,-.52,.7]);cyl(g,0xffbb76,0,0,0,.84,2.24,.84,.57)
 }else if(id==='carton'){
 turn=-.45
 ;[0xff9b11,cream,metal,0x76eaff].forEach((c,i)=>{
 part([0,0,0],[(i-1.5)*1.94,(i-1.5)*.19,0],[0,i<2?.79:-.79,.59])
 let w=1.7-i*.062;box(g,c,0,-.22,0,w,2.64-i*.06,w,.059,i===3?.48:1)
 box(g,i?c:cream,0,1.19-i*.03,0,w,.39,w,.05,i===3?.48:1)
 if(!i){cyl(g,white,-.2,1.56,0,.32,.31);face(g,0,.03,.873,.546,gold);ball(g,green,.12,.59,.91,.22,.09,.05);for(let k=0;k<3;k++)box(g,white,0,-.92-k*.1,.864,.88,.04,.02)}
 })
 }
 parts.forEach((p,i)=>{
 p.endQ=new T.Quaternion()
 if(id==='buds'&&i<3||id==='mouse'&&i===2||id==='bear'&&i===3||id==='noodles'&&i===2)p.internal=true
 if(id==='mouse'&&i===3)p.internal=true
 if(id==='laptop'&&i>0&&i<5)p.s.setFromEuler(new T.Euler(i===2||i===3?-.87:.58,0,0))
 if(id==='laptop'&&i===4)p.s.setFromEuler(new T.Euler(.52,0,0))
 if(id==='phone'&&i===2)p.anchor.x=.28
 if(id==='phone'&&i===0)p.anchor.x=-.32
 if(id==='bear'&&i===0)p.anchor.x=-.83
 if(id==='lunch'&&i===0)p.anchor.x=-.79
 })
 return {root,parts,tilt,turn,id}
}


// Each line is a label, a material, a story and an action.
const collection=[]
function item(id,name,category,color,top,copy){
 collection.push({id,name,category,color,top,stories:copy.trim().split('\n').map(s=>s.split('|'))})
}
item('phone','Phone','Tech','#7136dc',[0,1,3,4],`
Screen|Strengthened glass|My smooth glass lets light through while a thin sensor underneath feels your taps. Making new glass takes a very hot furnace.|Protect me with a case so a small drop doesn’t end a phone’s life.
Frame|Aluminium|I’m a light metal skeleton. My metal started as rock, and turning that rock into aluminium takes lots of electricity.|When repairs are no longer possible, take the whole phone to an e-waste point with an adult.
Battery|Lithium-ion cell|I store energy for every photo you take. If I get crushed in a rubbish truck, I can catch fire.|Leave me inside the phone. Ask an adult to arrange a repair or proper e-waste collection.
Circuit board|Copper, gold and fibreglass|See the tiny roads? Copper carries signals along them. Some connectors have a thin layer of real gold.|Specialist recyclers can recover metals. Keep the phone out of the blue bin.
Camera|Glass and electronics|My tiny lenses focus light onto a sensor. One scratched lens can spoil a photo even when the rest of the phone works.|Ask a repair shop about replacing just the damaged camera.
Speaker|Copper and magnets|A coil moves a membrane to make music. Mining metals for millions of tiny speakers adds up.|Keep liquids away from the grille. Ask a grown-up about repairs if I go quiet.
Charging port|Metal contacts and plastic|My tiny contacts carry power. Pulling a cable sideways can bend them and make the whole phone seem broken.|Grip the plug when unplugging. Let a repair expert check a faulty port.
Back cover|Plastic|I shield the circuits from dust. The plastic in this example can outlast the phone by many years.|Pass on a working phone after an adult backs up and erases private data.`)
item('laptop','Laptop','Tech','#1264d7',[0,1,2],`
Screen|Glass and display layers|My layers turn tiny points of light into pictures. A pencil trapped under the lid could crack them.|Check the keyboard before closing the lid.
Keyboard|Plastic keys and metal deck|One sticky key can make typing tricky even if all the other keys work.|Keep drinks away and ask about repairing broken keys.
Motherboard|Copper and silicon|I connect memory and processors. Making my tiny chips uses clean water and energy.|Ask whether an upgrade could help an older laptop last longer.
Battery|Lithium-ion cells|I pack several cells together. As I age, your laptop may run for less time between charges.|Ask a trained technician about replacing me. Never open me yourself.
Base|Aluminium|My metal can be melted and used again. The whole computer needs special recycling first.|Donate a working laptop after an adult removes private files. Use e-waste collection for broken devices.
Charger|Copper wire, plastic and silicon|I turn mains power into the lower voltage your laptop needs. The cable and power brick can wear out at different times.|Ask an adult to check compatibility before sharing a charger. Stop using frayed cables and take them to an e-waste point that accepts cables.
Speakers|Copper coils and rare-earth magnets|A tiny coil moves a cone back and forth. A damaged speaker can buzz even when the rest of the laptop is fine.|Try headphones to help check the fault. A technician can replace a speaker module on some laptops.
RAM|Silicon chips and gold contacts|I hold the things you’re working on right now. When the power goes off, I forget them.|If memory is removable, a compatible upgrade could keep an older laptop useful. Ask a technician first.
SSD|Silicon memory and copper traces|I remember photos and files even without power. A working drive can move to another compatible computer.|Back up your files and ask an adult to securely erase the drive before donating or reusing it.
Cooling fan|Copper, plastic and steel|I push hot air away from the chips. Dust can make me work harder and drain the battery faster.|Keep vents clear. Ask a repair shop to clean a noisy fan before replacing the computer.`)
item('mouse','Wireless mouse','Tech','#007e86',[0,1,2],`
Cover|Plastic|I keep dust away from the switches. Grease and dirt can make buttons stick.|Wipe the outside with a soft dry cloth when the mouse is switched off.
Wheel|Rubber and plastic|My rubber grip helps your finger turn a little wheel. Dirt sometimes stops it spinning.|Ask an adult to help clean around the wheel before replacing the mouse.
Circuit board|Copper and silicon|My sensor looks at the desk many times a second. A dusty window can make the pointer jump.|Try a clean mouse pad and check the sensor window.
Battery|AA cell|A flat cell can make a good mouse seem broken. This example takes a replaceable AA battery.|Ask a grown-up to check the battery and take spent cells to a suitable battery collection point.
Base|Plastic and glide pads|Little pads let me slide smoothly. When they wear down, I start to drag.|Look for replacement pads or try a soft mouse mat.`)
item('buds','Wireless earbuds','Tech','#6541cd',[0,2,4],`
Silicone tip|Soft silicone|I create a snug seal so you can hear music clearly. My soft rim can wear out before the earbud does.|Check for a compatible replacement tip before buying a new pair.
Electronics|Copper coil and microchips|A tiny vibrating speaker turns electrical signals into music. Its metals can be lost if I go in the rubbish.|Bring worn-out earbuds to an e-waste collector that accepts small electronics.
Battery|Rechargeable cell|I’m smaller than a coin but still store energy. Damaged batteries can start fires.|Never pry me out. Ask an adult to take the whole device for service.
Plastic shell|Moulded plastic|I protect delicate parts from bumps. A lost earbud leaves its partner behind.|Put both buds back in the case after use.
Charging case|Plastic, circuits and battery|I have a battery of my own. When I’m gone, the buds may have no way to recharge.|Check for a compatible replacement case before replacing everything.`)
item('lunch','Dabao lunch','Food & drinks','#8344d7',[0,1,2,4,6],`
Container|Plastic food box|I carry your rice home. Leftover gravy can dirty paper and cardboard in a recycling bin.|Bring a clean reusable lunch box when the stall accepts one.
Food|Rice and vegetables|Growing rice takes land and water. Throwing food away wastes those resources too.|Ask for a smaller portion if you’re not very hungry.
Lid|Clear plastic|I seal your lunch. A box without its matching lid is harder to use again.|Keep reusable containers and lids together. Check markings before heating.
Sauce packet|Layered film|I keep sauce fresh with thin layers that are hard to separate. A little leftover sauce makes recycling even harder.|Say “No sauce, thanks” if you won’t use it.
Fork|Disposable plastic|I might be used for just a few minutes. If you already have cutlery at home, I’m an easy item to skip.|Ask for no disposable fork when you dabao.
Spoon|Disposable plastic|I help scoop up every grain. Washing a durable spoon means you can use it for many lunches.|Pack a reusable spoon with your lunch kit.
Plastic bag|Thin plastic film|My handles stretch around the lunch box. Wind can carry me into drains and waterways.|Carry lunch in your own bag and reuse clean bags you already have.`)
item('noodles','Cup noodles','Food & drinks','#7636cc',[0,2,4],`
Plastic wrap|Thin shrink film|I hug the cup to keep the package sealed. Loose film can blow away easily.|Keep wrappers together until you reach a bin.
Lined cup|Paper with a barrier layer|A thin lining helps me hold hot broth without turning soggy. That also makes me tricky to recycle with paper.|Try noodles in a washable bowl. Keep greasy cups out of the blue bin.
Food|Noodles and dried vegetables|Drying vegetables helps them last longer. Food still takes energy to grow and transport.|Choose a serving size you can finish.
Foil lid|Coated film|I keep out moisture. My shiny surface may be bonded to plastic or paper.|Don’t assume every shiny lid can go with metal cans.
Seasoning|Multi-layer sachet|My layers lock in flavour. Small mixed wrappers are hard for sorting machines to handle.|Dispose of used sachets with general waste.
Spoon & fork|Plastic cutlery|One meal can come with two disposable utensils. They’re optional extras in this example.|Use washable cutlery if it’s available.`)
item('coffee','Takeaway coffee','Food & drinks','#1372c9',[0,1,2],`
Lid|Plastic|I stop splashes through a tiny sipping hole. Different cafés use different lid materials.|Ask a grown-up to bring a lidded reusable mug.
Coffee|Liquid leftovers|A splash of coffee can soak a whole pile of paper in a recycling bin.|Ask an adult to empty leftover drinks before sorting packaging.
Lined cup|Coated paper|A thin barrier keeps the drink inside. Even though I look like paper, my layers are bonded.|Bring a reusable cup. Keep used disposable drink cups out of paper recycling.
Sleeve|Corrugated cardboard|My little air pockets slow heat travelling to your hand.|Save a clean sleeve for another visit or recycle it with clean cardboard.
Plastic bag|Flexible film|I’m an extra handle for one cup. A reusable holder can do my job many times.|Skip the bag when an adult can carry the drink safely.`)
item('tea','Bubble tea','Food & drinks','#008486',[0,1,2],`
Straw|Wide plastic tube|My wide opening lets pearls roll through. My small shape makes sorting difficult.|Try a washable wide straw and clean it with a straw brush.
Flip-top lid|Moulded plastic|My raised tab opens the sip hole so you can skip the straw.|Ask whether your shop accepts a clean reusable tumbler.
Tea & pearls|Drink and tapioca|Pearls come from cassava roots. Leftover pearls and milk tea can spoil clean recyclables.|Order a size you can finish. Empty the cup before sorting.
Cup|Lined paperboard|A thin lining stops tea from soaking into my paper fibres. Those layers can be hard to separate.|Try a reusable cup when the shop allows it. Keep used lined cups out of paper recycling.
Carrier|Flexible plastic|My handles make a drink easy to carry, but they can snag wildlife if I become litter.|Carry your own reusable drink sling.`)
item('bottle','Plastic bottle','Packaging','#1763d2',[0,1],`
HDPE cap|High-density polyethylene|My ridges help you grip me. In this bottle I’m made from a different plastic than the clear body.|Keep the cap with the bottle and follow return point instructions.
PET bottle|Polyethylene terephthalate|My clear plastic can become flakes for new products. One refillable bottle can prevent lots of single-use bottles.|In Singapore, look for the deposit mark. Return marked bottles empty and uncrushed with the barcode intact.
PP label|Polypropylene film|I carry the barcode that lets machines recognise the bottle. I’m shown apart so you can see the different plastics.|Leave the label on for deposit returns.`)
item('can','Drink can','Packaging','#bd3459',[0,1],`
Printed ink|Thin ink layer|My colours are printed right onto metal. Here the ink floats away so you can see what’s underneath.|Keep the barcode readable for deposit returns. No peeling needed.
Aluminium|Light metal|Recycling aluminium uses much less energy than making it from ore. My tab is metal too.|Leave the tab attached. Return empty, uncrushed cans with a Singapore deposit mark at a return point.
Inner coating|Protective polymer|I’m a tiny lining that keeps the drink away from the metal. You can only see me separately in this model.|Leave me in place. Never cut a can open.`)
item('carton','Drink carton','Packaging','#008c80',[0,1],`
Outer film|Plastic coating|I help keep moisture off the printed carton. The real layers stick together.|Empty, rinse and dry the carton before recycling.
Paperboard|Wood fibres|I give the carton its shape. Specialist mills use water to free the fibres from other layers.|Flatten an empty clean carton to save space in the blue bin.
Aluminium foil|Thin metal barrier|I help block oxygen and light so this juice lasts longer. Some cartons use different barriers.|Keep the layers together for specialist processing.
Inner film|Food-safe plastic|I keep juice from soaking into paper. I’m shown much thicker than I really am.|No need to peel me off. Recycle the clean carton as one item.`)
item('bag','Plastic bag','Everyday','#2176bc',[0],`
Plastic film|Polyethylene|My handles, side folds and bottom are all made from the same thin film. The folds open up to make extra room.|Reuse a clean bag and carry a sturdy tote on shopping trips.
Printed ink|Colour pigments|I’m printed directly on the plastic. I float separately here to show how the design is added.|Keep bags out of drains and reuse them before disposal.`)
item('bear','Bear plushie','Everyday','#bf4281',[0,1],`
Fabric|Plush textile|My head, arms and feet share one soft material. Many bears use polyester, so check my care tag for clues.|Wash me as the care label says and mend small holes with an adult.
Plastic eyes|Hard plastic|My shiny eyes are fixed into the fabric. A loose eye could be dangerous for small children.|Ask a grown-up to check loose parts before giving a toy to someone else.
Ribbon|Woven fabric|My bow is made of tiny woven threads. Old ribbons can have another life as decorations.|Save spare ribbons for wrapping a gift.
Filling|Polyester fibres|Fluffy fibres trap air to make me soft. Mixed fabrics and filling make toy recycling tricky.|Repair a split seam with a grown-up. Donate clean safe toys only where accepted.`)


const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,smooth=x=>x*x*(3-2*x)
const angle=(m)=>new T.Quaternion().setFromEuler(new T.Euler(m.tilt,m.turn,0))
function pose(m,u,closedQ,intro){
 let q=angle(m)
 m.parts.forEach((p,i)=>{
 let f=clamp(u+.24*Math.sin(pi*u)*(.5-i/m.parts.length)),k=p.focus||0
 if(p.internal)p.g.scale.setScalar(((m.id==='noodles'?.88:.35)+(m.id==='noodles'?.12:.65)*smooth(clamp(f*3)))*(1+.085*k))
 p.g.position.copy(p.a).applyQuaternion(q)
 p.g.quaternion.copy(q).multiply(p.r)
 if(closedQ){
  p.g.position.sub(m.closed.center).applyQuaternion(closedQ).lerp(p.b,f)
  p.g.position.y+=Math.sin(pi*f)*(.19+.1*(i%3))
  p.g.quaternion.premultiply(closedQ).slerp(p.endQ,f)
  if(intro)p.g.rotateZ(Math.sin(pi*f)*.17*(i%2?-1:1))
 }
 if(!p.internal)p.g.scale.setScalar((p.carrier?mix(1.32,.76,f):1)*(1+.085*k))
 if(m.id==='tea'&&i===2)p.g.scale.multiplyScalar(mix(.84,1,f))
 if(m.id==='laptop'&&(i===2||i===3))p.g.scale.setScalar((.68+.32*f)*(1+.085*k))
 if(m.id==='laptop'&&i>=6)p.g.scale.setScalar(mix(.18,1,f)*(1+.085*k))
 if(p.wide)p.g.scale.set(mix(1.62,1,f),mix(1.28,1,f),mix(5.8,1,f))
 })
}
function measure(m,u){
 pose(m,u);m.root.updateMatrixWorld(true)
 const bounds=new T.Box3()
 m.root.traverse(o=>{if(!o.isMesh)return
 if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
 let {min,max}=o.geometry.boundingBox
 for(let x of [min.x,max.x])for(let y of [min.y,max.y])for(let z of [min.z,max.z]){
 let v=V(x,y,z).applyMatrix4(o.matrixWorld);bounds.expandByPoint(v.multiplyScalar(70/(70-v.z)))}})
 return {size:bounds.getSize(V()),center:bounds.getCenter(V())}
}
function setup(){
 let renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 let camera=new T.PerspectiveCamera(24,1,.1,150),scene=new T.Scene()
 camera.position.z=70
 scene.add(new T.HemisphereLight(0xfffaff,0xd4d4ff,1.88))
 for(let [x,y,z,c,p] of [[-4,7,5,0xfff9ee,2.04],[5,3,-4,0xaccaff,2.38],[3,1,4,0xc6eeff,.55]]){
 let light=new T.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light)}
 return {renderer,camera,scene}
}
// The action on each card reflects the story rather than the raw material.
const actions={phone:'DREEFFFD',laptop:'DFFEUEFUUF',mouse:'DFDEU',buds:'FEEDF',lunch:'DDUDDDU',noodles:'DDDDDD',coffee:'DDDUU',tea:'DDDDU',bottle:'RRR',can:'RRR',carton:'RRRR',bag:'UU',bear:'UFUU'}
const kinds={D:'Reduce waste',E:'E-waste care',R:'Recycle',U:'Reuse',F:'Repair'}

function mount(host,initial,entry){
 const dom=host.attachShadow({mode:'open'});dom.innerHTML=layout
 const $=s=>dom.querySelector(s),view=$('#view'),tags=$('#tags'),svg=$('#lines'),panel=$('aside')
 const ids=collection.map(x=>x.id),sum=collection.reduce((n,x)=>n+x.stories.length,0)
 let found=new Set(state.discoveries || []),paused=state.still||matchMedia('(prefers-reduced-motion: reduce)').matches
 host.classList.toggle('still',state.still)
 host.updateMotion=()=>{paused=state.still||matchMedia('(prefers-reduced-motion: reduce)').matches;host.classList.toggle('still',state.still);controls();dirty=true}
 function leave(){
  if(document.fullscreenElement===host)document.exitFullscreen().catch(()=>{})
  if(entry.fromGrid&&history.state?.index?.fromGrid){history.back();return}
  remember('replaceState','explore',undefined)
  go('explore',undefined,true)
 }
 $('#exit').onclick=leave
 // Keep the selected product even when the browser can't start its 3D renderer.
 let data=collection.find(d=>d.id===initial)
 function dropMap(){
  if(document.fullscreenElement===host)document.exitFullscreen().catch(()=>{})
  go('map',{dropOff:data.id})
 }
 $('#dropMap').onclick=dropMap
 $('#expand').hidden=!document.fullscreenEnabled
 $('#expand').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await host.requestFullscreen()}catch{toast('Use your browser’s full screen control.')}
 }
 host.onfullscreenchange=()=>{
  const label=document.fullscreenElement?'Exit browser full screen':'Enter browser full screen'
  $('#expand').title=label;$('#expand').setAttribute('aria-label',label)
 }
 let env
 try{env=setup()}catch{view.innerHTML='<p style="padding:30px">This 3D viewer needs WebGL. Enable hardware acceleration in your browser and reopen the file.</p>';return}
 const {renderer,camera,scene}=env,canvas=renderer.domElement,world=group(scene),models={},ray=new T.Raycaster()
 view.insertBefore(canvas,svg)
 // Draw the context below the glass separately from the sharp 3D selection.
 // Both passes share one WebGL renderer. The camera crop also drives picking.
 const depth=document.createElement('canvas'),ctx=depth.getContext('2d')
 depth.className='depth';depth.hidden=true;depth.setAttribute('aria-hidden','true')
 view.insertBefore(depth,canvas)
 const detailCam=camera.clone(),crop=new T.Matrix4(),corner3=V()
 let focusTime=0,roomW=0,roomH=0,detailTime=0,backdropKey=''
 const sway=new T.Quaternion(),swayAngles=new T.Euler()
 function focusScene(dt){
  const parts=m.parts.filter(p=>p.g.userData.index===selected)
  if(!parts.length)return
  // The blurred layer stays still during the close-up. Refresh only for
  // changes to the base pose, selection, viewport or lighting transition.
  const key=[current,selected,w,h,u,yaw.toFixed(4),pitch.toFixed(4),clock,Math.round(m.parts[selected].focus*100)].join()
  if(key!==backdropKey){
  backdropKey=key
  for(const p of parts)p.g.visible=false
  renderer.render(scene,camera)
  const bw=Math.ceil(w*.65),bh=Math.ceil(h*.65)
  if(depth.width!==bw||depth.height!==bh){depth.width=bw;depth.height=bh}
  ctx.clearRect(0,0,bw,bh);ctx.drawImage(canvas,0,0,bw,bh)
  }
  for(const p of m.parts)p.g.visible=p.g.userData.index===selected
  if(!paused&&!drag&&!snap)detailTime+=dt
  // A gentle yaw, tilt and vertical drift on different periods. The sinusoidal
  // reversals ease at each end without turning flat parts edge-on.
  const phase=detailTime,amount=smooth(clamp(phase/.7))
  sway.setFromEuler(swayAngles.set(.085*Math.sin(phase*.87)*amount,.29*Math.sin(phase*.57)*amount,.039*Math.sin(phase*.72)*amount,'YXZ'))
  for(const p of parts)p.g.quaternion.premultiply(sway)
  scene.updateMatrixWorld(true)
  const box=new T.Box3()
  for(const p of parts)for(const v of p.corners)box.expandByPoint(corner3.copy(v).applyMatrix4(p.g.matrixWorld).project(camera))
  const c=box.getCenter(V()),size=box.getSize(V())
  focusTime=paused?1:clamp(focusTime+dt/.49)
  const t=1-(1-focusTime)**3
  const scale=mix(1,Math.min(roomW*1.60/(w*size.x),roomH*1.68/(h*size.y),16),t)
  const tx=mix(c.x,roomW/w-1,t)-scale*c.x
  const ty=mix(c.y,1-roomH/h+.038*roomH/h*Math.sin(phase*1.14)*amount,t)-scale*c.y
  crop.set(scale,0,0,tx,0,scale,0,ty,0,0,1,0,0,0,0,1)
  detailCam.copy(camera)
  detailCam.projectionMatrix.premultiply(crop)
  detailCam.projectionMatrixInverse.copy(detailCam.projectionMatrix).invert()
  renderer.render(scene,detailCam)
  for(const p of m.parts)p.g.visible=true
 }

 let current,m,category=entry.category||'All',u=1,target=1,from=1,elapsed=2,clock=0,selected=-1,hover=-1,drag,visible=true,
 yaw=0,pitch=0,ty=0,tp=0,w,h,labelNodes=[],lineNodes=[],dirty=true,last=0,visibility=1,raf,active=true
 function get(id){
 if(models[id])return models[id]
 let obj=model(id);obj.closed=measure(obj,0);obj.eyes=[]
 obj.root.traverse(n=>{if(n.name==='blink')obj.eyes.push(n)})
 obj.parts.forEach(p=>{
   let variants=new Map()
   p.g.traverse(o=>{if(!o.isMesh)return
    if(!variants.has(o.material))variants.set(o.material,o.material.clone())
    o.material=variants.get(o.material)
   })
   p.shades=[...variants.values()].map(mat=>({mat,base:mat.color.clone()}))
 })
 return models[id]=obj
 }
 function resize(){
 w=view.clientWidth;h=view.clientHeight
 const below=panel.offsetWidth>w*.85
 roomW=Math.max(1,w-(below?0:panel.offsetWidth))
 roomH=Math.max(1,h-(below?panel.offsetHeight:0))
 if(w&&h){
 if(canvas.width!==Math.floor(Math.min(1.6,devicePixelRatio)*w)||canvas.height!==Math.floor(Math.min(1.6,devicePixelRatio)*h)){renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false)}camera.aspect=w/h;dirty=true}
 }
 // The exploded arrangement is a set of ordered rows in camera space.
 // Keep each part's 3D orientation, but reserve its entire rotated footprint.
 function arrangement(){
  const compact=w/h<1.1, narrow=w/h<.77
  const rows={
   phone:compact?[[0,1,2,3],[4,5,6,7]]:[[0,1,2,3,4,5,6,7]],
   laptop:narrow?[[0,5],[1,2],[6,7,8],[4,3,9]]:[[0,1,2,9,5],[6,4,3,7,8]],
   mouse:compact?[[0],[1,2],[3,4]]:[[4,3,2,1,0]],
   buds:compact?[[0,1,2],[3,5],[4]]:[[0,1,2,3,5,4]],
   lunch:compact?[[0,1],[2,3],[4,5,6]]:[[0,1,2,3,4,5,6]],
   noodles:compact?[[0,1],[2,3],[4,5]]:[[0,1,2,3,4,5]],
   coffee:compact?[[1,0],[2,3],[4]]:[[4,3,2,1,0]],
   tea:compact?[[1,2],[0,3,4]]:[[4,3,2,1,0]],
   bottle:compact?[[0],[1],[2]]:[[2,1,0]],
   can:compact?[[0],[1],[2]]:[[2,1,0]],
   carton:compact?[[0,1],[2,3]]:[[0,1,2,3]],
   bear:compact?[[1,2],[0],[3]]:[[1,0,2,3]],
   bag:[[1,0]]
  }[m.id]
  m.rows=rows
  return rows.length===1?data.top:rows.slice(0,Math.ceil(rows.length/2)).flat()
 }
 const mat4=new T.Matrix4(),pt=V(),rotation=new T.Quaternion(),euler=new T.Euler()
 function spread(turn,lean){
  const base=angle(m)
  if(['tea','coffee','mouse'].includes(m.id))lean=Math.max(-.115,lean)
  rotation.setFromEuler(euler.set(lean,turn,0,'YXZ')).multiply(base)
  for(const p of m.parts){
   p.endQ.copy(rotation).multiply(p.s)
   mat4.makeRotationFromQuaternion(p.endQ)
   const scale=(p.carrier?.76:1)*(1+.085*p.focus)
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
   for(const c of p.corners){
    pt.copy(c).multiplyScalar(scale).applyMatrix4(mat4)
    l=Math.min(l,pt.x);r=Math.max(r,pt.x);b=Math.min(b,pt.y);t=Math.max(t,pt.y)
   }
   p.dx=r-l;p.dy=t-b;p.mx=(l+r)/2;p.my=(b+t)/2
  }
  const space=.31
  let y=0
  for(const row of m.rows){
   const width=row.reduce((a,i)=>a+m.parts[i].dx+space,-space)
   let x=-width/2,height=0
   for(const i of row){
    const p=m.parts[i]
    // Offset the small phone modules to keep the camera and port distinct.
    const stagger=m.id==='phone'&&m.rows.length===1&&i>=4&&i<=6?(i===4?.85:-.82):0
    p.cx=x+p.dx/2
    p.cy=stagger+p.cx*(m.rows.length>1?.042:.094)+Math.sin(turn)*.105*p.cx
    height=Math.max(height,p.dy+2*Math.abs(p.cy))
    x+=p.dx+space
   }
   for(const i of row){
    const p=m.parts[i]
    p.b.set(p.cx-p.mx,y-height/2+p.cy-p.my,.39*p.focus)
   }
   y-=height+space
  }
  for(const p of m.parts)p.b.y-=(y+space)/2
 }
 // Fit the actual moving model, including intermediate poses and camera depth.
 function frameModel(){
  let rx=0,ry=0
  for(const p of m.parts){
   p.g.updateMatrix()
   for(const c of p.corners){
    pt.copy(c).applyMatrix4(p.g.matrix)
    const zoom=70/(70-pt.z)
    rx=Math.max(rx,Math.abs(pt.x)*zoom);ry=Math.max(ry,Math.abs(pt.y)*zoom)
   }
  }
  const reserve=smooth(clamp((u-.48)/.48))
  const usable=Math.max(.08,1-(2*padding+12)/h)
  m.half=ry;return Math.max(ry*2/mix(.76,usable,reserve),rx*2/camera.aspect/mix(.82,.935,reserve))
 }
 function lens(height){camera.fov=2*Math.atan(height/140)*180/pi;camera.updateProjectionMatrix()}
 function stats(){
 let n=0
 $('.dots').innerHTML=data.stories.map((_,i)=>{let seen=found.has(data.id+i);if(seen)n++;if(labelNodes[i])labelNodes[i].querySelector('b').textContent=i+1;labelNodes[i].classList.toggle('discovered',seen);return '<i class="'+(seen?'done':'')+'"></i>'}).join('')
 $('#count').textContent=n+' / '+data.stories.length+' explored'
 }
 function list(){return collection.filter(o=>category==='All'||o.category===category)}
 function updateNav(){
  let items=list();$('#index').textContent=(items.indexOf(data)+1)+' / '+items.length
 }
 // Measure buttons on layout changes only. Each frame projects the part and its
 // anchor, then fits the moving pills into non-intersecting bands.
 let lanes=[],side=false
 const margin=6,gap=8
 function measureLabels(compact=false){
  tags.hidden=false
  const top=arrangement()
  tags.classList.toggle('compact',compact)
  const items=m.parts.map((part,i)=>{
   const button=labelNodes[i]
   if(!part.corners){
    const bounds=new T.Box3(),identity=new T.Matrix4()
    function add(node,parent){
     node.updateMatrix()
     const matrix=parent.clone().multiply(node.matrix)
     if(node.isMesh)bounds.union(node.geometry.boundingBox.clone().applyMatrix4(matrix))
     for(const child of node.children)add(child,matrix)
    }
    for(const child of part.g.children)add(child,identity)
    part.corners=[]
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])part.corners.push(V(x,y,z))
   }
   return button?{i,part,button,width:button.offsetWidth,height:button.offsetHeight,point:V(),ln:lineNodes[i]}:null
  }).filter(Boolean)
  const extent=side?h:w
  lanes=[]
  let pad=0
  for(const bottom of [false,true]){
   const group=items.filter(t=>side?!bottom:top.includes(t.i)!==bottom)
   let depth=margin
   while(group.length){
    let used=0,row=[]
    for(const t of group){
     t.length=side?t.height:t.width
     if(used+t.length>extent-2*margin)break
     row.push(t);used+=t.length+gap
    }
    if(!row.length)row.push(group[0])
    if(row.length<group.length)row=row.slice(0,Math.ceil(group.length/Math.ceil(group.length/row.length)))
    group.splice(0,row.length)
    const thick=Math.max(...row.map(t=>side?t.width:t.height))
    lanes.push({row,depth,bottom,thick})
    depth+=thick+gap+5
   }
   pad=Math.max(pad,depth)
  }
  // If full names leave less than a third of the stage for the model,
  // keep the selected name and show the remaining part numbers.
  if(!compact&&2*(pad+9)>h*.67&&lanes.some(l=>l.depth>margin))return measureLabels(true)
  return pad+3
 }
 // Pool neighbours when the desired centres are too close. The entire cluster
 // moves the minimum distance needed to respect button widths and edge margins.
 function pack(row,extent){
  const blocks=[]
  let offset=0
  for(const t of row){
   t.offset=offset
   let sum=t.along-t.length/2-offset,n=1
   while(blocks.length&&blocks.at(-1).avg>sum/n){
    const b=blocks.pop();sum+=b.sum;n+=b.n
   }
   blocks.push({sum,n,avg:sum/n})
   offset+=t.length+gap
  }
  let i=0
  for(const b of blocks){
   const base=clamp(b.avg,margin,extent-margin-offset+gap)
   for(let j=0;j<b.n;j++){const t=row[i++];t.start=base+t.offset}
  }
 }
 const projectMatrix=new T.Matrix4(),localProjection=new T.Matrix4(),corner=V()
 function followParts(turnForTags){
  projectMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const extent=side?h:w,across=side?w:h
  for(const {row,depth,bottom,thick} of lanes){
   for(const t of row){
    const p=t.part
    localProjection.multiplyMatrices(projectMatrix,p.g.matrixWorld)
    t.point.copy(p.anchor).applyMatrix4(localProjection)
    t.x=(1+t.point.x)*w/2;t.y=(1-t.point.y)*h/2
    t.along=side?t.y:t.x
    let edge=Infinity
    for(const c of p.corners){
     corner.copy(c).applyMatrix4(localProjection)
     edge=Math.min(edge,(side?1+corner.x:bottom?1+corner.y:1-corner.y)*across/2)
    }
    const pin=side?t.x:bottom?h-t.y:t.y
    const limit=across/2-depth-thick-gap/2
    const reach=Math.min(lanes.some(l=>l.bottom===bottom&&l.depth>depth)?5:Infinity,Math.max(0,limit),side?w*.12:h*.19)
    const free=Math.min(edge,m.safe)-thick-depth-12
    const travel=Math.min(reach,Math.max(0,free+4))
    t.cross=depth+travel*clamp(.53+.45*(pin/across-.33)+.21*Math.sin(turnForTags+t.i*.9),.06,.96)
   }
   // Keep the current order for nearly coincident projections to avoid jitter.
   for(let i=1;i<row.length;i++){
    for(let j=i;j>0&&row[j].along<row[j-1].along-4;j--)[row[j],row[j-1]]=[row[j-1],row[j]]
   }
   pack(row,extent)
   for(const t of row){
    let x=side?t.cross:t.start,y=side?t.start:bottom?h-t.cross-t.height:t.cross
    t.button.style.translate=x+'px '+y+'px'
    const line=t.ln.firstChild,dot=t.ln.lastChild
    line.setAttribute('x1',clamp(t.x,x+14,x+t.width-14))
    line.setAttribute('y1',clamp(t.y,y+5,y+t.height-5))
    line.setAttribute('x2',t.x);line.setAttribute('y2',t.y)
    dot.setAttribute('cx',t.x);dot.setAttribute('cy',t.y)
    t.ln.style.opacity=selected===-1||t.i===selected?1:.38
   }
  }
 }
 let intro=0,padding=50,returnAt=0,snap=null
 function holdView(){
  returnAt=0;snap=null
  // Stop idle drift at the current pose while inspecting a part.
  const a=Math.sin(clock*.63)*.125,b=Math.sin(clock*.87)*.051
  yaw+=a;ty+=a;pitch+=b;tp+=b;clock=0
 }
 function scheduleReturn(){
  returnAt=paused?0:performance.now()+2700
 }
 function homeView(){
  holdView()
  yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))
  ty=tp=0;hover=-1;dirty=true
  if(paused){yaw=pitch=0;return}
  snap={start:performance.now(),yaw,pitch}
 }
 function show(id){
 if(location.hash==='#explore')remember('replaceState','explore',{...entry,product:id});current=ids.indexOf(id);data=collection[current];world.clear();m=get(id)
 m.parts.forEach(p=>{p.focus=0;p.shade=1});world.add(m.root)
 $('#title').textContent=data.name;$('#stage').style.setProperty('--bg',data.color)
 svg.innerHTML=data.stories.map(()=>'<g><line stroke="#ffffffdc" stroke-width="1.6"/><circle r="4.8" fill="#c5ff32" stroke="#111933" stroke-width="1.4"/></g>').join('')
 tags.replaceChildren();lineNodes=[...svg.children];labelNodes=data.stories.map(([name],i)=>{
 let b=document.createElement('button');b.className='tag';b.innerHTML='<b></b><span>'+name+'</span>';b.setAttribute('aria-label',name);b.title=name;b.onclick=()=>choose(i)
 b.onmouseenter=()=>hover=i;b.onmouseleave=()=>hover=-1
 tags.append(b);return b})
 returnAt=0;snap=drag=null;ty=tp=yaw=pitch=0;hover=-1;panel.hidden=depth.hidden=true;$('#area').classList.remove('inspect');selected=-1;visible=true
 clock=0;u=paused?1:0;animate(1);intro=paused?0:2.65;updateNav();stats();resize();controls()
 }
 // Representative constituents, not a manufacturer-specific bill of materials.
 const substances={
 fe:['Fe','Iron (in steel)','Abundant in Earth’s crust','A steel shaft helps the fan spin smoothly. Steel is an alloy of iron and carbon.'],
 glass:['SiO₂','Silicon dioxide','Widespread mineral','Quartz crystals and much of the sand on a beach are made of silica.'],
 k:['K','Potassium','Common in Earth’s crust','Larger potassium ions can replace smaller sodium ions near a glass surface. The squeeze makes cracks harder to start.'],
 al:['Al','Aluminium','Abundant in Earth’s crust','Aluminium is the most abundant metal in Earth’s crust, but it usually hides inside minerals.'],
 li:['Li','Lithium','Trace in Earth’s crust','Lithium is the lightest metal. Inside a battery, lithium ions travel between two electrodes as you charge and use it.'],
 carbon:['C','Carbon (graphite)','Naturally occurring mineral','Pencil cores and many rechargeable batteries both contain graphite. Lithium ions fit between its layers.'],
 cu:['Cu','Copper','Trace in Earth’s crust','Copper gets its symbol from cuprum, its Latin name. It carries electricity almost as well as silver.'],
 gold:['Au','Gold','Very rare in Earth’s crust','Gold hardly reacts with air. Even a very thin coating can keep a tiny electrical connection working.'],
 si:['Si','Silicon','Abundant in Earth’s crust','Silicon is the second most abundant element in Earth’s crust. Only oxygen beats it.'],
 nd:['Nd','Neodymium','Trace in Earth’s crust','This rare-earth metal helps make magnets strong enough for a tiny speaker. It’s actually much more abundant than gold.'],
 pc:['(C₁₆H₁₄O₃)ₙ','Bisphenol A polycarbonate','Common engineering plastic','The same type of tough plastic has been used for bicycle helmets and safety goggles.'],
 abs:['ABS','Acrylonitrile butadiene styrene','Common engineering plastic','This plastic mixes three building blocks. One adds a rubbery toughness that helps it survive knocks.'],
 rubber:['(C₅H₈)ₙ','Polyisoprene','Common rubber','Long coiled chains straighten when you stretch rubber and curl back up when you let go.'],
 zn:['Zn','Zinc','Trace in Earth’s crust','In an alkaline battery, zinc releases electrons that travel through the mouse and power its circuits.'],
 mn:['MnO₂','Manganese dioxide','Common battery ingredient','This dark powder helps an alkaline battery deliver current. The same compound can colour glass.'],
 ptfe:['(C₂F₄)ₙ','Polytetrafluoroethylene','Specialty plastic','These slick feet use the same kind of polymer as some non-stick pans.'],
 silicone:['(C₂H₆OSi)ₙ','Polydimethylsiloxane','Common silicone','Silicone chains have a backbone of alternating silicon and oxygen atoms. Silicon chips use the element silicon instead.'],
 pp:['(C₃H₆)ₙ','Polypropylene','Very common plastic','Polypropylene can bend thousands of times in a thin hinge. Look for it on flip-top shampoo caps.'],
 starch:['(C₆H₁₀O₅)ₙ','Starch','Abundant in plants','Starch and cellulose have the same repeating formula. Your body can digest starch because the sugar units connect differently.'],
 ld:['(C₂H₄)ₙ','Low-density polyethylene','Very common plastic','Branches along its molecular chains keep them from packing tightly. That helps make the film flexible.'],
 hd:['(C₂H₄)ₙ','High-density polyethylene','Very common plastic','Its chains have fewer branches than those in soft wrapping film. They pack closer together, making a stiffer plastic.'],
 pet:['(C₁₀H₈O₄)ₙ','Polyethylene terephthalate','Very common polyester','A clear drink bottle and a fluffy fleece can start with the very same polymer.'],
 paper:['(C₆H₁₀O₅)ₙ','Cellulose','Abundant in plants','Trees build strong cell walls with cellulose. Tiny fibres interlock to make a sheet of paper.'],
 water:['H₂O','Water','Widespread in nature','Water expands when it freezes. That’s why ice cubes float in a drink.'],
 caffeine:['C₈H₁₀N₄O₂','Caffeine','Common in coffee and tea','Coffee plants make caffeine naturally. Its bitter taste can help discourage some hungry insects.'],
 ink:['TiO₂','Titanium dioxide','Common white pigment','Tiny particles scatter visible light, helping white ink stand out even on a shiny or transparent surface.'],
 coating:['(C₁₀H₈O₄)ₙ','Polyethylene terephthalate','Common polyester','A very thin polyester film can keep acidic drinks away from metal. Other cans use different protective resins.']
 }
 const ingredients={
 phone:['k glass','al','li carbon','gold cu glass','si glass','nd cu','gold cu pc','pc'],
 laptop:['glass','abs al','cu si','carbon li','al','cu pc si','nd cu','gold si','si cu','cu abs fe'],
 mouse:['abs','rubber abs','si cu','zn mn','ptfe abs'],
 buds:['silicone','cu si','li carbon','abs','li abs cu'],
 lunch:['pp','starch water','pp','ld pet','pp','pp','hd'],
 noodles:['ld','paper ld','starch','al ld','pet al ld','pp'],
 coffee:['pp','caffeine water','ld paper','paper','hd'],
 tea:['pp','pp','starch water','paper ld','hd'],
 bottle:['hd','pet','pp'],can:['ink','al','coating'],carton:['ld','paper','al','ld'],
 bag:['hd','ink'],bear:['pet','abs','pet','pet']
 }
 const curiosities={
 phone:{4:'When light hits silicon in a camera sensor, it frees electric charges. The camera counts them to build a picture.',6:'A thin gold finish helps tiny contacts stay conductive through many charging cycles.'},
 laptop:{1:'A keyboard can have dozens of separate keycaps moulded from the same batch of plastic.',5:'Some chargers use a tiny switch that flips tens of thousands of times each second to control the flow of energy.',6:'Two speakers can trick your ears into hearing a sound coming from the space between them.',7:'The gold stripes along a memory stick are called fingers. They keep a good connection because gold resists corrosion.',8:'An SSD stores bits as trapped electric charge. It has no spinning discs.',9:'A copper heat pipe can move heat using a tiny amount of liquid that evaporates and condenses inside.'},
 buds:{4:'The case stores energy in its own cell, so it can recharge the earbuds even when it’s unplugged.'},
 lunch:{0:'Polypropylene floats in water. Some recycling plants use this trick to separate it from heavier plastics.',4:'Look for the number 5 on plastic cutlery. It identifies polypropylene but doesn’t guarantee local recycling.',5:'A spoon gets extra strength from the curve of its bowl, so it can use less plastic.'},
 noodles:{0:'Heat lets stretched plastic chains relax. That makes shrink film pull tightly around a noodle cup.',3:'Even a very thin sheet of aluminium can block light and help keep the noodles fresh.'},
 coffee:{3:'The wavy paper inside a sleeve traps still air. That air slows the journey of heat to your fingers.'},
 tea:{0:'A bubble tea straw has a bigger opening than a regular straw so chewy tapioca pearls can travel through it.',1:'A thin strip of flexible plastic can act as a hinge without any metal pins.',2:'Hot water makes tapioca starch grains swell. That’s how the pearls get their bounce.'},
 carton:{2:'Aluminium foil blocks light that could otherwise change the flavour of juice.',3:'The inner plastic layer can seal to itself with heat, closing the carton without a row of staples.'},
 bear:{0:'A brush lifts tiny loops of polyester yarn to make a soft, furry surface.',2:'Smooth polyester threads reflect light together, giving a ribbon its shiny stripes.',3:'Curly polyester fibres spring back after a hug. The air between them helps keep your bear light.'}
 }
 // Small illustrations share the viewer's lighting and geometry cache.
 const sampleNames={glass:'Quartz crystals',k:'Potassium metal',al:'Rolled aluminium',li:'Lithium metal',carbon:'Graphite layers',cu:'Copper coil',gold:'Gold bars',si:'Silicon wafer',nd:'Neodymium magnets',pc:'Clear safety lens',abs:'Toy brick',rubber:'Rubber bands',zn:'Zinc ingots',mn:'Dark mineral grains',ptfe:'Non-stick tape',silicone:'Soft silicone cup',pp:'Flip-top cap',starch:'Starch granules',ld:'Thin film',hd:'Stiff container',pet:'Polyester fibres',paper:'Plant fibres',water:'Water molecule',caffeine:'Coffee beans',ink:'White pigment',coating:'Protective lining',fe:'Steel beam'}
 function sample(key){
  const g=new T.Group()
  g.rotation.set(.31,-.46,0)
  function ring(c,x,y,z,r,d){
   return mesh(g,geo('torus'+r+','+d,()=>new T.TorusGeometry(r,d,14,42)),c,x,y,z)
  }
  function gem(c,x,y,z,r){
   return mesh(g,geo('rock'+r,()=>new T.DodecahedronGeometry(r)),c,x,y,z)
  }
  function prism(c,x,y,z,r,tip,h){
   return mesh(g,geo('crystal'+[r,tip,h],()=>new T.CylinderGeometry(tip,r,h,6)),c,x,y,z)
  }
  switch(key){
   case 'glass':
    for(let i of [-1,0,1]){
     const h=i===0?1.54:i<0?.94:.72,x=i*.54
     const c=i===0?0xc6f7ff:0x85d7ff
     prism(c,x,h/2,0,.36,.36,h);prism(c,x,h+.24,0,.36,0,.48)
    }break
   case 'k':
    gem(0xe0e6ff,-.13,0,0,.81).rotation.z=.39;gem(0xafbad9,.68,-.35,.32,.37);break
   case 'li':
    for(let j=0;j<3;j++)box(g,0xdde4eb,j*.35,j*.15,0,.31,1.2,.4).rotation.z=-.2
    break
   case 'si':
    disk(g,0x638dff,0,0,0,.91,.12)
    for(let j=-3;j<4;j++)for(let i=-3;i<4;i++)if(i*i+j*j<11)box(g,[navy,0x35498b,0x3235a0,0x574acb][i+3>>1],.23*i,.23*j,.07,.214,.214,.02)
    break
   case 'gold':case 'zn':
    for(let j=0;j<3;j++)box(g,key==='gold'?gold:0x95abc4,0,j===2?.35:0,j===2?0:j-.5,1.64,.34,.82,.065).rotation.y=j===2?.22:0
    break
   case 'carbon':
    for(let j=0;j<4;j++)prism(j%2?0x465475:0x75869a,0,j*.25,0,.9,.9,.14).rotation.y=j*.17
    break
   case 'cu':mesh(g,geo('copper-spring',()=>new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:65},(_,i)=>V(.65*Math.cos(i*.48),i*.022,.65*Math.sin(i*.48)))),96,.092,9)),0xff873d);break
   case 'nd':
    for(let j=0;j<3;j++)cyl(g,j===2?metal:0x7a859b,0,j*.39,0,.68,.32)
    break
   case 'al':case 'ld':case 'coating':
    {let c=key==='al'?0xd0dffe:key==='ld'?0x63eaff:0xffb556
    cyl(g,c,-.48,.34,0,.4,1.3).rotation.x=pi/2
    disk(g,ink,-.48,.34,.67,.22,.03);box(g,c,.22,0,0,1.45,.066,1.29,.03,key==='ld'?.57:1)}break
   case 'abs':
    box(g,red,0,0,0,1.64,.59,1.02,.07)
    for(let i=-1;i<2;i++)for(let j of [-1,1])cyl(g,red,i*.51,.37,.247*j,.185,.16)
    break
   case 'rubber':case 'ptfe':
    for(let j=0;j<3;j++)ring(key==='ptfe'?white:0xff9834,0,j*.2,0,.68,.099).rotation.x=pi/2+(key==='ptfe'?0:j*.22)
    break
   case 'pc':ball(g,sky,0,0,0,.86,.83,.29,.66);ring(0xb7fcff,0,0,0,.83,.055);break
   case 'silicone':cyl(g,0xff86b1,0,0,0,.7,.78,.43);ring(0xffbfdd,0,.39,0,.7,.062).rotation.x=pi/2;cyl(g,0xbe437b,0,.4,0,.63,.02);break
   case 'pp':cyl(g,lime,0,0,0,.67,.51);cyl(g,green,0,.26,0,.28,.15);disk(g,lime,0,.87,-.51,.66,.16);break
   case 'hd':box(g,0xe3ffff,0,0,0,1.15,1.36,.74,.19);cyl(g,sky,-.19,.77,0,.236,.27);break
   case 'pet':case 'paper':
    for(let j=-3;j<=3;j++)line(g,key==='paper'?0xffdfaa:0x77edff,[[-.83,j*.14,0],[-.36,j*.14+.22,.17],[.31,j*.14,.21],[.9,j*.14+.32,0]],.055)
    break
   case 'water':ball(g,red,0,0,0,.55);for(let i of [-1,1])ball(g,white,.59*i,.46,0,.34);break
   case 'caffeine':
    for(let i of [-1,1]){const bean=group(g,i*.41,0,0);bean.rotation.z=i*.3;ball(bean,0xa54b23,0,0,0,.4,.65,.31);line(bean,0x502517,[[0,-.55,.18],[.05,0,.31],[0,.55,.18]],.046)}break
   case 'fe':for(let i of [-1,1])box(g,metal,0,.46*i,0,1.6,.13,.84);box(g,0x8f98b9,0,0,0,1.6,.87,.12);break
   default:
    for(let i=0;i<13;i++){
     const x=Math.sin(i*2.4)*.18*Math.sqrt(i),z=Math.cos(i*2.4)*.18*Math.sqrt(i)
     if(key==='mn')gem(0x475274,x,.65-i*.05,z,.28)
     else ball(g,key==='ink'?white:cream,x,.65-i*.05,z,.23,key==='ink'?.23:.36,.23)
    }
  }
  return g
 }
 const miniScene=new T.Scene(),miniCamera=new T.OrthographicCamera(-1,1,1,-1,.1,50)
 miniCamera.position.z=15
 for(const child of scene.children)if(child.isLight)miniScene.add(child.clone())
 const miniCache=new Map()
 function miniature(key,make){
  if(miniCache.has(key))return miniCache.get(key)
  const group=make(),bounds=new T.Box3().setFromObject(group,true),size=bounds.getSize(V())
  group.position.sub(bounds.getCenter(V()))
  miniCamera.zoom=1.83/Math.max(size.x,size.y);miniCamera.updateProjectionMatrix()
  miniScene.add(group)
  const n=Math.min(160,canvas.width,canvas.height),side=n/renderer.getPixelRatio()
  renderer.setViewport(0,0,side,side)
  renderer.render(miniScene,miniCamera)
  const output=document.createElement('canvas');output.width=output.height=n
  output.getContext('2d').drawImage(canvas,0,canvas.height-n,n,n,0,0,n,n)
  renderer.setViewport(0,0,w,h)
  miniScene.remove(group)
  const url=output.toDataURL()
  miniCache.set(key,url)
  return url
 }
 function illustrate(i,keys){
  $('#partPic').src=miniature(data.id+i,()=>{
   const part=m.parts[i],copy=part.g.clone()
   copy.position.set(0,0,0);copy.scale.setScalar(1);copy.quaternion.copy(angle(m)).multiply(part.s)
   const originals=new Map(part.shades.map(s=>[s.mat,s.base]))
   copy.traverse(o=>{if(o.isMesh){
    const original=originals.get(o.material)
    if(!o.material.map)o.material=materials.get(original.getHex()+':'+o.material.opacity)||o.material
   }})
   return copy
  })
  for(const key of keys)$('#sample-'+key).src=miniature(key,()=>sample(key))
 }
 function showChemistry(id,i){
  const keys=ingredients[id][i].split(' ')
  const list=keys.map(key=>{
   const [symbol,name,rarity]=substances[key]
   const type=key==='abs'?'Abbreviation':symbol.endsWith('ₙ')?'Repeat unit':/^[A-Z][a-z]?$/.test(symbol)?'Element':'Formula'
   return '<div class="substance"><img id="sample-'+key+'" alt="'+sampleNames[key]+'"><div><strong>'+symbol+'</strong> <span>'+type+'</span><div>'+name+'</div><small>'+rarity+'</small><small class="example">Shown as '+sampleNames[key].toLowerCase()+'</small></div></div>'
  }).join('')
  $('#chem').innerHTML='<h4>Chemistry <span>&amp; rarity</span></h4>'+list+'<div class="note">Illustrations show example forms. '+(keys.includes('k')?'Glass contains potassium ions, not chunks of metal. ':'Materials vary by product. ')+''+(list.includes('ₙ')?' The ₙ means the unit repeats.':'')+'</div><div class="trivia"><b>Did you know?</b> '+(curiosities[id]?.[i]||substances[keys[0]][3])+'</div>'
  illustrate(i,keys);dirty=true;$('#reading').scrollTop=0
 }
 function choose(i){
 const wasReading=panel.contains(dom.activeElement)
 if(selected===i)i=-1
 selected=i;panel.hidden=depth.hidden=i<0;hover=-1;focusTime=detailTime=0;backdropKey=''
 $('#area').classList.toggle('inspect',i>=0)
 $('#partNo').textContent=(i+1)+' / '+data.stories.length
 $('#prevpart').disabled=i===0
 if(i>=0&&intro)animate(1)
 if(i>=0&&dom.activeElement?.classList.contains('tag'))$('#reading').focus({preventScroll:true})
 if(i<0&&wasReading)view.focus({preventScroll:true})
 if(i>=0){
 let [name,material,story,action]=data.stories[i]
 showChemistry(data.id,i);let kind=actions[data.id][i]
 const tech=data.category==='Tech'
 $('#related').textContent=tech?'Find recycling points':'Play Bin Blitz'
 $('#related').onclick=tech?dropMap:()=>go('game')
 $('#askPart').onclick=()=>askBuddy('How can I recycle the '+name.toLowerCase()+' from a '+data.name.toLowerCase()+'?')
 if(!paused&&panel.animate)panel.animate([{opacity:.45,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing:'ease-out'})
 $('h3').textContent=name;$('#material').textContent=material;$('#story').textContent=story;$('#action').innerHTML='<b>'+kinds[kind]+'</b>'+action
 $('#nextpart').innerHTML=i===data.stories.length-1?'Done '+icon('check'):'Next part '+icon('right')
 if(!found.has(data.id+i)){found.add(data.id+i);state.discoveries=[...found];save()}
 host.dispatchEvent(new CustomEvent('eco-discovery',{bubbles:true,detail:{object:data.id,part:name,found:found.size}}))
 stats();if(u<.999||target!==1)animate(1)
 }
 labelNodes.forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)})
 resize()
 }
 function controls(){
 $('#toggle').innerHTML=target>.5?icon('in')+'Assemble':icon('out')+'Explode'
 for(let [id,img,desc] of [['pause',paused?'play':'pause',paused?'Resume motion':'Pause motion'],['labels',visible&&target>.7?'eye':'hide',visible&&target>.7?'Hide labels':'Show labels']]){
 let el=$('#'+id);el.innerHTML=icon(img);el.title=desc;el.setAttribute('aria-label',desc)}
 }
 function animate(n){intro=0;target=n;from=u;elapsed=0;if(paused)u=n;controls()}
 $('#close').onclick=()=>choose(-1)
 $('#prevpart').onclick=()=>{if(selected>0)choose(selected-1)}
 $('#nextpart').onclick=()=>choose(selected===data.stories.length-1?-1:selected+1)
 $('#toggle').onclick=()=>{choose(-1);homeView();animate(target>.5?0:1)}
 $('#labels').onclick=()=>{if(selected>=0){choose(-1);visible=true;controls();return}visible=target<=.7||!visible;if(visible&&target<=.7)animate(1);controls();dirty=true}
 $('#reset').onclick=()=>{if(intro)animate(1);homeView()}
 $('#pause').onclick=()=>{paused=!paused;if(paused){returnAt=0;if(snap)homeView()}controls()}
 for(let [id,k] of [['prev',-1],['next',1]])$('#'+id).onclick=()=>{let a=list();show(a[(a.indexOf(data)+k+a.length)%a.length].id)}
 function hit(e){
 let rect=canvas.getBoundingClientRect()
 ray.setFromCamera({x:2*(e.clientX-rect.left)/w-1,y:1-2*(e.clientY-rect.top)/h},camera)
 if(selected>=0){
  ray.setFromCamera({x:2*(e.clientX-rect.left)/w-1,y:1-2*(e.clientY-rect.top)/h},detailCam)
  if(ray.intersectObjects(m.parts.filter(p=>p.g.userData.index===selected).map(p=>p.g),true).length)return selected
  ray.setFromCamera({x:2*(e.clientX-rect.left)/w-1,y:1-2*(e.clientY-rect.top)/h},camera)
 }
 let node=ray.intersectObjects(m.parts.filter(p=>p.g.userData.index!==selected).map(p=>p.g),true)[0]?.object
 while(node&&node.userData.index==null)node=node.parent
 return node?.userData.index??-1
 }
 canvas.onpointerdown=e=>{if(!e.isPrimary)return;if(intro)animate(1);holdView();ty=yaw;tp=pitch;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw:ty,pitch:tp,moved:false};hover=-1}
 canvas.onpointermove=e=>{
 if(!e.isPrimary)return
 if(!drag){hover=hit(e);canvas.style.cursor=hover>=0?'pointer':'';return}
 let x=e.clientX-drag.x,y=e.clientY-drag.y
 if(Math.hypot(x,y)>5)drag.moved=true
 if(drag.moved){ty=drag.yaw+x*2*pi/Math.min(720,w*.88);tp=clamp(drag.pitch+y*.006,-1.06,1.06)}
 }
 canvas.onpointerleave=()=>hover=-1
 canvas.onpointercancel=e=>{if(e.isPrimary){drag=null;scheduleReturn()}}
 canvas.onpointerup=e=>{if(!e.isPrimary)return;if(drag&&!drag.moved){let index=hit(e);choose(index)}drag=null;scheduleReturn()}
 view.onkeydown=e=>{
 if(e.key==='Home'){e.preventDefault();homeView();return}
 if(e.key.startsWith('Arrow')){e.preventDefault();e.stopPropagation();if(intro)animate(1);holdView();scheduleReturn();ty+=e.key==='ArrowLeft'?-pi/12:e.key==='ArrowRight'?pi/12:0;tp=clamp(tp+(e.key==='ArrowDown'?.17:e.key==='ArrowUp'?-.17:0),-1,1)}
 }
 host.onkeydown=e=>{
 if(e.key==='Escape'){if(selected>=0)choose(-1);else leave()}
 if(e.target===host&&dom.activeElement!==view&&!panel.contains(dom.activeElement)&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();$(e.key==='ArrowLeft'?'#prev':'#next').click()
 }
}
 let signature=""
 function step(time){
 if(!host.isConnected){observe.disconnect();renderer.dispose();renderer.forceContextLoss();return}
 raf=requestAnimationFrame(step)
 if(!active||!w||!h)return
 let dt=Math.min(.12,(time-last)/1000);last=time
 if(paused&&intro>0){intro=0;u=target;elapsed=2}
 if(returnAt&&time>=returnAt&&!paused)homeView()
 if(!paused&&selected<0&&!drag&&!intro&&!returnAt&&!snap)clock+=dt
 let sig=[current,w,h,paused,hover,selected,ty,tp,target,u,visible].join()
 if(!dirty&&paused&&sig===signature&&u===target)return
 signature=sig
 if(dirty){padding=measureLabels();dirty=false}
 let orbit=0,lift=0,zoom=1
 if(intro>0){
  intro=Math.max(0,intro-dt)
  const t=1-intro/2.65,beat=(a,b)=>smooth(clamp((t-a)/(b-a)))
  // Sweep past the assembled object, rise over it, then release the layers.
  orbit=(current%2?-1:1)*(-1.02+1.48*beat(0,.42)-.54*beat(.42,.81)+.08*beat(.81,1))
  lift=.38-.58*beat(0,.36)+.34*beat(.36,.69)-.14*beat(.69,1)
  zoom=1+.32*(1-beat(0,.35))+.09*Math.sin(pi*beat(.35,1))
  u=beat(.34,.93);elapsed=2
 }else{
  elapsed+=dt
  if(elapsed<1.1||u!==target){let t=paused?1:clamp(elapsed/(target===1?1.04:.86));u=mix(from,target,smooth(t));if(t===1)u=target}
 }
 let ease=paused?1:1-Math.exp(-dt*(drag?23:10))
 if(snap){
  const progress=paused?1:clamp((time-snap.start)/720)
  const remaining=1-smooth(progress)
  yaw=snap.yaw*remaining;pitch=snap.pitch*remaining
  if(progress===1)snap=null
 }else{yaw=mix(yaw,ty,ease);pitch=mix(pitch,tp,ease)}
 const turn=yaw+Math.sin(clock*.63)*.125+orbit
 const lean=pitch+.051*Math.sin(clock*.87)+lift
 let showTags=selected<0&&visible&&u>.94
 svg.style.display=showTags?'':'none'
 tags.hidden=!showTags
 tags.style.opacity=svg.style.opacity=smooth(clamp((u-.94)/.06))
 for(let p of m.parts){
  const focus=selected>=0?selected===p.g.userData.index?1:0:hover===p.g.userData.index?.44:0
  p.focus=mix(p.focus||0,focus,ease)
  p.shade=mix(p.shade??1,selected>=0&&selected!==p.g.userData.index?.59:1,ease)
  for(let {mat,base} of p.shades){
   mat.color.copy(base).multiplyScalar(p.shade)
   mat.emissive.setRGB(.035*p.focus,.055*p.focus,.01*p.focus)
  }
 }
 spread(turn,.34*Math.tanh(lean/.34))
 pose(m,u,rotation.setFromEuler(euler.set(lean,turn,0,'YXZ')),intro)
 let section=frameModel()*zoom
 m.safe=h*(.49-m.half/section);lens(section)
 world.position.y=section*.009*Math.sin(clock*1.8)
 for(let eye of m.eyes)eye.scale.y=paused?1:1-.92*Math.max(0,1-Math.abs(clock%4.8-4.48)*10)
 let shadow=$('.shadow');shadow.style.width=Math.min(.83*w,h/section*mix(m.closed.size.x,m.rows[0].reduce((a,i)=>a+m.parts[i].dx,0),u))+'px'
 shadow.style.bottom=(mix(.085*h,padding,u))+'px'
 depth.hidden=selected<0
 if(selected>=0)focusScene(dt)
 else renderer.render(scene,camera)
 if(showTags)followParts(turn)
 }
 const observe=new ResizeObserver(resize);observe.observe(view)
 document.fonts.ready.then(()=>dirty=true)
 show(initial)
 $('#exit').focus({preventScroll:true})
 step(performance.now())

}
const thumbnails=collection.map(d=>'explore/'+d.id+'.png')
  // 4 in 10: a small sorting experiment below the object lab.
  function fixCard() {
    const card = document.createElement('section')
    card.className = 'fix'
    card.innerHTML = `<style>
      .fix{max-width:1080px;margin:28px auto 0;padding:clamp(18px,2.4vw,28px);border-radius:28px;background:linear-gradient(145deg,#ff9575,#ff749c);color:#171735;display:grid;grid-template-columns:1fr 1.1fr;gap:12px clamp(18px,3vw,40px);align-items:center}
      .fix h2{font-size:clamp(24px,2.5vw,32px);line-height:1.15}.fix p{margin:0;font-size:17px}
      .fix-row{display:grid;grid-template-columns:repeat(10,1fr);gap:6px}
      .fix-row span{display:grid;place-items:center;aspect-ratio:1;border-radius:28%;font-size:20px;font-weight:900;background:#baff58;color:#112349;transition:background .2s,transform .25s}
      .fix-row .bad{background:#401c46;color:#ffacc1;transform:rotate(-5deg)}
      .fix input{display:block;width:100%;height:44px;margin:0;accent-color:#16214b;cursor:pointer}
      .fix details{grid-column:1/-1;font-size:15px}.fix summary{cursor:pointer;min-height:44px;line-height:44px}.fix a{color:inherit}
      .fix :focus-visible{outline-color:#16214b}
      @media(max-width:760px){.fix{grid-template-columns:1fr}.fix-row{gap:4px}.fix-row span{font-size:16px}}
    </style>
      <h2>4 in 10 things in our recycling bins can’t be recycled. Can you fix it?</h2>
      <div><div class="fix-row" aria-hidden="true">${'<span></span>'.repeat(10)}</div>
        <input type="range" min="0" max="4" value="0" aria-label="How many mistakes can you fix?">
        <p role="status"></p></div>
      <details><summary>Where is this from?</summary>Singapore’s Clean &amp; Green guide says 40% of items can’t be recycled. That is about 4 in every 10. Real bins vary. <a href="https://www.cgs.gov.sg/recycleright/know-your-contaminants/" target="_blank" rel="noopener noreferrer">Read the guide ↗</a></details>`
    const slider = card.querySelector('input')
    slider.oninput = () => {
      const fixed = Number(slider.value)
      card.querySelectorAll('.fix-row span').forEach((square, i) => {
        square.classList.toggle('bad', i >= 6 + fixed)
        square.textContent = i >= 6 + fixed ? '×' : '✓'
      })
      card.querySelector('p').textContent = [
        'Slide to swap a tissue for clean cardboard.',
        '1 fixed! Now swap an old toy for an empty jam jar.',
        '2 fixed! Swap a greasy box for a dry newspaper.',
        '3 fixed! Swap a banana peel for a clean tin.',
        'All 10 can be recycled! Now check one thing at home.'
      ][fixed]
    }
    slider.oninput()
    return card
  }

function gallery(host,entry={}){
 const dom=host.attachShadow({mode:'open'})
 const categories=['All','Tech','Food & drinks','Packaging','Everyday']
 let category=categories.includes(entry.category)?entry.category:'All'
 const seen=new Set(state.discoveries||[]), total=collection.reduce((a,d)=>a+d.stories.length,0)
 dom.innerHTML=layout.split('</style>')[0]+`
 .shelf{padding:22px 0 32px}
 .heading{display:flex;align-items:center;justify-content:space-between;gap:10px}
 h1{font-size:clamp(32px,4vw,56px)}
 p{color:#c0cdeb;margin:9px 0 0;font-size:18px}
 .meter{padding:12px 18px;background:#202c4d;border-radius:30px}
 .tabs{margin:24px 0 18px;gap:8px;display:flex;flex-wrap:wrap;justify-content:start;width:auto}
 .tabs button{background:#212c4a;color:#e7efff;font-size:15px;padding:0 18px;height:40px}
 .tabs button.on{background:var(--lime);color:var(--navy)}
 .grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px}
 .grid .tile{border:0;isolation:isolate;background:radial-gradient(#ffffff29 1px,transparent 1.3px) center/17px 17px,radial-gradient(ellipse at 50% 36%,#ffffff30,transparent 69%),linear-gradient(152deg,transparent 22%,#0a0f4070),var(--tile);width:100%;height:auto;aspect-ratio:1/1.04;padding:0;overflow:hidden;border-radius:25px}
 .tile img{position:absolute;width:100%;height:62%;top:12%;filter:drop-shadow(0 10px 7px #07133648);transition:transform .32s ease}
 .tile:hover img,.tile:focus-visible img{transform:translateY(-4px) rotate(-6deg) scale(1.09)}
 .tile:focus-visible{outline-color:var(--lime)}
 .tile strong{position:absolute;left:7%;bottom:7%;font-size:clamp(16px,1.52vw,23px);max-width:72%;text-align:left}
 .tile small{position:absolute;top:6%;left:6%;font:900 12px Nunito,sans-serif;padding:4px 10px;background:#101835d9;border-radius:20px}
 .tile small.complete{color:var(--navy);background:var(--lime)}
 .tile span{inset:auto 6% 6% auto;background:#101835ad;color:white;width:30px;height:30px}
 .tile span svg{width:18px;height:18px}
 @media(max-width:1080px){.grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
 @media(max-width:800px){.grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.shelf{padding-top:8px}p{font-size:16px}}
 @media(max-width:590px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.grid .tile{aspect-ratio:.92;border-radius:19px}.tile img{height:56%;top:17%}.meter{padding:7px 10px}.tabs{gap:6px;margin:15px 0}.tabs button{height:34px;padding:0 10px;font-size:13px}.tile span{width:24px;height:24px}.tile small{font-size:11px}h1{font-size:28px}p{font-size:15px}}
 @media(max-width:355px){h1{font-size:24px}.tile strong{font-size:15px}.tabs button{padding:0 7px}}
 .grid .tile strong{font-size:clamp(20px,1.85vw,32px);bottom:6%;max-width:73%;text-align:left}
 @media(max-width:590px){.grid .tile strong{font-size:clamp(17px,4.9vw,24px)}}
 </style><section class="shelf">
 <div class="heading"><h1>What’s inside?</h1><div class="meter">${icon('star')}<b>${seen.size} / ${total}</b><span>parts found</span><div class="bar"><i style="width:${seen.size/total*100}%"></i></div></div></div>
 <p>Pick an object to take it apart in 3D.</p>
 <div class="tabs" role="group" aria-label="Object categories"></div><div class="grid"></div></section>`
 const tabs=dom.querySelector('.tabs'), grid=dom.querySelector('.grid')
 function draw(){
  for(const b of tabs.children){b.classList.toggle('on',b.textContent===category);b.setAttribute('aria-pressed',b.textContent===category)}
  for(const b of grid.children)b.hidden=category!=='All'&&b.dataset.cat!==category
 }
 categories.forEach(name=>{
  const button=document.createElement('button')
  button.textContent=name;tabs.append(button)
  button.onclick=()=>{category=name;draw();remember('replaceState','explore',{category})}
 })
 collection.forEach((d,i)=>{
  const n=d.stories.filter((_,j)=>seen.has(d.id+j)).length, size=d.stories.length
  const button=document.createElement('button')
  button.className='tile';button.dataset.id=d.id;button.dataset.cat=d.category
  button.style.setProperty('--tile',d.color)
  button.innerHTML='<img alt=""><small class="'+(n===size?'complete':'')+'">'+(n===size?'✓ Done':n?n+' / '+size+' found':size+' parts')+'</small><strong>'+d.name+'</strong><span>'+icon('right')+'</span>'
  button.firstChild.src=thumbnails[i]
  grid.append(button)
  button.onclick=()=>{
   const prior={category,focus:d.id,y:scrollY}
   remember('replaceState','explore',prior)
   const next={product:d.id,category,fromGrid:true}
   remember('pushState','explore',next)
   go('explore',next,true)
  }
 })
 draw()
 if(entry.focus)requestAnimationFrame(()=>{
   if(!host.isConnected)return
   Array.from(grid.children).find(b=>b.dataset.id===entry.focus)?.focus({preventScroll:true})
   scrollTo(0,entry.y||0)
 })
}
const featuredIds=['phone','tea','bear','bottle']
window.featuredProducts=featuredIds.map(id=>{
 const i=collection.findIndex(d=>d.id===id)
 const {name,color}=collection[i]
 return {id,name,color,image:thumbnails[i]}
})
window.explore=function(root,index){
 const entry=index&&typeof index==='object'?index:{}
 const id=entry.product||(typeof index==='string'?index:['bottle','can','carton','phone'][index])
 const host=document.createElement('eco-explore');root.replaceChildren(host)
 if(!collection.some(d=>d.id===id)){gallery(host,entry);root.append(fixCard());return}
 host.classList.add('immersive')
 mount(host,id,entry)
}
})();

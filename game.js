const app=document.querySelector("#app"), panel=document.querySelector("#panel");
const SAVE="haesol-escape-v4";
let s, movie, filmIndex=0, filmDone, active=null, hints=0, voice=null, timer, ambient, lastBackdrop="", guidance=null;
const score=new Audio("assets/night-score.wav");score.loop=true;score.volume=.31;
try{s=JSON.parse(localStorage.getItem(SAVE));}catch{}
const fresh=()=>({c:0,room:"stage",clues:[],sound:true,markers:false,dial:0,order:[],record:{},flips:[],tag:false,cams:[null,null],boxTag:"",pieces:[],pair:[],locks:{},checks:[],report:{},started:Date.now(),ended:""});
const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(s));}catch{}};
const button=(text,action,classes="")=>`<button type="button" class="btn ${classes}" data-go="${action}">${text}</button>`;
const figure=(asset,alt="")=>`<img class="clue-img" src="assets/${asset}" alt="${alt}">`;
const has=id=>s.clues.includes(id);
const all=(...ids)=>ids.every(has);
function collect(id){if(!has(id))s.clues.push(id);save();}
const hh=(id)=>evidence[id][0];
const asset=a=>`url("assets/${a}")`;
function music(){if(s?.sound)score.play().catch(()=>{});else score.pause();}
function stopVoice(){voice?.pause();voice=null;score.volume=.31;}
function speak(id){stopVoice();if(!id||!s.sound)return;const a=voice=new Audio("assets/"+(id.startsWith("v4-")?id:"v2-"+id)+".mp3");score.volume=.12;a.onended=()=>{if(voice===a)stopVoice()};a.play().catch(()=>{if(voice===a)stopVoice()});}
function home(){
 active=null;movie=null;clearTimeout(timer);guidance=null;panel.close();stopVoice();silents();score.pause();
 app.innerHTML=`<main class="world cover" style='--scene:${asset("school.png")}'><div class="home-text first-cover"><div class="eyebrow">배곧해솔초</div><h1><span>해로와 토로</span><em>우승식 전날 밤</em></h1><p>배곧해솔초 5학년의 전국 구구땅 대회 우승을 기념해<br>학교가 받은 황금 해로와 토로.<br>공개를 하루 앞두고 두 굿즈가 사라졌다.</p><div class="actions">${button("이야기 시작","new","primary")}${s?button("이어서 하기","resume"):""}</div></div></main>`;
}
function effects(id){
 if(!id||!s.sound)return;
 ambient?.pause();
 ambient=new Audio("assets/v3-"+id+".wav");
 ambient.volume=id==="cheer"?.25:.34;
 ambient.play().catch(()=>{});
}
function silents(){ambient?.pause();ambient=null;}
function sprite(name,face,klass){
 const id=portraits[name];
 return id?'<img class="sprite '+klass+'" src="assets/sprite-'+id+'-'+(face||0)+'.png" alt="">':"";
}
function film(frames,done){panel.close();active=null;movie=frames;filmIndex=0;filmDone=done;drawFilm();}
function stepFilm(){if(!movie)return;if(++filmIndex>=movie.length)finishFilm();else drawFilm();}
function drawFilm(){
 clearTimeout(timer);
 const [image,who,line,clip,meta={}]=movie[filmIndex];
 let world=app.querySelector(".movie");
 if(!world){
  app.innerHTML='<main class="world movie"><div class="cine-back"></div><div class="cine-bg"></div><div class="filmtools"></div><div class="actors"></div><div class="subtitle"></div></main>';
  world=app.querySelector(".movie");
  lastBackdrop="";
 }
 const bg=world.querySelector(".cine-bg");
 if(lastBackdrop!==image){
  world.querySelector(".cine-back").style.backgroundImage=lastBackdrop?asset(lastBackdrop):asset(image);
  bg.style.backgroundImage=asset(image);bg.classList.remove("reveal");void bg.offsetWidth;bg.classList.add("reveal");lastBackdrop=image;
 }
 world.classList.toggle("after-dark",!!meta.dim);
 world.querySelector(".filmtools").innerHTML=button(s.sound?"소리 끄기":"소리 켜기","sound")+button("건너뛰기","skip");
 world.querySelector(".actors").innerHTML=(meta.listener?sprite(meta.listener[0],meta.listener[1],"listening"):"")+sprite(who,meta.face,"talking");
 const sub=world.querySelector(".subtitle");
 sub.classList.toggle("time-card",!!meta.auto);
 sub.innerHTML=(meta.tag?'<div class="film-tag">'+meta.tag+'</div>':"")+
 (who?"<span>"+who+"</span>":"")+"<p>"+line+"</p><div class='actions'>"+
 (meta.extra||"")+(clip?button("음성 다시 듣기","voice:"+clip):"")+button(filmIndex===movie.length-1?"계속":"다음","next","primary")+"</div>";
 if(meta.ambient)effects(meta.ambient);
 if(clip==="teacher")effects("cart");
 speak(clip);
 if(meta.auto)timer=setTimeout(stepFilm,meta.auto);
}
function finishFilm(){clearTimeout(timer);stopVoice();movie=null;filmDone();}
function talk(id,done=scene){
 const key=id==="hyeryeong"&&has("mark")?"ya":id==="yeonjun"&&s.c>=3?"yb":id;
 const [name]=actors[id];
 const frames=npcTalk[key].map(([who,text,clip,face],i,rows)=>
  frame(rooms[s.room][1],who,text,clip,{face,listener:who==="백해준"?[name,0]:["백해준",2],
   extra:id==="teacher"&&i===rows.length-1?button("근거 보여 주기","present"):""}));
 film(frames,done);
}

function spotView([id,x,y,label],i){
 const [px,py,w,h]=sceneTarget(s.room,id,i,x,y);
 const actor=actors[id],art=actor?"sprite-"+actor[1]+"-0.png":"";
 const classes=["spot","physical",actor?"person":"",id==="empty"?"case-hit":"",has(id)?"seen":"",guidance?.target===id?"guide-target":""].join(" ");
 const img=art?'<img src="assets/'+art+'" alt="">':"";
 return '<button type="button" class="'+classes+'" style="--x:'+px+'%;--y:'+py+'%;--w:'+w+'%;--h:'+h+'%" data-go="inspect:'+id+':'+i+'" aria-label="'+label+'">'+img+'<b>'+label+'</b></button>';
}
function visibleSpots(){return spots[s.room].filter(x=>s.c>=(x[4]||0)&&!(s.c>=4&&x[0]==="schedule"));}
function scene(){
 if(s.ended)return endScreen();
 if(s.c===6)return openReportScene();
 const [name,goal,,roomsAllowed,task]=chapters[s.c], [room,bg]=rooms[s.room];
 app.innerHTML=`<main class="world investigate${s.markers?" markers":""}" style='--scene:${asset(bg)}'><header class="hud"><div><small>제 ${s.c+1}장 · ${room}</small><strong>${name}</strong></div><div class="actions">${button("수첩","notes")}${button("힌트","hint")}${button(s.markers?"조사 표시 숨기기":"조사 위치 표시","markers")}${button(s.sound?"소리 끄기":"소리 켜기","sound")}${button("전체 화면","full")}${button("메인","home")}</div></header>
 <div class="objective">${goal}</div><div class="field" data-room="${s.room}" aria-label="${room} 조사">
 ${visibleSpots().filter(x=>s.room!=="hall"||!actors[x[0]]).map(spotView).join("")}</div>
 ${s.room==="hall"&&s.c>=1?`<div class="hall-cast" aria-label="복도에서 만난 학생들">${visibleSpots().filter(x=>actors[x[0]]).map(spotView).join("")}</div>`:""}
 ${guidanceBanner()}
 <footer class="foot"><nav aria-label="이동">${roomsAllowed.map(id=>button(rooms[id][0],"room:"+id,id===s.room?"current":"")).join("")}</nav>${s.markers?button(task,"task","primary"):""}</footer></main>`;
}
const clueLocations={
 schedule:["stage","왼쪽 탁자 위 진행표"],audio:["stage","오른쪽 탁자의 녹음기와 진행표","recorder"],
 route:["desk","왼쪽의 검은 인계 장부"],receipt:["desk","책상 가운데 바코드 반납증"],crate:["desk","오른쪽의 열린 운반 상자"],
 receive:["studio","왼쪽 책상 위 수령 기록"],photo:["stage","오른쪽 탁자의 사진 파일","cameraPhoto"],
 header:["desk","게시판 왼쪽 종이"],left:["stage","왼쪽 탁자 위 펼쳐진 진행표 자리"],right:["studio","모니터 앞 두 쪽지 중 오른쪽 쪽지"],
 memo:["desk","게시판 오른쪽 종이"],notice:["studio","모니터 앞 두 쪽지 중 왼쪽의 방송 기록"],
 card:["class","앞줄 왼쪽 책상에 있는 별·잎 카드"],list:["class","앞줄 오른쪽 책상 위 전시 목록 사본"]
};
const requirements={
 "리허설 녹음기":["schedule","audio"],
 "반납 기록 대조":["route","receipt","crate"],
 "사진과 받침대 대조":["receive","photo"],
 "인계표 복원":["header","left","right","memo","notice"],
 "보관함 B":["card","list"]
};
function needClues(name){
 const missing=(requirements[name]||[]).filter(id=>!has(id));
 if(!missing.length)return "";
 return '<aside class="clue-help"><strong>먼저 확인할 단서</strong><ul>'+missing.map(id=>{
  const [room,where]=clueLocations[id];
  return '<li><b>'+(id==="audio"?"리허설 녹음 단서":hh(id))+'</b><span>'+rooms[room][0]+' · '+where+'</span>'+button(rooms[room][0]+" 확인하기","clueTrip:"+id)+'</li>';
 }).join("")+'</ul></aside>';
}
function guidanceBanner(){
 if(!guidance)return "";
 const [room,where]=clueLocations[guidance.id];
 const found=has(guidance.id);
 return '<aside class="clue-route" role="status">'+
 (found?hh(guidance.id)+" 확인 완료":rooms[room][0]+" · "+where)+
 button("원래 퍼즐로 돌아가기","puzzleBack")+'</aside>';
}
function goForClue(id){
 const [room,,target]=clueLocations[id];
 guidance={id,target:target||id,back:guidance?.back||s.room};
 s.room=room;save();panel.close();scene();
}
function backToPuzzle(){
 if(!guidance)return;
 s.room=guidance.back;guidance=null;save();scene();renderTask();
}
function show(name,content,klass=""){
 panel.className=klass;panel.innerHTML=`<header class="panel-head"><h2 id="pt">${name}</h2>${button("닫기","close")}</header><div class="panel-body">${needClues(name)}${content}<p class="feedback" id="msg" aria-live="polite"></p></div>`;
 if(!panel.open)panel.showModal();
}
const say=t=>{const p=document.querySelector("#msg");if(p)p.textContent=t;};
function evidenceView(id){const [name,description,img]=evidence[id];return `${figure(img,name)}<p class="quote">${description}</p>`;}
function inspect(id){
 active=id;
 if(evidence[id]){
  collect(id);
  const tools=id==="notice"?button("방송 다시 듣기","voice:notice"):
    s.c===1&&["route","receipt","crate"].includes(id)?button("반납 기록 대조","task"):
    s.c===4&&["header","left","right"].includes(id)?button("인계표 복원","task"):"";
  show(hh(id),evidenceView(id)+tools+(guidance?.id===id?button("원래 퍼즐로 돌아가기","puzzleBack","primary"):""));return;
 }
 if(actors[id]){talk(id);return;}
 if(id==="cameraMap"){show("카메라 방향표",figure("hall.png")+"<p>A는 강당 쪽, B는 방송실 쪽. 두 프레임을 맞춘 뒤에는 B 화면 속 상자가 향하는 쪽을 확인할 수 있다.</p>");return;}
 renderTask(id);
}
function options(values,action,selected=""){
 return values.map(([id,label])=>button(label,action+":"+id,selected===id?"selected":"")).join("");
}
const labels=ids=>ids.map(id=>[id,hh(id)]);
function numbered(ids,action){return `<div class="chips">${options(labels(ids),action)}</div>`;}
function renderTask(from=""){
 active="task";
 if(s.c===0)return recorder();
 if(from==="recorder"){active="audio";show(hh("audio"),evidenceView("audio")+button("녹음 듣기","voice:teacher"));return;}
 if(from==="monitor"&&s.c>3){active="sync";show(hh("sync"),evidenceView("sync"));return;}
 if(from==="replicas"&&s.c>2){active="mark";show(hh("mark"),evidenceView("mark"));return;}
 if(from==="cameraPhoto"&&s.c!==2){active="photo";collect("photo");show(hh("photo"),evidenceView("photo"));return;}
 if(s.c===1)return records();
 if(s.c===2)return replicas(from==="cameraPhoto");
 if(s.c===3)return cctv();
 if(s.c===4)return restore();
 if(s.c===5)return locker();
}
const tracks=[
 ["20:58","발표 순서: 반 대표, 학교장, 기념 사진."],
 ["21:00","마이크 테스트. 음량 이상 없음."],
 ["21:02","[짧은 종] 방송 종료."],
 ["21:03","[의자와 운반대 소리] 해로부터 옮겨요. 토로는 잠깐 여기 두고요."],
 ["21:06","[방송 장비 잡음] 예약 재생 시작."],
 ["21:10","[긴 정적] 발소리만 들린다."]
];
function recorder(){
 const [time,text]=tracks[s.dial];
 show("리허설 녹음기",`<div class="device"><span class="lcd">${time} · 트랙 ${s.dial+1}/6</span><div class="actions">${button("◀ 이전 구간","tape:-1")}${button("다음 구간 ▶","tape:1")}${button("재생 / 대본","listen","primary")}</div></div>${s.listen===s.dial?`<p class="quote">${text}</p>`:""}<h3>녹음에서 들린 이동 순서</h3><div class="sequence">${s.order.map((n,i)=>`<span>${i+1}. ${n}</span>`).join("")||"아직 기록 없음"}</div><div class="actions">${button("해로","order:해로")}${button("토로","order:토로")}${button("지우기","clearOrder")}${button("수첩에 정리","commitTape","primary")}</div>`,"wide");
}
function records(){
 const r=s.record;
 show("반납 기록 대조",`<p>학교 밖으로 나간 물건의 품목과 상태를 확인하고, 서로 다른 두 기록으로 뒷받침하세요.</p>
 <h3>품목번호</h3><div class="actions">${options([["G-01","G-01"],["R-02","R-02"],["P-03","P-03"]],"record:item",r.item)}</div>
 <h3>상태</h3><div class="actions">${options([["gold","황금 굿즈"],["replica","촬영용 세트"],["empty","완충재만"]],"record:kind",r.kind)}</div>
 <h3>근거</h3><div class="actions">${s.clues.filter(id=>["receipt","receive","route","crate","empty","list"].includes(id)).map(id=>button(hh(id),"recordEvidence:"+id,(r.refs||[]).includes(id)?"selected":"")).join("")||"현장에서 문서를 가져오세요."}</div>
 <p>${button("인계 경로 확인","commitRecord","primary")}</p>`);
}
function replicas(photoFirst=false){
 if(photoFirst)s.photoTab=true;
 show("사진과 받침대 대조",`<p>문혜령 사진과 방송실 실물을 나란히 비교하세요.</p><div class="actions">${button(s.photoTab?"실물 쪽 보기":"사진 확대","photoTab")}${button("표준 그림","ref")}</div>
 ${s.photoTab?`<div class="proof">${figure("proofs-0.jpg","해로와 토로의 강당 사진")}<button class="photo-dot" data-go="blue:0" style="--px:23.5%" aria-label="왼쪽 받침대의 파란 원"></button><button class="photo-dot" data-go="blue:1" style="--px:76.5%" aria-label="오른쪽 받침대의 파란 원"></button></div><p>${s.tag?"파란 원을 확인했다.":"사진에서 구분 표시를 눌러 기록하세요."}</p>`:s.room!=="studio"?"<p>실물은 방송실에서 조사할 수 있어요.</p>":`<div class="inspect-pair">${[0,1].map(i=>`<article>${figure(s.flips.includes(i)?"pedestals-"+(i+2)+".jpg":"devices-"+(i+2)+".jpg",i?"토로":"해로")}<p>${s.flips.includes(i)?"밑면 · R-02":i?"토로 앞면":"해로 앞면"}</p>${button("받침대 뒤집기","flip:"+i)}</article>`).join("")}</div>`}
 <p>${button("같은 물건인지 판정","commitReplica","primary")}</p>`,"wide");
}
function cctv(){
 const aligned=s.cams[0]===1&&s.cams[1]===1;
 const choose=(lane,index,caption)=>`<button type="button" class="frame-pick ${s.cams[lane]===index?"selected":""}" data-go="pickFrame:${lane}:${index}" aria-pressed="${s.cams[lane]===index}">
 ${figure("cctv-"+(lane*2+index)+".jpg",caption)}<span>${caption} · 21:${(lane?15:11)+index}</span>
 </button>`;
 show("복도 영상 · 같은 순간 찾기",`<p>강당 불이 <strong>켜진 사진을 각 줄에서 하나씩</strong> 누르세요.</p>
 <div class="cctv-lanes"><section><h3>A · 강당 쪽</h3><div class="cctv-options">${choose(0,0,"사진 1")}${choose(0,1,"사진 2")}</div></section>
 <section><h3>B · 방송실 쪽</h3><div class="cctv-options">${choose(1,0,"사진 1")}${choose(1,1,"사진 2")}</div></section></div>
 ${aligned?`<div class="cctv-match" role="status"><strong>같은 순간을 찾았어요!</strong><p>A의 21:12와 B의 21:16에 같은 불이 켜졌어요. 시계 차이는 자동으로 맞췄습니다.</p></div>
 <h3>상자는 어디로 갔을까요?</h3><p>파란 표찰은 R-02입니다. B의 카메라 위치는 방송실 바로 앞이고, 대차는 그 문으로 들어갔어요.</p>
 <div class="actions">${options([["studio","방송실"],["exit","학교 밖 현관"]],"boxTag",s.boxTag)}${button("수첩에 기록","commitCctv","primary")}</div>`:
 `<p class="small">불이 켜진 사진에는 복도 끝이 밝아지고 대차가 보입니다.</p>`}`,"wide");
}
function restore(){
 const found=s.clues.filter(id=>["header","left","right","receipt","notice","memo"].includes(id));
 show("인계표 복원",`<p>위에서부터 제목 → 품목 → 목적지. 전체 맥락과 맞지 않는 종이는 빼세요.</p>
 <div class="sequence">${s.pieces.map((id,i)=>button((i+1)+" · "+hh(id),"pieceRemove:"+i,"selected")).join("")||"빈 복원판"}</div>
 ${numbered(found,"piece")}<h3>설치 완료보다 먼저 있었던 일</h3>
 <p>날짜가 아닌 시각이 있는 두 근거를 선택하세요.</p><div class="chips">${found.map(id=>button(hh(id),"pair:"+id,s.pair.includes(id)?"selected":"")).join("")}</div>
 <p>${button("선생님에게 복원본 제시","commitRestore","primary")}</p>`);
}
function locker(){
 show("보관함 B",`<p>두 칸을 따로 여세요. 번호는 5학년의 결승 문제에 연결됩니다.</p><div class="inspect-pair">
 ${[["star","별 · 해로",0],["leaf","잎 · 토로",1]].map(([id,label,i])=>`<article><h3>${label}</h3>${s.locks[id]?`${figure("devices-"+i+".jpg",label)}${button(s.checks.includes(id)?"받침대 확인됨":"받침대 확인","check:"+id)}`:`<form data-lock="${id}"><label>끝 두 자리 <input name="pin" inputmode="numeric" pattern="[0-9]{2}" maxlength="2" required autocomplete="off"></label><button class="btn primary" type="submit">열기</button></form>`}</article>`).join("")}</div>
 ${button("두 점 회수 기록","commitLocker","primary")}`,"wide");
}
function openReportScene(){
 app.innerHTML=`<main class="world" style='--scene:${asset("gold.png")}'><div class="home-text"><div class="eyebrow">마지막 보고</div><h1>무엇이 어디로 갔을까?</h1><p>두 점은 찾았다. 기념식 전에 어떤 증거로 확인했는지 정리하자.</p>${button("근거 보고서","report","primary")} ${button("회수만 보고","partial")} ${button("단서 수첩","notes")}</div></main>`;
}
const slots=[["사진 속 물건의 정체",["photo","mark","list","receipt"]],["학교 밖으로 나간 물건",["route","receipt","sync","memo"]],["완료 방송에 빠졌던 사실",["notice","handoff","photo","crate"]]];
function report(){active="report";show("근거 보고서",slots.map(([label,ids],i)=>`<h3>${label}</h3><div class="chips">${ids.filter(has).map(id=>button(hh(id),"reportPick:"+i+":"+id,s.report[i]===id?"selected":"")).join("")}</div>`).join("")+`<p>${button("최종 제출","submitReport","primary")}</p>`);}
function endScreen(){const full=s.ended==="full";app.innerHTML=`<main class="world cover" style='--scene:${asset(full?"beats-2.jpg":"beats-3.jpg")}'><div class="home-text"><div class="eyebrow">${full?"완전 해결":"회수 엔딩"}</div><h1>${full?"두 친구가 돌아왔다":"아직 남은 기록"}</h1><p>플레이 시간 ${Math.max(1,Math.round(((s.finished||Date.now())-s.started)/60000))}분</p><div class="actions">${button("에필로그 다시 보기","replay")}${full?"":button("보고서 다시 작성","retry","primary")}${button("메인 화면","home")}</div></div></main>`;}
function advance(){
 panel.close();hints=0;guidance=null;s.c++;s.room=chapters[s.c]?.[2]||"vault";save();
 if(s.c<6){const f=films.turns[s.c-1];film([frame(rooms[s.room][1],f[1],f[2],f[3],{face:s.c===5?3:2,ambient:s.c===1?"cart":""})],scene);}else scene();
}
function end(which){s.ended=which;s.finished=Date.now();save();film(films[which],endScreen);}
function refreshTask(){if(active==="report")report();else renderTask();}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-go]");if(!b)return;
 const [act,x,y]=b.dataset.go.split(":");
 if(act==="new"){if(s&&!confirm("별도 개편판의 진행 기록을 새로 시작할까요?"))return;s=fresh();save();music();film(films.open,scene);return;}
 if(act==="resume"){music();scene();return;}
 if(act==="home"){home();return;}
 if(act==="sound"){s.sound=!s.sound;save();music();if(!s.sound){stopVoice();silents();}if(movie)drawFilm();else scene();return;}
 if(act==="full"){if(document.fullscreenElement)document.exitFullscreen()?.catch(()=>{});else document.documentElement.requestFullscreen?.()?.catch(()=>{});return;}
 if(act==="next"){stepFilm();return;}
 if(act==="present"){finishFilm();restore();return;}
 if(act==="skip"){finishFilm();return;}
 if(act==="voice"){if(x==="teacher")effects("cart");speak(x);return;}
 if(act==="close"){panel.close();return;}
 if(act==="room"){s.room=x;save();scene();return;}
 if(act==="clueTrip"){goForClue(x);return;}
 if(act==="puzzleBack"){backToPuzzle();return;}
 if(act==="markers"){s.markers=!s.markers;save();scene();return;}
 if(act==="notes"){active="notes";show("단서 수첩",s.clues.map(id=>`<details><summary>${hh(id)}</summary>${evidenceView(id)}</details>`).join("")||"<p>아직 기록한 단서가 없어요.</p>");return;}
 if(act==="hint"){hints++;show("생각 정리","<p>"+chapters[s.c][hints===1?1:5]+"</p>"+(hints===1?button("한 단계 더","hint"):button("조사 위치 찾기","hintSpots")));return;}
 if(act==="hintSpots"){panel.close();s.markers=true;save();scene();return;}
 if(act==="inspect"){if(x==="cameraPhoto"&&s.c<2){collect("photo");show(hh("photo"),evidenceView("photo"));}else inspect(x);return;}
 if(act==="task"){renderTask();return;}
 if(act==="tape"){s.dial=(s.dial+Number(x)+6)%6;save();stopVoice();recorder();return;}
 if(act==="listen"){s.listen=s.dial;save();if(s.dial===3){collect("audio");effects("cart");speak("teacher");}recorder();return;}
 if(act==="order"){if(s.order.length<2)s.order.push(x);save();recorder();return;}
 if(act==="clearOrder"){s.order=[];save();recorder();return;}
 if(act==="commitTape"){if(!all("schedule","audio")||!same(s.order,["해로","토로"]))return say("강당 진행표와 해당 녹음을 찾아 이동 순서를 다시 확인하세요.");advance();return;}
 if(act==="record"){s.record[x]=y;save();records();return;}
 if(act==="recordEvidence"){const r=s.record.refs||[];s.record.refs=r.includes(x)?r.filter(i=>i!==x):r.length<2?[...r,x]:[r[1],x];save();records();return;}
 if(act==="commitRecord"){if(!all("route","receipt","crate")||s.record.item!=="P-03"||s.record.kind!=="empty"||!same([...(s.record.refs||[])].sort(),["crate","receipt"]))return say("품목을 증명하는 반납 문서와 내용물을 확인한 자료를 한 장씩 연결하세요.");advance();return;}
 if(act==="photoTab"){s.photoTab=!s.photoTab;save();replicas();return;}
 if(act==="ref"){show("해로와 토로 표준 그림",figure("mascot-reference.png","별 해로와 잎 토로")+button("대조 화면으로","replicas"));return;}
 if(act==="replicas"){replicas();return;}
 if(act==="blue"){collect("photo");s.tag=true;save();replicas();return;}
 if(act==="flip"){const i=Number(x);s.flips=s.flips.includes(i)?s.flips.filter(n=>n!==i):[...s.flips,i];save();replicas();return;}
 if(act==="commitReplica"){
  if(!all("photo","receive")||!s.tag||s.flips.length!==2)return say("사진의 파란 표시, 수령 기록, 밑면 두 곳을 모두 대조해야 합니다.");
  collect("mark");talk("hyeryeong",advance);return;
 }
 if(act==="pickFrame"){const i=Number(x);s.cams[i]=Number(y);s.boxTag="";save();cctv();if(Number(y)===0)say("복도 끝이 더 밝게 보이는 사진을 골라 보세요.");return;}
 if(act==="boxTag"){s.boxTag=x;save();cctv();return;}
 if(act==="commitCctv"){if(!same(s.cams,[1,1])||s.boxTag!=="studio")return say("대차가 들어간 문을 확인해 보세요.");collect("sync");advance();return;}
 if(act==="piece"){if(!s.pieces.includes(x)&&s.pieces.length<3)s.pieces.push(x);save();restore();return;}
 if(act==="pieceRemove"){s.pieces.splice(Number(x),1);save();restore();return;}
 if(act==="pair"){s.pair=s.pair.includes(x)?s.pair.filter(v=>v!==x):[...s.pair.slice(-1),x];save();restore();return;}
 if(act==="commitRestore"){if(!same(s.pieces,["header","left","right"])||!same([...s.pair].sort(),["memo","notice"]))return say("찢긴 순서와, 예약 방송이 증명하지 못하는 실제 점검 상태를 확인하세요.");collect("handoff");advance();return;}
 if(act==="check"){if(!s.checks.includes(x))s.checks.push(x);save();locker();say(x==="star"?"G-01/H-56 · 해로 확인":"G-01/T-54 · 토로 확인");return;}
 if(act==="commitLocker"){if(s.checks.length!==2||!all("card","list","handoff"))return say("교실 결승 카드와 전시 목록, 두 실물의 받침대를 확인하세요.");collect("real");advance();return;}
 if(act==="report"){report();return;}
 if(act==="reportPick"){s.report[x]=y;save();report();return;}
 if(act==="submitReport"){if(!same([s.report[0],s.report[1],s.report[2]],["mark","receipt","handoff"]))return say("사진 대조 결과, 반납증, 복원한 인계표를 다시 확인하세요.");end("full");return;}
 if(act==="partial"){end("partial");return;}
 if(act==="retry"){s.ended="";save();scene();return;}
 if(act==="replay"){film(films[s.ended],endScreen);}
});
panel.addEventListener("submit",e=>{
 const id=e.target.dataset.lock;if(!id)return;e.preventDefault();
 const pin=new FormData(e.target).get("pin");
 if(!has("card")||pin!==(id==="star"?"56":"54"))return say("교실 결승표의 표식과 번호를 다시 확인하세요.");
 s.locks[id]=true;save();locker();
});
panel.addEventListener("close",()=>{if(panel.open)return;active=null;if(!movie){stopVoice();if(s&&s.c<6&&!s.ended&&document.querySelector(".investigate"))scene();}});
document.addEventListener("keydown",e=>{if(movie&&e.key==="ArrowRight"){stepFilm();}});
home();


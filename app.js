const $=s=>document.querySelector(s);
let rules=[],active="ALL";
const categories=[["GR","General Rules"],["SC","Complaints"],["GZ","Green Zones"],["LR","Leaders & Deputies"],["SO","State Organizations"],["SW","State Wave"],["FE","Family Events"],["OCG","Organized Crime Groups"],["BW","Business War"],["VAN","Battle for the VAN"],["RP","RP Terms"]];
const synonyms={
"kill":["killing","deathmatch","dm","murder","shooting","attack"],"green zone":["greenzone","gz","safe zone"],"punishment":["punishment","demorgan","warn","ban","mute","kick"],
"leave":["leaving","escape","fleeing"],"vehicle":["vehicles","car","driving","driveby","db"],"heal":["health","medical kit","medikit","restoration"],
"business war":["bizwar","business","war","attack","defense"],"van":["port","event"],"alliance":["diplomacy","ally","peace"],"rank":["leader","deputy","promotion"],
"complaint":["report","evidence","proof"],"family event":["family","event"],"chat":["mute","communication"],"afk":["away","idle"]
};
function norm(s){return String(s||"").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}
function expandData(data){
 const out=[];
 for(const item of data){
  const text=String(item.text||"");
  const re=/(?:GR|SC|GZ|LR|SO|SW|FE|OCG|BW|VAN)\s+\d+(?:\.\d+)*/g;
  const matches=[...text.matchAll(re)];
  if(matches.length){
   matches.forEach((m,i)=>{const end=i+1<matches.length?matches[i+1].index:text.length;const body=text.slice(m.index,end).trim();out.push({category:item.category,id:m[0],title:"",text:body.replace(/\n{3,}/g,"\n\n")})});
  }else if(item.category==="RP"){
   text.split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach((line,i)=>out.push({category:"RP",id:"RP "+(i+1),title:"",text:line}));
  }else out.push(item);
 }
 return out;
}
function drawNav(){const nav=$("#categories");nav.innerHTML="";[["ALL","All Rules"],...categories].forEach(([id,label])=>{const b=document.createElement("button");b.textContent=label;b.className=active===id?"active":"";b.onclick=()=>{active=id;drawNav();render()};nav.append(b)})}
function searchScore(r,q){
 const hay=norm([r.id,r.title,r.text,r.category,r.punishment].join(" "));
 const terms=q.split(" ").filter(x=>x.length>1);
 let score=terms.reduce((n,t)=>n+(hay.includes(t)?2:0),0);
 for(const [key,alts] of Object.entries(synonyms)){if(q.includes(key)||alts.some(x=>q.includes(norm(x)))){if(hay.includes(key)||alts.some(x=>hay.includes(norm(x))))score+=3}}
 return score;
}
function render(){
 const raw=$("#search").value.trim(),q=norm(raw);
 let found=rules.map(r=>({...r,_score:q?searchScore(r,q):0})).filter(r=>q?r._score>0:(active==="ALL"||r.category===active));
 if(q)found.sort((a,b)=>b._score-a._score);
 $("#section-title").textContent=q?"Relevant rule answers":active==="ALL"?"All rules":categories.find(x=>x[0]===active)?.[1]||"Rules";
 $("#result-count").textContent=found.length+" result"+(found.length===1?"":"s");
 $("#count").textContent=rules.length+" rule points loaded";
 const root=$("#results");root.innerHTML="";
 if(!found.length){const e=document.createElement("div");e.className="empty";e.textContent=rules.length?"No matching rule found. Try a rule number, keyword, or a different question.":"The app is ready, but the rule text has not yet been added.";root.append(e);return}
 found.forEach(r=>{const a=document.createElement("article");a.className="rule";const top=document.createElement("div");top.className="rule-top";const id=document.createElement("span");id.className="rule-id";id.textContent=r.id;const cat=document.createElement("span");cat.className="rule-cat";cat.textContent=categories.find(x=>x[0]===r.category)?.[1]||r.category;top.append(id,cat);a.append(top);if(r.title){const h=document.createElement("h3");h.textContent=r.title;a.append(h)}const p=document.createElement("p");p.textContent=r.text.replace(/\s*\|\s*/g,"\n\n").replace(/\n(?!\n)/g,"\n\n").trim();a.append(p);root.append(a)});
}
fetch("rules.json").then(r=>r.json()).then(d=>{rules=expandData(d.rules||[]);drawNav();render()}).catch(()=>{$("#count").textContent="Could not load rulebook";$("#results").textContent="Please refresh when connected to the internet."});
$("#search").addEventListener("input",render);
$("#clear").onclick=()=>{$("#search").value="";render();$("#search").focus()};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
const $=s=>document.querySelector(s);
let rules=[],active="ALL";
const categories=[["GR","General Rules"],["SC","Complaints"],["GZ","Green Zones"],["LR","Leaders & Deputies"],["SO","State Organizations"],["SW","State Wave"],["FE","Family Events"],["OCG","Organized Crime Groups"],["BW","Business War"],["VAN","Battle for the VAN"],["RP","RP Terms"]];
const synonyms={
 "kill":["killing","deathmatch","dm","murder","shooting","attack","harm"],
 "green zone":["greenzone","gz","safe zone","protected area"],
 "punishment":["demorgan","warn","ban","mute","kick","spawn"],
 "leave":["leaving","escape","fleeing","run away","return"],
 "vehicle":["vehicles","car","driving","driveby","db"],
 "heal":["health","medical kit","medikit","restoration","healing"],
 "business war":["bizwar","business","war","attack","defense","defence"],
 "van":["port","event","van event"],
 "alliance":["diplomacy","ally","peace","neutrality"],
 "rank":["leader","deputy","promotion","sell ranks"],
 "complaint":["report","evidence","proof","appeal"],
 "family event":["family","event"],
 "chat":["mute","communication","insult","caps","spam"],
 "afk":["away","idle","inactive"],
 "recording":["video","multimedia","evidence","record"],
 "armor":["armour","body armor","vest"],
 "sniper":["sniper rifle","rifle"],
 "robbery":["rob","theft"]
};
const stopWords=new Set(["can","could","may","is","are","am","the","a","an","i","we","you","my","me","in","on","at","to","for","of","and","or","what","which","where","when","how","do","does","did","be","with","it","this","that","rule","rules","tell","show","about","please"]);
function norm(s){return String(s||"").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}
function expandData(data){
 const out=[];
 for(const item of data){
  const text=String(item.text||"");
  const re=/(?:GR|SC|GZ|LR|SO|SW|FE|OCG|BW|VAN)\s+\d+(?:\.\d+)*/g;
  const matches=[...text.matchAll(re)];
  if(matches.length){
   matches.forEach((m,i)=>{
    const end=i+1<matches.length?matches[i+1].index:text.length;
    const body=text.slice(m.index,end).trim();
    out.push({category:item.category,id:m[0],title:"",text:body.replace(/\n{3,}/g,"\n\n")});
   });
  }else if(item.category==="RP"){
   text.split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach((line,i)=>out.push({category:"RP",id:"RP "+(i+1),title:"",text:line}));
  }else out.push(item);
 }
 return out;
}
function drawNav(){
 const nav=$("#categories");nav.innerHTML="";
 [["ALL","All Rules"],...categories].forEach(([id,label])=>{
  const b=document.createElement("button");b.textContent=label;b.className=active===id?"active":"";
  b.onclick=()=>{active=id;drawNav();render()};nav.append(b);
 });
}
function queryTerms(q){
 const terms=q.split(" ").filter(x=>x.length>1&&!stopWords.has(x));
 const expanded=new Set(terms);
 for(const [key,alts] of Object.entries(synonyms)){
  const keyNorm=norm(key);
  if(q.includes(keyNorm)||alts.some(x=>q.includes(norm(x)))){
   keyNorm.split(" ").forEach(x=>expanded.add(x));
   alts.forEach(x=>norm(x).split(" ").forEach(y=>expanded.add(y)));
  }
 }
 return [...expanded].filter(x=>x.length>1);
}
function searchScore(r,q,terms){
 const hay=norm([r.id,r.title,r.text,r.category].join(" "));
 let score=0;
 for(const t of terms) if(hay.includes(t)) score+=q.includes(t)?3:1;
 const phrase=q.trim();
 if(phrase.length>3&&hay.includes(phrase))score+=8;
 // Prefer rules that explicitly state a punishment when the question asks about one.
 if(/punish|fine|ban|warn|demorgan|mute|kick|how long/.test(q)&&/punishment|demorgan|warn|ban|mute|kick/.test(hay))score+=2;
 return score;
}
function render(){
 const raw=$("#search").value.trim(),q=norm(raw),terms=queryTerms(q);
 // A typed question always searches the complete rulebook, regardless of the selected category.
 let found=rules.map(r=>({...r,_score:q?searchScore(r,q,terms):0}))
  .filter(r=>q?r._score>0:(active==="ALL"||r.category===active));
 if(q)found.sort((a,b)=>b._score-a._score);
 $("#section-title").textContent=q?"Best matching rule answers":active==="ALL"?"All rules":categories.find(x=>x[0]===active)?.[1]||"Rules";
 $("#result-count").textContent=found.length+" result"+(found.length===1?"":"s");
 $("#count").textContent=rules.length+" rule points loaded";
 const root=$("#results");root.innerHTML="";
 if(!found.length){
  const e=document.createElement("div");e.className="empty";
  e.textContent=rules.length?"No matching rule found. Try different words, a rule number, or a shorter question.":"The app is ready, but the rule text has not yet been added.";
  root.append(e);return;
 }
 found.forEach((r,i)=>{
  const a=document.createElement("article");a.className="rule";
  if(q&&i===0)a.classList.add("best-answer");
  const top=document.createElement("div");top.className="rule-top";
  const id=document.createElement("span");id.className="rule-id";id.textContent=r.id;
  const cat=document.createElement("span");cat.className="rule-cat";cat.textContent=categories.find(x=>x[0]===r.category)?.[1]||r.category;
  if(q&&i===0){const tag=document.createElement("span");tag.className="answer-tag";tag.textContent="Best match";top.append(tag)}
  top.append(id,cat);a.append(top);
  if(r.title){const h=document.createElement("h3");h.textContent=r.title;a.append(h)}
  const p=document.createElement("p");
  p.textContent=r.text.replace(/\s*\|\s*/g,"\n\n").replace(/\n+/g,"\n\n").trim();
  a.append(p);root.append(a);
 });
}
fetch("rules.json").then(r=>{if(!r.ok)throw Error("load");return r.json()}).then(d=>{rules=expandData(d.rules||[]);drawNav();render()})
 .catch(()=>{$("#count").textContent="Could not load rulebook";$("#results").textContent="Please refresh when connected to the internet."});
$("#search").addEventListener("input",render);
$("#clear").onclick=()=>{$("#search").value="";render();$("#search").focus()};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));

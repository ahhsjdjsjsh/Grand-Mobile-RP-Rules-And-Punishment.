const $=s=>document.querySelector(s);
let rules=[],active="ALL";
const categories=[["GR","General Rules"],["SC","Complaints"],["GZ","Green Zones"],["LR","Leaders & Deputies"],["SO","State Organizations"],["SW","State Wave"],["FE","Family Events"],["OCG","Organized Crime Groups"],["BW","Business War"],["VAN","Battle for the VAN"],["RP","RP Terms"]];
const categoryInfo={
 GR:"General Rules",SC:"Complaints",GZ:"Green Zones",LR:"Leaders & Deputies",
 SO:"State Organizations",SW:"State Wave",FE:"Family Events",
 OCG:"Organized Crime Groups",BW:"Business War",VAN:"Battle for the VAN",RP:"Roleplay Terms"
};
const synonyms={
 "kill":["killing","deathmatch","dm","murder","shooting","attack","harm"],
 "green zone":["greenzone","gz","safe zone","protected area"],
 "punishment":["demorgan","warn","ban","mute","kick","spawn","fine","violation"],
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
const stopWords=new Set(["can","could","may","is","are","am","the","a","an","i","we","you","my","me","in","on","at","to","for","of","and","or","what","which","where","when","how","do","does","did","be","with","it","this","that","rule","rules","tell","show","about","please","its","their","punishment"]);
function norm(s){return String(s||"").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}
function expandData(data){
 const out=[];
 for(const item of data){
  const text=Array.isArray(item.text)?item.text.join("\n"):String(item.text||"");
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
  b.onclick=()=>{active=id;drawNav();$("#search").value="";render()};
  nav.append(b);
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
 const hay=norm([r.id,r.title,r.text,r.category,categoryInfo[r.category]].join(" "));
 let score=0;
 for(const t of terms) if(hay.includes(t)) score+=q.includes(t)?3:1;
 if(q.length>3&&hay.includes(q))score+=8;
 if(/punish|fine|ban|warn|demorgan|mute|kick|how long/.test(q)&&/punishment|demorgan|warn|ban|mute|kick|violation/.test(hay))score+=2;
 return score;
}
function addAnswer(title,body,tag){
 const panel=$("#answer-panel");panel.innerHTML="";
 const card=document.createElement("article");card.className="answer-card";
 const label=document.createElement("div");label.className="answer-label";label.textContent=tag||"RULES ASSISTANT";
 const h=document.createElement("h3");h.textContent=title;
 const p=document.createElement("p");p.textContent=body;
 card.append(label,h,p);panel.append(card);
}
function exactRuleQuery(raw,q){
 // Use the original search text so decimal rule numbers such as GZ 1.1 are not split by normalization.
 const pattern=/\b(GR|SC|GZ|LR|SO|SW|FE|OCG|BW|VAN|RP)\s*[-.]?\s*(\d+(?:\.\d+)*)\b/i;
 const match=String(raw||q).match(pattern);
 if(match){
  const id=match[1].toUpperCase()+" "+match[2];
  return rules.filter(r=>r.id.toUpperCase()===id.toUpperCase());
 }
 const number=String(raw||q).match(/\b(?:rule\s*)?(\d+\.\d+(?:\.\d+)?)\b/i);
 if(number && /what|explain|punish|rule|meaning|details|show|tell|about/.test(q)){
  return rules.filter(r=>r.id.split(/\s+/).pop()===number[1]);
 }
 return null;
}
function punishmentOf(r){
 const lines=r.text.split("\n").map(x=>x.trim()).filter(Boolean);
 const found=lines.filter(x=>/^(?:\|\s*)?(?:punishment|violation)\s*:/i.test(x)||/^\|\s*(?:WARN|BAN|KICK|MUTE|DEMORGAN|SPAWN)/i.test(x));
 if(found.length)return found.map(x=>x.replace(/^\|\s*/,"")).join("\n");
 const inline=r.text.match(/\|\s*((?:WARN|BAN|KICK|MUTE|DEMORGAN|SPAWN)[^\n]*)/i);
 return inline?inline[1].trim():"No specific punishment is mentioned in the provided rule text.";
}
function renderRuleList(list){
 const root=$("#results");root.innerHTML="";
 list.forEach((r,i)=>{
  const a=document.createElement("article");a.className="rule";
  if(i===0)a.classList.add("best-answer");
  const top=document.createElement("div");top.className="rule-top";
  const id=document.createElement("span");id.className="rule-id";id.textContent=r.id;
  const cat=document.createElement("span");cat.className="rule-cat";cat.textContent=categoryInfo[r.category]||r.category;
  top.append(id,cat);a.append(top);
  if(r.title){const h=document.createElement("h3");h.textContent=r.title;a.append(h)}
  const p=document.createElement("p");p.textContent=r.text.replace(/\s*\|\s*/g,"\n\n").replace(/\n+/g,"\n\n").trim();
  a.append(p);root.append(a);
 });
}
function render(){
 const raw=$("#search").value.trim(),q=norm(raw);
 const root=$("#results");root.innerHTML="";$("#answer-panel").innerHTML="";
 const count=$("#count");count.textContent=rules.length+" rule points loaded";
 if(!q){
  const shown=rules.filter(r=>active==="ALL"||r.category===active);
  $("#section-title").textContent=active==="ALL"?"All rules":categoryInfo[active]||"Rules";
  $("#result-count").textContent=shown.length+" rule points";
  renderRuleList(shown);return;
 }
 // Exact rule-number questions are answered before general keyword search.
 const exact=exactRuleQuery(raw,q);
 if(exact){
  $("#section-title").textContent="Exact rule answer";
  $("#result-count").textContent=exact.length+" matching rule"+(exact.length===1?"":"s");
  if(exact.length===1){
   const r=exact[0];
   addAnswer(r.id+" — "+(categoryInfo[r.category]||r.category),r.text+"\n\nPUNISHMENT\n"+punishmentOf(r),"EXACT RULE MATCH");
  }else if(exact.length>1){
   addAnswer("More than one rule matches "+(q.match(/\d+\.\d+(?:\.\d+)?/)||[""])[0],"That rule number exists in multiple categories. Select the correct category below to see its exact wording and punishment.","PLEASE SPECIFY THE CATEGORY");
  }else addAnswer("Rule not found","I could not find that exact rule number in the rules currently loaded.","NO EXACT MATCH");
  renderRuleList(exact);return;
 }
 // Asking what a category acronym means returns its full category name and rules.
 const categoryMatch=q.match(/\b(GR|SC|GZ|LR|SO|SW|FE|OCG|BW|VAN|RP)\b/i);
 const asksCategory=/what|meaning|stands for|explain|about|rules/.test(q);
 if(categoryMatch&&asksCategory){
  const code=categoryMatch[1].toUpperCase(),list=rules.filter(r=>r.category===code);
  addAnswer(code+" means "+(categoryInfo[code]||code),"This section contains "+list.length+" rule points. The exact rules are listed below. Ask about a specific number, for example: “What is "+code+" 1.2 and what is its punishment?”","CATEGORY EXPLANATION");
  $("#section-title").textContent=categoryInfo[code]||code;$("#result-count").textContent=list.length+" rule points";
  renderRuleList(list);return;
 }
 const terms=queryTerms(q);
 let found=rules.map(r=>({...r,_score:searchScore(r,q,terms)})).filter(r=>r._score>0);
 found.sort((a,b)=>b._score-a._score);
 $("#section-title").textContent="Answer from your rulebook";
 $("#result-count").textContent=found.length+" matching rules";
 if(found.length)addAnswer("I found "+found.length+" relevant rule"+(found.length===1?"":"s"),"The rules below are the closest matches in your saved rulebook. Check the rule IDs and exact wording before applying a punishment.","SEARCH ANSWER");
 else addAnswer("No matching rule found","Try a category (GZ, OCG, BW), an exact rule number (GZ 1.2), or different keywords. I will not invent a rule or punishment.","NO MATCH");
 renderRuleList(found);
}
fetch("rules.json").then(r=>{if(!r.ok)throw Error("load");return r.json()}).then(d=>{rules=expandData(d.rules||[]);drawNav();render()})
 .catch(()=>{$("#count").textContent="Could not load rulebook";$("#results").textContent="Please refresh when connected to the internet."});
$("#search").addEventListener("input",render);
$("#clear").onclick=()=>{$("#search").value="";render();$("#search").focus()};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));


// Online AI assistant. The API key stays on the server; only the Worker URL is stored on-device.
(function initRulebookAI(){
 const endpointInput=document.getElementById("ai-endpoint"),saveButton=document.getElementById("ai-save");
 const form=document.getElementById("ai-form"),questionInput=document.getElementById("ai-question");
 const messages=document.getElementById("ai-messages"),note=document.getElementById("ai-note"),sendButton=document.getElementById("ai-send");
 if(!endpointInput||!form)return;
 const STORAGE_KEY="grandMobileRulebookAiEndpoint";
 endpointInput.value=localStorage.getItem(STORAGE_KEY)||"";
 saveButton.addEventListener("click",()=>{
  const value=endpointInput.value.trim().replace(/\/+$/,"");
  if(value&&!/^https:\/\//i.test(value)){note.textContent="Please enter a secure https:// Worker URL.";return}
  if(value)localStorage.setItem(STORAGE_KEY,value);else localStorage.removeItem(STORAGE_KEY);
  note.textContent=value?"AI server URL saved on this device. You can start chatting.":"AI server URL cleared.";
 });
 function addMessage(role,text){
  const item=document.createElement("div");item.className="ai-message "+role;
  const name=document.createElement("b");name.textContent=role==="user"?"YOU":"RULEBOOK AI";
  const p=document.createElement("p");p.textContent=text;item.append(name,p);messages.append(item);messages.scrollTop=messages.scrollHeight;
 }
 function relevantRules(question){
  const q=norm(question),terms=queryTerms(q),exact=exactRuleQuery(question,q);
  if(exact&&exact.length)return exact.slice(0,8).map(r=>({id:r.id,category:r.category,text:r.text.slice(0,1800)}));
  return rules.map(r=>({...r,_score:searchScore(r,q,terms)})).filter(r=>r._score>0)
   .sort((a,b)=>b._score-a._score).slice(0,10).map(r=>({id:r.id,category:r.category,text:r.text.slice(0,1400)}));
 }
 const history=[];
 form.addEventListener("submit",async event=>{
  event.preventDefault();const question=questionInput.value.trim();if(!question)return;
  const endpoint=localStorage.getItem(STORAGE_KEY)||"";
  if(!endpoint){note.textContent="First open “Connect AI server” and save your Worker URL.";return}
  addMessage("user",question);history.push({role:"user",content:question});questionInput.value="";
  sendButton.disabled=true;sendButton.textContent="Thinking…";note.textContent="AI is checking your rulebook…";
  try{
   const response=await fetch(endpoint+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-8),rules:relevantRules(question)})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"AI server error ("+response.status+").");
   const answer=String(data.answer||"").trim();if(!answer)throw new Error("The AI returned an empty answer.");
   addMessage("assistant",answer);history.push({role:"assistant",content:answer});if(history.length>12)history.splice(0,history.length-12);
   note.textContent="Answer based on the rule excerpts supplied. Check the cited rule before applying punishment.";
  }catch(error){note.textContent=error.message||"Could not connect. Check your internet and AI server URL.";addMessage("assistant","I couldn't reach the AI server. Please check the connection URL and try again.");}
  finally{sendButton.disabled=false;sendButton.textContent="Ask AI";}
 });
})();

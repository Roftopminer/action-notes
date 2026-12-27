const $=id=>document.getElementById(id)
const example='We agreed to use the backup bus for Route 12.\nSusan will arrange a substitute driver for Route 12 by 7 AM.\nJohn will contact maintenance about Bus 24 by 9 AM.\nThe supervisor will review driver paperwork by noon.\nPlease prepare the daily dispatch report.\nWho will confirm the afternoon schedule?'
const training={
Tasks:'alex will call the supplier by friday|please arrange a replacement|send the report tomorrow|follow up with the customer|check the schedule today|prepare the draft|contact maintenance|review the paperwork|needs to book a room|assign a driver|schedule an inspection|update the list|email the team|finish the budget|must submit a proposal|action required|to do|confirm the booking',
Decisions:'we agreed to use the backup|decided on the plan|we approved the proposal|the team chose option b|decision made|we selected a vendor|we voted to delay the launch|we settled on friday',
Questions:'who is responsible|when can we start|what is missing|can we meet|where is it|how do we proceed|is this confirmed|open question',
Updates:'the meeting started today|the project is on track|we discussed the report|the driver is away|attendance was low|the bus is ready|the team finished yesterday|the work is done|the customer called|reviewed the budget|we met on friday|status update'}
const words=s=>s.toLowerCase().match(/[a-z]+/g)||[], vocab=new Set()
const models=Object.entries(training).map(([key,data])=>{let tokens=words(data),counts=new Map;for(let w of tokens){vocab.add(w);counts.set(w,(counts.get(w)||0)+1)}return {key,counts,n:tokens.length}})
function classify(s){
 if(s.endsWith('?'))return 'Questions'
 if(/\b(agreed|decided|approved|chose|selected|decision)\b/i.test(s))return 'Decisions'
 if(/\b(will|must|needs? to|please|action item)\b/i.test(s))return 'Tasks'
 let tokens=words(s).filter(w=>vocab.has(w))
 if(!tokens.length)return 'Updates'
 return models.map(m=>[m.key,tokens.reduce((a,w)=>a+Math.log(((m.counts.get(w)||0)+1)/(m.n+vocab.size)),0)]).sort((a,b)=>b[1]-a[1])[0][0]
}
function task(s=''){
 let m=s.match(/^((?:[A-Z][\w'-]*|the)(?: [\w'-]+){0,2})\s+(?:will|must|needs? to)\s+(.+)/i)
 let owner=m?m[1]:'',body=m?m[2]:s.replace(/^please\s+/i,'')
 if(/^(we|i|they|someone|it|you)$/i.test(owner))owner=''
 let due=body.match(/\b(?:by|due|before|on)\s+(.+?)\.?$/i)
 let date=due?.[1]||''
 if(!/(\d|noon|midnight|today|tomorrow|day|week|month)/i.test(date))date=''
 return {body,owner,date,priority:/urgent|safety|substitute|maintenance|asap/i.test(s)?'High':'Medium',status:'Pending'}
}
function analyze(s){
 let g={Tasks:[],Decisions:[],Questions:[],Updates:[]}
 for(let line of s.split(/\n+|(?<=[.!?])\s+/)){let x=line.trim().replace(/^[-]\s*/,'');if(x)g[classify(x)].push(x)}
 const tasks=g.Tasks.map(task)
 return {notes:s,tasks,brief:['SUMMARY',...g.Decisions.concat(g.Updates,g.Tasks).slice(0,2),...['Decisions','Questions','Updates'].map(k=>'\n'+k.toUpperCase()+'\n'+(g[k].join('\n')||'None identified'))].join('\n')}
}
function late(t){let d=new Date(t.date+'T23:59:59');return t.status!=='Completed'&&Number.isFinite(+d)&&d<new Date}
if(typeof document!=='undefined'){
let data={notes:'',tasks:[],brief:''}
try{data=JSON.parse(localStorage.getItem('an1'))||data}catch{}
$('notes').value=data.notes
function save(){try{localStorage.setItem('an1',JSON.stringify(data));$('saved').textContent='Saved in this browser'}catch{$('saved').textContent='Storage unavailable � Keep this tab open'}}
function stats(){$('stats').replaceChildren();for(let k of ['Pending','In progress','Completed','Overdue']){let el=document.createElement('div');el.className='stat';el.textContent=k;let b=document.createElement('b');b.textContent=data.tasks.filter(t=>k==='Overdue'?late(t):t.status===k).length;el.append(b);$('stats').append(el)}}
function render(){
 stats();$('brief').textContent=data.brief||'Your summary, decisions and open questions will appear here after analysis.'
 let list=$('list');list.replaceChildren()
 data.tasks.forEach((t,i)=>{
 let f=$('filter').value;if(f!=='All tasks'&&!(f==='Overdue'?late(t):t.status===f))return
 let row=document.createElement('div');row.className='task'+(late(t)?' late':'')
 for(let [k,name,choices] of [['body','Task'],['owner','Owner'],['date','Due � YYYY-MM-DD'],['priority','Priority',['High','Medium','Low']],['status','Status',['Pending','In progress','Completed']]]){
 let label=document.createElement('label');label.textContent=name
 let el=document.createElement(choices?'select':k==='body'?'textarea':'input')
 if(choices)for(let c of choices)el.add(new Option(c,c))
 el.value=t[k];el.placeholder=k==='owner'?'Unassigned':k==='date'?'Pending':'Describe task'
 el.oninput=()=>{t[k]=el.value;save();stats();row.classList.toggle('late',late(t))}
 if(k==='status')el.onchange=render
 label.append(el);row.append(label)}
 let del=document.createElement('button');del.textContent='x';del.setAttribute('aria-label','Remove task '+(i+1));del.onclick=()=>{if(confirm('Remove this task?')){data.tasks.splice(i,1);save();render()}};row.append(del);list.append(row)})
 if(!list.children.length)list.textContent=data.tasks.length?'No matching tasks.':'No tasks yet. Analyze your notes or add a task.'
}
$('filter').onchange=render
$('sample').onclick=()=>{if(!$('notes').value||confirm('Replace the input with fictional bus yard notes?')){$('notes').value=example;$('notice').textContent='Sample ready. Select Analyze notes.'}}
$('run').onclick=()=>{let s=$('notes').value.trim();if(!s)return $('notice').textContent='Add notes first.';if(data.tasks.length&&!confirm('Replace the current brief and all tasks, including edits?'))return;data=analyze(s);$('filter').selectedIndex=0;save();render();$('notice').textContent=data.tasks.length+' tasks found. Review below.'}
$('add').onclick=()=>{data.tasks.push(task());$('filter').selectedIndex=0;save();render();$('list').lastChild.querySelector('textarea').focus()}
$('clear').onclick=()=>{if(confirm('Clear all notes and tasks from this browser?')){data={notes:'',tasks:[],brief:''};$('notes').value=$('notice').textContent='';save();render()}}
$('copy').onclick=async()=>{let s=data.brief+'\n\nTASKS\n'+data.tasks.map(t=>[t.body,t.owner||'Unassigned',t.date||'Pending',t.priority,t.status].join(' | ')).join('\n');try{await navigator.clipboard.writeText(s);$('notice').textContent='Brief and tasks copied.'}catch{prompt('Select and copy',s)}}
render()
}


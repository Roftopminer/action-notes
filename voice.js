(()=>{
const by=id=>document.getElementById(id)
const button=by('mic'),label=by('micLabel'),status=by('speech'),notes=by('notes')
const Engine=window.SpeechRecognition||window.webkitSpeechRecognition
if(!Engine||!window.isSecureContext){
 button.hidden=true
 status.textContent='Voice input unavailable here. Try your keyboard microphone, type or paste notes.'
 return
}
button.hidden=false
let active=null
function state(text,locked=false){
 label.textContent=text
 button.disabled=locked
 button.setAttribute('aria-pressed',String(!!active))
 for(const id of ['sample','run','clear'])by(id).disabled=!!active
}
function stop(){
 if(!active)return
 const s=active
 state('Stopping…',true)
 status.textContent='Finishing dictation…'
 try{s.stop()}catch{s.abort()}
}
button.onclick=()=>{
 if(active)return stop()
 let s=null,added=0,interim='',seen=new Set()
 const finish=msg=>{
 if(active!==s)return
 active=null
 state('Start dictation')
 status.textContent=msg
 }
 try{
 s=new Engine()
 active=s
 s.lang='en-US'
 s.continuous=true
 s.interimResults=true
 state('Stop dictation')
 status.textContent='Allow microphone access to begin.'
 s.onstart=()=>{if(active===s)status.textContent='Listening… Pause between tasks.'}
 s.onresult=e=>{
 if(active!==s)return
 interim=''
 for(let i=0;i<e.results.length;i++){
 const item=e.results[i],line=item[0].transcript.trim()
 if(!line||seen.has(i))continue
 if(!item.isFinal){interim+=line+' ';continue}
 seen.add(i)
 notes.value+=(notes.value&&!notes.value.endsWith('\n')?'\n':'')+line
 notes.scrollTop=notes.scrollHeight
 added++
 }
 status.textContent=interim||'Listening… Pause between tasks.'
 }
 s.onerror=e=>finish(({'not-allowed':'Microphone access blocked. Allow it in site settings or type instead.','service-not-allowed':'Speech recognition is blocked here. Try keyboard dictation.','audio-capture':'No microphone available. Check your input device.','network':'Speech service unavailable. Check your connection or type instead.','no-speech':'No speech detected. Start again and speak clearly.'})[e.error]||'Dictation interrupted. Check the notes and try again.')
 s.onend=()=>finish(interim?'Last words unconfirmed: '+interim+' Check your notes.':added?'Review names and deadlines, then select Analyze notes.':'No words captured. Try again or type your notes.')
 s.start()
 }catch{finish('Could not start voice input. Try your keyboard microphone or type instead.')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop()})
window.addEventListener('pagehide',()=>{if(active)active.abort()})
})()
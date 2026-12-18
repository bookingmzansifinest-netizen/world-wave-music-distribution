(() => {
 const $=id=>document.getElementById(id);
 const cfg=window.WW_CONFIG||{};
 const supabase=window.supabase?.createClient(cfg.supabaseUrl,cfg.supabaseKey);
 const prompt=$("prompt"),toast=$("toast");
 let user=null,authMode="signup",entitlement=null;
 const say=message=>{toast.textContent=message;toast.classList.add("show");clearTimeout(say.timer);say.timer=setTimeout(()=>toast.classList.remove("show"),5000)};
 $("year").textContent=new Date().getFullYear();
 const pairs=[["genre","sumGenre"],["language","sumLanguage"],["voice","sumVocals"],["mood","sumMood"],["length","sumLength"]];
 pairs.forEach(([input,out])=>$(input).addEventListener("change",()=>$(out).textContent=$(input).value));
 prompt.addEventListener("input",()=> $("charCount").textContent=prompt.value.length+" / 1800");
 $("samplePrompt").addEventListener("click",()=>{prompt.value="A festive Sepedi and English Lekompo song about coming from Zebediela, celebrating life and success with friends. Catchy melodic hook, energetic log drums, warm bass, bright synths, confident relaxed male vocals, a memorable chorus and a big dance outro."; $("genre").value="Lekompo";$("language").value="Mixed South African languages";$("voice").value="Male vocals";$("mood").value="Festive and energetic";$("tempo").value="Dance (113–125 BPM)";prompt.dispatchEvent(new Event("input"));pairs.forEach(([a,b])=>$(b).textContent=$(a).value);say("Example song idea loaded. Make it your own.");});
 $("instrumental").addEventListener("change",e=>{if(e.target.checked)$("writeLyrics").checked=false;});
 $("writeLyrics").addEventListener("change",e=>{if(e.target.checked)$("instrumental").checked=false;});
 function openAuth(mode){authMode=mode;$("authOverlay").classList.remove("hidden");$("authTitle").textContent=mode==="signup"?"Create your artist account":"Welcome back";$("authSubmit").textContent=mode==="signup"?"Create free account":"Log in";$("artistName").classList.toggle("hidden",mode!=="signup");$("artistName").required=mode==="signup";$("authPassword").autocomplete=mode==="signup"?"new-password":"current-password";$("authHelp").textContent=mode==="signup"?"Register free. Your seven-day trial begins on the official platform launch date.":"Log in to check your free credits and saved songs.";}
 function closeAuth(){$("authOverlay").classList.add("hidden");}
 $("accountBtn").addEventListener("click",()=>user? $("artistAccount").scrollIntoView({behavior:"smooth"}):openAuth("signup"));
 $("authClose").addEventListener("click",closeAuth);
 $("switchAuth").addEventListener("click",()=>openAuth(authMode==="signup"?"login":"signup"));
 $("authForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!supabase)return say("Account service is not configured yet.");
  const email=$("authEmail").value.trim(),password=$("authPassword").value;
  $("authSubmit").disabled=true;
  try{
   if(authMode==="signup"){
    const stage=$("artistName").value.trim();if(!stage)throw new Error("Enter your artist or stage name.");
    const {data,error}=await supabase.auth.signUp({email,password,options:{data:{stage_name:stage,app_name:"Mzanzi Music AI"}}});if(error)throw error;
    closeAuth();
    if(data.session){user=data.user;await showAccount();}
    else say("Registration created. Check your email to confirm your account, then log in.");
   }else{
    const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;user=data.user;closeAuth();await showAccount();say("Welcome back to your studio.");
   }
  }catch(err){say(err.message||"Could not complete registration.");}
  finally{$("authSubmit").disabled=false;}
 });
 $("signOutBtn").addEventListener("click",async()=>{if(!supabase)return;const {error}=await supabase.auth.signOut();if(error)return say(error.message);user=null;$("artistAccount").classList.add("hidden");$("accountBtn").textContent="Artist login / Register";say("You have signed out.");});
 async function showAccount(){
  $("artistAccount").classList.remove("hidden");$("artistWelcome").textContent="Welcome, "+(user.user_metadata?.stage_name||"Artist");$("artistEmail").textContent=user.email||"";$("accountBtn").textContent="My studio";$("artistAccount").scrollIntoView({behavior:"smooth"});
  const {data,error}=await supabase.rpc("mzanzi_get_entitlement");if(error){$("trialMessage").textContent="Your account is ready, but the credit service needs attention: "+error.message;return;}
  entitlement=data;
  $("planStatus").textContent=({starter:"10 free starter track credits",prelaunch:"Registered · launch pending",trial:"7-day launch trial", "monthly-free":"Free monthly plan"})[data.phase]||data.phase;
  $("creditsLeft").textContent=data.credits_remaining+" / "+data.credits_limit;
  $("downloadStatus").textContent=data.can_download
   ? (data.subscribed ? "Downloads enabled · paid plan" : data.downloads_remaining+" of 10 free downloads remaining")
   : "Your 10 free downloads are used · subscription required for more";
  if(data.phase==="starter") $("trialMessage").textContent="You have 10 free song generations and 10 separate free song downloads. Neither allowance requires payment.";
  else if(data.phase==="prelaunch") $("trialMessage").textContent="Your 10 free generation credits have been used. Your 10 free downloads remain separate. The official launch date has not been set.";
  else if(data.phase==="trial") $("trialMessage").textContent="Your launch trial is active. You have "+data.credits_remaining+" free song generations remaining. Your separate 10-download allowance is shown above.";
  else $("trialMessage").textContent="Your launch trial has ended. Your free generation allowance follows the current monthly rules, and your separate 10 free song downloads remain available. An active subscription is required only after those 10 downloads are used.";
  const {data:songs,error:songError}=await supabase.from("mzanzi_song_jobs").select("id,prompt,genre,language,status,created_at,audio_path").order("created_at",{ascending:false}).limit(30);
  if(songError){$("mySongs").textContent="Your songs will appear here once generation is activated.";return;}
  if(!songs?.length){$("mySongs").textContent="No songs yet. Your generated tracks will appear here once the music engine is connected.";return;}
  $("mySongs").innerHTML=songs.map(s=>'<div class="song-row"><b>'+escapeHtml(s.prompt.slice(0,90))+'</b><span>'+escapeHtml(s.genre)+' · '+escapeHtml(s.status)+'</span></div>').join("");
 }
 function escapeHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 $("upgradeBtn").addEventListener("click",()=>say("Paid subscriptions will be activated after we connect a payment provider. No payment is being collected yet."));
 $("composer").addEventListener("submit",async e=>{
  e.preventDefault();const idea=prompt.value.trim();if(!idea)return say("Please describe your song.");
  if(!user||!supabase){openAuth("signup");return say("Register or log in first to generate music.");}
  const button=$("generateBtn");button.disabled=true;button.textContent="Generating instrumental…";
  say("Your instrumental request has been sent to the AI music engine.");
  try{
   const {data:started,error:startError}=await supabase.functions.invoke("mzanzi-generate-instrumental",{body:{
    action:"generate",genre:$("genre").value,mood:$("mood").value,tempo:$("tempo")?.value||"Match the vocal",
    language:$("language").value,direction:idea,instruments:"Create a complete instrumental backing track in the selected genre. No vocals, singing, speech or vocal samples."
   }});
   if(startError)throw startError;
   const jobId=started?.job_id;if(!jobId)throw new Error(started?.error||"The music engine did not return a job ID.");
   let complete=false;
   for(let attempt=0;attempt<36;attempt++){
    await new Promise(resolve=>setTimeout(resolve,10000));
    const {data:status,error:statusError}=await supabase.functions.invoke("mzanzi-generate-instrumental",{body:{action:"status",job_id:jobId}});
    if(statusError)throw statusError;
    if(status?.status==="completed"&&status.audio_url){
     const response=await fetch(status.audio_url);if(!response.ok)throw new Error("Your instrumental was saved, but its preview could not be loaded.");
     const blob=await response.blob();addAudio("AI instrumental · "+$("genre").value,blob,{generated:true,jobId});
     complete=true;say("Your AI instrumental is ready in the multitrack studio.");await showAccount();break;
    }
    if(status?.status==="failed"||status?.error)throw new Error(status.error||"The AI generation failed.");
   }
   if(!complete)throw new Error("Your request is still processing. It has been saved; please check your song list shortly.");
  }catch(err){say(err.message||"AI generation failed. No credit should be deducted unless the finished instrumental was saved.");}
  finally{button.disabled=false;button.innerHTML="Generate instrumental <span>✦</span>";}
 });
 if(supabase){supabase.auth.getSession().then(({data})=>{if(data.session){user=data.session.user;showAccount();}});supabase.auth.onAuthStateChange((_event,session)=>{if(session){user=session.user;}else if(user){user=null;$("artistAccount").classList.add("hidden");$("accountBtn").textContent="Artist login / Register";}});}

 // Browser-based multitrack recording beta: each take is stored locally in memory.
 const studioTracks=[];
 let recorder=null,recordChunks=[],recordingStream=null;
 const status=$("studioStatus"),trackList=$("studioTracks");
 function renderTracks(){
  if(!studioTracks.length){trackList.innerHTML='<div class="empty-library">Your recorded vocals, backing tracks and imported beats will appear here.</div>';return;}
  trackList.innerHTML=studioTracks.map((t,i)=>'<div class="daw-track"><div class="daw-track-head"><b>'+escapeHtml(t.name)+'</b><span>TRACK '+(i+1)+'</span></div><audio controls preload="metadata" src="'+t.url+'"></audio><div class="daw-track-actions"><button type="button" data-play="'+i+'">Play</button><button type="button" data-download="'+i+'">Download</button><button type="button" data-remove="'+i+'">Remove</button></div></div>').join("");
 }
 function addAudio(name,blob,meta={}){const url=URL.createObjectURL(blob);studioTracks.push({name,blob,url,...meta});renderTracks();if(typeof scheduleProjectSave==="function")scheduleProjectSave();}
 $("recordTrack").addEventListener("click",async()=>{
  if(recorder?.state==="recording"){recorder.stop();$("recordTrack").textContent="● Record track";$("recordTrack").classList.remove("recording");return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return status.textContent="This browser does not support microphone recording. Try a current Chrome browser over HTTPS.";
  try{
   recordingStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   recorder=new MediaRecorder(recordingStream);recordChunks=[];
   recorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data);};
   recorder.onstop=()=>{const blob=new Blob(recordChunks,{type:recorder.mimeType||"audio/webm"});if(blob.size)addAudio($("trackName").value.trim()||"Vocal take",blob);recordingStream?.getTracks().forEach(t=>t.stop());recordingStream=null;status.textContent="Recording saved in this browser session. Add another track for backing vocals or harmonies.";};
   recorder.start();$("recordTrack").textContent="■ Stop recording";$("recordTrack").classList.add("recording");status.textContent="Recording… sing your part. Press Stop recording when finished.";
  }catch(err){status.textContent=err.name==="NotAllowedError"?"Microphone permission was denied. Allow microphone access in your browser settings.":"Could not start microphone: "+err.message;}
 });
 $("importTrack").addEventListener("change",e=>{Array.from(e.target.files||[]).forEach(file=>addAudio(file.name.replace(/\.[^.]+$/,""),file));status.textContent="Imported "+(e.target.files?.length||0)+" audio file(s).";e.target.value="";});
 trackList.addEventListener("click",async e=>{
  const p=e.target.closest("[data-play]"),d=e.target.closest("[data-download]"),r=e.target.closest("[data-remove]");
  if(p){const audio=trackList.children[Number(p.dataset.play)]?.querySelector("audio");audio?.play();return;}
  if(d){const t=studioTracks[Number(d.dataset.download)];if(t){if(t.generated){if(!user||!supabase)return say("Log in to download this generated song.");const {error}=await supabase.rpc("mzanzi_consume_download");if(error)return say(error.message||"Your download allowance could not be checked.");}const a=document.createElement("a");a.href=t.url;const ext=t.blob.type==="audio/mpeg"?"mp3":t.blob.type==="audio/mp4"||t.blob.type==="audio/x-m4a"?"m4a":t.blob.type==="audio/wav"?"wav":t.blob.type==="audio/ogg"?"ogg":"webm";a.download=t.name.replace(/[^a-z0-9-_]+/gi,"-")+"."+ext;a.click();if(t.generated)showAccount();}return;}
  if(r){const i=Number(r.dataset.remove);URL.revokeObjectURL(studioTracks[i].url);studioTracks.splice(i,1);renderTracks();scheduleProjectSave();}
 });
 $("playAll").addEventListener("click",()=>{const audios=Array.from(trackList.querySelectorAll("audio"));audios.forEach(a=>{a.currentTime=0;a.play().catch(()=>{});});});
 $("stopAll").addEventListener("click",()=>trackList.querySelectorAll("audio").forEach(a=>{a.pause();a.currentTime=0;}));
 $("aiBeatBtn").addEventListener("click",()=>{$("voiceFirstBuilder").scrollIntoView({behavior:"smooth"});say("Use the voice-first generator to create your instrumental.");});


 // Voice-first beat builder. Original vocal is held separately from instrumental tracks.
 let leadVocalBlob=null, leadVocalUrl=null, leadVocalRecorder=null, leadVocalStream=null, leadVocalChunks=[];
 const voiceStatus=$("voiceFirstStatus"), voicePreview=$("voicePreview"), voiceAudio=$("voicePreviewAudio");
 function setLeadVocal(name,blob){
  if(leadVocalUrl)URL.revokeObjectURL(leadVocalUrl);
  leadVocalBlob=blob;leadVocalUrl=URL.createObjectURL(blob);voiceAudio.src=leadVocalUrl;
  $("voiceFileName").textContent=name+" · "+(blob.type||"audio file");
  voicePreview.classList.remove("hidden");$("generateVoiceBeat").disabled=false;
  voiceStatus.textContent="Lead vocal loaded. Listen to it, choose your instrumental style, then prepare your beat request.";
 }
 $("uploadLeadVocal").addEventListener("change",e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(!file.type.startsWith("audio/")){voiceStatus.textContent="Please choose an audio file.";return;}
  setLeadVocal(file.name.replace(/\.[^.]+$/,""),file);e.target.value="";
 });
 async function convertRecordingToMp3(blob){
  if(!window.lamejs?.Mp3Encoder)throw new Error("The audio converter did not load. Please upload an MP3 or M4A file instead.");
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx)throw new Error("Audio conversion is not supported by this browser.");
  const ctx=new AudioCtx();
  try{
   const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());
   let audio=decoded;
   if(![32000,44100,48000].includes(decoded.sampleRate)){
    const targetRate=44100,channels=Math.min(2,decoded.numberOfChannels);
    const offline=new OfflineAudioContext(channels,Math.ceil(decoded.duration*targetRate),targetRate);
    const source=offline.createBufferSource();source.buffer=decoded;source.connect(offline.destination);source.start();
    audio=await offline.startRendering();
   }
   const channels=Math.min(2,audio.numberOfChannels),rate=audio.sampleRate;
   const encoder=new window.lamejs.Mp3Encoder(channels,rate,128),block=1152,chunks=[];
   const left=audio.getChannelData(0),right=channels>1?audio.getChannelData(1):null;
   const toInt16=(data,start,end)=>{const out=new Int16Array(end-start);for(let i=start;i<end;i++){const s=Math.max(-1,Math.min(1,data[i]));out[i-start]=s<0?s*32768:s*32767;}return out;};
   for(let i=0;i<left.length;i+=block){
    const end=Math.min(i+block,left.length),l=toInt16(left,i,end);
    const encoded=channels>1?encoder.encodeBuffer(l,toInt16(right,i,end)):encoder.encodeBuffer(l);
    if(encoded?.length)chunks.push(new Uint8Array(encoded));
   }
   const tail=encoder.flush();if(tail?.length)chunks.push(new Uint8Array(tail));
   if(!chunks.length)throw new Error("The recording could not be converted to MP3.");
   return new Blob(chunks,{type:"audio/mpeg"});
  }finally{await ctx.close().catch(()=>{});}
 }
 $("recordLeadVocal").addEventListener("click",async()=>{
  if(leadVocalRecorder?.state==="recording"){leadVocalRecorder.stop();$("recordLeadVocal").textContent="● Record lead vocal";$("recordLeadVocal").classList.remove("recording");return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){voiceStatus.textContent="Microphone recording is not supported in this browser. Please upload a vocal recording instead.";return;}
  try{
   leadVocalStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
   leadVocalRecorder=new MediaRecorder(leadVocalStream);leadVocalChunks=[];
   leadVocalRecorder.ondataavailable=ev=>{if(ev.data.size)leadVocalChunks.push(ev.data);};
   leadVocalRecorder.onstop=async()=>{
    const recorded=new Blob(leadVocalChunks,{type:leadVocalRecorder.mimeType||"audio/webm"});
    leadVocalStream?.getTracks().forEach(t=>t.stop());leadVocalStream=null;
    if(recorded.size){
     const name=$("voiceTrackName").value.trim()||"Lead vocal";
     voiceStatus.textContent="Converting your recording to MP3…";
     try{const mp3=await convertRecordingToMp3(recorded);setLeadVocal(name,mp3);addAudio(name,mp3);voiceStatus.textContent="Your lead vocal is ready as MP3 and has been added to the multitrack session. Choose your backing style.";}
     catch(err){voiceStatus.textContent="Recording saved in this session, but MP3 conversion failed: "+err.message+" Please upload an MP3/M4A vocal to generate a beat.";setLeadVocal(name,recorded);addAudio(name,recorded);}
    }
   };
   leadVocalRecorder.start();$("recordLeadVocal").textContent="■ Stop recording";$("recordLeadVocal").classList.add("recording");voiceStatus.textContent="Recording your lead vocal… sing your part, then press Stop recording.";
  }catch(err){voiceStatus.textContent=err.name==="NotAllowedError"?"Microphone permission was denied. Allow microphone access or upload a vocal file.":"Could not start recording: "+err.message;}
 });
 $("removeLeadVocal").addEventListener("click",()=>{
  if(leadVocalRecorder?.state==="recording")leadVocalRecorder.stop();
  if(leadVocalUrl)URL.revokeObjectURL(leadVocalUrl);
  leadVocalBlob=null;leadVocalUrl=null;voiceAudio.removeAttribute("src");voicePreview.classList.add("hidden");$("generateVoiceBeat").disabled=true;
  voiceStatus.textContent="Lead vocal removed. Record or upload a vocal to continue.";
 });
 $("generateVoiceBeat").addEventListener("click",async()=>{
  if(!leadVocalBlob){voiceStatus.textContent="Record or upload your lead vocal first.";return;}
  if(!user||!supabase){openAuth("signup");voiceStatus.textContent="Log in to use your free generation credits.";return;}
  const sections=[["Intro",$("sectionIntro").value],["Verse 1",$("sectionVerse1").value],["Pre-chorus",$("sectionPre").value],["Chorus",$("sectionChorus").value],["Verse 2",$("sectionVerse2").value],["Bridge",$("sectionBridge").value],["Final chorus",$("sectionFinalChorus").value],["Outro",$("sectionOutro").value]].filter(x=>x[1].trim()).map(x=>x[0]+": "+x[1].trim()).join("\n");
  const transitions=[["Verse to pre-chorus",$("transitionVersePre").value],["Pre-chorus to chorus",$("transitionPreChorus").value],["Chorus to verse 2",$("transitionChorusVerse").value],["Bridge to final chorus",$("transitionBridgeFinal").value]].filter(x=>x[1].trim()).map(x=>x[0]+": "+x[1].trim()).join("\n");
  if(!$("preserveVocal").checked){voiceStatus.textContent="Please keep the original vocal separate. Instrumental-only generation is required.";return;}
  const button=$("generateVoiceBeat");button.disabled=true;button.textContent="Creating instrumental…";
  voiceStatus.textContent="Sending your instrumental instructions to the AI music engine. Your original vocal is not uploaded or changed.";
  try{
   const {data:started,error:startError}=await supabase.functions.invoke("mzanzi-generate-instrumental",{body:{
    action:"generate",genre:$("beatGenre").value,mood:$("beatMood").value,tempo:$("beatTempo").value,
    language:$("beatLanguage").value,instruments:$("beatInstruments").value,direction:$("beatInstructions").value,
    sections,transitions
   }});
   if(startError)throw startError;
   const jobId=started?.job_id;if(!jobId)throw new Error(started?.error||"The music engine did not return a job ID.");
   $("beatBriefResults").classList.remove("hidden");
   $("beatBriefResults").textContent="Generation started. Your vocal remains separate. This may take a few minutes.";
   let completed=false;
   for(let attempt=0;attempt<36;attempt++){
    await new Promise(resolve=>setTimeout(resolve,10000));
    voiceStatus.textContent="Creating your instrumental… checking progress ("+(attempt+1)+"/36).";
    const {data:status,error:statusError}=await supabase.functions.invoke("mzanzi-generate-instrumental",{body:{action:"status",job_id:jobId}});
    if(statusError)throw statusError;
    if(status?.status==="completed"&&status.audio_url){
     const audioResponse=await fetch(status.audio_url);if(!audioResponse.ok)throw new Error("The beat was saved, but the preview could not be loaded.");
     const audioBlob=await audioResponse.blob();
     addAudio("AI instrumental · "+$("beatGenre").value,audioBlob,{generated:true,jobId});
     completed=true;voiceStatus.textContent="Your instrumental is ready and has been added as a separate multitrack track. Your original vocal is unchanged.";
     $("beatBriefResults").textContent="Instrumental generated successfully. Listen to it alongside your original vocal in the multitrack studio.";
     say("Your instrumental is ready. One generation credit has been used.");await showAccount();break;
    }
    if(status?.status==="failed"||status?.error)throw new Error(status.error||"The generation did not complete.");
   }
   if(!completed)throw new Error("The generation is taking longer than expected. Your song job is saved; please check your song list again shortly.");
  }catch(err){
   voiceStatus.textContent="Generation could not be completed: "+(err.message||"Please try again.");
   say(err.message||"Music generation failed. No MZANZI credit should be deducted.");
  }finally{button.disabled=false;button.textContent="Generate my instrumental ✦";}
 });


 // Manual vocal mastering, beat version comparison and project persistence/export.
 const masterIds=["masterGain","masterBass","masterTreble","masterComp","masterReverb"];
 const masterDefaults={gain:0,bass:0,treble:0,comp:25,reverb:0};
 let masterCtx=null, masterSource=null, masterNodes=null;
 function masterSettings(){return {gain:Number($("masterGain").value),bass:Number($("masterBass").value),treble:Number($("masterTreble").value),comp:Number($("masterComp").value),reverb:Number($("masterReverb").value)};}
 function updateMasterLabels(){
  const s=masterSettings();$("gainValue").textContent=s.gain+" dB";$("bassValue").textContent=s.bass+" dB";$("trebleValue").textContent=s.treble+" dB";$("compValue").textContent=s.comp+"%";$("reverbValue").textContent=s.reverb+"%";
  if(masterNodes){masterNodes.gain.gain.value=Math.pow(10,s.gain/20);masterNodes.bass.gain.value=s.bass;masterNodes.treble.gain.value=s.treble;masterNodes.comp.threshold.value=-8-(s.comp*.28);masterNodes.comp.ratio.value=1+(s.comp/100)*7;masterNodes.wet.gain.value=s.reverb/100*.55;masterNodes.dry.gain.value=1-(s.reverb/100*.18);}
 }
 function initMasterChain(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC||!voiceAudio.src)return false;
  if(masterSource)return true;
  masterCtx=new AC();masterSource=masterCtx.createMediaElementSource(voiceAudio);
  const gain=masterCtx.createGain(),bass=masterCtx.createBiquadFilter(),treble=masterCtx.createBiquadFilter(),comp=masterCtx.createDynamicsCompressor(),dry=masterCtx.createGain(),wet=masterCtx.createGain(),conv=masterCtx.createConvolver();
  bass.type="lowshelf";bass.frequency.value=160;treble.type="highshelf";treble.frequency.value=6500;comp.attack.value=.008;comp.release.value=.18;
  const impulse=masterCtx.createBuffer(2,Math.floor(masterCtx.sampleRate*1.4),masterCtx.sampleRate);
  for(let ch=0;ch<2;ch++){const data=impulse.getChannelData(ch);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,3);}
  conv.buffer=impulse;
  masterSource.connect(gain);gain.connect(bass);bass.connect(treble);treble.connect(comp);comp.connect(dry);dry.connect(masterCtx.destination);comp.connect(conv);conv.connect(wet);wet.connect(masterCtx.destination);
  masterNodes={gain,bass,treble,comp,dry,wet};updateMasterLabels();return true;
 }
 masterIds.forEach(id=>$(id).addEventListener("input",()=>{updateMasterLabels();scheduleProjectSave();}));
 $("resetMaster").addEventListener("click",()=>{Object.entries(masterDefaults).forEach(([k,v])=>{const map={gain:"masterGain",bass:"masterBass",treble:"masterTreble",comp:"masterComp",reverb:"masterReverb"};$(map[k]).value=v;});updateMasterLabels();scheduleProjectSave();});
 voiceAudio.addEventListener("play",()=>{if(initMasterChain())masterCtx.resume();});
 function makeWav(buffer){
  const channels=buffer.numberOfChannels,length=buffer.length*channels*2+44,bytes=new ArrayBuffer(length),view=new DataView(bytes);let offset=0;
  const write=(s)=>{for(let i=0;i<s.length;i++)view.setUint8(offset++,s.charCodeAt(i));};
  write("RIFF");view.setUint32(offset,36+buffer.length*channels*2,true);offset+=4;write("WAVE");write("fmt ");view.setUint32(offset,16,true);offset+=4;view.setUint16(offset,1,true);offset+=2;view.setUint16(offset,channels,true);offset+=2;view.setUint32(offset,buffer.sampleRate,true);offset+=4;view.setUint32(offset,buffer.sampleRate*channels*2,true);offset+=4;view.setUint16(offset,channels*2,true);offset+=2;view.setUint16(offset,16,true);offset+=2;write("data");view.setUint32(offset,buffer.length*channels*2,true);offset+=4;
  const data=Array.from({length:channels},(_,c)=>buffer.getChannelData(c));
  for(let i=0;i<buffer.length;i++)for(let c=0;c<channels;c++){let x=Math.max(-1,Math.min(1,data[c][i]));view.setInt16(offset,x<0?x*32768:x*32767,true);offset+=2;}
  return new Blob([bytes],{type:"audio/wav"});
 }
 $("exportMasteredVocal").addEventListener("click",async()=>{
  if(!leadVocalBlob)return say("Record or upload your lead vocal first.");
  const button=$("exportMasteredVocal");button.disabled=true;button.textContent="Processing vocal…";
  try{
   const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!AC)throw new Error("Offline audio processing is not supported by this browser.");
   const decoded=await new AudioContext().decodeAudioData(await leadVocalBlob.arrayBuffer()),s=masterSettings(),offline=new AC(decoded.numberOfChannels,decoded.length,decoded.sampleRate);
   const src=offline.createBufferSource();src.buffer=decoded;
   const gain=offline.createGain(),bass=offline.createBiquadFilter(),treble=offline.createBiquadFilter(),comp=offline.createDynamicsCompressor();
   gain.gain.value=Math.pow(10,s.gain/20);bass.type="lowshelf";bass.frequency.value=160;bass.gain.value=s.bass;treble.type="highshelf";treble.frequency.value=6500;treble.gain.value=s.treble;comp.threshold.value=-8-s.comp*.28;comp.ratio.value=1+s.comp/100*7;comp.attack.value=.008;comp.release.value=.18;
   src.connect(gain);gain.connect(bass);bass.connect(treble);treble.connect(comp);comp.connect(offline.destination);
   if(s.reverb>0){const conv=offline.createConvolver(),imp=offline.createBuffer(2,Math.floor(decoded.sampleRate*1.4),decoded.sampleRate);for(let c=0;c<2;c++){const d=imp.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);}conv.buffer=imp;const wet=offline.createGain();wet.gain.value=s.reverb/100*.55;comp.connect(conv);conv.connect(wet);wet.connect(offline.destination);}
   src.start(0);const rendered=await offline.startRendering(),wav=makeWav(rendered),url=URL.createObjectURL(wav),a=document.createElement("a");a.href=url;a.download=(($("projectName").value||"mzanzi-project").replace(/[^a-z0-9-_]+/gi,"-"))+"-mastered-vocal.wav";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);say("Mastered vocal exported as WAV.");
  }catch(err){say("Could not export mastered vocal: "+err.message);}
  finally{button.disabled=false;button.textContent="Export mastered vocal";}
 });
 $("aiMasterVocal").addEventListener("click",()=>say("AI vocal mastering is planned, but no AI audio provider is connected. Manual mastering is available now; no upload or charge was made."));
 // Alternate beat uploads are kept as versioned audio takes for auditioning.
 let beatVersions=[];
 function renderBeatVersions(){
  const box=$("beatVersionList");if(!beatVersions.length){box.innerHTML='<p class="micro">No beat alternatives added yet. Import candidate instrumentals to compare them.</p>';return;}
  box.innerHTML=beatVersions.map((b,i)=>'<div class="beat-version"><div><b>Beat version '+(i+1)+': '+escapeHtml(b.name)+'</b><audio controls preload="metadata" src="'+b.url+'"></audio></div><div class="beat-version-actions"><button type="button" data-beat-add="'+i+'">Add to session</button><button type="button" data-beat-remove="'+i+'">Remove</button></div></div>').join("");
 }
 $("addBeatVersion").addEventListener("change",e=>{Array.from(e.target.files||[]).forEach(f=>{if(f.type.startsWith("audio/"))beatVersions.push({name:f.name,blob:f,url:URL.createObjectURL(f)});});renderBeatVersions();scheduleProjectSave();e.target.value="";});
 $("beatVersionList").addEventListener("click",e=>{const add=e.target.closest("[data-beat-add]");if(add){const b=beatVersions[Number(add.dataset.beatAdd)];if(b){addAudio("Beat version — "+b.name,b.blob);say("Beat version added to your multitrack session.");}return;}const b=e.target.closest("[data-beat-remove]");if(!b)return;const i=Number(b.dataset.beatRemove);URL.revokeObjectURL(beatVersions[i].url);beatVersions.splice(i,1);renderBeatVersions();scheduleProjectSave();});
 $("requestBeatVariation").addEventListener("click",()=>{if(leadVocalBlob){$("generateVoiceBeat").click();}else{$("voiceFirstBuilder").scrollIntoView({behavior:"smooth"});voiceStatus.textContent="Record or upload your vocal first, then generate another instrumental version.";}});
 // IndexedDB stores complete project blobs locally; export creates a portable .mzanzi JSON backup.
 const DB_NAME="mzanzi-studio-projects",DB_STORE="projects";let saveTimer=null;
 function openProjectDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore(DB_STORE,{keyPath:"id"});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
 async function persistProject(){
  if(!window.indexedDB)return;$("projectStatus").textContent="Saving project on this device…";
  try{const db=await openProjectDB(),project={id:"current",name:$("projectName").value,notes:$("projectNotes").value,updatedAt:new Date().toISOString(),master:masterSettings(),tracks:studioTracks.map(t=>({name:t.name,blob:t.blob})),beats:beatVersions.map(b=>({name:b.name,blob:b.blob})),leadName:$("voiceFileName").textContent,leadBlob:leadVocalBlob};
   await new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,"readwrite");tx.objectStore(DB_STORE).put(project);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();$("projectStatus").textContent="Project saved on this device · "+new Date().toLocaleString();
  }catch(err){$("projectStatus").textContent="Could not save locally: "+err.message;}
 }
 function scheduleProjectSave(){clearTimeout(saveTimer);saveTimer=setTimeout(persistProject,700);}
 async function restoreProject(){
  if(!window.indexedDB)return;try{const db=await openProjectDB(),p=await new Promise((resolve,reject)=>{const r=db.transaction(DB_STORE).objectStore(DB_STORE).get("current");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});db.close();if(!p)return;
   $("projectName").value=p.name||"My Mzanzi Song Project";$("projectNotes").value=p.notes||"";
   p.tracks?.forEach(t=>addAudio(t.name,t.blob));beatVersions=(p.beats||[]).map(b=>({name:b.name,blob:b.blob,url:URL.createObjectURL(b.blob)}));renderBeatVersions();
   if(p.leadBlob){leadVocalBlob=p.leadBlob;leadVocalUrl=URL.createObjectURL(p.leadBlob);voiceAudio.src=leadVocalUrl;$("voiceFileName").textContent=p.leadName||"Lead vocal";voicePreview.classList.remove("hidden");$("generateVoiceBeat").disabled=false;}
   const map={gain:"masterGain",bass:"masterBass",treble:"masterTreble",comp:"masterComp",reverb:"masterReverb"};Object.entries(p.master||{}).forEach(([k,v])=>{if(map[k])$(map[k]).value=v;});updateMasterLabels();$("projectStatus").textContent="Your last saved project has been restored on this device.";
  }catch(err){$("projectStatus").textContent="Saved project could not be restored: "+err.message;}
 }
 async function blobToData(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});}
 async function downloadProjectBackup(){
  const project={format:"mzanzi-project",version:1,name:$("projectName").value,notes:$("projectNotes").value,createdAt:new Date().toISOString(),master:masterSettings(),tracks:[],beats:[],lead:null};
  for(const t of studioTracks)project.tracks.push({name:t.name,type:t.blob.type,data:await blobToData(t.blob)});
  for(const b of beatVersions)project.beats.push({name:b.name,type:b.blob.type,data:await blobToData(b.blob)});
  if(leadVocalBlob)project.lead={name:$("voiceFileName").textContent,type:leadVocalBlob.type,data:await blobToData(leadVocalBlob)};
  const blob=new Blob([JSON.stringify(project)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=(project.name||"mzanzi-project").replace(/[^a-z0-9-_]+/gi,"-")+".mzanzi";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 $("saveProject").addEventListener("click",persistProject);
 $("downloadProject").addEventListener("click",async()=>{try{await downloadProjectBackup();$("projectStatus").textContent="Project backup downloaded. Keep this .mzanzi file safe."; }catch(err){say("Project export failed: "+err.message);}});
 $("importProject").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{
  const p=JSON.parse(await f.text());if(p.format!=="mzanzi-project"||p.version!==1)throw new Error("This is not a supported Mzanzi project backup.");
  studioTracks.forEach(t=>URL.revokeObjectURL(t.url));studioTracks.splice(0);beatVersions.forEach(b=>URL.revokeObjectURL(b.url));beatVersions=[];
  $("projectName").value=p.name||"Imported Mzanzi Project";$("projectNotes").value=p.notes||"";
  const toBlob=x=>{const bin=atob(x.data),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new Blob([bytes],{type:x.type||"audio/webm"});};
  (p.tracks||[]).forEach(t=>addAudio(t.name,toBlob(t)));beatVersions=(p.beats||[]).map(b=>({name:b.name,blob:toBlob(b),url:URL.createObjectURL(toBlob(b))}));renderBeatVersions();
  if(leadVocalUrl)URL.revokeObjectURL(leadVocalUrl);leadVocalBlob=p.lead?toBlob(p.lead):null;leadVocalUrl=leadVocalBlob?URL.createObjectURL(leadVocalBlob):null;voiceAudio.src=leadVocalUrl||"";voicePreview.classList.toggle("hidden",!leadVocalBlob);$("generateVoiceBeat").disabled=!leadVocalBlob;if(leadVocalBlob)$("voiceFileName").textContent=p.lead.name;
  const map={gain:"masterGain",bass:"masterBass",treble:"masterTreble",comp:"masterComp",reverb:"masterReverb"};Object.entries(p.master||{}).forEach(([k,v])=>{if(map[k])$(map[k]).value=v;});updateMasterLabels();await persistProject();$("projectStatus").textContent="Project backup opened successfully.";
 }catch(err){say("Could not open project: "+err.message);}finally{e.target.value="";}});
 $("projectName").addEventListener("input",scheduleProjectSave);$("projectNotes").addEventListener("input",scheduleProjectSave);
 // Restore the last locally saved session when the studio opens.
 restoreProject();

})();
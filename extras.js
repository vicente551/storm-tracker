const COR=["#8a95a0","#22c55e","#facc15","#f97316","#ef4444","#d946ef"];
const amap=L.map("amap").setView([-22.6,-47.8],7);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap"}).addTo(amap);
const layer=L.layerGroup().addTo(amap);
const degrau=(v,l)=>l.filter(x=>v>=x).length;
function nivel(gust,rain,code,cape){let n=Math.max(degrau(gust,[40,60,75,90,110]),degrau(rain,[10,20,30,40,50]));
 if(code>=95)n=Math.max(n,cape>=2500?2:1);return n}
async function alertas(){try{
 const j=await json(`https://api.open-meteo.com/v1/forecast?latitude=${CITIES.map(c=>c[1])}&longitude=${CITIES.map(c=>c[2])}&hourly=wind_gusts_10m,precipitation,weather_code,cape&forecast_hours=6&timezone=America/Sao_Paulo`);
 const list=j.map((r,i)=>{const h=r.hourly,ns=h.time.map((t,k)=>nivel(h.wind_gusts_10m[k],h.precipitation[k],h.weather_code[k],h.cape[k])),n=Math.max(...ns);
  return{c:CITIES[i],n,hora:h.time[ns.indexOf(n)].slice(11),g:max(h.wind_gusts_10m),p:max(h.precipitation)}}).sort((a,b)=>b.n-a.n);
 layer.clearLayers();
 for(const a of list.filter(a=>a.n)){const[nome,la,lo]=a.c,cor=COR[a.n];
  L.polygon([0,60,120,180,240,300].map(d=>[la+.18*Math.sin(d*Math.PI/180),lo+.2*Math.cos(d*Math.PI/180)]),{color:cor,fillOpacity:.25}).bindPopup(`${nome}: nível ${a.n}`).addTo(layer);
  L.marker([la,lo],{icon:L.divIcon({className:"",html:`<div style="color:${cor};font-size:28px;text-shadow:0 0 3px #000">▲</div>`})}).bindPopup(`${nome}: nível ${a.n}`).addTo(layer)}
 $("al").innerHTML=list.map(a=>`<div class="al" style="border-color:${COR[a.n]}"><b>${a.c[0]}: ${a.n?"nível "+a.n+" por volta de "+a.hora:"sem sinal de tempestade forte"}</b><br>Rajada até ${f(a.g," km/h")}, chuva até ${f(a.p," mm/h")}</div>`).join("");
 const top=list[0],b=$("ban");
 b.style.background=top.n?COR[top.n]:"";b.style.color=top.n?"#000":"";
 b.textContent=top.n?`Potencial de tempestade nível ${top.n} em ${top.c[0]} (${top.hora}). Estimativa, não é alerta oficial nem previsão de tornado.`:"Sem sinal de tempestade forte nas próximas 6 h no modelo. Confira os avisos oficiais.";
 const sel=$("city").value,me=list.find(a=>a.c===CITIES[sel]);
 $("hi").innerHTML=[["Rajada prevista 6 h",f(me.g," km/h")],["Chuva prevista",f(me.p," mm/h")],["Nível de tempestade",me.n||"0"]].map(card).join("");
 const key=top.c[0]+top.n+new Date().toDateString();
 if(top.n>=2&&window.Notification&&Notification.permission=="granted"&&store.get("aviso")!=key){
  const reg=await navigator.serviceWorker.ready;reg.showNotification("STORM TRACKER SP: nível "+top.n,{body:b.textContent,icon:"icon-192.png"});store.set("aviso",key)}
 }catch(e){$("ban").style.background="";$("ban").style.color="";$("ban").textContent="Análise de tempestades indisponível agora.";$("al").innerHTML=$("hi").innerHTML="";layer.clearLayers()}}
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
$("perm").onclick=async()=>{if(!window.Notification){$("ps").textContent="Este navegador não permite notificações.";return}
 const p=await Notification.requestPermission();$("ps").textContent=p=="granted"?"Ativadas para nível 2 ou mais, com o app aberto.":"Notificações não autorizadas. O aviso continua no topo.";alertas()};
$("loc").onclick=()=>navigator.geolocation.getCurrentPosition(p=>{const d=c=>(c[1]-p.coords.latitude)**2+(c[2]-p.coords.longitude)**2;
 $("city").value=CITIES.indexOf([...CITIES].sort((a,b)=>d(a)-d(b))[0]);$("city").onchange();alertas();$("loc").textContent="Cidade mais próxima selecionada"},()=>$("loc").textContent="Localização não autorizada");
$("full").onclick=()=>{const on=$("map").classList.toggle("big");$("full").classList.toggle("big",on);$("full").textContent=on?"Fechar":"Tela cheia";map.invalidateSize()};
$("city").addEventListener("change",alertas);
document.querySelector("nav button:last-child").addEventListener("click",()=>amap.invalidateSize());
$("ref").addEventListener("click",alertas);
alertas();setInterval(alertas,3e5);

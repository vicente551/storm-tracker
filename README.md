# storm-tracker
a storm tracker app
const CITIES=[["Valinhos",-22.97,-47.00],["São Paulo",-23.55,-46.63],["Campinas",-22.91,-47.06],["Vinhedo",-23.03,-46.98],["Sumaré",-22.82,-47.27],["Santos",-23.96,-46.33],["São José dos Campos",-23.18,-45.88],["Sorocaba",-23.50,-47.46],["Ribeirão Preto",-21.18,-47.81],["São José do Rio Preto",-20.82,-49.38],["Bauru",-22.31,-49.06],["Presidente Prudente",-22.13,-51.39]];
const $=i=>document.getElementById(i), ok=v=>v!=null&&!isNaN(v);
const f=(v,u="")=>ok(v)?(+v).toLocaleString("pt-BR",{maximumFractionDigits:1})+u:"indisponível";
const esc=s=>String(s).replace(/[<>&"]/g,c=>"&#"+c.charCodeAt(0)+";");
const max=a=>{a=a.filter(ok);return a.length?Math.max(...a):null};
const sum=a=>{a=a.filter(ok);return a.length?a.reduce((x,y)=>x+y,0):null};
const day=t=>new Date(t).toLocaleDateString("sv-SE",{timeZone:"America/Sao_Paulo"});
const json=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r.json()};
const card=([t,v])=>`<div class="c">${t}<b>${v}</b></div>`;
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
let model=[],air=[],esp=[],frames=[],host="",radar,palette=[],timer,dbzPoint;

/* mapa e radar */
const map=L.map("map").setView([-22.4,-48.5],7);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap"}).addTo(map);
const marks=L.layerGroup().addTo(map);
const tileUrl=(fr,z,x,y)=>`${host}${fr.path}/256/${z}/${x}/${y}/2/1_0.png`;
function show(i){const fr=frames[i];if(!fr)return;const old=radar;
 radar=L.tileLayer(tileUrl(fr,"{z}","{x}","{y}"),{opacity:$("on")&&!$("on").checked?0:.75,maxNativeZoom:7,zIndex:5}).addTo(map);
 if(old)setTimeout(()=>map.removeLayer(old),300);
 $("fr").value=i;$("ft").textContent=new Date(fr.time*1000).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}
async function loadRadar(){try{const j=await json("https://api.rainviewer.com/public/weather-maps.json");host=j.host;frames=j.radar.past;$("fr").max=frames.length-1;show(frames.length-1)}catch(e){$("ft").textContent="Radar indisponível"}}
async function loadPalette(){try{const r=await fetch("https://www.rainviewer.com/files/rainviewer_api_colors_table.csv");if(!r.ok)throw 1;
 palette=(await r.text()).split("\n").map(l=>l.split(/[,;]/)).map(c=>({d:parseInt(c[0]),h:(c[1]||"").replace(/["#\s]/g,"")})).filter(p=>ok(p.d)&&p.h.length>=6);
 if(!palette.length)throw 1;
 $("leg").innerHTML="dBZ "+palette.filter(p=>p.d>=10&&p.d<=65&&p.d%5==0).map(p=>`<span style="background:#${p.h.slice(0,6)}">${p.d}</span>`).join("")}
 catch(e){$("leg").innerHTML='Escala dBZ indisponível aqui. <a href="https://www.rainviewer.com/api/color-schemes.html">Ver tabela oficial</a>'}}
function dbzAt(lat,lon){return new Promise(res=>{const fr=frames.at(-1);if(!fr||!palette.length)return res("indisponível");
 const n=128,r=lat*Math.PI/180,X=(lon+180)/360*n,Y=(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n,img=new Image();
 img.crossOrigin="anonymous";img.onerror=()=>res("indisponível");
 img.onload=()=>{try{const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d");g.drawImage(img,0,0);
  const p=g.getImageData(Math.floor((X%1)*256),Math.floor((Y%1)*256),1,1).data;if(p[3]==0)return res("sem eco");
  let best,d=1e9;for(const q of palette){const h=i=>parseInt(q.h.substr(i*2,2),16),a=q.h.length>6?h(3):255;const e=(h(0)-p[0])**2+(h(1)-p[1])**2+(h(2)-p[2])**2+(a-p[3])**2;if(e<d){d=e;best=q.d}}
  res("≈ "+best+" dBZ")}catch(e){res("indisponível")}};
 img.src=tileUrl(fr,7,Math.floor(X),Math.floor(Y))})}
map.on("click",async e=>L.popup().setLatLng(e.latlng).setContent("Radar: "+await dbzAt(e.latlng.lat,e.latlng.lng)).openOn(map));
$("fr").oninput=e=>show(+e.target.value);
$("play").onclick=()=>{if(timer){clearInterval(timer);timer=0;$("play").textContent="Animar";return}$("play").textContent="Pausar";timer=setInterval(()=>show((+$("fr").value+1)%frames.length),800)};

/* dados */
const HV="wind_speed_10m,wind_gusts_10m,precipitation,temperature_2m";
async function loadModel(){try{
 const j=await json(`https://api.open-meteo.com/v1/forecast?latitude=${CITIES.map(c=>c[1])}&longitude=${CITIES.map(c=>c[2])}&current=temperature_2m,relative_humidity_2m,pressure_msl,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation&hourly=${HV}&forecast_days=1&timezone=America/Sao_Paulo`);
 model=j.map((r,i)=>{const now=r.current.time,idx=r.hourly.time.map((t,k)=>k).filter(k=>r.hourly.time[k]<=now),h=v=>idx.map(k=>r.hourly[v][k]);
  return{name:CITIES[i][0]+" (modelo)",lat:CITIES[i][1],lon:CITIES[i][2],c:r.current,w:r.current.wind_speed_10m,g:r.current.wind_gusts_10m,t:r.current.temperature_2m,p:sum(h("precipitation")),gmax:max([...h("wind_gusts_10m"),r.current.wind_gusts_10m]),pmax:max(h("precipitation"))}});
 $("st").textContent="Atualizado às "+new Date().toLocaleTimeString("pt-BR")}
 catch(e){$("st").textContent="Open-Meteo indisponível ou sem conexão. Toque em Atualizar."}}
async function loadAir(){try{const j=await json("https://mesonet.agron.iastate.edu/api/1/currents.json?network=BR__ASOS");
 const k=v=>ok(v)?v*1.852:null;
 air=j.data.filter(s=>s.lat>-25.4&&s.lat<-19.7&&s.lon>-53.2&&s.lon<-44.1&&Date.now()-Date.parse(s.utc_valid)<3*36e5).map(s=>({name:(s.name||s.station)+" (aeroporto)",lat:s.lat,lon:s.lon,w:k(s.sknt),g:k(s.gust),dir:s.drct,t:ok(s.tmpf)?(s.tmpf-32)/1.8:null,p:null,time:s.utc_valid}))}catch(e){air=[]}}
async function loadEsp(){const u=$("url").value.trim().replace(/\/$/,""),id=$("sid").value.trim();esp=[];
 if(!u){$("es").textContent="Aguardando conexão";return}
 try{const j=await json(`${u}/estacoes/${encodeURIComponent(id)}/leituras.json?orderBy="$key"&limitToLast=10000`);
  esp=Object.values(j||{}).filter(x=>ok(x.ts)).sort((a,b)=>a.ts-b.ts);const l=esp.at(-1);
  $("es").textContent=!l?"Aguardando conexão":(Date.now()-l.ts>6e5?"Sem sinal. ":"Conectada. ")+id+", última medição: "+new Date(l.ts).toLocaleString("pt-BR")}
 catch(e){$("es").textContent="Não foi possível ler o banco. Confira o endereço e as regras."}}
function mine(){const l=esp.at(-1);if(!l)return null;const t=esp.filter(x=>day(x.ts)==day(Date.now()));
 return{name:"MEU ANEMÔMETRO",w:l.vel,g:l.raj,dir:l.dir,t:null,p:sum(t.map(x=>x.chuva_mm)),gmax:max(t.map(x=>x.raj))}}

/* telas */
async function panel(){const m=model[$("city").value];
 $("vt").innerHTML=[...model].sort((a,b)=>b.w-a.w).map(s=>`<tr><td>${s.name.replace(" (modelo)","")}</td><td>${f(s.w)}</td><td>${f(s.g)}</td><td>${f(s.c.wind_direction_10m,"°")}</td></tr>`).join("");
 if(!m){$("cards").innerHTML=$("vc").innerHTML="";return}const c=m.c;
 $("vc").innerHTML=[["Velocidade média",f(m.w," km/h")],["Rajada atual",f(m.g," km/h")],["Maior rajada hoje",f(m.gmax," km/h")],["Vem de",f(c.wind_direction_10m,"°")]].map(card).join("");
 const items=[["Temperatura",f(c.temperature_2m," °C")],["Vento",f(c.wind_speed_10m," km/h")],["Maior rajada hoje",f(m.gmax," km/h")],["Direção",f(c.wind_direction_10m,"°")],["Chuva hoje",f(m.p," mm")],["Maior chuva em 1 h",f(m.pmax," mm")],["Radar no local",await dbzAt(m.lat,m.lon)],["Pressão",f(c.pressure_msl," hPa")],["Umidade",f(c.relative_humidity_2m,"%")]];
 $("cards").innerHTML=items.map(card).join("")}
function stations(){marks.clearLayers();
 const L_=$("layer").value;
 if(L_!="n")for(const s of [...model,...air]){const d=s.dir??s.c?.wind_direction_10m,info=`<b>${esc(s.name)}</b><br>Vento ${f(s.w," km/h")}<br>Rajada ${f(s.g," km/h")}<br>Temp. ${f(s.t," °C")}`;
  if(L_=="w"&&!ok(d))continue;
  const m=L_=="c"?L.circleMarker([s.lat,s.lon],{radius:8,color:s.time?"#fff":"#4ea8ff"}):L.marker([s.lat,s.lon],{icon:L.divIcon({className:"",html:L_=="w"?`<div style="font-size:26px;color:#111;transform:rotate(${(+d+180)%360}deg)">↑</div>`:`<b style="color:#111;background:#fff">${ok(s.t)?Math.round(s.t)+"°":"–"}</b>`})});
  m.bindPopup(info).addTo(marks)}
 const pos=(store.get("pos")||"").split(",");
 if(pos.length==2)L.circleMarker(pos,{radius:9,color:"#e5383b"}).bindPopup("Minha estação ESP32").addTo(marks);
 const e=mine();$("ec").innerHTML=e?[["Vento",f(e.w," km/h")],["Maior rajada hoje",f(e.gmax," km/h")],["Direção",f(e.dir,"°")],["Chuva hoje",f(e.p," mm")]].map(card).join(""):""}
function compare(){const all=[mine(),...model,...air].filter(Boolean),sel=[...$("cmp").selectedOptions].map(o=>o.value);
 const first=!$("cmp").options.length,def=["Valinhos","Campinas","Vinhedo","Sumaré","São Paulo"].map(n=>n+" (modelo)");if(first)sel.push(...def);$("cmp").innerHTML=all.map(s=>`<option ${sel.includes(esc(s.name))||sel.includes(s.name)?"selected":""}>${esc(s.name)}</option>`).join("");table()}
function table(){const all=[mine(),...model,...air].filter(Boolean),sel=[...$("cmp").selectedOptions].map(o=>all[o.index]);
 $("tb").innerHTML=sel.length<2?"":sel.map((s,i)=>`<tr><td>${esc(s.name)}</td>${["w","g","p","t"].map(k=>{const d=s[k]-sel[0][k];return`<td>${f(s[k])}${i&&ok(s[k])&&ok(sel[0][k])?` <small>(${d>0?"+":""}${f(d)})</small>`:""}</td>`}).join("")}</tr>`).join("")}
function graph(id,rows,series){const top=Math.max(1,max(series.flatMap(s=>rows.map(r=>r[s[0]])))||0),a=rows[0]?.ts,b=rows.at(-1)?.ts;
 const x=t=>35+(t-a)/(b-a||1)*555,y=v=>175-v/top*160,tm=t=>new Date(t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
 $(id).innerHTML=!rows.length?'<text x="20" y="100">Sem registros para este período</text>':`<text x="3" y="18">${f(top)}</text><text x="3" y="175">0</text><text x="35" y="195">${tm(a)}</text><text x="590" y="195" text-anchor="end">${tm(b)}</text>`+series.map(([k,col])=>`<path fill="none" stroke="${col}" stroke-width="2" d="${rows.filter(r=>ok(r[k])).map((r,i)=>(i?"L":"M")+x(r.ts)+" "+y(r[k])).join("")}"/>`).join("")}
let req=0;
async function history(){const n=++req,d=$("date").value;let rows=[],note="";
 if($("src").value=="e")rows=esp.filter(x=>d?day(x.ts)==d:x.ts>Date.now()-864e5).map(x=>({ts:x.ts,w:x.vel,g:x.raj,p:x.chuva_mm}));
 else try{const c=CITIES[$("city").value],j=await json(`https://api.open-meteo.com/v1/forecast?latitude=${c[1]}&longitude=${c[2]}&hourly=${HV}&timeformat=unixtime&timezone=America/Sao_Paulo&${d?`start_date=${d}&end_date=${d}`:"past_days=1&forecast_days=1"}`);
  rows=j.hourly.time.map((t,i)=>({ts:t*1000,w:j.hourly.wind_speed_10m[i],g:j.hourly.wind_gusts_10m[i],p:j.hourly.precipitation[i],t:j.hourly.temperature_2m[i]})).filter(r=>r.ts<=Date.now()&&(d||r.ts>Date.now()-864e5))}catch(e){note="indisponível"}
 if(n!=req)return;const gm=max(rows.map(r=>r.g)),at=rows.find(r=>r.g===gm&&gm!=null);
 $("rec").innerHTML=[["Maior vento",f(max(rows.map(r=>r.w))," km/h")],["Maior rajada",f(gm," km/h")],["Hora da rajada",at?new Date(at.ts).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}):note||"indisponível"],["Maior chuva por medição",f(max(rows.map(r=>r.p))," mm")],["Chuva total",f(sum(rows.map(r=>r.p))," mm")],["Temp. máxima",f(max(rows.map(r=>r.t))," °C")],["Temp. mínima",f(rows.some(r=>ok(r.t))?Math.min(...rows.map(r=>r.t).filter(ok)):null," °C")]].map(card).join("");
 for(const id of ["gw","gw2"])graph(id,rows,[["w","#4ea8ff"],["g","#e5383b"]]);graph("gr",rows,[["p","#4ea8ff"]])}

async function all(){await Promise.all([loadRadar(),loadModel(),loadAir(),loadEsp()]);stations();compare();panel();history()}
CITIES.forEach((c,i)=>$("city").add(new Option(c[0],i)));
$("url").value=store.get("url")||"";$("sid").value=store.get("sid")||"meu-anemometro";
$("save").onclick=()=>{store.set("url",$("url").value);store.set("sid",$("sid").value);
 const p=prompt("Latitude,longitude da estação (opcional)",store.get("pos")||"");if(p)store.set("pos",p);all()};
$("city").onchange=()=>{panel();history()};$("src").onchange=$("date").onchange=history;$("cmp").onchange=table;$("ref").onclick=all;
$("date").max=day(Date.now());$("date").min=day(Date.now()-60*864e5);
loadPalette().then(all);setInterval(all,3e5);

$("layer").onchange=stations;
$("on").onchange=e=>{radar&&radar.setOpacity(e.target.checked?.75:0)};
const tabs=[...document.querySelectorAll("nav button")],secs=[...document.querySelectorAll("main section")];
tabs.forEach((t,n)=>t.onclick=()=>{tabs.forEach((x,i)=>{x.classList.toggle("on",i==n);secs[i].hidden=i!=n});if(n==1)map.invalidateSize();scrollTo(0,0)});

const db=supabase.createClient("https://lehpktzkcrncivpxevxn.supabase.co","eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlaHBrdHprY3JuY2l2cHhldnhuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc1NjI1MzYsImV4cCI6MjA5MzEzODUzNn0.TK5MLOe-1yGaUj_w4zZgOfybAI2EsvhxcKevbKzkmX8"),ADMIN="officialshadmanmohammadsakif@gmail.com",app=document.getElementById("app");
const AVOID=["Prawn","Fish","Egg","Beef","Milk","Nuts","Gluten","Oily food","Very spicy"];
let user,me,meals=[],step=0,tab="home",A=JSON.parse(localStorage.getItem("gr_a")||"null")||{adults:1,kids:0,plan:"10 days",diet:"Regular",avoid:[],meals:["Breakfast"],time:"09:00",name:"",address:"",phone:""};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),$=s=>app.querySelector(s);
const head=(mid="",r="")=>`<header><img src="/favicon.png" alt="GhorerRanna">${mid||'<span class="sp"></span>'}${r}</header>`;
function page(html,binds={}){app.innerHTML=html;for(const k in binds)app.querySelectorAll(`[data-${k}]`).forEach(e=>e.onclick=()=>binds[k](e.dataset[k],e));scrollTo(0,0)}
const foot=h=>`<div class="foot"><div class="${h.includes("data-tab")?"tabs":""}">${h}</div></div>`;
const opt=(k,v,on,soon)=>`<button class="opt ${on?"on":""}" data-${k}="${v}" ${soon?"disabled":""}>${v}${soon?"<small>Coming soon</small>":""}</button>`;
function ask(){
 const count=(k,l)=>`<div class="card row"><span>${l}</span><button class="sq" data-less="${k}">−</button><b>${A[k]}</b><button class="sq p" data-more="${k}">+</button></div>`;
 const f=(k,l,t="text")=>`<input data-f="${k}" type="${t}" placeholder="${l}" aria-label="${l}" value="${esc(A[k])}">`;
 const S=[["Who are we feeding?","Everyone eating at home.",count("adults","Adults")+count("kids","Kids")],
 ["Choose your plan","",opt("x","10 days",1)],
 ["Your household diet?","",opt("x","Regular",1)+["Healthy","No sugar","Healthy and no sugar"].map(v=>opt("x",v,0,1)).join("")],
 ["Anything to avoid?","Allergies or dislikes.",`<div class="grid">${AVOID.map(v=>opt("av",v,A.avoid.includes(v))).join("")}</div>`],
 ["I want","",opt("x","Breakfast",1)+opt("x","Lunch",0,1)+opt("x","Dinner",0,1)],
 ["Time for breakfast","",f("time","Time","time")],
 ["Where should we deliver?","",f("name","Name")+f("address","Address")+f("phone","Phone number","tel")]];
 const [t,s,b]=S[step];
 page(head(`${step?'<button class="sq" data-back="1">←</button>':""}<div class="bar"><i style="width:${(step+1)/7*100}%"></i></div>`,`<small>${step+1}/7</small>`)+`<h1>${t}</h1><p>${s}</p>${b}`+foot('<button class="btn" data-next="1">Continue</button>'),{
  back:()=>{step--;ask()},more:k=>{A[k]++;ask()},less:k=>{A[k]=Math.max(k=="adults"?1:0,A[k]-1);ask()},
  av:v=>{A.avoid=A.avoid.includes(v)?A.avoid.filter(x=>x!=v):[...A.avoid,v];ask()},
  next:()=>{if(step==6&&!(A.name.trim()&&A.address.trim()&&/^(\+?88)?01\d{9}$/.test(A.phone.replace(/[ -]/g,""))))return alert("Add your name, address and a valid phone number.");
   localStorage.setItem("gr_a",JSON.stringify(A));if(step<6){step++;ask()}else user?save():login(true)}});
 app.querySelectorAll("[data-f]").forEach(i=>i.oninput=()=>A[i.dataset.f]=i.value)}
function login(done){
 page(head()+`<h1>${done?"Order details taken":"Log in"}</h1><p>${done?"Confirm your email to see your meal.":"We’ll email you a sign-in link."}</p><input id="e" type="email" placeholder="Email" value="${esc(new URLSearchParams(location.search).get("email")||"")}"><button class="btn" data-go="1">Continue</button>`,{
 go:async()=>{const email=$("#e").value.trim();if(!email)return;const{error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+"/app"}});
  if(error)return alert(error.message);page(head()+`<h1>Check your email</h1><p>Open the link we sent to ${esc(email)} on this device.</p>`)}})}
const loading=t=>page(`<div class="spin"></div><p class="c">${t}</p>`);
async function save(){loading("Finding your best meal…");const{error}=await db.from("gr_users").upsert({id:user.id,email:user.email,answers:A});
 if(error)return alert(error.message);localStorage.removeItem("gr_a");await load();setTimeout(home,2500)}
async function load(){me=(await db.from("gr_users").select("*").eq("id",user.id).maybeSingle()).data;meals=(await db.from("gr_meals").select("*").order("day")).data||[]}
// only meals without anything the person avoids
const safe=()=>meals.filter(m=>!(m.contains||[]).some(x=>me.answers.avoid.includes(x)));
const dayNo=()=>me.paid_at?Math.floor((Date.now()-new Date(me.paid_at))/864e5):0;
function meal(m){const n=[["kcal","kcal"],["protein","g protein"],["carbs","g carbs"],["fat","g fat"]];
 return `${m.img?`<img class="photo" src="${esc(m.img)}" alt="">`:""}<h1>${esc(m.title)}</h1><div class="nut">${n.map(([k,l])=>`<div><b>${m[k]??"–"}</b><small>${l}</small></div>`).join("")}</div><div class="card"><b>Why this for you</b><br>${esc(m.why)}<br><small>${me.answers.avoid.length?"Left out: "+esc(me.answers.avoid.join(", ")):"Nothing to avoid"} · ${esc(me.answers.time)} · ${me.answers.adults+me.answers.kids} people</small></div>`}
function home(){if(!me?.answers){return ask()}const list=safe(),i=dayNo(),m=list.length&&list[i%list.length];
 const got=me.paid_at?list.length?Array.from({length:Math.min(i+1,10)},(_, d)=>list[d%list.length]).reverse():[]:[];
 const body=tab=="home"?(m?`<p style="margin:16px 0 0">Today’s breakfast</p>${meal(m)}`+(me.paid_at?'<p class="c">Subscribed ✓</p>':'<p class="c">Subscribe now to get food delivered to you!</p><button class="btn" data-sub="1">Subscribe to have it delivered</button>'):'<h1>Your meal is being prepared</h1><p>Check back soon.</p>')
  :tab=="meals"?`<h1>Meals</h1>${got.map(x=>`<div class="card">${esc(x.title)}</div>`).join("")||"<p>Meals show here after you subscribe.</p>"}`
  :`<h1>Account</h1><div class="card">${esc(me.answers.name)}<br>${esc(me.answers.phone)}<br>${esc(me.answers.address)}</div><button class="btn alt" data-edit="1">Edit answers</button><br><br><button class="btn alt" data-out="1">Log out</button>`;
 page(head("",user.email.toLowerCase()==ADMIN?'<button class="sq p" style="width:auto;padding:0 16px;font-size:15px" data-adm="1">Admin</button>':"")+body+foot(["home","meals","account"].map(t=>`<button data-tab="${t}" class="${t==tab?"on":""}">${t[0].toUpperCase()+t.slice(1)}</button>`).join("")),{
 tab:t=>{tab=t;home()},adm:()=>admin(),edit:()=>{A=me.answers;step=0;ask()},out:async()=>{await db.auth.signOut();location.href="/"},
 sub:()=>page(head()+`<h1>Send 1500 Tk</h1><p>bKash <b>Send Money</b> to</p><div class="card c"><h1 style="margin:0">01819103212</h1></div><p>Use the bKash account of ${esc(me.answers.phone)} if you can. We’ll confirm your payment and start delivery.</p><button class="btn" data-ok="1">Done</button>`,{ok:home})})}
async function admin(){const{data:us=[]}=await db.from("gr_users").select("*").order("created_at",{ascending:false});await load();
 page(head("",'<button class="sq" data-x="1">✕</button>')+`<h1>People (${us.length})</h1>`+us.map(u=>{const a=u.answers||{};return `<details class="card"><summary>${esc(a.name||u.email)} ${u.paid_at?"· Paid ✓":""}</summary><p>${[u.email,a.phone,a.address,`${a.adults} adults, ${a.kids} kids`,a.plan,a.diet,"Avoid: "+(a.avoid||[]).join(", "),a.meals+" at "+a.time].map(esc).join("<br>")}</p><button class="btn alt" data-pay="${u.id}">${u.paid_at?"Mark unpaid":"Mark paid"}</button></details>`}).join("")
 +`<h1>Meals</h1>${meals.map(m=>`<div class="card row"><span>Day ${m.day} · ${esc(m.title)}</span><button class="sq" data-del="${m.id}">✕</button></div>`).join("")}<form class="card">${[["day","Day (1–10)","number"],["title","Dish name","text"],["why","Why it’s good","text"],["kcal","Calories","number"],["protein","Protein (g)","number"],["carbs","Carbs (g)","number"],["fat","Fat (g)","number"]].map(([n,l,t])=>`<input name="${n}" type="${t}" placeholder="${l}" ${n=="day"||n=="title"?"required":""}>`).join("")}<p style="margin:6px 0">Contains:</p>${AVOID.map(v=>`<label style="display:inline-block;margin:0 10px 8px 0"><input type="checkbox" name="c" value="${v}" style="width:auto"> ${v}</label>`).join("")}<input type="file" name="file" accept="image/*"><button class="btn">Add meal</button></form>`,{
 x:home,pay:async id=>{const u=us.find(u=>u.id==id);const{error}=await db.from("gr_users").update({paid_at:u.paid_at?null:new Date().toISOString()}).eq("id",id);error?alert(error.message):admin()},
 del:async id=>{if(confirm("Delete this meal?")){await db.from("gr_meals").delete().eq("id",id);admin()}}});
 $("form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),o={contains:f.getAll("c")};
  for(const k of ["day","title","why","kcal","protein","carbs","fat"])o[k]=f.get(k)||null;
  const file=f.get("file");if(file.size){const b=await createImageBitmap(file),c=document.createElement("canvas"),s=Math.min(1,900/b.width);c.width=b.width*s;c.height=b.height*s;c.getContext("2d").drawImage(b,0,0,c.width,c.height);o.img=c.toDataURL("image/jpeg",.75)}
  const{error}=await db.from("gr_meals").insert(o);error?alert(error.message):admin()}}
(async()=>{loading("");user=(await db.auth.getSession()).data.session?.user;const q=new URLSearchParams(location.search);
 if(!user)return q.has("login")?login():ask();
 await load();if(localStorage.getItem("gr_a"))return save();home()})();

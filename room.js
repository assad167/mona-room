(()=>{
const $=i=>document.getElementById(i), cv=$('c'), gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl){$('introT').textContent='هذا المتصفح ما يقدر يعرض الغرفة، افتحيها من كروم أو سفاري محدّث';$('enter').remove();return}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, M=window.META, GR=['lamp','fairy','candle','window'];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}, R=(a=1,b=0)=>b+Math.random()*(a-b);
// ---- homographies: map 4 screen points onto a plane ----
function homo(src,dst){const A=[];for(let i=0;i<4;i++){const[x,y]=src[i],[u,v]=dst[i];A.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])}
 for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];for(let r=0;r<8;r++)if(r!=c){const f=A[r][c]/A[c][c];for(let k=c;k<9;k++)A[r][k]-=f*A[c][k]}}
 const h=A.map((r,i)=>r[8]/r[i]);h.push(1);return h}
const col=h=>new Float32Array([h[0],h[3],h[6],h[1],h[4],h[7],h[2],h[5],h[8]]);
const ap=(h,x,y)=>{const w=h[6]*x+h[7]*y+h[8];return[(h[0]*x+h[1]*y+h[2])/w,(h[3]*x+h[4]*y+h[5])/w]};
const SQ=[[-1,-1],[1,-1],[1,1],[-1,1]],U4=[[0,0],[1,0],[1,1],[0,1]],AP=SQ.map(p=>p.map(v=>v*.25));
for(const v of['L','P','CL','CP']){const m=M[v];if(!m)continue;m.hL=homo(m.label,SQ);m.hG=homo(m.glass,U4);m.hA=homo(m.armplane,AP);m.hAi=homo(AP,m.armplane)}
// ---- shader ----
const VS=`#version 300 es
in vec2 a;out vec2 p;void main(){p=a*.5+.5;gl_Position=vec4(a,0,1);}`;
const FS=`#version 300 es
precision highp float;in vec2 p;out vec4 o;
uniform sampler2D t0,t1,t2,t3,a0,a1,a2,a3,tG,tD,tC,tF,tW,tM,tB,tL;
uniform vec4 uMap,uGain,uBox,uMug;uniform vec2 uPar;uniform vec3 uWin,uSky,uArm;uniform vec2 uAng;
uniform mat3 hL,hG,hA,hAi;uniform float uT,uSpin,uA,uClose,uExp,uFlash;
vec3 dec(vec3 c){return pow(c,vec3(2.5))*4.;}
vec2 pr(mat3 m,vec2 q){vec3 r=m*vec3(q,1);return r.xy/r.z;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float h1(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 q){return ns(q)*.5+ns(q*2.1+7.)*.27+ns(q*4.3+3.)*.15+ns(q*8.7)*.08;}
vec2 cell(vec2 uv,float f){vec2 l=clamp((uv-uBox.xy)/(uBox.zw-uBox.xy),.002,.998);float c=mod(f,4.),r=floor(f/4.);return vec2((c+l.x)/4.,1.-(r+1.-l.y)/3.);}
vec3 lit(sampler2D s,sampler2D a,vec2 uv,float g,vec2 c0,vec2 c1,float f,float k){
 if(g<=0.)return vec3(0);vec3 b=dec(texture(s,uv).rgb);
 if(k>0.)b=mix(b,mix(dec(texture(a,c0).rgb),dec(texture(a,c1).rgb),f),k);return b*g;}
// AgX display transform
vec3 agx(vec3 c){
 c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;
 c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;
 c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),pow(max(c,0.),vec3(1.12)),1.18);
 return clamp(mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c,0.,1.);}
vec3 outside(vec2 w,float far){vec2 q=(w-.5)*.88+.5+uPar*.05;q=clamp(q,.002,.998);
 vec3 c=mix(dec(texture(tC,q).rgb),dec(texture(tF,q).rgb),far);
 vec3 b=texture(tB,q,far*3.+uClose*2.).rgb;return c*1.15+uSky*(.02+.05*q.y)+b*b*2.0+vec3(.55,.65,1.)*uFlash*(.05+.18*q.y);}
void main(){
 vec2 uv=uMap.xy+(p-.5)*uMap.zw;
 float d=texture(tD,uv).r*6.+.3;vec2 sh=uPar*(1./d-.26)*.075;uv+=sh;
 // tonearm frames, turned toward each other so the motion is continuous
 vec2 c0=vec2(0),c1=vec2(0);float f=0.,k=0.;
 if(uA>0.001&&uv.x>uBox.x&&uv.y>uBox.y&&uv.x<uBox.z&&uv.y<uBox.w){
  vec2 l=(uv-uBox.xy)/(uBox.zw-uBox.xy);vec2 e=smoothstep(vec2(0),vec2(.05),l)*smoothstep(vec2(0),vec2(.05),1.-l);k=e.x*e.y;
  float i=floor(uA),j=min(i+1.,11.);f=uA-i;float an=mix(uAng.x,uAng.y,f);
  vec2 q=pr(hA,uv),lo=rot(-an)*q;float st=(1.-smoothstep(.024,.040,abs(lo.x)))*smoothstep(-.275,-.255,lo.y)*(1.-smoothstep(.08,.10,lo.y));
  vec2 u0=mix(uv,pr(hAi,rot((uAng.x-an))*q),st),u1=mix(uv,pr(hAi,rot((uAng.y-an))*q),st);
  c0=cell(u0,i);c1=cell(u1,j);f=mix(f,smoothstep(.35,.65,f),st);}
 vec3 c=lit(t0,a0,uv,uGain.x,c0,c1,f,k)+lit(t1,a1,uv,uGain.y,c0,c1,f,k)+lit(t2,a2,uv,uGain.z,c0,c1,f,k)+lit(t3,a3,uv,1.,c0,c1,f,k)*uWin;
 // record
 vec2 q=pr(hL,uv);float r=length(q);
 if(r<3.){float an=atan(q.y,q.x)+uSpin;
  float lab=1.-smoothstep(.975,1.0,r);vec3 lc=pow(texture(tL,vec2(cos(an),sin(an))*r*.5+.5).rgb,vec3(2.2))*1.25;
  c*=mix(vec3(1),lc,lab*smoothstep(.07,.085,r));
  float g=step(1.02,r)*(1.-smoothstep(2.88,2.94,r));c*=1.+g*(.10*sin(an*2.+r*1.3)+.05*sin(an*5.-r*4.));}
 // window
 float gm=texture(tG,uv).r;
 if(gm>.002){vec2 w=clamp(pr(hG,uv),0.,1.);float lod=uClose*3.2;
  vec4 dr=texture(tW,w,lod);float fog=texture(tM,w,lod).a;
  float a=smoothstep(.30-.25*uClose,.62,dr.a);vec2 n=(dr.rg/max(dr.a,.001)-.5)*2.;
  float haze=.80+.35*fb(w*5.);
  vec3 clr=outside(w,uClose*.8);vec3 milk=textureLod(tF,(w-.5)*.88+.5,5.).rgb;milk=dec(milk)*.75+vec3(.010,.015,.022)*uWin+(uSky*.02)+uGain.x*vec3(.016,.0095,.005)+vec3(.12,.15,.22)*uFlash;
  milk+=.45*outside(w,1.);vec3 bg=mix(clr*.72,milk*haze*1.25,fog*.95);
  if(a>.003){vec2 v=w-n*vec2(.20,.24)*(.35+.65*dot(n,n));vec3 dc=outside(clamp(v,0.,1.),.25)*(1.12-.62*pow(min(dot(n,n),1.),1.5));
   float sp=smoothstep(.34,.0,length(n-vec2(-.35,.5)));dc+=sp*(vec3(.10,.13,.19)*uWin+uGain.x*vec3(.05,.03,.014));bg=mix(bg,dc,a);}
  c+=bg*gm;}
 // steam from the mug
 if(uMug.z>0.){vec2 s=(uv-uMug.xy)/uMug.z;s.y*=uMug.w;if(abs(s.x)<4.&&s.y>-.3&&s.y<9.){float y=s.y;float x=s.x+(fb(vec2(y*.45-uT*.35,uT*.08))-.5)*y*.75;
  float b=exp(-x*x/(.30+.10*y))*smoothstep(-.2,.8,y)*smoothstep(8.5,1.5,y);float w=smoothstep(.40,.85,fb(vec2(x*1.4,y*.6-uT*.55)));
  c+=b*w*(uGain.x*vec3(.085,.055,.032)+vec3(.012,.016,.024)*uWin);}}
 vec2 vg=p-.5;c*=1.-dot(vg,vg)*.55;
 c=agx(c*uExp);c+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018;o=vec4(c,1.);
}`;
const pg=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(pg,o)}
gl.linkProgram(pg);gl.useProgram(pg);
const U={};for(let i=0,n=gl.getProgramParameter(pg,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(pg,i).name;U[a]=gl.getUniformLocation(pg,a)}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);{const l=gl.getAttribLocation(pg,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0)}
['t0','t1','t2','t3','a0','a1','a2','a3','tG','tD','tC','tF','tW','tM','tB','tL'].forEach((n,i)=>gl.uniform1i(U[n],i));
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
function tex(src,mip,old,fmt){const t=old||gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!fmt);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);if(mip)gl.generateMipmap(gl.TEXTURE_2D);
 if(!old){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)}return t}
const img=async n=>{for(let k=0;;k++)try{const i=new Image;i.src='img/'+n+'.webp';await i.decode();return i}catch(e){if(k>2)throw e;await new Promise(r=>setTimeout(r,900))}};
const V={};function load(v){return V[v]=V[v]||(async()=>{const names=[...GR.map(g=>v+'_'+g),...GR.map(g=>v+'_'+g+'_arm'),v+'_glass',v+'_depth'];const im=await Promise.all(names.map(img));const t=[];for(const i of im){t.push(tex(i));await 0}return V[v].t=t})()}
// ---- the glass: drops, fog, writing ----
const GW=560,GH=608,mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const wc=mk(GW,GH),W=wc.getContext('2d'),sc=mk(GW,GH),Sx=sc.getContext('2d'),fc=mk(GW,GH),F=fc.getContext('2d'),bc=mk(384,416),B=bc.getContext('2d');
const spr=[0,1,2].map(k=>{const s=64,c=mk(s,s),x=c.getContext('2d'),d=x.createImageData(s,s);for(let j=0;j<s;j++)for(let i=0;i<s;i++){let u=(i+.5)/s*2-1,v=(j+.5)/s*2-1;const sq=1+(k?.16*k:0)*(v<0?-v:0)*1.5;u*=sq;const r=Math.hypot(u,v)*(1+.06*Math.sin(3*Math.atan2(v,u)+k)),o=(j*s+i)*4;d.data[o]=127.5+127.5*clamp(u,-1,1);d.data[o+1]=127.5-127.5*clamp(v,-1,1);d.data[o+2]=255;d.data[o+3]=255*clamp((1-r)*3.4)}x.putImageData(d,0,0);return c});
const blot=mk(64,64);{const x=blot.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64)}
const dab=(c,s,x,y,r,ry=r)=>c.drawImage(s,x-r,y-ry,r*2,ry*2);
const era=(c,x,y,r,a=1)=>{c.globalCompositeOperation='destination-out';c.globalAlpha=a;dab(c,blot,x,y,r);c.globalAlpha=1;c.globalCompositeOperation='source-over'};
F.fillStyle='#fff';F.fillRect(0,0,GW,GH);
let drops=[];const spawn=(x=R(GW),y=R(GH,-20),r=R(6.5,2.6))=>{if(drops.length<190)drops.push({x,y,r,v:0,go:0,k:Math.random()*2|0,tr:0})};
for(let i=0;i<1500;i++)dab(Sx,spr[0],R(GW),R(GH),R(1.9,.7));for(let i=0;i<110;i++)spawn();
let write=0,refog=0,runs=[];const tx=mk(GW,GH),T=tx.getContext('2d');
function lettering(){T.clearRect(0,0,GW,GH);T.fillStyle=T.strokeStyle='#fff';T.textAlign='center';T.textBaseline='middle';T.lineJoin='round';
 T.font='700 118px "Aref Ruqaa"';T.lineWidth=7;for(const[s,x,y]of[['منى',GW*.262,GH*.475],['٢٠٢٧',GW*.74,GH*.49]]){let q=118;T.font=`700 ${q}px "Aref Ruqaa"`;while(T.measureText(s).width>GW*.335){q-=4;T.font=`700 ${q}px "Aref Ruqaa"`}T.fillText(s,x,y);T.strokeText(s,x,y)}
 runs=[[.20,.56,.10],[.335,.55,.15],[.27,.57,.06],[.66,.55,.09],[.81,.55,.13]].map(a=>({x:a[0]*GW,y:a[1]*GH,l:a[2]*GH,s:R(1,.55)}))}
function stencil(a){const w=ss(0,1,write);if(w<=0)return;F.save();F.globalCompositeOperation='destination-out';F.globalAlpha=a;const e=GW*(1-w);F.beginPath();F.rect(e,0,GW-e,GH);F.clip();F.drawImage(tx,0,0);
 F.lineCap='round';F.strokeStyle='#fff';const g=clamp(write-1,0,1);if(g>0)for(const r of runs){F.lineWidth=2.4;F.beginPath();F.moveTo(r.x,r.y);F.lineTo(r.x+1.5,r.y+r.l*Math.min(1,g/r.s));F.stroke()}F.restore()}
function glassStep(dt){
 const n=dt*60;for(let i=0;i<7*n;i++)dab(Sx,spr[0],R(GW),R(GH),R(1.9,.6));
 if(Math.random()<.32*n)spawn(R(GW),R(GH*.95,-10),R(5.5,2.4));if(Math.random()<.035*n)spawn(R(GW),-8,R(8,6));
 for(const d of drops){d.r+=dt*R(.22);if(!d.go&&d.r>6.4&&Math.random()<.012*n)d.go=1;
  if(d.go){d.v=mix(d.v,(d.r-3.6)*R(62,18),.09);const oy=d.y;d.y+=d.v*dt;d.x+=Math.sin(d.y*.05+d.k*9)*d.v*dt*.07;d.r-=d.v*dt*.0075;era(Sx,d.x,d.y,d.r*1.5);era(F,d.x,d.y,d.r*1.15,.5);
   d.tr+=d.y-oy;if(d.tr>R(38,13)){d.tr=0;spawn(d.x+R(1,-1),d.y-d.r*2.6,R(2.6,1.2))}if(d.r<4)d.go=0}
 }
 for(let i=0;i<drops.length;i++){const a=drops[i];if(!a.go)continue;for(const b of drops)if(b!==a&&!b.dead&&b.y>a.y-2&&Math.abs(a.x-b.x)<(a.r+b.r)*.72&&Math.abs(a.y-b.y)<(a.r+b.r)*.8){a.r=Math.min(9.5,Math.cbrt(a.r**3+b.r**3));b.dead=1}}
 drops=drops.filter(d=>!d.dead&&d.y<GH+20&&d.r>1);
 refog+=dt;if(refog>.25){refog=0;F.globalAlpha=.03;F.fillStyle='#fff';F.fillRect(0,0,GW,GH);F.globalAlpha=1;stencil(.9)}
 W.clearRect(0,0,GW,GH);W.drawImage(sc,0,0);for(const d of drops)dab(W,spr[d.go?2:d.k],d.x,d.y-(d.go?d.r*.35:0),d.r,d.r*(d.go?1.45:1.08))}
// ---- fireworks ----
let shells=[],sparks=[],sky=[0,0,0],bcOn=0;const HU=[[255,160,50],[255,60,70],[70,140,255],[255,205,130],[180,80,255],[60,220,130]];
function launch(x=R(.88,.12),y=R(.42,.12)){shells.push({x:x*384,y:416,tx:x*384+R(14,-14),ty:y*416,t:0,c:HU[Math.random()*6|0]});bcOn=1}
function burst(s){const n=64+R(30)|0,sp=R(92,60),c2=Math.random()<.4?HU[Math.random()*6|0]:s.c;for(let i=0;i<n;i++){const a=R(6.283),z=R(1,-1),q=Math.sqrt(1-z*z)*sp*R(1.05,.9);sparks.push({x:s.tx,y:s.ty,vx:Math.cos(a)*q,vy:Math.sin(a)*q,l:R(2.1,1.2),t:0,c:i%3?s.c:c2})}for(let i=0;i<3;i++)sky[i]=Math.min(1.1,sky[i]+s.c[i]/255*.75);boom()}
function fireStep(dt){for(let i=0;i<3;i++)sky[i]*=Math.exp(-dt*2.4);if(!bcOn)return;B.globalCompositeOperation='destination-out';B.fillStyle=`rgba(0,0,0,${1-Math.exp(-dt*4.5)})`;B.fillRect(0,0,384,416);B.globalCompositeOperation='lighter';
 shells=shells.filter(s=>{s.t+=dt/.95;const e=1-(1-s.t)**2,x=mix(s.x,s.tx,e),y=mix(s.y,s.ty,e);B.fillStyle='rgba(255,210,150,.7)';B.beginPath();B.arc(x,y,1.5,0,7);B.fill();if(s.t>=1){burst(s);return false}return true});
 sparks=sparks.filter(s=>{s.t+=dt;if(s.t>s.l)return false;const k=Math.exp(-dt*1.5);s.vx*=k;s.vy=s.vy*k+22*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;const a=(1-s.t/s.l)*(s.t>s.l*.6?R(1,.3):1);B.fillStyle=`rgba(${s.c},${a})`;B.beginPath();B.arc(s.x,s.y,1.35,0,7);B.fill();return true});
 if(!shells.length&&!sparks.length&&(bcOn+=dt)>2.5){B.globalCompositeOperation='source-over';B.clearRect(0,0,384,416);bcOn=0}}
function show(n){for(let i=0;i<n;i++)setTimeout(launch,i*R(780,420))}
// ---- label ----
function label(){const c=mk(512,512),x=c.getContext('2d');x.fillStyle='#7c1b26';x.fillRect(0,0,512,512);x.strokeStyle='#e2b25a';x.lineWidth=4;x.beginPath();x.arc(256,256,236,0,7);x.stroke();x.lineWidth=2;x.beginPath();x.arc(256,256,60,0,7);x.stroke();x.fillStyle='#f4cf86';x.textAlign='center';x.textBaseline='middle';x.font='700 190px "Aref Ruqaa"';x.fillText('منى',256,120);x.font='700 64px "Aref Ruqaa"';x.fillText('٢٠٢٧',256,392);return c}
// ---- sound ----
let AC,master,rainG,musG,crG;const boomQ=(f,d,v,t=0)=>{if(!AC)return;const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),n=AC.currentTime+t;s.buffer=nb;b.type='lowpass';b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(50,n+d);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.03);g.gain.exponentialRampToValueAtTime(.0005,n+d);s.connect(b).connect(g).connect(master);s.start(n,R(4));s.stop(n+d)};
const boom=()=>boomQ(260,1.6,.42,.35);let nb;
function sound(){if(AC){AC.resume();return}AC=new(window.AudioContext||webkitAudioContext);master=AC.createGain();master.connect(AC.destination);const sr=AC.sampleRate;
 nb=AC.createBuffer(1,sr*7,sr);{const d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=b*2.2+w*.10}}
 const rb=AC.createBuffer(2,sr*9,sr);for(let c=0;c<2;c++){const d=rb.getChannelData(c);let lp=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;lp+=(w-lp)*.25;d[i]=lp*.22}
  for(let k=0;k<520;k++){const at=Math.random()*(d.length-4000)|0,f=R(3600,900)/sr*6.283,a=R(.22,.03)*Math.random(),dc=R(.012,.004);for(let i=0;i<3000;i++)d[at+i]+=Math.sin(i*f*(1+i*2e-5))*a*Math.exp(-i*dc)}
  for(let i=0;i<sr*.5;i++){const t=i/(sr*.5);d[i]=d[i]*t+d[d.length-(sr*.5|0)+i]*(1-t)}}
 const loop=(buf,g,end)=>{const s=AC.createBufferSource();s.buffer=buf;s.loop=true;if(end)s.loopEnd=buf.duration-.5;s.connect(g);s.start();return s};
 rainG=AC.createGain();rainG.gain.value=0;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=3400;rainG.connect(f).connect(master);loop(rb,rainG,1);const lo=AC.createGain();lo.gain.value=.5;lo.connect(rainG);loop(nb,lo);rainG.gain.linearRampToValueAtTime(.55,AC.currentTime+3);
 crG=AC.createGain();crG.gain.value=0;crG.connect(master);const cb=AC.createBuffer(1,sr*5,sr);{const d=cb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.006;for(let k=0;k<75;k++){const at=Math.random()*(d.length-200)|0,a=R(.35,.03)*Math.random();for(let i=0;i<90;i++)d[at+i]+=(Math.random()*2-1)*a*Math.exp(-i*.09)}}loop(cb,crG);
 musG=AC.createGain();musG.gain.value=0;const mf=AC.createBiquadFilter();mf.type='lowpass';mf.frequency.value=2600;const dl=AC.createDelay(1),fb=AC.createGain(),wet=AC.createGain();dl.delayTime.value=.31;fb.gain.value=.36;wet.gain.value=.30;musG.connect(mf);mf.connect(master);mf.connect(dl);dl.connect(fb).connect(dl);dl.connect(wet).connect(master)}
const ramp=(g,v,t=.8)=>{if(!AC)return;g.gain.cancelScheduledValues(AC.currentTime);g.gain.setTargetAtTime(v,AC.currentTime,t/3)};
const click=()=>boomQ(2500,.06,.5);
// placeholder tune: a slow waltz on a soft electric piano, until the real songs are added
const DEMO=[{title:'لحن هادي',demo:1}];const CH=[[45,60,64,67,71],[50,57,60,65,69],[43,59,62,65,69],[48,55,59,64,67],[41,57,60,64,67],[47,57,62,65,69],[40,56,59,62,68],[45,57,60,64,71]],ML=[[76,0,2],[74,2,1],[72,0,1],[74,1,1],[77,2,1],[74,0,2],[71,2,1],[72,0,3],[69,0,1],[72,1,1],[76,2,1],[74,0,2],[69,2,1],[71,0,1],[68,1,1],[71,2,1],[72,0,3]],MB=[0,0,1,1,1,2,2,3,4,4,4,5,5,6,6,6,7];
let dT=0,dB=0,dOn=0;const note=(m,t,l,v)=>{const f=440*2**((m-69)/12),g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(v*.3,t+l*.6);g.gain.exponentialRampToValueAtTime(.0004,t+l+.9);g.connect(musG);for(const[k,a]of[[1,1],[2.001,.28],[3.003,.08]]){const o=AC.createOscillator(),q=AC.createGain();q.gain.value=a;o.frequency.value=f*k;o.detune.value=R(5,-5);o.connect(q).connect(g);o.start(t);o.stop(t+l+1)}};
function demoTick(){if(!dOn||!AC)return;const b=.78;while(dT<AC.currentTime+1.2){const c=CH[dB%8],t=dT;note(c[0],t,b*2.6,.20);for(const q of[1,2])for(const n of c.slice(1,4))note(n,t+q*b+R(.02),b*.9,.055);if((dB>>3)%2||dB>3)ML.forEach((n,i)=>{if(MB[i]==dB%8)note(n[0]-((dB>>3)%3==2?12:0),t+n[1]*b+R(.015),n[2]*b,.15)});dT+=3*b;dB++}}
// ---- player ----
const own=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),KEY='mona-songs',mine=own?JSON.parse(localStorage.getItem(KEY)||'[]'):[],all=[...(window.SONGS||[]),...mine];
const list=(all.length?all:DEMO),yid=s=>s.youtube&&(s.youtube.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)||[])[1];
let cur=0,playing=false,arm=0,armGo=0,audio=new Audio,yt,ytOK=false,startAt=0,first=true,tm;
audio.preload='auto';audio.onended=()=>go(1);audio.onerror=()=>{if(playing&&list[cur].file){stop();say('ما قدرت أشغّل هذي الأغنية، جرّبي اللي بعدها')}};
if(list.some(yid)){window.onYouTubeIframeAPIReady=()=>{yt=new YT.Player('ytp',{width:200,height:200,videoId:yid(list.find(yid)),playerVars:{playsinline:1,rel:0},events:{onReady:()=>ytOK=true,onStateChange:e=>{if(e.data==0)go(1);else if(e.data==1&&!playing&&yid(list[cur])){playing=true;ui()}else if(e.data==2&&playing&&yid(list[cur])){playing=false;ui()}},onError:()=>{if(playing){stop();say('هذي الأغنية ما تشتغل خارج يوتيوب، جرّبي اللي بعدها')}}}})};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s)}
function ui(){const s=list[cur];$('title').innerHTML='';$('title').append(s.title);if(s.by){const b=document.createElement('small');b.textContent=s.by;$('title').append(b)}$('play').textContent=playing?'إيقاف':'تشغيل';[...($('list')?$('list').children:[])].forEach((b,i)=>b.setAttribute('aria-current',i==cur));$('yt').classList.toggle('off',!(yid(s)&&inside))}
if(list.length>1)list.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s.title;b.onclick=()=>{halt();cur=i;start()};$('list').append(b)});else{$('list').remove();$('prev').remove();$('next').remove()}
if(own){const f=document.createElement('form');f.id='add';f.innerHTML='<input type="text" dir="ltr" placeholder="رابط يوتيوب" aria-label="رابط يوتيوب"><input type="text" placeholder="اسم الأغنية" aria-label="اسم الأغنية"><button>أضف</button>';const[u,n]=f.querySelectorAll('input');
 f.onsubmit=e=>{e.preventDefault();const s={title:n.value.trim()||'أغنية '+(all.length+1),youtube:u.value.trim()};if(!yid(s)){u.value='';u.placeholder='الرابط غير صحيح، الصق رابط يوتيوب';return}localStorage.setItem(KEY,JSON.stringify([...mine,s]));location.reload()};
 if(mine.length){const b=document.createElement('button');b.type='button';b.textContent='احذف الأخيرة';b.onclick=()=>{localStorage.setItem(KEY,JSON.stringify(mine.slice(0,-1)));location.reload()};f.append(b)}$('deck').append(f)}
function halt(){clearTimeout(tm);dOn=0;audio.pause();if(ytOK)yt.pauseVideo();if(AC){ramp(musG,0,.3)}}
function start(){sound();const s=list[cur],id=yid(s);playing=true;startAt=performance.now();ui();const w=arm>6?500:2300;
 if(id){if(ytOK)yt.loadVideoById(id);else tm=setTimeout(()=>playing&&start(),700)}
 else if(s.file){audio.src=s.file;const p=audio.play();if(p)p.then(()=>{audio.pause();audio.currentTime=0;tm=setTimeout(()=>{if(playing)audio.play()},w)}).catch(()=>{})}
 else tm=setTimeout(()=>{dOn=1;dB=0;dT=AC.currentTime+.1;ramp(musG,.85,.4)},w+200);
 setTimeout(()=>{if(playing){boomQ(420,.18,.55);ramp(crG,.55,.3)}},w-120);ramp(rainG,.30,2);
 if(first){first=false;setTimeout(()=>{show(9);say('كل سنة وإنتِ معي يا منى',7500)},w+1500)}}
function stop(){playing=false;halt();if(AC){ramp(crG,0,.3);ramp(rainG,.55,2)}ui()}
function go(d){halt();cur=(cur+d+list.length)%list.length;start()}
const prog=()=>{const s=list[cur];if(yid(s)&&ytOK&&yt.getDuration){const d=yt.getDuration();return d?yt.getCurrentTime()/d:0}if(s.file)return audio.duration?audio.currentTime/audio.duration:0;return clamp((performance.now()-startAt)/180000)};
$('play').onclick=()=>playing?stop():start();$('back').onclick=()=>look(0);if($('next')){$('next').onclick=()=>go(1);$('prev').onclick=()=>go(-1)}
// ---- scene state ----
let inside=false,lamp=0,lampT=0,fairy=0,near=0,nearT=0,spin=0,sv=0,flash=0,nextFlash=25,par=[0,0],pt=[0,0],T0=performance.now(),last=T0,time=0,ready=false,hint;
const view=()=>innerWidth/innerHeight>.8?['L','CL']:['P','CP'];
function say(t,ms=5000){$('hint').firstElementChild.textContent=t;$('hint').classList.remove('off');$('hint').style.bottom=nearT?'auto':'';$('hint').style.top=nearT?(innerWidth/innerHeight>.8?'7vh':'31vh'):'';clearTimeout(hint);hint=setTimeout(()=>$('hint').classList.add('off'),ms)}
async function look(n){if(n){await load(view()[1]);$('hint').classList.add('off')}nearT=n;$('deck').classList.toggle('off',!n);for(const i of['sTT','sLamp'])$(i).classList.toggle('off',!!n)}
$('enter').onclick=()=>{sound();if(list.some(s=>s.file)){audio.muted=true;audio.src=list.find(s=>s.file).file;audio.play().then(()=>{audio.pause();audio.muted=false}).catch(()=>audio.muted=false)}
 inside=true;$('intro').classList.add('off');ui();setTimeout(()=>{click();lampT=1},700);setTimeout(()=>{click();fairy=1},1900);setTimeout(()=>{const s=performance.now();(function w(){write=(performance.now()-s)/(calm?1:3200);if(!calm&&write<2.2)requestAnimationFrame(w);else write=2.2;stencil(.35)})()},3000);
 setTimeout(()=>{for(const i of['sTT','sLamp'])$(i).classList.remove('off');say('اضغطي على الأسطوانة',9000)},6500)};
$('sTT').onclick=async()=>{sound();await look(1);if(!playing)setTimeout(start,1500)};
$('sLamp').onclick=()=>{click();lampT=lampT?0:1};
// ---- camera mapping (cover fit) ----
function map(v,z,cx,cy){const A=innerWidth/innerHeight,I=M[v].aspect,sx=(A>I?1:A/I)/z,sy=(A>I?I/A:1)/z;return[clamp(cx,sx/2,1-sx/2),clamp(cy,sy/2,1-sy/2),sx,sy]}
let mapR,mapC;const toUV=(m,x,y)=>[m[0]+(x/innerWidth-.5)*m[2],m[1]+(.5-y/innerHeight)*m[3]],toPx=(m,u)=>[((u[0]-m[0])/m[2]+.5)*innerWidth,(.5-(u[1]-m[1])/m[3])*innerHeight];
function draw(v,m,close,al){const e=M[v],t=V[v].t;t.forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});[tCity,tFar,tWat,tFog,tFire,tLab].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE10+i);gl.bindTexture(gl.TEXTURE_2D,x)});
 gl.uniform4fv(U.uMap,m);gl.uniform4fv(U.uBox,e.arm);gl.uniformMatrix3fv(U.hL,false,col(e.hL));gl.uniformMatrix3fv(U.hG,false,col(e.hG));gl.uniformMatrix3fv(U.hA,false,col(e.hA));gl.uniformMatrix3fv(U.hAi,false,col(e.hAi));
 gl.uniform1f(U.uClose,close);gl.uniform4f(U.uMug,e.mug[0],e.mug[1],close?0:e.mugw,1/e.aspect);gl.uniform1f(U.uExp,close?1.75:1.6);
 if(al<1){gl.enable(gl.BLEND);gl.blendColor(0,0,0,al);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}else gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,3)}
let tCity,tFar,tWat,tFog,tFire,tLab,q=1,slow=0;
function size(){const d=Math.min(devicePixelRatio||1,innerWidth<700?2:1.5)*q;cv.width=innerWidth*d|0;cv.height=innerHeight*d|0;load(view()[0]).then(()=>inside&&load(view()[1]))}
addEventListener('resize',size);
function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;time+=dt;const[v,vc]=view();if(!ready||!V[v]||!V[v].t)return;
 if(raw<.5){slow=mix(slow,raw,.03);if(slow>.034&&q>.55&&time>4){q*=.82;slow=.016;size()}}
 glassStep(dt);fireStep(dt);demoTick();
 lamp=mix(lamp,lampT*(lampT&&lamp<.9?R(1.15,.6):1),1-Math.exp(-dt*9));near+=clamp(nearT-near,-dt/1.7,dt/1.7);
 for(const i of[0,1])par[i]=mix(par[i],pt[i]+(calm?0:Math.sin(time*(.23+i*.09)+i)*.28),1-Math.exp(-dt*3));
 // arm + platter: swings over at start, then follows the song inward
 armGo=playing?((performance.now()-startAt)<2300&&arm<6.9?7:7+4*prog()):0;arm+=clamp(armGo-arm,-dt*3.4,dt*3.4);sv=mix(sv,playing?1:0,1-Math.exp(-dt*(playing?2.2:1.1)));spin+=dt*sv*3.49;
 if(!calm&&(nextFlash-=dt)<0){nextFlash=R(70,30);flash=1;boomQ(170,4.5,.5,R(2.4,1.2))}flash=Math.max(0,flash-dt*2.2);const fl=flash*(flash>.72||flash<.5?1:.25);
 tWat=tex(wc,1,tWat,1);tFog=tex(fc,1,tFog,1);if(bcOn||!tFire)tFire=tex(bc,1,tFire,1);
 gl.viewport(0,0,cv.width,cv.height);
 const i=Math.floor(arm),A=M.ang;gl.uniform1f(U.uA,arm);gl.uniform2f(U.uAng,A[i],A[Math.min(11,i+1)]);
 const cd=calm?1:.86+.14*Math.sin(time*7.3)*Math.sin(time*3.1)+.10*Math.sin(time*13.7+Math.sin(time*5));
 gl.uniform4f(U.uGain,lamp,fairy*ss(0,1,(time-0)%1e9)*(.93+.07*Math.sin(time*.9)),.25+cd*.95,1);gl.uniform3f(U.uWin,.85+sky[0]*.55+fl*2.6,.85+sky[1]*.55+fl*2.9,.85+sky[2]*.5+fl*3.2);gl.uniform3fv(U.uSky,sky);gl.uniform1f(U.uFlash,fl);
 gl.uniform1f(U.uT,time%600);gl.uniform1f(U.uSpin,spin%6.28318530718);gl.uniform2f(U.uPar,par[0],par[1]);
 const e=ss(0,1,near),l=M[v].tt,cx=(l[0]+l[2])/2,cy=(l[1]+l[3])/2,k=ss(0,.8,near);
 mapR=map(v,1.035*(1+1.7*k),mix(.5,cx,k),mix(v=='P'?.47:.5,cy,k));const al=ss(.45,.95,near);
 if(al<1||!V[vc]||!V[vc].t)draw(v,mapR,0,1);
 if(al>0&&V[vc]&&V[vc].t){const r=M[vc];mapC=map(vc,vc=='CP'?mix(1,1.04,e):1.18,.5,vc=='CP'?.5:.3);draw(vc,mapC,1,al)}
 if(near<.01){const a=toPx(mapR,[l[0],l[3]]),b=toPx(mapR,[l[2],l[1]]),s=$('sTT').style;s.left=(a[0]+b[0])/2+'px';s.top=(a[1]+b[1])/2+'px';s.width=Math.max(64,b[0]-a[0]+16)+'px';s.height=Math.max(56,b[1]-a[1]+20)+'px';
  const g=M[v].lamp,c=toPx(mapR,g[0]),d=toPx(mapR,g[1]),t=$('sLamp').style;t.left=(c[0]+d[0])/2+'px';t.top=(c[1]+d[1])/2+'px';t.width=Math.max(48,Math.abs(d[0]-c[0]))+'px';t.height=Math.max(48,Math.abs(d[1]-c[1]))+'px'}
}
// ---- finger on the glass ----
let pd=null;const onGlass=e=>{const nr=near>.5,v=view()[nr?1:0],m=nr?mapC:mapR;if(!m)return null;const w=ap(M[v].hG,...toUV(m,e.clientX,e.clientY));return w[0]>0&&w[0]<1&&w[1]>0&&w[1]<1?[w[0]*GW,(1-w[1])*GH]:null};
cv.addEventListener('pointerdown',e=>{if(!inside)return;pd={p:onGlass(e),x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture(e.pointerId)});
addEventListener('pointermove',e=>{if(e.pointerType=='mouse'||pd){pt=[(e.clientX/innerWidth-.5)*-1.6,(e.clientY/innerHeight-.5)*1.2]}if(!pd)return;if(Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>8)pd.m=1;if(!pd.m)return;const g=onGlass(e);if(g&&pd.p){const n=Math.ceil(Math.hypot(g[0]-pd.p[0],g[1]-pd.p[1])/4)+1;for(let i=0;i<=n;i++){const x=mix(pd.p[0],g[0],i/n),y=mix(pd.p[1],g[1],i/n);era(F,x,y,17,.8);era(Sx,x,y,17,.8)}drops=drops.filter(d=>Math.hypot(d.x-g[0],d.y-g[1])>16);if(Math.random()<.05)spawn(g[0],g[1]+18,R(7,5))}pd.p=g});
const up=()=>{if(pd&&!pd.m&&pd.p)launch(clamp(pd.p[0]/GW,.05,.95),clamp(pd.p[1]/GH,.06,.6));pd=null};addEventListener('pointerup',up);addEventListener('pointercancel',()=>pd=null);
document.addEventListener('visibilitychange',()=>{if(AC&&!playing)document.hidden?AC.suspend():AC.resume();last=performance.now()});
// ---- go ----
(async()=>{size();try{const[a,b]=await Promise.all([img('city'),img('cityfar'),load(view()[0]),Promise.race([Promise.all(['منى','٢٠٢٧'].map(t=>document.fonts.load('700 100px "Aref Ruqaa"',t))),new Promise(r=>setTimeout(r,5000))]).catch(()=>0)]);
 tCity=tex(a,1);tFar=tex(b,1);tLab=tex(label(),1);lettering();ready=true;last=performance.now();$('enter').disabled=false;$('enter').textContent='ادخلي يا منى';load(view()[1])}catch(e){console.error(e);$('introT').textContent='ما اكتمل التحميل، تأكدي من النت وحدّثي الصفحة';$('enter').remove()}})();
requestAnimationFrame(frame);
window.__room={yt:()=>yt&&yt.getPlayerState?{s:yt.getPlayerState(),t:yt.getCurrentTime(),d:yt.getDuration(),id:yt.getVideoData().video_id}:null,state:()=>({cur,arm,armGo,near,lamp,playing,q,slow,drops:drops.length,write}),show,skip:()=>{write=2.2}};
})();

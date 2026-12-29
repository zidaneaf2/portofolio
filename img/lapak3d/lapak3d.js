/* Adegan 3D lapak Pusat Jajanan Aa Jidun. WebGL 1 polos, tanpa pustaka. Dimuat setelah halaman tampil.
   Lapak3D(kanvas, {dasar, siap, gagal, kemajuan, paksa}) -> {waktu(t), etalase(b), geser(dx,dy), jalan(b), mutu()} */
window.Lapak3D=function(cv,op){
"use strict";
var gl=null,o={alpha:false,antialias:true,powerPreference:"high-performance",failIfMajorPerformanceCaveat:!op.paksa,preserveDrawingBuffer:!!op.simpan};
try{gl=cv.getContext("webgl",o)||cv.getContext("experimental-webgl",o)}catch(e){}
if(!gl||gl.getParameter(gl.MAX_VERTEX_ATTRIBS)<10||gl.getParameter(gl.MAX_TEXTURE_SIZE)<2048){op.gagal("webgl");return null}
var T=0,E=0,Ey=.3,mauE=0,yaw=0,pit=0,vy=0,jalan=true,mati=false,waktu0=0,D=null,tex={},P={},G=[],JO=null,JT=null,gerak={},lampu=[],W=1,H=1,rasio=1,batas=1;
var aniso=gl.getExtension("EXT_texture_filter_anisotropic")||gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
/* ---------- muat */
var vr=op.versi?"?v="+op.versi:"",sisa=0,total=0,rusak=false;
function selesai(){sisa--;if(op.kemajuan)op.kemajuan(1-sisa/total);if(!sisa&&!rusak){try{susun()}catch(e){rusak=true;op.gagal("susun "+e.message)}}}
function rugi(k){if(!rusak){rusak=true;op.gagal(k)}}
function gambar(n,f){total++;sisa++;var i=new Image();i.onload=function(){f(i);selesai()};i.onerror=function(){rugi(n)};i.src=op.dasar+n+vr}
function tekstur(i,ulang,unit,mip){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);var w=ulang?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);if(mip!==false){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4)}
 else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t}
function potong(i,x,w){var c=document.createElement("canvas");c.width=c.height=512;c.getContext("2d").drawImage(i,x,0,w,i.height,0,0,512,512);return c}
gambar("atlas.jpg",function(i){tex.atlas=tekstur(i)});gambar("lantai.jpg",function(i){tex.aspal=tekstur(potong(i,0,512),true);tex.paving=tekstur(potong(i,512,512),true)});
gambar("kain.jpg",function(i){tex.kain=tekstur(i,true)});gambar("daun.png",function(i){tex.daun=tekstur(i)});
[0,1,2].forEach(function(s){gambar("lm"+s+".jpg",function(i){tex["lm"+s]=tekstur(i,false,0,false)})});
total++;sisa++;var x=new XMLHttpRequest();x.open("GET",op.dasar+"lapak3d.json"+vr);x.responseType="arraybuffer";x.onload=function(){if(x.status!==200||!x.response)return rugi("data");D=x.response;selesai()};x.onerror=function(){rugi("data")};x.send();
/* ---------- shader */
var UMUM="precision highp float;",
 VS0=UMUM+"uniform mat4 V;uniform vec3 M,lo,hi,w,sk,sun;uniform float t;varying vec3 vL,vN,vP;varying vec4 vK;vec3 q(vec3 c,float s){return c*c*s;}",
 FS0=UMUM+"uniform vec3 M,kabut,sun,csun,w,amb;uniform float rapat,eks;varying vec3 vL,vN,vP;varying vec4 vK;"+
 "vec3 lin(vec3 c){return c*c*(.6*c+.4);}"+
 "vec3 akhir(vec3 c){float d=length(vP-M);float f=1.-exp(-max(0.,d-7.)*rapat);c=mix(c,kabut,f);c*=eks;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}"+
 "float acak(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}";
function prog(n,v,f){function s(k,c){var h=gl.createShader(k);gl.shaderSource(h,c);gl.compileShader(h);return h}
 var p=gl.createProgram();gl.attachShader(p,s(gl.VERTEX_SHADER,v));gl.attachShader(p,s(gl.FRAGMENT_SHADER,f));
 ["aP","aN","aC","a0","a1","a2","aK","aU","aV"].forEach(function(a,i){gl.bindAttribLocation(p,i,a)});gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(n+": "+(gl.getProgramInfoLog(p)||"")+gl.getShaderInfoLog(gl.getAttachedShaders(p)[0])+gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]));
 var u={},c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(var i=0;i<c;i++){var a=gl.getActiveUniform(p,i).name;u[a.replace("[0]","")]=gl.getUniformLocation(p,a)}P[n]={p:p,u:u}}
function shader(){
 var A="attribute vec3 aP,aN,aC,a0,a1,a2,aK;attribute vec2 aU,aV;varying vec3 vC;varying vec2 vU,vV;";
 prog("benda",VS0+A+"uniform vec2 O[24];uniform mat4 R;uniform float g;uniform vec3 G0,G1;"+
  "void main(){vec3 p=lo+aP*(hi-lo);vec3 n=aN;vec2 o=O[int(aK.z*63.75+.5)];"+
  "if(o.y!=0.){float h=max(0.,p.z-.85);p.x+=o.y*h*h*(.075*sin(t*.8+o.y*37.)+.03*sin(t*1.9+o.y*91.));p.y+=o.y*h*h*.04*sin(t*.53+o.y*53.);}"+
  "p=(R*vec4(p,1.)).xyz;n=(R*vec4(n,0.)).xyz;vP=p;vN=n;vC=aC;vU=aU/16384.;vV=aV/16384.;vK=vec4(floor(aK.x*4.25+.5),aK.y,o.x,0.);"+
  "vL=g>.5?(.55+.45*n.z)*G0+max(0.,-dot(n,sun))*G1:q(a0,sk.x)*w.x+q(a1,sk.y)*w.y+q(a2,sk.z)*w.z;gl_Position=V*vec4(p,1.);}",
  FS0+"varying vec3 vC;varying vec2 vU,vV;uniform sampler2D A,K;"+
  "void main(){if(vK.z<.995&&acak(gl_FragCoord.xy)>=vK.z)discard;vec3 c=lin(vC);if(vK.x<.5)c*=lin(texture2D(A,vU).rgb);else{vec3 m=texture2D(K,vU*1.35).rgb;if(vK.x<1.5)c=mix(c*.75,vec3(.62,.44,.24),m.r*.75);else if(vK.x<2.5)c=mix(c,vec3(.78,.74,.66),m.g*.62);else c*=1.-.55*m.b;}"+
  "vec3 N=normalize(vN),E=normalize(M-vP);if(dot(N,E)<0.)N=-N;float k=vK.y,l=dot(vL,vec3(.35,.45,.2));float f=pow(1.-max(0.,dot(N,E)),4.);"+
  "vec3 h=normalize(E-sun);float s=pow(max(0.,dot(N,h)),8.+90.*k)*(.3+2.2*k)*k;vec3 r=c*(vL+amb*.075)+l*(f*.35*k+f*.05)*mix(amb,vL,.5)+s*csun*min(1.,l*1.2);gl_FragColor=vec4(akhir(r),1.);}");
 prog("lantai",VS0+A+"void main(){vec3 p=lo+aP*(hi-lo);vP=p;vN=aN;vC=aC;vU=aU/512.;vV=aV/16384.;vK=vec4(aK.z*63.75,0.,1.,0.);vL=q(a0,sk.x)*w.x+q(a1,sk.y)*w.y+q(a2,sk.z)*w.z;gl_Position=V*vec4(p,1.);}",
  FS0+"varying vec3 vC;varying vec2 vU,vV;uniform sampler2D A,K,L0,L1;uniform vec2 wl;uniform vec2 sl;"+
  "void main(){vec3 a=vK.x>.5?texture2D(K,vU).rgb:texture2D(A,vU).rgb;vec3 b=vK.x>.5?texture2D(K,vU*.171).rgb:texture2D(A,vU*.171).rgb;vec3 c=lin(a)*(.45+1.45*b.g);vec3 l=vL;if(vV.x>.0001){vec3 x=texture2D(L0,vV).rgb,y=texture2D(L1,vV).rgb;l=x*x*sl.x*wl.x+y*y*sl.y*wl.y;}"+
  "vec3 E=normalize(M-vP);float f=pow(1.-max(0.,E.z),5.);vec3 r=c*l+f*.10*amb+w.x*l*l*.02;gl_FragColor=vec4(akhir(r),1.);}");
 prog("peta",VS0+A+"void main(){vec3 p=lo+aP*(hi-lo);vP=p;vN=aN;vC=aC;vU=aU/16384.;vV=aV/16384.;vK=vec4(0.);vL=vec3(1.);gl_Position=V*vec4(p,1.);}",
  FS0+"varying vec3 vC;varying vec2 vU,vV;uniform sampler2D A,L0,L1;uniform vec2 wl,sl;"+
  "void main(){vec3 c=lin(vC)*lin(texture2D(A,vV).rgb);vec3 x=texture2D(L0,vU).rgb,y=texture2D(L1,vU).rgb;vec3 l=x*x*sl.x*wl.x+y*y*sl.y*wl.y;gl_FragColor=vec4(akhir(c*l),1.);}");
 prog("daun",VS0+A+"void main(){vec3 p=lo+aP*(hi-lo);p.xy+=.035*sin(t*vec2(1.1,.9)+p.yx*1.7+p.z);vP=p;vN=aN;vC=aC;vU=aU/16384.;vV=aV/16384.;vK=vec4(0.);vL=q(a0,sk.x)*w.x+q(a1,sk.y)*w.y+q(a2,sk.z)*w.z;gl_Position=V*vec4(p,1.);}",
  FS0+"varying vec2 vU;uniform sampler2D A;void main(){vec4 a=texture2D(A,vU);vec3 E=normalize(M-vP);if(a.a*smoothstep(.04,.30,abs(dot(normalize(vN),E)))<.40)discard;vec3 c=lin(a.rgb)*1.5;vec3 r=c*(vL*.85+amb*.35)+c*vec3(.9,1.,.4)*csun*.25*max(0.,dot(normalize(M-vP),sun)+.4);gl_FragColor=vec4(akhir(r),1.);}");
 var J=VS0+"attribute vec3 aP;attribute vec4 aN,aC,a0,a1,a2;attribute vec2 aK,aU;varying vec4 vC;varying vec2 vU;uniform float T;"+
  "void main(){vec3 p=aP;float a=smoothstep(aK.x,aK.x+.045,T),b=1.-smoothstep(aK.y,aK.y+.05,T);if(aK.x<=0.)a=1.;p.z+=(1.-a)*.16+(1.-b)*.16;vP=p;vN=aN.xyz;vC=aC;vU=aU;vK=vec4(aN.w,0.,a*b,0.);vL=q(a0.rgb,sk.x)*w.x+q(a1.rgb,sk.y)*w.y+q(a2.rgb,sk.z)*w.z;gl_Position=a*b<=.002?vec4(2.,2.,2.,1.):V*vec4(p,1.);}";
 prog("jajan",J,FS0+"varying vec4 vC;varying vec2 vU;uniform sampler2D A;void main(){if(vK.z<.995&&acak(gl_FragCoord.xy)>=vK.z)discard;vec3 c=lin(vC.rgb)*lin(texture2D(A,vU).rgb)*1.12;vec3 N=normalize(vN),h=normalize(normalize(M-vP)-sun);float s=pow(max(0.,dot(N,h)),30.)*vK.x*.5;gl_FragColor=vec4(akhir(c*vL*vC.a+s*csun*vL),1.);}");
 prog("mika",J,FS0+"varying vec4 vC;varying vec2 vU;void main(){vec3 N=normalize(vN),E=normalize(M-vP);float d=abs(dot(N,E)),f=pow(1.-d,3.);vec3 R=reflect(-E,N);float l=dot(vL,vec3(.35,.45,.2));"+
  "float s=pow(max(0.,dot(R,-sun)),70.);float jd=smoothstep(.55,.75,R.z)*(.5+.5*sin(R.x*7.+R.y*5.));float a=vC.a*(.55+.45*f)+f*.32;vec3 c=lin(vC.rgb)*vL*1.05+amb*(f*.35+jd*.10*vK.x);float k=min(1.,l*1.5)*s*1.6;"+
  "a=clamp(a+jd*.07*vK.x+k,0.,.92)*vK.z;gl_FragColor=vec4(akhir(c+csun*k),a);}");
 prog("langit",UMUM+"attribute vec3 aP;varying vec2 v;void main(){v=aP.xy;gl_Position=vec4(aP.xy,.99999,1.);}",
  UMUM+"varying vec2 v;uniform vec3 X,Y,Z,w,sun;uniform float t,eks;float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.98,78.2)),dot(i+vec2(1.,0.),vec2(12.98,78.2)),dot(i+vec2(0.,1.),vec2(12.98,78.2)),dot(i+1.,vec2(12.98,78.2))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}"+
  "void main(){vec3 d=normalize(Z+X*v.x+Y*v.y);float h=clamp(d.z,0.,1.),g=pow(1.-h,3.);vec2 c=d.xy/(d.z+.22)*1.6+t*.006;float k=n1(c)*.55+n1(c*2.3)*.28+n1(c*5.1)*.17;"+
  "vec3 a=mix(vec3(.012,.022,.065),vec3(.085,.075,.12),g)+vec3(.16,.07,.03)*pow(1.-h,9.)*max(0.,d.y);float st=step(.9985,fract(sin(dot(floor(d.xz*260.),vec2(12.9,78.2)))*43758.5));a+=st*.35*h;"+
  "vec3 b=mix(vec3(.52,.66,.86),vec3(1.05,.97,.86),g*.75+.25)+vec3(.35,.2,.08)*pow(max(0.,dot(d,-sun)),6.);b=mix(b,vec3(1.06,1.,.94),smoothstep(.42,.75,k)*.55);"+
  "vec3 e=mix(vec3(.24,.46,.82),vec3(.80,.88,.95),g);e=mix(e,vec3(1.05,1.05,1.04),smoothstep(.45,.72,k)*.8);vec3 r=(a*w.x+b*w.y+e*w.z)*eks;r=(r*(2.51*r+.03))/(r*(2.43*r+.59)+.14);gl_FragColor=vec4(pow(clamp(r,0.,1.),vec3(.4545)),1.);}");
 prog("pendar",UMUM+"attribute vec3 aP;attribute vec2 aU;uniform mat4 V;uniform vec3 c,X,Y;uniform vec2 s;varying vec2 v;void main(){v=aU;gl_Position=V*vec4(c+X*aU.x*s.x+Y*aU.y*s.y+aP*0.,1.);}",
  UMUM+"varying vec2 v;uniform vec4 k;uniform float inti;void main(){float r=length(v);if(r>1.)discard;float a=pow(1.-r,2.6)*.55+inti*smoothstep(.10,.05,r)*1.4;gl_FragColor=vec4(k.rgb*a*k.a,a*k.a*inti*0.+k.a*(1.-inti)*(1.-smoothstep(.2,1.,r)));}");
}
/* ---------- susun data */
function urai(e){function a16(r){var s=new Uint16Array(D,awal+r[0],r[1]),v=0,h=new Uint16Array(r[1]);for(var i=0;i<r[1];i++){v=(v+s[i])&65535;h[i]=v}return h}
 function a8(r){var s=new Uint8Array(D,awal+r[0],r[1]),v=0,h=new Uint8Array(r[1]);for(var i=0;i<r[1];i++){v=(v+s[i])&255;h[i]=v}return h}
 var n=e.n,S=36,B=new ArrayBuffer(n*S),u8=new Uint8Array(B),u16=new Uint16Array(B),p=e.p.map(a16),b=e.b.map(a8),u=e.u.map(a16),v=e.v?e.v.map(a16):null,k,j;
 /* 0 pos u16x3 | 8 nrm | 12 col | 16 L0 | 20 L1 | 24 L2 | 28 uv | 32 uv2  -- kode diselipkan di byte ke-4 */
 for(var i=0;i<n;i++){for(k=0;k<3;k++)u16[i*18+k]=p[k][i];for(j=0;j<5;j++)for(k=0;k<3;k++)u8[i*S+8+j*4+k]=b[j*3+k][i];
  u16[i*18+3]=0;u8[i*S+11]=b[15][i];u8[i*S+15]=b[16][i];u8[i*S+19]=b[17][i];for(k=0;k<2;k++){u16[i*18+14+k]=u[k][i];u16[i*18+16+k]=v?v[k][i]:0}}
 return {n:n,vb:buf(gl.ARRAY_BUFFER,B),kb:buf(gl.ARRAY_BUFFER,kode(b,n)),ib:buf(gl.ELEMENT_ARRAY_BUFFER,a16(e.i)),ni:e.i[1]}}
function kode(b,n){var a=new Uint8Array(n*4);for(var i=0;i<n;i++){a[i*4]=b[15][i];a[i*4+1]=b[16][i];a[i*4+2]=b[17][i]}return a}
function buf(k,d){var b=gl.createBuffer();gl.bindBuffer(k,b);gl.bufferData(k,d,gl.STATIC_DRAW);return b}
var awal=0,Hd=null,quad,quad2;
function susun(){
 var n=new DataView(D).getUint32(0,true),s=new Uint8Array(D,4,n),t="";for(var i=0;i<n;i+=8192)t+=String.fromCharCode.apply(null,s.subarray(i,Math.min(n,i+8192)));
 Hd=JSON.parse(t);awal=4+n;shader();
 Hd.b.forEach(function(b){var r={nama:b.nama,jenis:b.jenis,m:b.m.map(function(e){return urai(e)})};if(b.jenis==="gerak")gerak[b.nama]=r;else G.push(r)});
 jajanan();D=null;quad=buf(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]));quad2=buf(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]));
 for(i=0;i<9;i++)gl.disableVertexAttribArray(i);
 waktu0=performance.now();op.siap(api);requestAnimationFrame(putar)}
/* jajanan: wadah dibangun di sini supaya unduhannya kecil */
function jajanan(){
 var h=Hd.jj,R=new Float32Array(D,awal+h.d[0],h.d[1]),C=new Uint8Array(D,awal+h.c[0],h.c[1]),N=h.n,ur=[],i,k;for(i=0;i<N;i++)ur.push(i);ur.sort(function(a,b){return R[b*7+2]-R[a*7+2]||R[a*7+3]-R[b*7+3]});
 function Kum(){return {v:[],f:[],n:0}}var A=Kum(),B=Kum();
 function uvk(n,u,v){var q=Hd.uv[n];return [(q[0]+3+u*(q[2]-6))/2048,1-(q[1]+3+(1-v)*(q[3]-6))/2048]}
 function isi(K){var nv=K.n,S=44,b=new ArrayBuffer(nv*S),f=new Float32Array(b),u=new Uint8Array(b),s=new Int8Array(b);for(var i=0;i<nv;i++){var e=K.v[i],o=i*11,p=i*S;f[o]=e[0];f[o+1]=e[1];f[o+2]=e[2];
  s[p+12]=e[3]*127;s[p+13]=e[4]*127;s[p+14]=e[5]*127;s[p+15]=e[6]*127;for(var k=0;k<4;k++)u[p+16+k]=e[7][k];for(k=0;k<9;k++)u[p+20+k+(k/3|0)]=e[8][k];f[o+8]=0;f[o+8]=e[9];f[o+9]=e[10];var h=new Uint16Array(b,p+40,2);h[0]=e[11]*65535;h[1]=e[12]*65535}
  return {vb:buf(gl.ARRAY_BUFFER,b),ib:buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(K.f)),ni:K.f.length,n:nv}}
 var c,s0,X,Y,Z,m,q,La,Ls;
 function cah(nz,z){/* campur cahaya atas dan sisi */var r=[],a=Math.max(0,nz),g=.62+.38*Math.min(1,z);for(var k=0;k<3;k++)for(var j=0;j<3;j++)r.push(Math.min(255,(La[k*6+j]*a+Ls[k*6+3+j]*(1-a))*(nz>.9?1:g)));return r}
 function t(K,x,y,z,nx,ny,nz,kl,col,uv,zr){K.v.push([X+x*c-y*s0,Y+x*s0+y*c,Z+z,nx*c-ny*s0,nx*s0+ny*c,nz,kl,col,cah(nz,zr===undefined?1:zr),m,q,uv[0],uv[1]]);return K.n++}
 function muka(K,a,b,d,e){K.f.push(a,b,d,a,d,e)}
 var PU=uvk("putih",.5,.5),putih=[255,255,255,255];
 function balok(K,L,W,z0,z1,atas,sisi,col,cs,tir){var l=L/2,w=W/2,a=tir||.94,i,v=[],P=[[-1,-1],[1,-1],[1,1],[-1,1]],U=[[0,0],[1,0],[1,1],[0,1]];
  for(i=0;i<4;i++)v.push(t(K,P[i][0]*l,P[i][1]*w,z1,0,0,1,.5,col,atas?uvk(atas,U[i][0],U[i][1]):PU));muka(K,v[0],v[1],v[2],v[3]);
  for(i=0;i<4;i++){var j=(i+1)%4,p=P[i],r=P[j],nx=(p[0]+r[0])/2,ny=(p[1]+r[1])/2,e=(p[0]===r[0])?.7:1,g=sisi?function(u,v){return uvk(sisi,u*e,v)}:function(){return PU};
   var a0=t(K,p[0]*l*a,p[1]*w*a,z0,nx,ny,0,.3,cs,g(0,0),0),a1=t(K,r[0]*l*a,r[1]*w*a,z0,nx,ny,0,.3,cs,g(1,0),0),a2=t(K,r[0]*l,r[1]*w,z1,nx,ny,0,.3,cs,g(1,1)),a3=t(K,p[0]*l,p[1]*w,z1,nx,ny,0,.3,cs,g(0,1));muka(K,a0,a1,a2,a3)}}
 function cincin(K,lap,kasar){/* lap: [setengah p, setengah l, z, nz, alfa, sudut] ; kotak bersudut tumpul 8 titik */
  var pr=null,k,i;for(k=0;k<lap.length;k++){var r=lap[k],cr=r[5],v=[],Q=[[1,-1+0],[1,1],[-1,1],[-1,-1]];
   for(i=0;i<4;i++){var sx=Q[i][0],sy=Q[i][1],o=i%2;var p1=o?[sx*r[0],sy*(r[1]-cr)]:[sx*(r[0]-cr),sy*r[1]],p2=o?[sx*(r[0]-cr),sy*r[1]]:[sx*r[0],sy*(r[1]-cr)],hz=Math.sqrt(Math.max(0,1-r[3]*r[3]));
    v.push(t(K,p1[0],p1[1],r[2],(o?sx*.92:sx*.39)*hz,(o?sy*.39:sy*.92)*hz,r[3],r[6]||0,[r[7]||240,r[7]||242,r[7]||242,r[4]],PU));v.push(t(K,p2[0],p2[1],r[2],(o?sx*.39:sx*.92)*hz,(o?sy*.92:sy*.39)*hz,r[3],r[6]||0,[r[7]||240,r[7]||242,r[7]||242,r[4]],PU))}
   if(pr)for(i=0;i<8;i++)muka(K,pr[i],pr[(i+1)%8],v[(i+1)%8],v[i]);pr=v}
  for(i=1;i<7;i++)K.f.push(pr[0],pr[i],pr[i+1])}
 function bubut(K,pr,n){var a,b,p0=null;for(a=0;a<pr.length;a++){var r=pr[a],v=[];for(b=0;b<n;b++){var g=b*6.2832/n;v.push(t(K,r[0]*Math.cos(g),r[0]*Math.sin(g),r[1],Math.cos(g)*(1-Math.abs(r[2])),Math.sin(g)*(1-Math.abs(r[2])),r[2],.8,r[3],PU))}if(p0&&!r[4])for(b=0;b<n;b++)muka(K,p0[b],p0[(b+1)%n],v[(b+1)%n],v[b]);p0=v}for(b=1;b<n-1;b++)K.f.push(p0[0],p0[b],p0[b+1])}
 for(var z=0;z<N;z++){i=ur[z];var j=h.jenis[R[i*7]|0],a=R[i*7+4]*Math.PI/180,L=j[1],w=j[2],hh=j[3],jn=j[6];c=Math.cos(a);s0=Math.sin(a);X=R[i*7+1];Y=R[i*7+2];Z=R[i*7+3];m=R[i*7+5];q=R[i*7+6];La=Ls=C.subarray(i*18,i*18+18);
  if(jn==="kotak"){balok(A,L*.93,w*.93,.002,hh*.80,j[4]==="putih"?null:j[4],j[5],[255,255,255,255],[235,235,235,255],.90);
   cincin(B,[[L*.445,w*.44,.001,0,26,.012],[L*.485,w*.48,hh*.84,0,30,.014],[L*.515,w*.515,hh*.86,0,150,.016],[L*.515,w*.515,hh*.93,.5,150,.016],[L*.47,w*.465,hh*.94,.8,70,.016,1],[L*.45,w*.44,hh,.9,60,.016,1],[L*.44,w*.43,hh,1,16,.016,1]])}
  else if(jn==="bento"){balok(A,L,w,0,hh*.62,j[4],"nasisisi",[255,255,255,255],[255,255,255,255],.88);
   cincin(B,[[L*.505,w*.505,hh*.60,.2,120,.014],[L*.505,w*.505,hh*.68,.5,110,.014],[L*.455,w*.445,hh*.97,.5,40,.016],[L*.44,w*.43,hh,1,20,.016,1]])}
  else if(jn==="mika"){balok(A,L*.86,w*.84,.003,hh*.74,j[4],j[5],[255,255,255,255],[230,230,230,255],.96);
   cincin(B,[[L*.46,w*.45,0,0,36,.014],[L*.50,w*.50,hh*.45,.1,90,.014],[L*.50,w*.50,hh*.5,.4,90,.014],[L*.45,w*.44,hh*.86,.45,44,.02],[L*.38,w*.36,hh,.8,40,.02,1],[L*.36,w*.34,hh,1,14,.02,1]])}
  else if(jn==="botol"){bubut(A,[[.0135,.176,0,[24,52,150,255]],[.0135,.197,.4,[34,66,176,255]],[.011,.199,1,[34,66,176,255]]],8);bubut(A,[[.0308,.066,0,[52,110,184,255]],[.0308,.074,0,[52,110,184,255]],[.0308,.075,0,[232,240,246,255]],[.0308,.104,0,[232,240,246,255]],[.0308,.105,0,[52,110,184,255]],[.0308,.112,0,[52,110,184,255]]],9);
   bubut(B,[[.027,0,0,[190,220,236,120]],[.031,.01,0,[196,226,240,95]],[.030,.06,0,[200,228,242,90]],[.031,.12,0,[206,232,244,90]],[.028,.145,.5,[214,236,246,110]],[.013,.170,.6,[220,240,248,120]],[.0125,.178,0,[220,240,248,110]]],9)}
  else{bubut(A,[[.023,0,0,[214,168,138,255]],[.027,.01,0,[232,190,162,255]],[.027,.075,0,[238,200,174,255]],[.013,.115,.5,[242,214,194,255]],[.013,.126,0,[242,214,194,255]]],8);bubut(A,[[.016,.124,0,[236,236,232,255]],[.016,.146,.4,[250,250,248,255]],[.013,.149,1,[250,250,248,255]]],8)}}
 JO=isi(A);JT=isi(B)}
/* ---------- matriks + kamera */
function kali(a,b){var r=new Float32Array(16),i,j;for(i=0;i<4;i++)for(j=0;j<4;j++)r[i*4+j]=a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3];return r}
function sat(a){var l=Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
function sil(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
/* [waktu, posisi, arah pandang, fov] : potret, lalu lanskap */
var KP=[[0,[-1.5,-4.8,1.55],[.44,1.3,1.78],58],[.45,[-.95,-4.6,1.8],[.58,1.9,1.62],58],[.95,[.44,-3.9,1.95],[.60,2.6,1.50],58],[1.25,[.22,-1.75,1.84],[.66,3.0,1.0],58],[1.6,[.62,-.95,1.87],[.60,3.0,.82],58],[2,[.86,-.42,1.90],[.44,3.0,.66],60]],
 KL=[[0,[-3.0,-3.9,1.55],[.6,1.8,1.42],46],[.45,[-1.9,-4.6,1.8],[.8,2.2,1.45],46],[.95,[-.3,-4.0,2.0],[.8,2.6,1.42],46],[1.25,[-.5,-1.9,1.86],[.72,2.8,1.05],48],[1.6,[.3,-1.0,1.87],[.62,2.8,.9],50],[2,[.8,-.5,1.90],[.45,2.8,.8],52]];
function kunci(K,t){var i=0;while(i<K.length-2&&t>K[i+1][0])i++;function f(j){return K[Math.max(0,Math.min(K.length-1,j))]}
 var a=f(i),b=f(i+1),u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));function h(g){var p0=g(f(i-1)),p1=g(a),p2=g(b),p3=g(f(i+2)),d=b[0]-a[0],m1=(p2-p0)/((b[0]-f(i-1)[0])||1)*d,m2=(p3-p1)/((f(i+2)[0]-a[0])||1)*d,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*p1+(u3-2*u2+u)*m1+(-2*u3+3*u2)*p2+(u3-u2)*m2}
 var r=[];[0,1,2].forEach(function(k){r.push(h(function(q){return q[1][k]}))});[0,1,2].forEach(function(k){r.push(h(function(q){return q[2][k]}))});r.push(h(function(q){return q[3]}));return r}
var kam={};
function kamera(t){
 var pt=op.bawah&&W/H<1,fb=pt?Math.min(.45,op.bawah()/H):0,ft=pt?78/H:0,sk=1-fb-ft,as=W/(H*sk),pk=pt?Math.max(1,as/.66):1,ge=fb-ft-(pk-1)*.24*(1-E),ls=pt?0:Math.max(0,Math.min(1,(as-.62)/.6)),a=kunci(KP,T),b=kunci(KL,T),q=a.map(function(v,i){return v+(b[i]-v)*ls}),e=E*E*(3-2*E),y=Ey,z=1.18+.10*Math.sin(y*1.1),
  m=[.60+.10*Math.sin(y*.9),y-.62,z+.10,.66+.05*Math.sin(y*.9+.6),y+.42,.80,as>1?46:56];
 if(op.kam)q=op.kam.slice();var l=e>0?.34*Math.sin(Math.PI*e):0;
 q=q.map(function(v,i){return v+(m[i]-v)*e});q[2]+=l*.5;
 var p=[q[0],q[1],q[2]],d=[q[3]-q[0],q[4]-q[1],q[5]-q[2]],yy=yaw*(1-e*.5),pp=pit,r=Math.sqrt(dot(d,d));
 if(jalan&&!op.kam){yy+=.012*Math.sin(t*.31);pp+=.006*Math.sin(t*.43)}
 /* putar kamera mengelilingi titik pandang */var pv=[p[0]+d[0]*.62,p[1]+d[1]*.62,p[2]+d[2]*.62],u=[p[0]-pv[0],p[1]-pv[1],p[2]-pv[2]],c=Math.cos(yy),s=Math.sin(yy);u=[u[0]*c-u[1]*s,u[0]*s+u[1]*c,u[2]+pp*r*.6];d=[d[0]*c-d[1]*s,d[0]*s+d[1]*c,d[2]-pp*r*.9];
 p=[pv[0]+u[0],pv[1]+u[1],Math.max(.5,pv[2]+u[2])];
 var f=sat(d),x=sat(sil(f,[0,0,1])),yv=sil(x,f),n=e>.3?.06:.15,fr=130,g=1/Math.tan(q[6]*Math.PI/360)*pk;
 var V=new Float32Array([x[0],yv[0],-f[0],0,x[1],yv[1],-f[1],0,x[2],yv[2],-f[2],0,-dot(x,p),-dot(yv,p),dot(f,p),1]),Q=new Float32Array([g/as,0,0,0,0,g*sk,0,0,0,-ge,(fr+n)/(n-fr),-1,0,0,2*fr*n/(n-fr),0]);
 var ty=1/(g*sk);kam={M:p,V:kali(Q,V),X:x,Y:yv,Z:f,L:[f[0]-yv[0]*ge*ty,f[1]-yv[1]*ge*ty,f[2]-yv[2]*ge*ty],tx:as/g,ty:ty}}
/* ---------- gambar */
function campur(a,b,c,w){return [0,1,2].map(function(k){return a[k]*w[0]+b[k]*w[1]+c[k]*w[2]})}
function pakai(n,w,t){var p=P[n],u=p.u;gl.useProgram(p.p);gl.uniformMatrix4fv(u.V,false,kam.V);
 function v3(k,a){if(u[k])gl.uniform3fv(u[k],a)}v3("M",kam.M);v3("lo",Hd.lo);v3("hi",Hd.hi);v3("w",w);v3("sk",Hd.sk);v3("sun",S.sun);v3("csun",S.csun);v3("kabut",S.kabut);v3("amb",S.amb);
 if(u.t)gl.uniform1f(u.t,t);if(u.rapat)gl.uniform1f(u.rapat,S.rapat);if(u.eks)gl.uniform1f(u.eks,S.eks);if(u.T)gl.uniform1f(u.T,T);return u}
function unit(u,k,i,x){if(u[k]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(u[k],i)}}
var nyala=[];function atr(l){for(var i=0;i<9;i++){var h=l.indexOf(i)>=0;if(h!==!!nyala[i]){nyala[i]=h;gl[h?"enableVertexAttribArray":"disableVertexAttribArray"](i)}}}
function lukis(m){var u=gl.UNSIGNED_BYTE,b=gl.BYTE,S=36;atr([0,1,2,3,4,5,6,7,8]);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.vertexAttribPointer(0,3,gl.UNSIGNED_SHORT,true,S,0);gl.vertexAttribPointer(1,3,b,true,S,8);
 [[2,12],[3,16],[4,20],[5,24]].forEach(function(q){gl.vertexAttribPointer(q[0],3,u,true,S,q[1])});gl.vertexAttribPointer(7,2,gl.SHORT,false,S,28);gl.vertexAttribPointer(8,2,gl.SHORT,false,S,32);
 gl.bindBuffer(gl.ARRAY_BUFFER,m.kb);gl.vertexAttribPointer(6,3,u,true,4,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.ni,gl.UNSIGNED_SHORT,0)}
function lukisJ(m){var S=44,u=gl.UNSIGNED_BYTE;atr([0,1,2,3,4,5,6,7]);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.vertexAttribPointer(0,3,gl.FLOAT,false,S,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,S,12);gl.vertexAttribPointer(2,4,u,true,S,16);gl.vertexAttribPointer(3,4,u,true,S,20);gl.vertexAttribPointer(4,4,u,true,S,24);gl.vertexAttribPointer(5,4,u,true,S,28);
 gl.vertexAttribPointer(6,2,gl.FLOAT,false,S,32);gl.vertexAttribPointer(7,2,gl.UNSIGNED_SHORT,true,S,40);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.ni,gl.UNSIGNED_SHORT,0)}
var S={},ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),OR=new Float32Array(48);
function hal(x){return x*x*(3-2*x)}function jepit(x){return x<0?0:x>1?1:x}
function kehadiran(st,k){/* orang muncul dan pergi bergiliran di antara waktu */var a=0,g=.045*(k%5);[0,1,2].forEach(function(s){if(st.indexOf(s)<0)return;var kiri=st.indexOf(s-1)>=0?0:.46+g,kanan=st.indexOf(s+1)>=0?0:.36+g,d=T-s;
  var v=d<0?(st.indexOf(s-1)>=0?1:jepit((kiri+d+.10)/.16)):(st.indexOf(s+1)>=0?1:jepit((kanan-d+.10)/.16));if(Math.abs(d)<=1)a=Math.max(a,v)});return a}
var RK=[["P1",-4.7,1,7.2,0],["P2",-3.15,-1,6.4,.35],["P2",-5.6,1,8.3,.55],["P1",-3.6,-1,7.4,.8]];
function bingkai(ms){
 var t=(ms-waktu0)/1000,w=[Math.max(0,1-T),1-Math.abs(T-1),Math.max(0,T-1)],i;kamera(t);
 S.sun=sat(campur([.3,.75,-.5],[.45,.75,-.43],[.30,.12,-1],w));S.csun=campur([0,0,0],[2.2,1.65,1.05],[2.1,2.0,1.8],w);S.kabut=campur([.030,.034,.065],[.96,.88,.76],[.80,.85,.89],w);S.amb=campur([.03,.045,.10],[.85,.82,.78],[.85,.95,1.05],w);
 S.rapat=.010*w[0]+.0068*w[1]+.0045*w[2];S.eks=(2.1*w[0]+1.0*w[1]+.95*w[2])*(1+.22*E);
 gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 var lA=T<1?0:1,lB=T<1?1:2,wl=[T<1?1-T:2-T,T<1?T:T-1],sl=[Hd.sk[lA],Hd.sk[lB]],u;
 Hd.org.forEach(function(o,k){OR[k*2+2]=hal(kehadiran(o[1],k));OR[k*2+3]=o[0].indexOf("mt")===0?0:.7+.06*k});OR[0]=1;OR[1]=0;
 u=pakai("benda",w,t);gl.uniform2fv(u.O,OR);unit(u,"A",0,tex.atlas);unit(u,"K",1,tex.kain);gl.uniformMatrix4fv(u.R,false,ID);gl.uniform1f(u.g,0);
 G.forEach(function(g){if(g.jenis==="benda")g.m.forEach(lukis)});
 gl.uniform1f(u.g,1);gl.uniform3fv(u.G0,S.amb);gl.uniform3fv(u.G1,S.csun);var bay=[];
 var ramai=T<.4?1:T<.7?3:4;for(i=0;i<ramai;i++){var r=RK[i],pj=78,y=((t*r[3]/pj+r[4])%1)*pj-14;if(r[2]<0)y=64-(y+14);var s=r[2],R=new Float32Array([0,s,0,0,-s,0,0,0,0,0,1,0,r[1]+.12*Math.sin(y*.2),y,0,1]);gl.uniformMatrix4fv(u.R,false,R);gerak[r[0]].m.forEach(lukis);bay.push([R[12],y,s])}
 u=pakai("jajan",w,t);unit(u,"A",0,tex.atlas);lukisJ(JO);
 u=pakai("peta",w,t);unit(u,"A",0,tex.atlas);unit(u,"L0",1,tex["lm"+lA]);unit(u,"L1",2,tex["lm"+lB]);gl.uniform2fv(u.wl,wl);gl.uniform2fv(u.sl,sl);G.forEach(function(g){if(g.jenis==="peta")g.m.forEach(lukis)});
 u=pakai("lantai",w,t);unit(u,"A",0,tex.aspal);unit(u,"K",3,tex.paving);unit(u,"L0",1,tex["lm"+lA]);unit(u,"L1",2,tex["lm"+lB]);gl.uniform2fv(u.wl,wl);gl.uniform2fv(u.sl,sl);G.forEach(function(g){if(g.jenis==="lantai")g.m.forEach(lukis)});
 u=pakai("daun",w,t);unit(u,"A",0,tex.daun);G.forEach(function(g){if(g.jenis==="daun")g.m.forEach(lukis)});
 /* langit */gl.depthFunc(gl.LEQUAL);var L=P.langit;gl.useProgram(L.p);atr([0]);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.uniform3fv(L.u.X,kam.X.map(function(v){return v*kam.tx}));gl.uniform3fv(L.u.Y,kam.Y.map(function(v){return v*kam.ty}));gl.uniform3fv(L.u.Z,kam.L);gl.uniform3fv(L.u.w,w);gl.uniform3fv(L.u.sun,S.sun);gl.uniform1f(L.u.t,t);gl.uniform1f(L.u.eks,S.eks);gl.drawArrays(gl.TRIANGLES,0,3);
 /* bayangan motor lewat, mika, pendar lampu */gl.enable(gl.BLEND);gl.depthMask(false);
 L=P.pendar;gl.useProgram(L.p);gl.uniformMatrix4fv(L.u.V,false,kam.V);function sp(c,X,Y,s,k,inti){gl.uniform3fv(L.u.c,c);gl.uniform3fv(L.u.X,X);gl.uniform3fv(L.u.Y,Y);gl.uniform2f(L.u.s,s[0],s[1]);gl.uniform4fv(L.u.k,k);gl.uniform1f(L.u.inti,inti);gl.drawArrays(gl.TRIANGLES,0,6)}
 function mulaiSp(){gl.useProgram(L.p);atr([7]);gl.bindBuffer(gl.ARRAY_BUFFER,quad2);gl.vertexAttribPointer(7,2,gl.FLOAT,false,0,0)}
 mulaiSp();gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);bay.forEach(function(b){sp([b[0]+.1*w[1],b[1],.02],[1,0,0],[0,1,0],[.55,1.15],[0,0,0,.62],0)});
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE);u=pakai("mika",w,t);lukisJ(JT);
 var g0=jepit(1-T*1.9);if(g0>.01){mulaiSp();gl.blendFunc(gl.ONE,gl.ONE);Hd.lampu.forEach(function(p){sp(p,kam.X,kam.Y,[.42,.42],[1,.74,.42,g0],1)});sp([-5.9,15,6.4],kam.X,kam.Y,[1.6,1.6],[1,.62,.26,g0*.8],1);sp([2.2,29,5.5],kam.X,kam.Y,[1.8,1.8],[1,.62,.26,g0*.5],1);
  bay.forEach(function(b){var m=b[2]>0;sp([b[0],b[1]+(m?-.95:.62),m?.63:.9],kam.X,kam.Y,m?[.22,.22]:[.75,.75],m?[1,.1,.06,g0]:[1,.95,.82,g0],1);if(!m)sp([b[0],b[1]-2.2,.03],[1,0,0],[0,1,0],[.8,2.4],[1,.9,.7,g0*.35],0.)})}
 gl.depthMask(true)}
/* ---------- putaran + mutu menyesuaikan */
var lalu=0,ukur=[],fps=0,turun=0,cepat=false,terakhir=0;
function ukuran(){var b=cv.getBoundingClientRect(),w=Math.max(1,b.width),h=Math.max(1,b.height),d=Math.min(window.devicePixelRatio||1,batas)*rasio;W=w;H=h;var x=Math.round(w*d),y=Math.round(h*d);if(cv.width!==x||cv.height!==y){cv.width=x;cv.height=y}}
function putar(ms){if(mati)return;requestAnimationFrame(putar);if(!jalan&&!cepat){lalu=0;return}
 var dt=lalu?Math.min(100,ms-lalu):16;
 if(op.tiap)op.tiap(dt/1000);
 E+=((mauE?1:0)-E)*(1-Math.exp(-dt/420));if(E<.002&&!mauE)E=0;if(E>.998&&mauE)E=1;
 if(E>.5){Ey+=vy*dt/1000;vy*=Math.exp(-dt/500);if(api.luncur)Ey+=dt/1000*.22*api.luncur;if(Ey>5.6){Ey=5.6;api.luncur=-1}if(Ey<.25){Ey=.25;if(api.luncur<0)api.luncur=1}}
 ukuran();bingkai(ms);cepat=false;if(lalu){ukur.push(ms-lalu);if(ukur.length>=45){var s=ukur.slice().sort(function(a,b){return a-b}),md=s[22];fps=1000/(ukur.reduce(function(a,b){return a+b},0)/ukur.length);ukur=[];
  if(!op.tetap){var hem=md>31&&md<36&&s[40]<39; /* mode hemat daya iPhone: dibatasi 30, bukan berat */if(md>23&&!hem&&rasio>.5){rasio=Math.max(.5,rasio*(md>40?.7:.84));turun++}else if(md>60&&rasio<=.5){op.lambat&&op.lambat(fps)}else if(md<17.5&&rasio<1&&turun<3){rasio=Math.min(1,rasio*1.12)}}}}
 lalu=ms}
batas=op.batas||2;
cv.addEventListener("webglcontextlost",function(e){e.preventDefault();mati=true;op.gagal("konteks")});
var api={waktu:function(v){if(v===undefined)return T;T=Math.max(0,Math.min(2,v));cepat=true},etalase:function(b){if(b===undefined)return mauE;mauE=b;if(b&&E<.05){Ey=.3;api.luncur=1}yaw*=.3;pit*=.3},luncur:0,
 geser:function(dx,dy){if(E>.5){Ey=Math.max(.25,Math.min(5.6,Ey-dx*.006));api.luncur=0;vy=-dx*.12}else{yaw=Math.max(-.42,Math.min(.42,yaw-dx*.0042));pit=Math.max(-.08,Math.min(.16,pit+dy*.0016))}cepat=true},
 jalan:function(b){if(b&&!jalan)lalu=0;jalan=b},langsung:function(e,y){E=mauE=e;if(y!==undefined)Ey=y;api.luncur=0},mutu:function(){return {fps:Math.round(fps*10)/10,rasio:rasio,px:cv.width+"x"+cv.height,dpr:window.devicePixelRatio,gpu:(function(){var e=gl.getExtension("WEBGL_debug_renderer_info");return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):""})()}},tutup:function(){mati=true}};
return api};

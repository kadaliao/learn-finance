// 全部着色器。颜色直接按 sRGB 写和混合（像颜料那样叠），不做线性空间换算、不打光。
const NOISE = /* glsl */`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+17.1)*.27+vn(p*4.1+5.3)*.15+vn(p*8.3+9.)*.08;}`
/** 绢、雾、压暗：每种材质最后都走一遍，整幅画才像画在同一块绢上 */
const COMMON = /* glsl */`
precision highp float;
uniform vec3 cameraPosition;uniform sampler2D uMast,uSilk;uniform vec4 uRect;uniform vec2 uRes;uniform vec3 uFog;uniform float uTime,uDim,uDpr;
${NOISE}
vec3 mast(vec2 xz){return texture(uMast,(xz-uRect.xy)*uRect.zw).rgb;}
vec3 silk(){vec2 p=gl_FragCoord.xy/uDpr,q=gl_FragCoord.xy/uRes;float w=texture(uSilk,p/512.).r;float b=.5+.2*sin(q.x*5.3+1.4*sin(q.y*4.1+.7))+.13*sin(q.y*7.+q.x*3.+2.);
 vec3 c=mix(vec3(.735,.535,.272),vec3(.832,.636,.36),clamp(b*.75+q.y*.28,0.,1.));c*=.86+.27*w;vec2 e=abs(q-.5)*2.;c*=1.-.17*pow(max(e.x,e.y),5.);return c;}
vec3 weave(vec3 c){float w=texture(uSilk,gl_FragCoord.xy/uDpr/512.).r;return c*(.9+.2*w);}
vec3 veil(vec3 c,float d,float hl){float f=uFog.z*smoothstep(uFog.x,uFog.y,d);float k=uDim*(1.-hl);vec3 s=silk();float l=dot(c,vec3(.3,.59,.11));c=mix(c,mix(vec3(l)*vec3(1.05,.95,.78),s,.5),k*.55);return mix(c,s,clamp(f+k*.34,0.,.96));}
`
const FULL = /* glsl */`in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,.99999,1.);}`

/** 掌握度场：每眼泉按距离反比影响四周。R 青绿 G 高亮 B 漫开的水头 */
export const MAST = (n: number) => ({ v: FULL, f: /* glsl */`
precision highp float;in vec2 vUv;out vec4 o;uniform vec4 uA[${n}],uB[${n}];uniform vec4 uRect;${NOISE}
void main(){vec2 p=vUv/uRect.zw+uRect.xy;p+=(vec2(vn(p*.16),vn(p*.16+40.))-.5)*9.;float W=0.,m=0.,h=0.,g=0.,x=0.;
for(int i=0;i<${n};i++){vec2 q=p-uA[i].xy;q.y*=1.12;float d2=dot(q,q),d=sqrt(d2),w=1./pow(d2+7.,1.9);float fr=uB[i].x;float k=1.-smoothstep(fr-7.,fr,d),mv=mix(uA[i].z,uA[i].w,k);w*=1.+1.3*mv;
m+=w*mv;x=max(x,uB[i].w*exp(-d2*.0042)*k);h+=w*uB[i].y;W+=w;g+=uB[i].z*exp(-(d-fr)*(d-fr)*.11)*smoothstep(46.,8.,d);}
o=vec4(max(m/W,x),smoothstep(.12,.62,h/W),clamp(g,0.,1.),1.);}` })

export const SKY = { v: FULL, f: /* glsl */`${COMMON}in vec2 vUv;out vec4 o;void main(){o=vec4(silk(),1.);}` }

export const TERRAIN = {
  v: /* glsl */`precision highp float;uniform mat4 projectionMatrix,viewMatrix;in vec3 position;in vec3 aN;in float aD;out vec3 vP,vN;out float vD,vDist;out vec4 vNs;${NOISE}
// 大块的浓淡变化很缓，在顶点上算好，像素里只管笔触
void main(){vP=position;vNs=vec4(fbm(position.xz*.055+3.),fbm(position.xz*.17+40.),vn(position.xz*.07+9.),vn(position.xz*.5));vN=aN;vD=aD;vec4 v=viewMatrix*vec4(position,1.);vDist=length(v.xyz);gl_Position=projectionMatrix*v;}`,
  f: /* glsl */`${COMMON}
in vec3 vP,vN;in float vD,vDist;in vec4 vNs;out vec4 o;uniform sampler2D uCun;uniform vec4 uBounds;
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP);vec3 M=mast(vP.xz);
 float n1=vNs.x,n2=vNs.y;
 // 从画里缝出来的皴，顺着坡面往下铺；两层错开，近看再叠一层细笔
 vec2 u=vec2(vP.x+n1*5.,-vP.z*.86+vP.y*1.05)/23.;float t1=texture(uCun,u).r,t2=texture(uCun,u*.57+vec2(.37,.61)).r;
 float c=mix(t1,t2,smoothstep(.42,.58,vNs.z));c=mix(c,t2,smoothstep(120.,320.,vDist)*.5);float fine=smoothstep(95.,35.,vDist);if(fine>0.)c+=(texture(uCun,u*3.3+.17).r-.5)*.62*fine;
 float slope=1.-N.y,D=vD+(n2-.5)*3.4+(c-.5)*3.;
 // 设色按离水远近：坡脚赭石，坡上石绿，丘顶石青，正是青绿山水的上色次序
 float foot=smoothstep(2.5,.5,D),crest=smoothstep(5.8,11.,D+(n1-.5)*6.)*smoothstep(.02,.16,slope)*smoothstep(2.,9.,vP.y);
 vec3 g=mix(vec3(.23,.575,.455),vec3(.45,.66,.42),smoothstep(.3,.62,n1));
 g=mix(g,vec3(.58,.62,.36),smoothstep(4.2,1.4,D)*.55);g=mix(g,vec3(.115,.40,.52),smoothstep(0.,.8,crest)*.3);
 vec3 lush=mix(g,vec3(.72,.515,.27),clamp(foot*.6+smoothstep(.45,.66,slope)*.5,0.,.85));
 vec3 dry=mix(vec3(.77,.58,.345),vec3(.65,.47,.28),smoothstep(.3,.7,n1*.5+n2*.5));dry=mix(dry,vec3(.52,.43,.32),crest*.34);dry=mix(dry,vec3(.81,.61,.35),foot*.6);
 vec3 col=mix(dry,lush,M.r);
 col*=1.+(c-.5)*mix(.72,.8,M.r);col=mix(col,mix(vec3(.26,.19,.12),vec3(.07,.18,.19),M.r),smoothstep(.30,.10,c)*.42);
 // 侧锋：坡面转过去的地方收一道墨金
 float nv=dot(N,V),rw=fwidth(nv)+.03;float ink=smoothstep(.27,.10,nv);col=mix(col,vec3(.16,.19,.15),ink*.5);float gl=smoothstep(rw*1.6,0.,abs(nv-.20))*smoothstep(.3,.5,vNs.w)*smoothstep(1.6,3.4,vD);col=mix(col,vec3(.92,.72,.36),gl*mix(.35,.9,M.r));
 // 岸
 float sh=smoothstep(1.5,.15,vP.y);col=mix(col,vec3(.76,.56,.31),sh*.7);col=mix(col,vec3(.30,.27,.18),smoothstep(.2,.02,abs(vP.y-.16))*.55);
 // 青绿漫开的那道金边
 col=mix(col,vec3(1.,.86,.52),M.b*(.4+.6*smoothstep(.45,.65,c)));
 // 画幅边缘：没画完的地方就是绢
 vec2 e=min(vP.xz-uBounds.xy,uBounds.zw-vP.xz);float ed=min(e.x,e.y)+(n1-.5)*16.;
 col=weave(col);col=veil(col,vDist,M.g);col=mix(silk(),col,smoothstep(0.,30.,ed));o=vec4(col,1.);}` }

export const SEA = {
  v: /* glsl */`precision highp float;uniform mat4 projectionMatrix,viewMatrix;in vec3 position;out vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  f: /* glsl */`${COMMON}
in vec3 vP;out vec4 o;uniform sampler2D uH;uniform vec4 uBounds,uHRect;uniform vec2 uHR;
// 网巾水纹：相邻两行的波峰对着波谷，咬成一张网
vec2 net(vec2 p){p+=(vec2(vn(p*.7+uTime*.05),vn(p*.7+30.-uTime*.04))-.5)*.9;float r=p.y*1.9,a=0.,b=0.;float i=floor(r);float fw=fwidth(r)*1.1+.03;
 for(int k=-1;k<=1;k++){float j=i+float(k);float y=j+.5+.46*sin(p.x*3.1+j*3.14159+uTime*.32);float d=r-y;float th=.05+.05*vn(vec2(p.x*1.7,j*3.));a=max(a,smoothstep(fw+th,th*.4,abs(d)));b=max(b,smoothstep(.55,0.,d)*step(0.,d));}return vec2(a,b);}
void main(){float vDist=length(vP-cameraPosition);float L=log2(max(vDist,20.)/190.),l0=floor(L),f=smoothstep(.3,.7,fract(L));vec2 q=vP.xz*vec2(.62,.95);
 vec2 A=net(q/exp2(l0)),B=net(q/exp2(l0+1.));vec2 k=mix(A,B,f);
 float n=fbm(vP.xz*.03+uTime*.006);vec3 c=mix(vec3(.43,.52,.41),vec3(.55,.585,.42),smoothstep(.35,.65,n));
 c=mix(c,vec3(.36,.475,.40),k.y*.42);c=mix(c,vec3(.25,.39,.35),k.x*.5*(.6+.6*n));
 float h=texture(uH,(vP.xz-uHRect.xy)*uHRect.zw).r*uHR.y+uHR.x; // 近岸几道水线
 float s=smoothstep(-5.,-.1,h);c=mix(c,vec3(.68,.62,.40),s*.38);float rp=fract(h*.62+uTime*.05+vn(vP.xz*.3)*.8);c=mix(c,vec3(.93,.83,.58),smoothstep(.09,.0,abs(rp-.5))*s*.55);
 c=mix(c,vec3(.95,.86,.6),smoothstep(.62,.8,vn(vP.xz*vec2(.35,1.4)+vec2(uTime*.12,0.)))*k.x*.35);
 vec2 e=min(vP.xz-uBounds.xy,uBounds.zw-vP.xz);float ed=min(e.x,e.y)+(vn(vP.xz*.05)-.5)*26.;
 c=weave(c);float hl=mix(1.,.35,uDim);c=veil(c,vDist,hl);c=mix(silk(),c,smoothstep(0.,34.,ed));o=vec4(c,1.);}` }

/** 河：同一条带子画两遍。先画河床与岸（稍宽），再画水，汇流处就不会露出接缝 */
export const RIVER = {
  v: /* glsl */`precision highp float;uniform mat4 projectionMatrix,viewMatrix;uniform sampler2D uChain;uniform float uPx,uGrow,uBias;
in vec3 position;in vec3 aSide;in vec4 aInfo;out float vS,vV,vDist,vW,vL;out vec2 vXZ;flat out vec4 vA,vB;
void main(){int c=int(aInfo.y+.5);vA=texelFetch(uChain,ivec2(c,0),0);vB=texelFetch(uChain,ivec2(c,1),0);
 vec4 v=viewMatrix*vec4(position,1.);float d=length(v.xyz);vDist=d;float px=d*uPx; // 一个 css 像素对应的世界长度
 float w=max(aInfo.z,px*(.55+aInfo.z*2.1));w*=(.78+.44*(.5+.5*sin(aInfo.w*.55+aInfo.y)*sin(aInfo.w*.21+1.)));w*=1.+vB.x*.3;vW=w/px;
 float ext=uGrow>.5?(w+max(px*.85,.10))/w:1.;ext+=vB.x*(uGrow>.5?.9:0.);
 vec3 p=position+aSide*w*ext;vV=aInfo.x*ext;vS=aInfo.w;vL=vB.z;vXZ=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position.z-=uBias*gl_Position.w;}`,
  f: /* glsl */`${COMMON}
in float vS,vV,vDist,vW,vL;in vec2 vXZ;flat in vec4 vA,vB;out vec4 o;uniform float uGrow,uPx;
// 顺流的浪：一弯弯月牙，弓背朝下游，前沿利、尾巴散，停住一帧也看得出往哪边流
float wave(float P,float v,float t){float ph=(vS+.30*P*v*v-t)/P,i=floor(ph),f=ph-i;return pow(f,3.2)*smoothstep(1.,.90,f)*(.55+.45*h21(vec2(i,vB.z)));}
void main(){float a=abs(vV),fw=1./max(vW,.5);
 float wet=1.-smoothstep(vA.z-2.2,vA.z,vS);float lv=mix(vA.x,vA.y,wet);float head=vA.w*exp(-pow((vS-vA.z+1.2)*.55,2.));
 float hl=vB.x,seaTail=vB.y;float t=uTime*(2.4+vB.w);
 vec3 c;float al=1.;
 if(uGrow>.5){ // 岸
  float edge=1.-smoothstep(1.,1.+2.4*fw,a);vec3 ink=mix(vec3(.36,.24,.13),mix(vec3(.05,.20,.27),vec3(.10,.25,.27),smoothstep(3.,8.,vW)),smoothstep(.1,.6,lv));
  float br=.55+.45*smoothstep(.3,.6,vn(vec2(vS*.9,sign(vV)*7.)));al=edge*mix(.62*br,mix(.85,.5*br+.2,smoothstep(5.,14.,vW)),lv);c=ink;
  float halo=hl*smoothstep(2.1,.95,a);halo*=smoothstep(1.,1.25,a);c=mix(c,vec3(1.,.86,.50),halo*.9);al=max(al,halo*.6);
 }else{
  float edge=1.-smoothstep(1.-fw*.9,1.+fw*.4,a);
  // 干河床：浅赭的沙，几粒卵石，干裂的短线
  float peb=smoothstep(.70,.78,vn(vec2(vS*3.1,vV*2.4+9.)));vec3 bed=mix(vec3(.80,.62,.38),vec3(.70,.50,.29),vn(vec2(vS*.6,vV*1.5)));bed=mix(bed,vec3(.42,.30,.19),peb*.6);
  float dash=smoothstep(.48,.6,vn(vec2(vS*1.1,3.)))*smoothstep(.34,.12,a);bed=mix(bed,vec3(.40,.28,.17),dash*.55);
  vec3 damp=mix(bed,vec3(.33,.42,.41),smoothstep(.02,.4,lv)*.85);
  // 水：暖白的几缕，夹着灰青，顺流而下
  float wd=mix(.36,1.,smoothstep(.3,.95,lv)),big=smoothstep(4.,13.,vW);float v=vV/wd+(vn(vec2(vS*.55,sign(vV)*5.))-.5)*mix(.12,.34,big);float wob=(vn(vec2(vS*.23-t*.3,1.))-.5);
  float st=0.;for(int i=0;i<3;i++){float k=float(i)-1.;float cc=k*.62+wob*.5*(1.-abs(k)*.5);float run=.42+.58*smoothstep(.25,.62,vn(vec2(vS*.55-t,k*9.+4.)));st+=exp(-pow((v-cc)/(.17+fw*.5),2.))*run;}
  float th=0.;for(int i=0;i<7;i++){float k=float(i)/3.-1.;float cc=k*.7+wob*.8*(1.-k*k)+(vn(vec2(vS*.42-t*.5,k*13.))-.5)*.42;float run=smoothstep(.36,.72,vn(vec2(vS*.2-t*.5,k*21.+4.)));th+=exp(-pow((v-cc)/(.028+fw*.5),2.))*run*.85;}
  st=mix(st,th,big);
  // 石青为骨，岸边深、河心透出石绿；白只给浪和高光
  float av=abs(v);vec3 wat=mix(vec3(.17,.50,.63),vec3(.055,.29,.47),smoothstep(.15,1.,av));wat=mix(wat,vec3(.20,.56,.58),(vn(vec2(vS*.3-t*.4,v*2.))-.35)*.7);
  wat=mix(wat,vec3(.62,.80,.78),clamp(st,0.,1.)*mix(.10,.42,big));
  float Pw=log2(max(vDist*uPx*17.,1.5)),p0=floor(Pw),pf=smoothstep(.25,.75,Pw-p0);float cr=mix(wave(exp2(p0),v,t),wave(exp2(p0+1.),v,t),pf);
  wat=mix(wat,vec3(.97,.965,.88),clamp(cr*1.25,0.,1.)*smoothstep(1.,.62,av)*mix(.95,.62,big));
  float foam=smoothstep(.12,.0,abs(av-.86))*smoothstep(.45,.7,vn(vec2(vS*1.1-t*.35,sign(v)*11.)));wat=mix(wat,vec3(.93,.94,.86),foam*big*.6);
  float glint=smoothstep(.78,.92,vn(vec2(vS*1.3-t*1.5,v*3.+20.)));wat=mix(wat,vec3(1.,.96,.8),glint*.6*smoothstep(2.,5.,vW));
  float wa=smoothstep(.04,.3,lv)*(1.-smoothstep(1.-fw,1.+fw*.6,abs(v)));
  float seep=smoothstep(.3,.1,lv)*step(.03,lv);wa*=mix(1.,smoothstep(.35,.62,vn(vec2(vS*.8-t*.5,2.)))*.85,seep);
  c=mix(damp,wat,wa);
  // 选中时，还没通的上游也让一串光点顺着河床走，指出水从哪里来
  float dry=1.-smoothstep(.05,.5,lv);float pu=fract((vS-t*1.9)/5.2);c=mix(c,vec3(1.,.9,.6),hl*dry*smoothstep(.5,.96,pu)*smoothstep(1.,.96,pu)*smoothstep(1.,.2,a));
  c=mix(c,vec3(.45,.80,.86),hl*wa*.16);c=mix(c,vec3(1.,.95,.78),hl*(1.-wa)*.28);c=mix(c,vec3(1.,.97,.86),clamp(head*1.5,0.,1.));al=edge;
 }
 float tail=1.-seaTail*smoothstep(vL-6.5,vL-.8,vS);al*=tail;if(seaTail>.5)al*=mix(.55,1.,smoothstep(0.,.5,lv));
 float show=mix(1.,hl,uDim);al*=mix(.34,1.,show);if(al<.01)discard;
 c=weave(c);c=veil(c,vDist,max(hl,1.-uDim));o=vec4(c*al,al);}` }

export const SPRING = {
  v: /* glsl */`precision highp float;uniform mat4 projectionMatrix,viewMatrix;uniform float uPx,uMinS;in vec3 position;in vec3 aK;in vec3 iPos;in vec4 iState;in vec2 iMark;out vec3 vL;out vec3 vK;out float vDist,vH;flat out vec4 vSt;flat out vec2 vMk;
void main(){float d=length((viewMatrix*vec4(iPos,1.)).xyz);float s=max(1.,d*uPx*uMinS/1.45)*(1.+iMark.x*.2+iMark.y*.12+iState.y*.22);vec3 p=position;
 if(aK.x>.5)p.y=mix(.02,.2,clamp(iState.x,0.,1.));
 vL=position;vK=aK;vSt=iState;vMk=iMark;vH=p.y;p=p*s+iPos;p.y+=.04;vec4 v=viewMatrix*vec4(p,1.);vDist=length(v.xyz);gl_Position=projectionMatrix*v;gl_Position.z-=.0014*gl_Position.w;}`,
  f: /* glsl */`${COMMON}
in vec3 vL,vK;in float vDist,vH;flat in vec4 vSt;flat in vec2 vMk;out vec4 o;
// vSt: x 水位 y 渗水(ready) z 高亮 w 涟漪
void main(){float r=length(vL.xz);vec3 c;float lv=vSt.x;
 if(vK.x>.5){ // 池面
  float q=r/1.12;vec3 dry=mix(vec3(.58,.42,.25),vec3(.36,.25,.15),smoothstep(.95,.2,q));float cr=abs(vn(vL.xz*4.)-.5);dry=mix(dry,vec3(.22,.15,.09),smoothstep(.05,.0,cr)*.75);
  float rp=sin(q*17.-uTime*(1.3+vSt.w*7.)+vn(vL.xz*2.)*2.);vec3 w=mix(vec3(.66,.84,.80),vec3(.17,.50,.62),smoothstep(.0,.8,q));w=mix(w,vec3(.055,.27,.43),smoothstep(.6,1.,q)*.7);
  w=mix(w,vec3(1.,.96,.80),smoothstep(.8,1.,rp)*(.4+.5*vSt.w)*smoothstep(1.05,.7,q));
  w=mix(w,vec3(1.,.93,.70),smoothstep(.5,.0,q)*.45*lv);
  float seep=vSt.y*(.70+.30*sin(uTime*1.7));vec3 damp=mix(dry,vec3(.25,.29,.23),vSt.y*smoothstep(1.,.35,q));
  damp=mix(damp,mix(vec3(.62,.74,.62),vec3(1.,.95,.76),smoothstep(.4,1.,sin(q*22.-uTime*1.5))),smoothstep(.62,.48,q+vn(vL.xz*3.)*.2)*seep);
  float fill=smoothstep(.02,.16,lv);fill*=mix(smoothstep(.8,.7,q+vn(vL.xz*2.5)*.16),1.,smoothstep(.45,.75,lv));c=mix(damp,w,fill);
  c=mix(c,vec3(.10,.12,.10),smoothstep(.88,1.02,q)*.6);
 }else{ // 一圈卵石，通了就生出青绿
  float id=vK.y,f=vK.z,n=h21(vec2(id,3.));float hh=clamp(vH/.42,0.,1.);
  vec3 s=mix(vec3(.52,.39,.25),vec3(.79,.65,.45),hh);vec3 g=mix(vec3(.47,.50,.36),mix(vec3(.82,.74,.53),vec3(.52,.68,.50),step(.68,n)),smoothstep(-.1,.75,hh));
  c=mix(s,g,smoothstep(.35,.9,lv));c*=.84+.32*vn(vL.xz*7.+vL.y*5.);
  c=mix(c,vec3(.96,.80,.45),vSt.y*(.42+.22*sin(uTime*1.7))*smoothstep(.0,.8,hh));
  float edge=smoothstep(.72,.98,abs(f));c=mix(c,vec3(.17,.14,.10),edge*.8);
  float gold=smoothstep(.16,.02,abs(abs(f)-.62))*smoothstep(.35,.8,hh);c=mix(c,vec3(.93,.74,.38),gold*mix(.2,.75,lv));
  c=mix(c,vec3(1.,.87,.5),max(vMk.x,vMk.y*.8)*smoothstep(.3,.9,hh)*.65);
 }
 c=weave(c);c=veil(c,vDist*.92,max(vSt.z,1.-uDim));o=vec4(c,1.);}` }

/** 立牌：山、树、屋、舟、鹤、雾。枯山从同一张画里按明暗转成赭石加淡墨 */
export const CARD = {
  v: /* glsl */`precision highp float;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uRight,uUp;uniform vec2 uAtlas;uniform sampler2D uMast;uniform vec4 uRect;
in vec2 position;in vec4 iPos;in vec4 iUv;in vec4 iK;out vec2 vUv,vQ;out vec3 vM;out float vDist,vH;flat out vec4 vK;out vec2 vXZ;
void main(){vec2 q=position;vec3 m=texture(uMast,(iPos.xz-uRect.xy)*uRect.zw).rgb;float w=iPos.w,h=abs(w)*iUv.w*uAtlas.y/(iUv.z*uAtlas.x);
 float kind=iK.x;float pop=1.+m.b*.13;if(kind>.5&&kind<1.5)pop*=mix(.82,1.,m.r);if(kind>1.5&&kind<2.5)pop*=smoothstep(.45,.8,m.r);if(kind>4.5)h=abs(w)*iK.w;
 vec3 p=iPos.xyz+uRight*(q.x-.5)*w*mix(1.,pop,.4)+uUp*q.y*h*pop;vXZ=iPos.xz+uRight.xz*(q.x-.5)*w;vM=mix(m,texture(uMast,(vXZ-uRect.xy)*uRect.zw).rgb,.75);
 vUv=vec2(iUv.x+iUv.z*q.x,1.-(iUv.y+iUv.w*(1.-q.y)));vQ=q;vK=iK;vH=p.y-iPos.y;vec4 v=viewMatrix*vec4(p,1.);vDist=length(v.xyz);gl_Position=projectionMatrix*v;float push=kind<.5?abs(w)*.05:1.3;vec4 e=projectionMatrix*vec4(v.xy,v.z+push,1.);gl_Position.z=e.z/e.w*gl_Position.w;}`,
  f: /* glsl */`${COMMON}
in vec2 vUv,vQ,vXZ;in vec3 vM;in float vDist,vH;flat in vec4 vK;out vec4 o;uniform sampler2D uMap;uniform float uNear,uBiasMip;
// vK: x 种类 0山 1树 2屋 3舟 4鹤 5雾  y 渐隐  z 色相  w 远淡
void main(){float near=smoothstep(uNear,uNear*2.6,vDist);
 if(vK.x>4.5){float e=1.-pow(abs(vQ.x-.5)*2.,2.);float n=fbm(vec2(vQ.x*3.2+vK.z*20.+uTime*.012,vQ.y*1.3+vK.z*7.));float yy=vQ.y+(vn(vec2(vQ.x*4.+vK.z*9.,3.))-.5)*.35;float a=smoothstep(.08,.95,e*(.35+n*1.1)*sin(clamp(yy,0.,1.)*3.1416)*smoothstep(0.,.2,vQ.y)*smoothstep(1.,.8,vQ.y))*vK.y*1.5;
  float k=uDim*(1.-vM.g);a=clamp(a*(1.+k*.4),0.,.9)*near*smoothstep(45.,130.,vDist);vec3 c=weave(mix(vec3(.90,.80,.60),silk()*1.12,.45));o=vec4(c*a,a);return;}
 vec4 t=texture(uMap,vUv,uBiasMip);if(t.a<.012)discard;vec3 c=t.rgb/t.a;
 float L=dot(c,vec3(.3,.55,.15)),warm=clamp((c.r-c.b)*2.4,0.,1.),blue=clamp((c.b-c.r)*2.2,0.,1.),gold=smoothstep(.36,.55,c.r-c.b)*smoothstep(.55,.75,c.r);
 // 设色：往旧绢上的矿物色靠，压掉过艳的翠
 vec3 lush=c;lush=mix(vec3(L),lush,.94)*vec3(1.05,1.,.93);
 // 枯：赭石打底，山头留淡墨
 vec3 dry=mix(vec3(.27,.19,.12),vec3(.87,.67,.41),smoothstep(.05,.74,L*1.08));dry=mix(dry,mix(vec3(.21,.18,.15),vec3(.63,.54,.43),smoothstep(.12,.62,L)),blue*.72);dry=mix(dry,c*vec3(.95,.86,.74),max(gold*.75,warm*.3*(1.-blue)));
 float m=smoothstep(.12,.88,vM.r+(L-.4)*.35*(1.-abs(vM.r*2.-1.)));
 if(vK.x>2.5)m=1.;if(vK.x>1.5&&vK.x<2.5)m=1.;if(vK.x>.5&&vK.x<1.5){dry=mix(dry,vec3(L*.95,L*.8,L*.6)+.06,.5);}
 c=mix(dry,lush,m);c*=1.+vK.z*vec3(.10,-.02,-.10);
 c=mix(c,vec3(1.,.87,.52),vM.b*(.3+.5*gold)*step(vK.x,2.5));
 float a=t.a*near;if(vK.x>1.5&&vK.x<2.5)a*=smoothstep(.45,.7,vM.r);
 // 山脚化进雾里
 if(vK.x<.5){c=mix(c,mix(vec3(.72,.55,.32),silk(),.4),smoothstep(.22,.0,vQ.y)*.45);}
 a*=vK.y;c=weave(c);c=veil(c,vDist,vK.x>2.5?1.-uDim*.6:vM.g);c=mix(c,silk(),vK.w);o=vec4(c*a,a);}` }

/** 通水时溅起的水珠和金箔 */
export const SPLASH = {
  v: /* glsl */`precision highp float;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uO;uniform float uT,uPxS;in vec4 position;out float vA;out float vG;
void main(){float t=uT*(.8+position.w*.5);float a=position.x*6.2832,sp=2.2+position.y*5.5;vec3 p=uO+vec3(cos(a)*sp*t*.75,(5.+position.z*8.)*t-9.*t*t,sin(a)*sp*t*.6);p.y=max(p.y,uO.y);
 vG=step(.45,position.w);if(vG>.5){p=uO+vec3(cos(a)*sp*t*1.5+sin(t*5.+a)*.5,(4.+position.z*7.)*t-2.6*t*t,sin(a)*sp*t*1.2);}
 vA=smoothstep(0.,.05,uT)*smoothstep(1.,.45,uT/(vG>.5?2.1:1.2));vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_Position.z-=.004*gl_Position.w;gl_PointSize=clamp(uPxS*(vG>.5?.26:.2)*(.5+position.y)/length(v.xyz),1.5,14.);}`,
  f: /* glsl */`precision highp float;in float vA,vG;out vec4 o;void main(){vec2 p=gl_PointCoord-.5;float d=vG>.5?abs(p.x)*1.2+abs(p.y)*.9:length(p);float a=smoothstep(.5,.36,d)*vA;vec3 c=mix(vec3(.99,.96,.84),vec3(.95,.74,.32),vG);o=vec4(c*a,a);}` }

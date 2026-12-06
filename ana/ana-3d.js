/* AnA. 亞納蓋尼西（Αναγέννηση）3D 模型與動作引擎
 * 以 Claude Design「AnA. 3D 角色設計」畫布中的即時算圖模型為基礎，延伸手臂 IK、手持道具、胸前螢幕圖示、
 * 跳躍與擠壓、推進器火焰，以及閒置、九個工作區與互動的動作庫。網站與設計畫布共用這一份程式。
 * 介面：AnA3D.renderer(canvas) 算圖；AnA3D.rig() 動作狀態；AnA3D.fx() 2D 特效；AnA3D.project() 身體座標轉畫面座標。 */
(function (root) {
'use strict';

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R;
uniform float T,YAW,PITCH,LEAN,EXPR,WALK,LX,LY,HT,BLINK,OUTLINE,ZOOM,JUMP,SQ,THR,ANT,ANTX,CLAW,CLAWO,PROPR,PROPL,CTRL,PANEL,PANY,PANM,PANS,SCR;
uniform vec3 RE,RH,LE,LH,PANP;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float dot2(vec2 v){return dot(v,v);}
float sdRB(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float sdRC(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba);float rr=r1-r2;float a2=l2-rr*rr;float il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba);float z=y-l2;vec3 xv=pa*l2-ba*y;float x2=dot(xv,xv);float y2=y*y*l2;float z2=z*z*l2;float k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float sdCC(vec3 p,float h,float r1,float r2){vec2 q=vec2(length(p.xz),p.y);vec2 k1=vec2(r2,h);vec2 k2=vec2(r2-r1,2.*h);vec2 ca=vec2(q.x-min(q.x,(q.y<0.)?r1:r2),abs(q.y)-h);vec2 cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.,1.);float s=(cb.x<0.&&ca.y<0.)?-1.:1.;return s*sqrt(min(dot(ca,ca),dot(cb,cb)));}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float seg2(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
vec2 U(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
float bob(){return sin(T*2.2)*.025+WALK*abs(sin(T*7.))*.03+JUMP;}
vec3 world(vec3 p){p.y-=bob();p.xy=rot(LEAN)*p.xy;p.xz=rot(YAW)*p.xz;p.y=(p.y+1.06)/SQ-1.06;p.xz*=sqrt(SQ);return p;}
vec3 headQ(vec3 p){vec3 h=p-vec3(0.,.12,0.);h.xz=rot(LX*.5)*h.xz;h.yz=rot(-LY*.25)*h.yz;h.xy=rot(HT)*h.xy;return h-vec3(0.,.42,0.);}
void arm(float s,out vec3 S,out vec3 E,out vec3 H){
 S=vec3(s*.41,-.08,0.);
 if(s>0.){E=RE;H=RH;}else{E=LE;H=LH;}
 float sw=sin(T*7.)*.09*WALK*s;E.z+=sw*.5;H.z+=sw;
}
vec2 map(vec3 p){
 p=world(p);vec2 r=vec2(1e3,0.);
 vec3 q=headQ(p);
 float hd=smin(sdRB(q,vec3(.57,.39,.45),.31),sdEll(q-vec3(0.,.05,0.),vec3(.57,.43,.46)),.06);
 r=U(r,hd,1.);
 r=U(r,sdRB(q-vec3(0.,-.03,.18),vec3(.45,.265,.30),.17),3.);
 vec3 e=q;e.x=abs(e.x)-.54;
 r=U(r,sdCyl(e.yxz,.18,.075),2.);
 r=U(r,sdCyl(e.yxz-vec3(0.,.05,0.),.13,.06),12.);
 r=U(r,length(vec2(length(e.yz)-.115,e.x-.10))-.02,5.);
 float sway=sin(T*1.7)*.03+LEAN*-.25;
 r=U(r,sdCyl(q-vec3(0.,.45,0.),.085,.035),7.);
 r=U(r,sdCap(q,vec3(0.,.47,0.),vec3(sway,.68+ANTX,0.),.017),2.);
 r=U(r,length(q-vec3(sway,.74+ANTX,0.))-.068,4.);
 r=U(r,sdCyl(p-vec3(0.,.09,0.),.12,.06),2.);
 vec3 b=p-vec3(0.,-.22,0.);
 r=U(r,sdRB(b,vec3(.31,.25,.22),.09),1.);
 r=U(r,sdRB(b-vec3(0.,.03,.03),vec3(.235,.155,.215),.045),8.);
 r=U(r,sdRB(b-vec3(0.,-.17,.215),vec3(.08,.022,.014),.012),4.);
 r=U(r,sdRB(p-vec3(0.,-.50,0.),vec3(.17,.075,.14),.05),2.);
 r=U(r,length(p-vec3(0.,-.57,.1))-.035,5.);
 r=U(r,length(p-vec3(0.,-.62,.05))-.03,4.);
 r=U(r,sdCyl((b-vec3(0.,.01,-.22)).xzy,.075,.025),7.);
 r=U(r,sdCap(p,vec3(0.,-.21,-.24),vec3(0.,-.07,-.35),.024),6.);
 vec3 l=p-vec3(0.,-.03,-.36);l.x=abs(l.x)-.115;l.xy=rot(-.45)*l.xy;
 r=U(r,sdEll(l,vec3(.125,.075,.03)),6.);
 vec3 HR=RH,HL=LH;
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 S,E,H;arm(s,S,E,H);
  if(s>0.)HR=H;else HL=H;
  r=U(r,length(p-S)-.115,1.);r=U(r,length(p-S-vec3(s*.085,0.,.0))-.042,5.);
  r=U(r,sdCap(p,S,E,.05),1.);r=U(r,length(p-E)-.058,2.);
  vec3 d=normalize(H-E);
  r=U(r,sdRC(p,E+d*.03,H-d*.04,.06,.072),1.);
  r=U(r,length(p-H)-.055,2.);
  if(CLAW>.5&&s<0.){vec3 up=vec3(0.,.035+.05*CLAWO,0.);vec3 t1=H+d*.15+up,t2=H+d*.15-up;
   r=U(r,sdCap(p,H,t1,.024),2.);r=U(r,sdCap(p,H,t2,.024),2.);
   r=U(r,sdCap(p,t1,t1+d*.06-up*.55,.02),2.);r=U(r,sdCap(p,t2,t2+d*.06+up*.55,.02),2.);}
  else{r=U(r,sdCap(p,H,H+vec3(s*.03,-.10,.02),.02),2.);r=U(r,sdCap(p,H,H+vec3(-s*.03,-.095,.04),.019),2.);r=U(r,sdCap(p,H,H+vec3(0.,-.085,.075),.018),2.);}
  float ph=T*7.+(s>0.?0.:3.1416);
  vec3 bot=vec3(s*.27,-.94,0.);
  bot.y+=max(0.,sin(ph))*.07*WALK;bot.z+=cos(ph)*.07*WALK;
  vec3 lq=p-bot-vec3(0.,.13,0.);lq.xy=rot(s*.12)*lq.xy;
  r=U(r,sdCC(lq,.16,.175,.06)-.03,9.);
  r=U(r,sdCap(p,vec3(s*.15,-.52,0.),bot+vec3(-s*.02,.25,0.),.06),2.);
  r=U(r,sdCyl(p-bot-vec3(0.,-.06,0.),.17,.03),2.);
  r=U(r,sdCyl(p-bot-vec3(0.,-.11,0.),.115,.035),11.);
  if(THR>.05){vec3 fa=bot-vec3(0.,.15,0.);r=U(r,sdRC(p,fa,fa-vec3(0.,.05+.22*THR,0.),.08,.012),18.);}
 }
 if(PROPR>.5){
  if(PROPR<1.5){r=U(r,sdCap(p,HR+vec3(-.03,-.05,.04),HR+vec3(.05,.15,.08),.016),13.);r=U(r,length(p-HR-vec3(-.035,-.065,.04))-.017,4.);}
  else if(PROPR<2.5){r=U(r,sdCap(p,HR+vec3(-.01,-.06,.03),HR+vec3(.06,.2,.07),.017),7.);r=U(r,sdRC(p,HR+vec3(.062,.21,.072),HR+vec3(.082,.3,.086),.032,.012),14.);}
  else{vec3 c=HR+vec3(-.035,.05,.07);r=U(r,sdCyl(p-c,.068,.075),16.);r=U(r,sdCyl(p-c-vec3(0.,.07,0.),.058,.01),17.);
   vec3 hq=p-c-vec3(.08,0.,0.);r=U(r,length(vec2(length(hq.xy)-.035,hq.z))-.012,16.);}
 }
 if(PROPL>.5){vec3 nb=p-HL-vec3(.10,.07,.05);nb.yz=rot(-.75)*nb.yz;nb.xy=rot(.12)*nb.xy;r=U(r,sdRB(nb,vec3(.15,.11,.012),.008),16.);}
 if(CTRL>.5){vec3 c=(HR+HL)*.5+vec3(0.,.04,.05);vec3 k=p-c;k.yz=rot(.55)*k.yz;
  vec3 ka=k;ka.x=abs(ka.x);
  float d=smin(sdRB(k,vec3(.12,.035,.05),.03),length(ka-vec3(.14,-.03,-.01))-.06,.04);
  r=U(r,d,13.);
  r=U(r,length(k-vec3(.085,.04,.02))-.016,15.);r=U(r,length(k-vec3(.115,.035,-.005))-.016,15.);
  r=U(r,sdRB(k-vec3(-.09,.04,.005),vec3(.032,.008,.009),.004),15.);r=U(r,sdRB(k-vec3(-.09,.04,.005),vec3(.009,.008,.032),.004),15.);}
 if(PANEL>.02){vec3 h=p-PANP;h.xz=rot(PANY)*h.xz;float sc=PANS*PANEL;r=U(r,sdRB(h,vec3(.24*sc,.16*sc,.006),.008),10.);}
 r.x*=min(SQ,1./sqrt(SQ));
 return r;
}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<5;i++){float h=.025*float(i);o+=(h-map(p+n*h).x)*s;s*=.7;}return clamp(1.-o*2.2,0.,1.);}
float ell(vec2 u,vec2 r){return length(u/r);}
float led(vec2 u){vec2 g=abs(fract(u*95.)-.5);return .78+.22*step(max(g.x,g.y),.36);}
vec3 eyeCol(vec2 uv,float side){
 float ex=EXPR;vec2 u=uv-vec2(side*.18,-.03);vec3 c=vec3(0.);
 bool arc=(ex>.5&&ex<1.5)||(ex>3.5&&ex<4.5)||(ex>1.5&&ex<2.5&&side>0.);
 if(ex>4.5&&ex<5.5){float d=max(abs(u.y)-.013,abs(u.x)-.085);c=vec3(.35,.8,1.)*1.2*smoothstep(.006,-.002,d);}
 else if(ex>6.5){vec2 a=abs(u)/.115;float d=sqrt(a.x)+sqrt(a.y);float tw=.9+.1*sin(T*9.);c=mix(vec3(.35,.82,1.),vec3(1.),smoothstep(.75,.2,d))*1.3*smoothstep(1.02*tw,.94*tw,d);}
 else if(arc){vec2 a=u-vec2(0.,-.035);float d=abs(length(a/vec2(1.,.85))-.085)-.019;c=vec3(.35,.82,1.)*1.25*smoothstep(.005,-.002,d)*step(-.012,a.y);}
 else{float sc=ex>2.5&&ex<3.5?1.12:1.;float by=mix(1.,.1,BLINK);if(ex>5.5)by*=.62;vec2 r=vec2(.095,.128*by)*sc;float d=ell(u,r);
  float aa=.03;float on=smoothstep(1.+aa,1.-aa,d);if(ex>5.5)on*=smoothstep(.04,.028,u.y);
  vec3 rim=vec3(.45,.88,1.),mid=vec3(.18,.55,.98),pup=vec3(.06,.22,.62);
  vec3 col=mix(pup,mid,smoothstep(.42,.6,d));col=mix(col,rim,smoothstep(.72,.86,d));
  float hi=smoothstep(.026*sc,.018*sc,length(u-vec2(.028,.045*by)*sc))+smoothstep(.013*sc,.007*sc,length(u-vec2(-.03,-.05*by)*sc))*.8;
  c=(col*1.3+hi*vec3(1.))*on;}
 return c*led(uv);}
float digit(vec2 p,int n){float w=.016,h=.026,d=1e3;
 vec2 A1=vec2(-w,h),A2=vec2(w,h),M1=vec2(-w,0.),M2=vec2(w,0.),B1=vec2(-w,-h),B2=vec2(w,-h);
 d=min(d,seg2(p,A1,A2));d=min(d,seg2(p,A2,M2));d=min(d,seg2(p,M2,B2));
 if(n==8){d=min(d,seg2(p,M1,M2));d=min(d,seg2(p,B1,B2));d=min(d,seg2(p,A1,M1));d=min(d,seg2(p,M1,B1));}
 return smoothstep(.007,.003,d);}
float Ln(vec2 p,vec2 a,vec2 b,float w){return smoothstep(w,w*.45,seg2(p,a,b));}
float Rg(vec2 p,float r,float w){return smoothstep(w,w*.45,abs(length(p)-r));}
float Dt(vec2 p,float r){return smoothstep(r,r*.6,length(p));}
float sdHeart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.)return sqrt(dot2(p-vec2(.25,.75)))-sqrt(2.)/4.;return sqrt(min(dot2(p-vec2(0.,1.)),dot2(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
float zz(vec2 p,float s){return Ln(p,vec2(-s,s),vec2(s,s),.006)+Ln(p,vec2(s,s),vec2(-s,-s),.006)+Ln(p,vec2(-s,-s),vec2(s,-s),.006);}
vec3 screen(vec2 u){vec3 bl=vec3(.3,.78,1.),c=vec3(0.);
 c+=bl*.35*smoothstep(.004,0.,abs(max(abs(u.x)-.215,abs(u.y)-.135)));
 if(SCR<.5){
  vec2 rc=u-vec2(-.11,.03);float rr=length(rc);
  c+=bl*(smoothstep(.009,.003,abs(rr-.085))+smoothstep(.006,.002,abs(rr-.05))*.7+smoothstep(.012,.006,rr));
  float ang=T*1.5;vec2 dir=vec2(cos(ang),sin(ang));c+=bl*.5*smoothstep(.006,.002,seg2(rc,vec2(0.),dir*.08));
  for(int i=0;i<5;i++){float x=.04+float(i)*.035;float h=.03+.018*float(i)+.012*sin(T*3.+float(i)*1.7);c+=bl*smoothstep(.003,0.,max(abs(u.x-x)-.011,max(-.01-u.y,u.y-(-.01+h+.04))));}
  c+=bl*digit(u-vec2(.125,-.095),7)+bl*digit(u-vec2(.175,-.095),8);
  for(int i=0;i<5;i++){float x=-.2+float(i)*.04;vec3 dc=i==1||i==3?vec3(1.,.6,.2):bl;c+=dc*smoothstep(.003,0.,max(abs(u.x-x)-.013,abs(u.y+.1)-.006));}
 }else if(SCR<1.5){float k=.92+.08*sin(T*6.);vec2 p=(u-vec2(0.,-.085))/(.17*k);c+=vec3(1.,.42,.62)*1.2*smoothstep(.03,-.03,sdHeart(p));}
 else if(SCR<2.5){vec2 a=u-vec2(0.,.045);float ring=Rg(a,.045,.013)*(step(-.005,a.y)+step(0.,a.x)*step(a.y,0.)*step(-.03,a.y));c+=bl*1.2*(min(ring,1.)+Ln(u,vec2(.03,.012),vec2(0.,-.03),.013)+Dt(u-vec2(0.,-.075),.016));}
 else if(SCR<3.5){c+=vec3(1.,.62,.2)*1.3*(Ln(u,vec2(0.,.085),vec2(0.,-.03),.018)+Dt(u-vec2(0.,-.08),.018));}
 else if(SCR<4.5){c+=bl*1.2*(Rg(u,.095,.009)+Dt(u-vec2(-.035,.028),.014)+Dt(u-vec2(.035,.028),.014)+Rg(u-vec2(0.,.01),.05,.009)*step(u.y,-.012));}
 else if(SCR<5.5){float m=Dt(u-vec2(-.07,0.),.075)*(1.-Dt(u-vec2(-.035,.03),.07));float tw=fract(T*.5);
  c+=vec3(1.,.85,.5)*1.1*m+bl*(zz(u-vec2(.05,-.04),.02)*step(.0,tw)+zz(u-vec2(.1,.02),.026)*step(.33,tw)+zz(u-vec2(.16,.085),.032)*step(.66,tw));}
 else if(SCR<6.5){vec3 g=vec3(.45,1.,.65);float o=.1;c+=g*1.2*(Ln(u,vec2(-o,.05),vec2(-o-.055,0.),.011)+Ln(u,vec2(-o-.055,0.),vec2(-o,-.05),.011)+Ln(u,vec2(o,.05),vec2(o+.055,0.),.011)+Ln(u,vec2(o+.055,0.),vec2(o,-.05),.011)+Ln(u,vec2(.025,.065),vec2(-.025,-.065),.011));
  c+=g*step(.5,fract(T*2.))*smoothstep(.003,0.,max(abs(u.x-.19)-.006,abs(u.y+.1)-.018));}
 else if(SCR<7.5){float rev=fract(T*.28)*6.;for(int i=0;i<5;i++){float fi=float(i);float y=.09-fi*.045;float len=.18+.17*fract(sin(fi*12.9+floor(T*.28))*437.);float f=clamp(rev-fi,0.,1.);
  c+=bl*smoothstep(.004,0.,max(abs(u.y-y)-.008,max(-.175-u.x,u.x-(-.175+len*f))));}}
 else if(SCR<8.5){float d=max(-.045-u.x,abs(u.y)-(.06-(u.x+.045)*.62));c+=vec3(1.,.62,.2)*1.25*smoothstep(.004,-.002,d)+bl*Rg(u-vec2(.008,0.),.1,.008);}
 else if(SCR<9.5){float f=fract(T*.35);c+=bl*smoothstep(.004,0.,abs(max(abs(u.x)-.16,abs(u.y)-.032)));
  c+=vec3(1.,.6,.2)*1.2*smoothstep(.004,0.,max(abs(u.y)-.02,max(-.148-u.x,u.x-(-.148+.296*f))));
  for(int i=0;i<3;i++){float x=-.06+float(i)*.06;c+=bl*Dt(u-vec2(x,.085),.012)*(.4+.6*step(fract(T*1.5-float(i)*.33),.5));}}
 else{for(int i=0;i<9;i++){float x=-.16+float(i)*.04;float h=.02+.07*abs(sin(T*9.+float(i)*1.3))*(.4+.6*abs(sin(float(i)*2.1)));c+=bl*1.2*smoothstep(.003,0.,max(abs(u.x-x)-.01,abs(u.y)-h));}}
 return c;}
vec3 panelCol(vec2 uv){vec3 bl=vec3(.3,.75,1.),c=bl*.35;
 c+=bl*.9*smoothstep(.006,0.,abs(max(abs(uv.x)-.232,abs(uv.y)-.152)));
 if(PANM<.5){float g=step(.85,fract(uv.x*12.))+step(.85,fract(uv.y*12.));c+=bl*g*.6+bl*.4*smoothstep(.02,0.,abs(uv.y-.06*sin(uv.x*18.+T*3.)));}
 else if(PANM<1.5){vec2 n0=vec2(-.16,.07),n1=vec2(-.06,-.07),n2=vec2(.05,.08),n3=vec2(.16,-.03),n4=vec2(.0,.0);
  float l=0.;l+=smoothstep(.006,0.,seg2(uv,n0,n4))+smoothstep(.006,0.,seg2(uv,n1,n4))+smoothstep(.006,0.,seg2(uv,n4,n2))+smoothstep(.006,0.,seg2(uv,n4,n3))+smoothstep(.006,0.,seg2(uv,n2,n3))+smoothstep(.006,0.,seg2(uv,n0,n1));
  float pu=fract(T*.8);l+=2.*Dt(uv-mix(n0,n4,pu),.012)+2.*Dt(uv-mix(n4,n3,pu),.012);
  float nd=Dt(uv-n0,.026)+Dt(uv-n1,.026)+Dt(uv-n2,.026)+Dt(uv-n3,.026)+Dt(uv-n4,.034);
  c+=bl*l*.9+vec3(1.,.75,.4)*nd*1.2;}
 else{c+=vec3(1.,.75,.4)*smoothstep(.004,0.,max(abs(uv.x+.09)-.12,abs(uv.y-.11)-.014));
  for(int i=0;i<5;i++){float x=-.17+float(i)*.085;float h=.04+.025*float(i)+.02*sin(T*2.+float(i));c+=bl*1.3*smoothstep(.003,0.,max(abs(uv.x-x)-.026,max(-.12-uv.y,uv.y-(-.12+h))));}
  c+=bl*.8*smoothstep(.006,0.,abs(uv.y+.125));}
 return c;}
vec3 shade(vec3 pos,vec3 n,vec3 rd,float m){
 vec3 p=world(pos);vec3 nl=n;nl.xz=rot(YAW)*nl.xz;
 vec3 base=vec3(.92,.89,.82),emi=vec3(0.);float spec=.35,gloss=40.;
 if(m<1.5){vec3 q=headQ(p);
  if(length(q)<.75){float s=0.;s+=smoothstep(.007,.002,abs(abs(q.x)-.2))*step(.2,q.y);s+=smoothstep(.007,.002,abs(q.y-.17))*step(q.z,.2);s+=smoothstep(.007,.002,abs(q.z+.05))*step(.0,q.y)*step(.36,abs(q.x));base*=1.-.45*s;}
  else{vec3 b=p-vec3(0.,-.22,0.);if(abs(b.y)<.3&&abs(b.x)<.34){float s=smoothstep(.006,.002,abs(b.y+.1))*step(b.z,.18)+smoothstep(.006,.002,abs(abs(b.x)-.12))*step(b.z,-.15)*step(-.18,b.y);base*=1.-.4*s;}}}
 else if(m<2.5){base=vec3(.24,.26,.29);spec=.5;gloss=30.;}
 else if(m<3.5){base=vec3(.02,.035,.06);spec=1.2;gloss=90.;vec3 q=headQ(p);
  if(q.z>.25){vec2 uv=q.xy;emi+=eyeCol(uv,1.)+eyeCol(uv,-1.);
   vec2 bc=vec2(abs(uv.x)-.33,uv.y+.18);emi+=smoothstep(1.1,.9,ell(bc,vec2(.022,.012)))*vec3(.95,.5,.62)*.7;
   if((EXPR>.5&&EXPR<1.5)||(EXPR>3.5&&EXPR<4.5)||EXPR>6.5){vec2 c=vec2(abs(uv.x)-.2,uv.y+.15);emi+=smoothstep(1.1,.9,ell(c,vec2(.05,.022)))*vec3(.95,.45,.6)*.55;}
   if(EXPR>2.5&&EXPR<3.5)emi+=smoothstep(1.1,.9,ell(uv-vec2(0.,-.16),vec2(.022,.026)))*vec3(.95,.45,.6);}}
 else if(m<4.5){base=vec3(1.,.55,.12);emi=vec3(1.,.55,.15)*.55*(1.+ANT*2.2);spec=.8;}
 else if(m<5.5){base=vec3(.25,.6,.95);emi=vec3(.3,.78,1.)*1.1;}
 else if(m<6.5){base=vec3(.40,.73,.20);spec=.5;}
 else if(m<7.5){base=vec3(.74,.57,.30);spec=.9;gloss=50.;}
 else if(m<8.5){base=vec3(.02,.04,.07);spec=1.;gloss=80.;vec3 b=p-vec3(0.,-.19,0.);if(b.z>.2)emi+=screen(b.xy)*led(b.xy*.8);}
 else if(m<9.5){vec3 lp=p;lp.x=abs(lp.x);if(lp.y<-.86&&lp.y>-.90&&nl.z>.25&&lp.x>.2){emi=vec3(.3,.78,1.)*1.15;base*=.4;}
  if(abs(lp.y+.70)<.004)base*=.6;}
 else if(m<10.5){base=vec3(.15,.4,.7);vec3 h=p-PANP;h.xz=rot(PANY)*h.xz;emi=panelCol(h.xy/max(PANS*PANEL,.05));}
 else if(m<11.5){base=vec3(.2,.2,.22);float r=fract(p.y*28.);emi=vec3(1.,.55,.12)*(.6+.6*step(.5,r))*(.7+.3*sin(T*12.))*(1.+THR*1.2);}
 else if(m<12.5){base=vec3(.17,.18,.2);spec=.6;}
 else if(m<13.5){base=vec3(.13,.14,.17);spec=.7;gloss=60.;}
 else if(m<14.5){vec3 pc=.5+.5*cos(6.2832*(T*.25+vec3(0.,.33,.67)));base=pc;emi=pc*.45;}
 else if(m<15.5){base=vec3(.2);emi=(p.x>(RH.x+LH.x)*.5?vec3(1.,.4,.35):vec3(.35,.8,1.))*1.1;}
 else if(m<16.5){base=vec3(.95,.94,.9);spec=.5;
  if(PROPL>.5){vec3 nb=p-LH-vec3(.10,.07,.05);nb.yz=rot(-.75)*nb.yz;nb.xy=rot(.12)*nb.xy;if(abs(nb.x)<.16&&abs(nb.y)<.12&&nb.z>.005)base*=1.-.35*step(.82,fract(nb.y*38.))*step(nb.x,.12)*step(-.12,nb.x);}}
 else if(m<17.5){base=vec3(.28,.15,.07);spec=1.;gloss=80.;}
 else{vec3 lp=p;float k=clamp((-.98-lp.y)/.3,0.,1.);base=vec3(0.);emi=mix(vec3(.5,.85,1.),vec3(1.,.55,.15),k)*1.8;}
 vec3 L=normalize(vec3(-.55,.7,.6));float dif=clamp(dot(n,L),0.,1.);
 float hemi=.5+.5*n.y;vec3 amb=mix(vec3(.22,.21,.22),vec3(.40,.44,.52),hemi);
 float o=ao(pos,n);
 float fil=clamp(dot(n,normalize(vec3(.8,.15,.4))),0.,1.);
 float sp=pow(clamp(dot(reflect(rd,n),L),0.,1.),gloss)*spec;
 float fr=pow(1.-clamp(dot(n,-rd),0.,1.),3.);
 vec3 c=base*(amb*o*1.15+dif*vec3(1.,.96,.88)*.95+fil*vec3(.55,.65,.8)*.22)+sp*vec3(1.,.97,.9)+fr*vec3(.55,.72,1.)*.28*o;
 return c+emi;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
 vec3 ro=vec3(0.,.14+PITCH,3.7*ZOOM);vec3 ta=vec3(0.,.1,0.);vec3 f=normalize(ta-ro),rgt=normalize(cross(f,vec3(0.,1.,0.))),up=cross(rgt,f);
 vec3 rd=normalize(uv.x*rgt+uv.y*up+1.25*f);
 float t=2.,mn=1e3;vec2 h;bool hit=false;
 for(int i=0;i<100;i++){vec3 p=ro+rd*t;h=map(p);mn=min(mn,h.x/t);if(h.x<.0008*t){hit=true;break;}t+=h.x*.92;if(t>6.5*ZOOM)break;}
 float px=1./R.y;
 if(hit){vec3 p=ro+rd*t;vec3 n=nrm(p);vec3 c=shade(p,n,rd,h.y);
  float edge=smoothstep(.0,.28,dot(n,-rd));if(h.y<17.5)c*=mix(.45,1.,edge);
  c=c/(1.+c*.12);gl_FragColor=vec4(pow(c,vec3(.92)),1.);}
 else if(OUTLINE>.5&&mn<2.2*px){float a=smoothstep(2.2*px,1.*px,mn);gl_FragColor=vec4(vec3(.08,.1,.14)*a,a);}
 else gl_FragColor=vec4(0.);
}`;

const UNIFORMS = ['R', 'T', 'YAW', 'PITCH', 'LEAN', 'EXPR', 'WALK', 'LX', 'LY', 'HT', 'BLINK', 'OUTLINE', 'ZOOM', 'JUMP', 'SQ', 'THR', 'ANT', 'ANTX', 'CLAW', 'CLAWO',
  'PROPR', 'PROPL', 'CTRL', 'PANEL', 'PANY', 'PANM', 'PANS', 'SCR', 'RE', 'RH', 'LE', 'LH', 'PANP'];

/* ---------- renderer: one WebGL context, can draw any rig pose ---------- */
function renderer(canvas, opts) {
  opts = opts || {};
  let gl = null;
  try { gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: !!opts.preserve }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); }
  catch (e) { if (typeof console !== 'undefined') console.warn('AnA 3D 無法啟用：', e.message); return null; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {}; UNIFORMS.forEach(k => { u[k] = gl.getUniformLocation(pr, k); });
  const r = {
    canvas, gl,
    size(w, h) { w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); },
    render(P) {
      const f1 = (k, v) => gl.uniform1f(u[k], v), f3 = (k, v) => gl.uniform3f(u[k], v[0], v[1], v[2]);
      gl.uniform2f(u.R, canvas.width, canvas.height);
      f1('T', P.time); f1('YAW', P.yaw); f1('PITCH', P.pitch); f1('LEAN', P.lean); f1('EXPR', P.expr); f1('WALK', P.walk);
      f1('LX', P.lx); f1('LY', P.ly); f1('HT', P.ht); f1('BLINK', P.blink); f1('OUTLINE', P.outline ? 1 : 0); f1('ZOOM', P.zoom);
      f1('JUMP', P.jump); f1('SQ', P.sq); f1('THR', P.thr); f1('ANT', P.ant); f1('ANTX', P.antx); f1('CLAW', P.claw); f1('CLAWO', P.clawo);
      f1('PROPR', P.propr); f1('PROPL', P.propl); f1('CTRL', P.ctrl); f1('PANEL', P.panel); f1('PANY', P.pany); f1('PANM', P.panm); f1('PANS', P.pans); f1('SCR', P.scr);
      f3('RE', P.re); f3('RH', P.rh); f3('LE', P.le); f3('LH', P.lh); f3('PANP', P.panp);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() { try { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {} }
  };
  return r;
}

/* ---------- small math ---------- */
const TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, t) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const win = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));
const lerp = (a, b, k) => a + (b - a) * k;
const mixV = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.sqrt(dot(a, a));
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const wrapA = a => { a = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a; };

/* two-bone arm IK: shoulder fixed, hand target, elbow bends toward the pole */
const L1 = .26, L2 = .25;
function ik(side, hand, pole, scale) {
  const S = [side * .41, -.08, 0], a = L1 * scale, b = L2 * scale;
  let dv = sub(hand, S), d = len(dv); const dir = norm(dv);
  d = cl(d, .08, a + b - .002);
  const H = add(S, mul(dir, d));
  const x = (a * a - b * b + d * d) / (2 * d), hh = Math.sqrt(Math.max(a * a - x * x, 0));
  let p = pole || [side * .5, -.1, -.85]; p = sub(p, mul(dir, dot(p, dir))); p = norm(p);
  return { E: add(add(S, mul(dir, x)), mul(p, hh)), H };
}

const REST = { rh: [.52, -.47, .08], lh: [-.52, -.47, .08] };
const DOWN = s => [s * .6, -.8, 0];
const DEF = () => ({ yaw: 0, lean: 0, lx: 0, ly: 0, ht: 0, jump: 0, sq: 1, walk: 0, thr: 0, ant: 0, antx: 0, clawo: 0, panel: 0, pany: .45, pans: 1, panp: [.62, .22, .55],
  rh: REST.rh, lh: REST.lh, rs: 1, ls: 1, rpole: null, lpole: null, expr: 0, scr: 0, claw: 0, propr: 0, propl: 0, ctrl: 0, panm: 0 });
const DISCRETE = ['expr', 'scr', 'claw', 'propr', 'propl', 'ctrl', 'panm'];
const RATES = { yaw: 7, lean: 7, lx: 6, ly: 6, ht: 7, jump: 40, sq: 40, walk: 6, thr: 6, ant: 6, antx: 8, clawo: 14, panel: 9, pany: 6, pans: 6, rs: 8, ls: 8 };

/* ---------- actions: t = seconds since start; return the pose targets that differ from rest ---------- */
const wave = (t, s) => [s * (.72 + .06 * Math.sin(t * 9)), .32 + .03 * Math.sin(t * 9 + 1), .1];
const UP = s => [s * .74, .34, .06], UPP = s => [s * .3, -1, -.2];
const ACTIONS = {
  /* 閒置（隨機輪播） */
  look: { label: '東張西望', group: 'idle', dur: 4.2, fn(t) {
    const lx = -.9 * win(t, .3, .9, 1.6, 2.0) + .9 * win(t, 1.8, 2.4, 3.3, 3.8); const q = t > 2.5 && t < 3.4;
    return { lx, yaw: lx * .25, ly: .05, expr: q ? 2 : 0, scr: q ? 2 : 0 }; }, fx: [[2.55, 'q', 'headR']] },
  stretch: { label: '伸懶腰', group: 'idle', dur: 3.8, fn(t) {
    const k = win(t, .3, 1.0, 2.4, 3.1);
    return { rh: mixV(REST.rh, [.80, .30, -.02], k), lh: mixV(REST.lh, [-.80, .30, -.02], k), rpole: UPP(1), lpole: UPP(-1), rs: 1 + .1 * k, ls: 1 + .1 * k,
      lean: .1 * Math.sin(t * 2.4) * k, ht: .12 * Math.sin(t * 2.4) * k, sq: 1 + .05 * k, expr: k > .3 ? 5 : (t > 3.0 ? 4 : 0), scr: t > 3.0 ? 4 : 0 }; }, fx: [[3.1, 'spark', 'head']] },
  doze: { label: '打瞌睡', group: 'idle', dur: 5.6, fn(t) {
    const d = win(t, .4, 1.3, 4.3, 4.6);
    return { ly: -.75 * d + .25 * win(t, 4.4, 4.6, 5.0, 5.5), ht: .18 * d, jump: .05 * win(t, 4.35, 4.45, 4.6, 4.9),
      rh: mixV(REST.rh, [.48, -.56, .12], d), lh: mixV(REST.lh, [-.48, -.56, .12], d),
      expr: t < .4 ? 0 : t < 4.35 ? 5 : t < 5.0 ? 3 : 0, scr: t > .5 && t < 4.35 ? 5 : (t >= 4.35 && t < 5.0 ? 3 : 0) }; },
    fx: [[1.4, 'z', 'headR'], [2.4, 'z', 'headR'], [3.4, 'z', 'headR'], [4.4, 'ex', 'headR']] },
  spin: { label: '空中轉圈', group: 'idle', dur: 3.0, fn(t) {
    const k = win(t, .3, .6, 2.1, 2.5);
    return { yaw: ss(.35, 2.2, t) * TAU, jump: .2 * Math.sin(Math.PI * cl((t - .3) / 2.0)), thr: win(t, .2, .5, 2.2, 2.6),
      rh: mixV(REST.rh, [.70, -.20, .02], k), lh: mixV(REST.lh, [-.70, -.20, .02], k), rpole: [1, .2, -.3], lpole: [-1, .2, -.3], expr: t > .3 && t < 2.7 ? 4 : 1 }; },
    fx: [[2.3, 'spark', 'head'], [2.45, 'spark', 'body']] },
  hum: { label: '哼歌', group: 'idle', dur: 4.4, fn(t) {
    const k = win(t, .2, .5, 3.8, 4.3);
    return { ht: .16 * Math.sin(t * 4.0) * k, lx: .25 * Math.sin(t * 2) * k, expr: 1, scr: 10, rh: mixV(REST.rh, [.56, -.40 + .04 * Math.sin(t * 4), .14], k), lh: mixV(REST.lh, [-.56, -.40 - .04 * Math.sin(t * 4), .14], k) }; },
    emit: [.7, 'note', 'headR', .4, 3.9] },

  /* 互動 */
  greet: { label: '揮手迎賓', group: 'interact', dur: 3.2, fn(t) {
    const k = win(t, .15, .45, 2.5, 3.0);
    return { rh: mixV(REST.rh, wave(t, 1), k), rpole: [1, -.5, 0], expr: 1, scr: 1, ht: .1 * k, lx: .12 * k }; },
    fx: [[.5, 'spark', 'rhand'], [1.4, 'heart', 'headR']] },
  cheer: { label: '歡呼慶祝', group: 'interact', dur: 3.4, fn(t) {
    const k = win(t, .1, .35, 2.8, 3.3), pump = .05 * Math.sin(t * 10);
    return { rh: mixV(REST.rh, add(UP(1), [0, pump, 0]), k), lh: mixV(REST.lh, add(UP(-1), [0, -pump, 0]), k), rpole: UPP(1), lpole: UPP(-1), rs: 1 + .12 * k, ls: 1 + .12 * k,
      jump: .17 * Math.abs(Math.sin(t * 4.4)) * ss(.1, .3, t) * (1 - ss(2.4, 2.8, t)), expr: 7, scr: 4, thr: .6 * k }; },
    fx: [[.3, 'confetti', 'head'], [1.2, 'confetti', 'head'], [2.1, 'confetti', 'head']] },
  drop: { label: '放下彈跳', group: 'interact', dur: 1.0, fn(t) {
    return { sq: 1 - .2 * win(t, 0, .08, .12, .3) + .06 * win(t, .3, .4, .45, .6), expr: t < .7 ? 4 : 1, scr: 1 }; }, fx: [[.04, 'puff', 'feet']] },

  /* 九個工作區 */
  z1: { label: '調度指揮', group: 'zone', zone: 1, dur: 5.6, fn(t) {
    const pn = win(t, .3, .8, 4.6, 5.2), k = win(t, .5, 1.0, 4.5, 5.0), tap = Math.max(0, Math.sin(t * 7)) * win(t, 1.0, 1.3, 3.0, 3.3);
    return { panel: pn, panp: [.62, .22, .55], pany: .45, panm: 0, rh: mixV(REST.rh, [.52, -.06, .46 + .05 * tap], k), rpole: DOWN(1),
      lx: -.55 * win(t, .6, 1.0, 3.0, 3.4), ly: .1, expr: t < 3.2 ? 6 : 1, scr: 0, ant: .8 * pn }; }, fx: [[3.4, 'spark', 'rhand']] },
  z2: { label: '模型推演', group: 'zone', zone: 2, dur: 6.0, fn(t) {
    const th = win(t, .2, .6, 1.9, 2.3), pn = win(t, 2.4, 2.9, 5.2, 5.8);
    return { rh: mixV(REST.rh, [.16, .06, .40], th), rpole: [.5, -.9, .2], ht: .14 * th, ly: .08,
      expr: t < 2 ? 2 : t < 2.5 ? 3 : 4, scr: t < 2 ? 2 : t < 2.6 ? 3 : 0, jump: .06 * win(t, 2.0, 2.1, 2.15, 2.4),
      panel: pn, panp: [-.62, .22, .55], pany: -.45, panm: 1, lh: mixV(REST.lh, [-.54, -.06, .46], pn), lpole: DOWN(-1), lx: .5 * pn, ant: pn }; },
    fx: [[.35, 'q', 'headR'], [1.1, 'q', 'headR'], [2.05, 'ex', 'headR'], [3.5, 'spark', 'lhand']] },
  z3: { label: '揮筆作畫', group: 'zone', zone: 3, dur: 5.8, fn(t) {
    const k = win(t, .3, .7, 4.8, 5.3);
    return { propr: t < 5.3 ? 2 : 0, rh: mixV(REST.rh, [.50 + .13 * Math.sin(t * 3.1), .06 + .10 * Math.sin(t * 6.2), .44], k), rpole: DOWN(1),
      lx: -.3 * k, ly: .1, lean: .05 * Math.sin(t * 3.1) * k, expr: t < 4.6 ? 6 : 1, scr: 1 }; },
    emit: [.12, 'paint', 'brush', .8, 4.7], fx: [[4.9, 'spark', 'head']] },
  z4: { label: '筆記企劃', group: 'zone', zone: 4, dur: 5.8, fn(t) {
    const k = win(t, .3, .8, 4.6, 5.2), on = t < 5.2;
    return { propl: on ? 1 : 0, propr: on ? 1 : 0, lh: mixV(REST.lh, [-.18, -.30, .40], k), lpole: [-.7, -.7, 0],
      rh: mixV(REST.rh, [-.02 + .05 * Math.sin(t * 6.5), -.26 + .012 * Math.sin(t * 13), .44], k), rpole: [.7, -.7, 0],
      ly: -.5 * win(t, .5, 1.0, 4.1, 4.5), lx: -.12 * k, expr: t < 4.3 ? 6 : 1, scr: 7 }; }, fx: [[4.4, 'idea', 'headR']] },
  z5: { label: '遊戲對戰', group: 'zone', zone: 5, dur: 5.8, fn(t) {
    const k = win(t, .3, .6, 3.3, 3.6), c = win(t, 3.6, 3.9, 4.9, 5.4), m = .014 * Math.sin(t * 31);
    let rh = mixV(REST.rh, [.17, -.30 + m, .40], k), lh = mixV(REST.lh, [-.17, -.30 - m, .40], k);
    rh = mixV(rh, add(UP(1), [0, .04 * Math.sin(t * 10), 0]), c); lh = mixV(lh, add(UP(-1), [0, -.04 * Math.sin(t * 10), 0]), c);
    return { ctrl: t > .25 && t < 3.55 ? 1 : 0, rh, lh, rpole: c > .1 ? UPP(1) : DOWN(1), lpole: c > .1 ? UPP(-1) : DOWN(-1), rs: 1 + .12 * c, ls: 1 + .12 * c,
      lean: .14 * Math.sin(t * 2.6) * k, lx: .2 * Math.sin(t * 1.3) * k, expr: t < 3.4 ? 6 : 7, scr: 8,
      jump: .18 * Math.abs(Math.sin((t - 3.6) * 5)) * c, thr: .5 * c }; },
    fx: [[3.7, 'pixel', 'head'], [4.1, 'pixel', 'head'], [4.5, 'spark', 'head']] },
  z6: { label: '敲程式碼', group: 'zone', zone: 6, dur: 5.8, fn(t) {
    const k = win(t, .3, .7, 4.6, 5.1), tr = .035 * Math.max(0, Math.sin(t * 15)), tl = .035 * Math.max(0, Math.sin(t * 15 + Math.PI));
    return { rh: mixV(REST.rh, [.22, -.26 + tr, .46], k), lh: mixV(REST.lh, [-.22, -.26 + tl, .46], k), rpole: [.7, -.7, 0], lpole: [-.7, -.7, 0],
      ly: -.22 * k + .2 * win(t, 4.6, 4.8, 4.9, 5.2), expr: t < 4.6 ? 6 : 1, scr: 6 }; },
    emit: [.55, 'code', 'headR', .7, 4.5], fx: [[4.8, 'spark', 'head']] },
  z7: { label: '伸出工具夾', group: 'zone', zone: 7, dur: 5.8, fn(t) {
    const k = win(t, .4, 1.0, 4.4, 5.0);
    return { claw: t > .3 && t < 5.0 ? 1 : 0, clawo: (.5 + .5 * Math.sin(t * 5)) * k, lh: mixV(REST.lh, [-.80, .06, .42], k), ls: 1 + .3 * k, lpole: [-.6, -.6, -.3],
      antx: .14 * k, ant: k * (1 + .5 * Math.sin(t * 8)), lx: .45 * k, rh: mixV(REST.rh, [.62, -.30, -.05], k),
      expr: t < 1.0 ? 3 : t < 4.6 ? 4 : 1, scr: 9 }; },
    emit: [.25, 'spark', 'claw', .9, 4.3], fx: [[.4, 'ex', 'headR']] },
  z8: { label: '上台簡報', group: 'zone', zone: 8, dur: 6.0, fn(t) {
    const pn = win(t, .3, .8, 4.8, 5.4), pres = win(t, .4, .9, 2.8, 3.3), wv = win(t, 3.1, 3.4, 4.4, 4.8);
    return { panel: pn, pans: 1.3, panp: [.80, .26, .30], pany: .9, panm: 2, yaw: -.35 * pres,
      rh: mixV(REST.rh, [.68, .04, .36], pres), rpole: [1, -.5, 0], lh: mixV(REST.lh, wave(t, -1), wv), lpole: [-1, -.5, 0],
      lx: -.5 * pres, expr: 1, scr: 8 }; },
    fx: [[3.6, 'spark', 'lhand'], [4.0, 'star', 'headR']] },
  z9: { label: '咖啡時間', group: 'zone', zone: 9, dur: 6.0, fn(t) {
    const hold = win(t, .2, .6, 5.0, 5.6), sip = win(t, 1.4, 1.9, 2.9, 3.4);
    return { propr: t > .2 && t < 5.6 ? 3 : 0, rh: mixV(REST.rh, mixV([.30, -.26, .42], [.13, .05, .50], sip), hold), rpole: [.7, -.8, 0],
      ly: .14 * sip, expr: sip > .5 ? 5 : 1, scr: 1 }; },
    emit: [.32, 'steam', 'cup', .6, 5.0], fx: [[3.6, 'heart', 'headR']] }
};
/* persistent states (no end): drag, fly, talk, listen */
const STATES = {
  drag(t, o) { return { lean: cl(-(o.vx || 0) * .0035, -.6, .6), expr: 3, scr: 3, thr: .25,
    rh: [.58, -.02 + .04 * Math.sin(t * 14), .04], lh: [-.58, -.02 + .04 * Math.sin(t * 14 + 1), .04], rpole: [1, .3, -.3], lpole: [-1, .3, -.3] }; },
  fly(t, o) { const d = o.dir || 0; return { lean: -d * .28, yaw: -d * .45, thr: 1, expr: 0, rh: [.55, -.40, -.14], lh: [-.55, -.40, -.14] }; },
  talk(t) { return { ly: .1 * Math.sin(t * 7), ht: .05 * Math.sin(t * 3), expr: 1, scr: 10, rh: [.56, -.30 + .04 * Math.sin(t * 5), .24], rpole: DOWN(1) }; },
  listen() { return { ht: .16, lx: .18, expr: 0 }; }
};

/* ---------- rig: blends rest, actions and states into a smooth pose ---------- */
function rig(opts) {
  opts = opts || {};
  const P = Object.assign(DEF(), { time: 0, pitch: opts.pitch != null ? opts.pitch : .1, zoom: opts.zoom || 1.1, outline: opts.outline !== false, blink: 0, re: [.53, -.29, -.09], le: [-.53, -.29, -.09] });
  const R = {
    pose: P, act: null, actT: 0, stateName: null, stateT: 0, stateOpt: {}, onFx: null, onEnd: null, lookX: 0, lookY: 0,
    nextBlink: 2 + Math.random() * 3, blinkT: -1, emitAcc: 0,
    play(name, o) { const a = ACTIONS[name]; if (!a) return false; R.act = Object.assign({ name }, a, o || {}); R.actT = 0; R.fxIdx = 0; R.emitAcc = 0; return true; },
    stop() { if (R.act) { R.act = null; P.yaw = wrapA(P.yaw); } },
    state(name, o) { if (name !== R.stateName) { R.stateName = name; R.stateT = 0; } R.stateOpt = o || {}; },
    look(x, y) { R.lookX = cl(x, -1, 1); R.lookY = cl(y, -1, 1); },
    busy() { return !!R.act || !!R.stateName; },
    update(dt) {
      dt = Math.min(dt, .1); P.time += dt;
      const tg = DEF();
      // resting hover: gentle arm sway and head follows the pointer
      tg.rh = [REST.rh[0], REST.rh[1] + .015 * Math.sin(P.time * 2.2 + 1), REST.rh[2]];
      tg.lh = [REST.lh[0], REST.lh[1] + .015 * Math.sin(P.time * 2.2 + 2), REST.lh[2]];
      tg.lean = .03 * Math.sin(P.time * .7); tg.lx = R.lookX; tg.ly = R.lookY;
      let part = null;
      if (R.stateName && STATES[R.stateName]) { R.stateT += dt; part = STATES[R.stateName](R.stateT, R.stateOpt); }
      else if (R.act) {
        const a = R.act; R.actT += dt; const t = R.actT;
        part = a.fn(t);
        if (a.fx) while (R.fxIdx < a.fx.length && a.fx[R.fxIdx][0] <= t) { const f = a.fx[R.fxIdx++]; if (R.onFx) R.onFx(f[1], anchor(f[2])); }
        if (a.emit && t > a.emit[3] && t < a.emit[4]) { R.emitAcc += dt; while (R.emitAcc >= a.emit[0]) { R.emitAcc -= a.emit[0]; if (R.onFx) R.onFx(a.emit[1], anchor(a.emit[2])); } }
        if (t >= a.dur) { const n = a.name; R.act = null; P.yaw = wrapA(P.yaw); if (R.onEnd) R.onEnd(n); }
      }
      if (part) Object.assign(tg, part);
      for (const k of DISCRETE) P[k] = tg[k];
      for (const k in RATES) { const kk = 1 - Math.exp(-dt * RATES[k]); P[k] = lerp(P[k], tg[k], kk); }
      const ka = 1 - Math.exp(-dt * 12);
      P.panp = mixV(P.panp, tg.panp, 1 - Math.exp(-dt * 8));
      R.rh = mixV(R.rh || REST.rh, tg.rh, ka); R.lh = mixV(R.lh || REST.lh, tg.lh, ka);
      R.rpole = mixV(R.rpole || [.5, -.1, -.85], tg.rpole || [.5, -.1, -.85], ka); R.lpole = mixV(R.lpole || [-.5, -.1, -.85], tg.lpole || [-.5, -.1, -.85], ka);
      const a1 = ik(1, R.rh, R.rpole, P.rs), a2 = ik(-1, R.lh, R.lpole, P.ls);
      P.re = a1.E; P.rh = a1.H; P.le = a2.E; P.lh = a2.H;
      // blink when the eyes are open
      if (P.time > R.nextBlink) { R.blinkT = P.time; R.nextBlink = P.time + 2.5 + Math.random() * 3.5; }
      P.blink = (R.blinkT >= 0 && P.time - R.blinkT < .16 && [0, 2, 3, 6].includes(P.expr)) ? Math.sin((P.time - R.blinkT) / .16 * Math.PI) : 0;
      return P;
    }
  };
  function anchor(k) {
    switch (k) {
      case 'head': return [0, 1.18, .2];
      case 'headR': return [.5, 1.05, .25];
      case 'body': return [0, -.1, .35];
      case 'rhand': return P.rh.slice();
      case 'lhand': return P.lh.slice();
      case 'brush': return add(P.rh, [.085, .31, .09]);
      case 'claw': return add(P.lh, mul(norm(sub(P.lh, P.le)), .22));
      case 'cup': return add(P.rh, [-.035, .16, .07]);
      case 'feet': return [0, -1.06, .1];
      default: return [0, .5, .2];
    }
  }
  R.anchor = anchor;
  return R;
}

/* ---------- body space → canvas pixels (matches the shader camera) ---------- */
function project(P, v, w, h) {
  const rotG = (a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return [c * x + s * y, -s * x + c * y]; };
  let [x, y, z] = v;
  [x, z] = rotG(-P.yaw, x, z); [x, y] = rotG(-P.lean, x, y);
  y += Math.sin(P.time * 2.2) * .025 + P.walk * Math.abs(Math.sin(P.time * 7)) * .03 + P.jump;
  const ro = [0, .14 + P.pitch, 3.7 * P.zoom], ta = [0, .1, 0];
  const f = norm(sub(ta, ro));
  const right = norm([-f[2], 0, f[0]]), up = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]];
  const d = sub([x, y, z], ro), zz = dot(d, f), xx = dot(d, right), yy = dot(d, up);
  const ux = xx / zz * 1.25, uy = yy / zz * 1.25;
  return { x: ux * h + w / 2, y: h / 2 - uy * h };
}

/* ---------- 2D effects drawn around the figure ---------- */
const PAINT = ['#ff6a5c', '#f3b867', '#86d8ff', '#a3e2a8', '#c79bff'];
const CONF = ['#f3b867', '#86d8ff', '#ff8fb1', '#a3e2a8', '#ffe7b8'];
function fx() {
  const list = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn(type, x, y, s) {
    s = s || 1;
    const P = (o) => list.push(Object.assign({ type, x, y, vx: 0, vy: 0, age: 0, life: 1, rot: 0, vr: 0, size: 1, color: '#fff', g: 0 }, o));
    switch (type) {
      case 'q': case 'ex': P({ vy: -26 * s, life: 1.3, size: s, color: type === 'q' ? '#86d8ff' : '#ffb347', x: x + rnd(-4, 4) * s }); break;
      case 'z': P({ vx: 10 * s, vy: -22 * s, life: 1.9, size: s * rnd(.8, 1.1), color: '#cfe3ff' }); break;
      case 'spark': for (let i = 0; i < 3; i++) P({ x: x + rnd(-16, 16) * s, y: y + rnd(-14, 10) * s, life: rnd(.6, .95), size: s * rnd(.6, 1.1), color: i ? '#ffe7b8' : '#86d8ff', vy: -8 * s }); break;
      case 'star': P({ life: 1.1, size: s * 1.8, color: '#ffe7b8', vy: -12 * s }); break;
      case 'heart': P({ vy: -24 * s, life: 1.5, size: s, color: '#ff8fb1' }); break;
      case 'note': P({ vx: rnd(4, 12) * s, vy: -24 * s, life: 1.6, size: s * rnd(.8, 1.1), color: Math.random() < .5 ? '#a3e2a8' : '#86d8ff', ph: rnd(0, 6) }); break;
      case 'code': P({ vx: rnd(-4, 10) * s, vy: -20 * s, life: 1.5, size: s, color: '#7ee2b8', txt: ['</>', '{ }', '=>', '( )', '[ ]', ';'][Math.floor(rnd(0, 6))] }); break;
      case 'paint': P({ vx: rnd(-18, 18) * s, vy: rnd(-24, -6) * s, g: 60 * s, life: rnd(.7, 1.1), size: s * rnd(.6, 1.2), color: PAINT[Math.floor(rnd(0, PAINT.length))] }); break;
      case 'steam': P({ vy: -16 * s, life: 1.7, size: s, color: '#ffffff', ph: rnd(0, 6), x: x + rnd(-4, 4) * s }); break;
      case 'confetti': for (let i = 0; i < 16; i++) { const a = rnd(-Math.PI * .95, -Math.PI * .05), v = rnd(60, 150) * s; P({ vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160 * s, life: rnd(1.1, 1.7), size: s * rnd(.7, 1.2), rot: rnd(0, 6), vr: rnd(-8, 8), color: CONF[i % CONF.length] }); } break;
      case 'pixel': for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, v = rnd(40, 70) * s; P({ vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20 * s, g: 40 * s, life: rnd(.7, 1), size: s, color: i % 2 ? '#f3b867' : '#86d8ff' }); } break;
      case 'puff': for (let i = 0; i < 5; i++) P({ x: x + rnd(-18, 18) * s, vx: rnd(-20, 20) * s, vy: rnd(-10, -2) * s, life: rnd(.5, .8), size: s * rnd(.7, 1.2), color: '#dfe6f5' }); break;
      case 'idea': P({ life: .9, size: s, color: '#f3b867' }); P({ type: 'ex', vy: -24 * s, life: 1.2, size: s, color: '#ffb347' }); break;
      default: P({});
    }
  }
  function star(c, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, rr = i % 2 ? r * .32 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); }
  function heart(c, r) { c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.4, -r * .1, -r * .6, -r * 1.1, 0, -r * .35); c.bezierCurveTo(r * .6, -r * 1.1, r * 1.4, -r * .1, 0, r * .9); c.fill(); }
  function note(c, r) { c.beginPath(); c.ellipse(-r * .3, r * .55, r * .38, r * .28, -.4, 0, TAU); c.fill(); c.fillRect(r * .02, -r * .8, r * .14, r * 1.4); c.beginPath(); c.moveTo(r * .16, -r * .8); c.quadraticCurveTo(r * .7, -r * .55, r * .55, -r * .05); c.lineWidth = r * .16; c.strokeStyle = c.fillStyle; c.stroke(); }
  return {
    list, spawn,
    get count() { return list.length; },
    update(dt) { for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.age += dt; if (p.age >= p.life) { list.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; } },
    draw(c, scale) {
      scale = scale || 1;
      for (const p of list) {
        const k = p.age / p.life, a = k < .15 ? k / .15 : 1 - Math.max(0, (k - .55) / .45), s = p.size * scale;
        c.save(); c.globalAlpha = Math.max(0, a); c.translate(p.x, p.y); c.fillStyle = p.color; c.strokeStyle = p.color;
        switch (p.type) {
          case 'q': case 'ex': { const pop = 1 + .35 * Math.max(0, 1 - k * 5); c.scale(pop, pop); c.font = `700 ${Math.round(22 * s)}px "Chakra Petch", "Noto Sans TC", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4 * s; c.strokeStyle = 'rgba(8,13,27,.75)'; c.strokeText(p.type === 'q' ? '?' : '!', 0, 0); c.fillText(p.type === 'q' ? '?' : '!', 0, 0); break; }
          case 'z': { c.font = `700 ${Math.round((12 + 10 * k) * s)}px "Chakra Petch", sans-serif`; c.textAlign = 'center'; c.lineWidth = 3 * s; c.strokeStyle = 'rgba(8,13,27,.7)'; c.strokeText('Z', 0, 0); c.fillText('Z', 0, 0); break; }
          case 'spark': case 'star': { const pop = Math.sin(Math.min(1, k * 1.3) * Math.PI); c.rotate(k * 1.5); c.shadowColor = p.color; c.shadowBlur = 8 * s; star(c, 9 * s * (.4 + .8 * pop)); break; }
          case 'heart': c.shadowColor = p.color; c.shadowBlur = 6 * s; heart(c, 9 * s); break;
          case 'note': c.translate(Math.sin(p.age * 5 + p.ph) * 4 * s, 0); note(c, 11 * s); break;
          case 'code': c.font = `600 ${Math.round(13 * s)}px "Chakra Petch", ui-monospace, monospace`; c.textAlign = 'center'; c.shadowColor = p.color; c.shadowBlur = 6 * s; c.fillText(p.txt, 0, 0); break;
          case 'paint': c.beginPath(); c.arc(0, 0, 4.5 * s * (1 - k * .5), 0, TAU); c.fill(); break;
          case 'steam': { c.globalAlpha *= .55; c.lineWidth = 2.4 * s; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 8; i++) { const yy = -i * 3 * s, xx = Math.sin(i * .9 + p.age * 4 + p.ph) * 3.5 * s; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); break; }
          case 'confetti': c.rotate(p.rot); c.fillRect(-3 * s, -1.6 * s, 6 * s, 3.2 * s); break;
          case 'pixel': c.fillRect(-2.5 * s, -2.5 * s, 5 * s, 5 * s); break;
          case 'puff': c.globalAlpha *= .6; c.beginPath(); c.arc(0, 0, (4 + 10 * k) * s, 0, TAU); c.fill(); break;
          case 'idea': c.lineWidth = 2.5 * s; c.beginPath(); c.arc(0, 0, (6 + 26 * k) * s, 0, TAU); c.stroke(); break;
        }
        c.restore();
      }
    }
  };
}

const LIST = Object.keys(ACTIONS).map(k => ({ id: k, label: ACTIONS[k].label, group: ACTIONS[k].group, zone: ACTIONS[k].zone || null, dur: ACTIONS[k].dur }));
const api = { renderer, rig, fx, project, ACTIONS, LIST, IDLE: ['look', 'stretch', 'doze', 'spin', 'hum'], version: '2026.12.06' };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.AnA3D = api;
})(typeof window !== 'undefined' ? window : this);

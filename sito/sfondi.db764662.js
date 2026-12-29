// ============================================================
//  SFONDI VIVI (30 dic 2026)
//  Le immagini di home, tavolo e stanza delle bustine restano ferme e nitide (fino a 4K); sopra ci sta una tela trasparente che le fa
//  vivere: legge l'immagine, trova i neon e le finestre e ci fa correre la luce. Costa poco: gira a 30 fotogrammi e a risoluzione ridotta.
//  Modi: 0 home, 1 tavolo, 2 stanza delle bustine, 3 portale d'apertura. Il tavolo ha anche un «tempo atmosferico» per lato (arredi.js).
//  Si ferma con «Effetti speciali» spenti, grafica 2D, animazioni ridotte o pagina nascosta.
// ============================================================
const Sfondi = (() => {
  const FS = `#version 300 es
  precision highp float; uniform sampler2D T; uniform vec4 R; uniform vec2 S; uniform float t; uniform int M; uniform vec3 A,B; uniform int FA,FB; uniform float K; uniform vec4 Q; out vec4 o;
  float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+vec2(7.1,3.7); a*=.5; } return s; }
  float ks(float x,float n){ return pow(.5+.5*sin(x),n); }
  // il tempo atmosferico di un tavolo: q = posizione in unità schermo, f = quale, c = colore, v = verso (1 dalla tua parte)
  vec3 meteo(int f,vec2 q,vec3 c,float v){ vec3 s=vec3(0);
    if(f==1){ for(int i=0;i<4;i++){ float k=float(i),z=9.+k*6.; vec2 p=q*z+vec2(sin(t*.4+k)*1.2,t*(1.1+k*.25)); vec2 g=floor(p); vec2 w=fract(p)-.5-(vec2(h1(g+k),h1(g+9.+k))-.5)*.6; s+=vec3(.85,.95,1.)*smoothstep(.13,.02,length(w))*step(.45,h1(g+3.*k))*(1.-k*.18); } }
    else if(f==2){ float r=abs(fb(q*7.+vec2(0,t*.05))-.5); s+=vec3(1.,.36,.04)*smoothstep(.055,0.,r)*(.45+.4*sin(t*1.3+q.x*9.)); for(int i=0;i<3;i++){ float k=float(i),z=10.+k*7.; vec2 p=q*z+vec2(sin(t*.7+q.y*6.+k)*.5,-t*(1.6+k*.5)); vec2 g=floor(p); vec2 w=fract(p)-.5; s+=vec3(1.,.6,.15)*smoothstep(.1,.0,length(w))*step(.72,h1(g+k*5.))*1.5; } }
    else if(f==3){ vec2 z=vec2(46.,34.); vec2 g=floor(q*z); float d=h1(vec2(g.x,1.)),y=fract(q.y*1.1*(.6+d*.5)-t*(.18+d*.22)*-1.+d*7.); vec2 w=fract(q*z); float gl=step(.42,h1(g+floor(t*3.*d)))*step(.16,w.x)*step(w.x,.8)*step(.14,w.y)*step(w.y,.84); float gx=step(.5,h1(floor(w*vec2(3.,4.))+g)); s+=c*gl*gx*pow(y,5.)*1.5*step(.35,d); }
    else if(f==4){ float a=fb(q*2.2+vec2(t*.025,-t*.018)),b=fb(q*3.6-vec2(t*.03,0.)+a*2.); s+=mix(vec3(.45,.12,.95),vec3(.05,.55,1.),b)*pow(a,2.6)*1.7; vec2 p=q*26.; vec2 g=floor(p); float e=h1(g); s+=vec3(1)*smoothstep(.16,.0,length(fract(p)-.5-(vec2(h1(g+2.),h1(g+5.))-.5)*.7))*step(.8,e)*(.4+.6*sin(t*2.+e*40.)); }
    else if(f==5){ vec2 p=q*5.; float z=0.; for(int i=0;i<3;i++){ p+=vec2(sin(p.y*1.7+t*.6),cos(p.x*1.5-t*.5))*.6; z+=1./(.6+abs(sin(p.x*1.6)+cos(p.y*1.6))*3.); } s+=vec3(.15,.85,1.)*pow(z*.33,2.6)*1.3; for(int i=0;i<2;i++){ float k=float(i),y=8.+k*5.; vec2 u=q*y+vec2(sin(t+k)*.3,t*-(.9+k*.4)); vec2 g=floor(u); float l=length(fract(u)-.5); s+=vec3(.7,.95,1.)*smoothstep(.05,.0,abs(l-.22-h1(g)*.12))*step(.8,h1(g+k*7.))*.8; } }
    else if(f==6){ for(int i=0;i<3;i++){ float k=float(i),z=6.+k*4.; vec2 p=q*z+vec2(t*.5+sin(t*.6+k)*.8,t*(.8+k*.2)); vec2 g=floor(p); float a=h1(g)*6.28+t*1.5; vec2 w=mat2(cos(a),-sin(a),sin(a),cos(a))*(fract(p)-.5-(vec2(h1(g+k),h1(g+4.))-.5)*.4); s+=mix(vec3(1.,.45,.7),vec3(1.,.8,.9),h1(g+8.))*smoothstep(.02,-.02,length(w*vec2(1.,2.2))-.15)*step(.6,h1(g+k*3.)); } }
    else if(f==7){ for(int i=0;i<2;i++){ float k=float(i); vec2 p=vec2(q.x*(60.+k*30.)+q.y*9.,q.y*4.+t*(5.+k*2.)); vec2 g=floor(p); s+=vec3(.6,.8,1.)*step(.74,h1(g))*smoothstep(.3,.0,abs(fract(p.x)-.5))*fract(p.y)*.5; } float e=floor(t*.45),l=step(.55,h1(vec2(e,2.)))*exp(-fract(t*.45)*9.)*(.6+.4*sin(t*70.)); float x=h1(vec2(e,5.))*1.6-.8,b=abs(q.x-x-(fb(vec2(q.y*7.,e*3.))-.5)*.45); s+=vec3(.75,.85,1.)*l*(.16+smoothstep(.016,.0,b)*2.+.05/(b*9.+.06)*.4); }
    else if(f==8){ for(int i=0;i<3;i++){ float k=float(i),z=12.+k*9.; vec2 p=q*z+vec2(sin(t*.3+k*2.)*1.4,-t*(.35+k*.12)); vec2 g=floor(p); float e=h1(g+k); s+=vec3(1.,.82,.36)*smoothstep(.12,.0,length(fract(p)-.5))*step(.62,e)*(.35+.65*sin(t*3.+e*50.)); } s+=vec3(1.,.8,.35)*pow(max(0.,sin(q.x*2.+q.y*3.-t*.7)),30.)*.28; }
    return max(s,0.); }
  void main(){ vec2 px=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y),u=(px-R.xy)/R.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){ o=vec4(0); return; }
    vec3 b=textureLod(T,u,0.).rgb,g=textureLod(T,u,3.5).rgb; float L=max(b.r,max(b.g,b.b)),mn=min(b.r,min(b.g,b.b)),G=max(g.r,max(g.g,g.b)),sa=L>0.?(L-mn)/L:0.; float neon=smoothstep(.5,.92,L); vec3 c=vec3(0); float d=0.; float as=R.z/R.w; vec2 q=(u-vec2(.5,.42))*vec2(as,1.);
    float fin=smoothstep(.12,.4,L-G);   // particolari piccoli e accesi: le finestre dei palazzi
    if(M==0||M==3){ float r=length(q),y0=Q.y,ci=smoothstep(Q.x-.02,Q.x+.03,u.y)*smoothstep(y0+.01,y0-.03,u.y);
      c+=g*g*neon*(1.-ci)*(ks(t*1.5-r*9.,5.)*.75+ks(t*.8+u.x*4.,2.)*.12); c+=g*smoothstep(.3,.75,G)*ks(t*1.5-r*9.,6.)*.2*(1.-ci);
      vec2 gr=floor(u*vec2(as,1.)*150.); float e=h1(gr); d+=fin*ci*step(.5,e)*smoothstep(.1,.5,sin(t*(.25+e*.5)+e*60.))*.85; c+=b*fin*ci*step(e,.12)*ks(t*2.+e*90.,3.)*1.2;
      for(int i=0;i<6;i++){ float k=float(i),v=mod(k,2.)*2.-1.,f=fract(t*(.028+.011*h1(vec2(k,3.)))+h1(vec2(k,1.))),x=v>0.?f:1.-f,y=mix(Q.x-.03,y0-.12,h1(vec2(k,2.))); vec2 w=(u-vec2(x,y))*vec2(as,1.); float co=smoothstep(.05,0.,w.x*-v)*step(w.x*v,0.)*smoothstep(.0018,0.,abs(w.y))*exp(w.x*v*46.); float pu=smoothstep(.0045,0.,length(w)); float vis=(1.-neon)*smoothstep(.2,.3,x)*smoothstep(.8,.7,x)*ci; c+=(v>0.?vec3(1.,.25,.35):vec3(.45,.95,1.))*(co*.8+pu*1.4)*vis; }
      float pv=smoothstep(y0,1.,u.y); if(M==0){ c+=vec3(.4,.2,.9)*pow(fb(vec2(q.x*3.+t*.06,u.y*9.-t*.03)),2.)*.28*pv*(1.-pv*.5)*K; vec2 z=(u-Q.zw)*vec2(as,1.)*vec2(1.,3.1); float zl=length(z),a=fract(t*.32); c+=vec3(.35,.95,1.)*smoothstep(.012,0.,abs(zl-.1-a*.55))*(1.-a)*(1.-a)*.7*step(.06,zl); c+=(textureLod(T,u+vec2(sin(u.y*70.+t*1.8)*.004*pv,0.),1.5).rgb)*.13*pv*ks(t+u.y*20.,2.);
        float be=smoothstep(.12,.0,abs(q.x)-.02-u.y*.09)*smoothstep(y0+.12,0.,u.y); vec2 p=q*vec2(60.,40.)+vec2(sin(t*.3)*.6,-t*.55); vec2 gg=floor(p); c+=vec3(.7,.95,1.)*smoothstep(.16,0.,length(fract(p)-.5))*step(.86,h1(gg))*be*(.4+.6*sin(t*2.+h1(gg)*50.))*.8; } }
    else if(M==1){ float mia=smoothstep(K-.01,K+.01,u.y),yy=u.y-K; vec3 tc=mix(B,A,mia); float cor=smoothstep(Q.x,Q.x+.02,u.x)*smoothstep(1.-Q.x,1.-Q.x-.02,u.x);
      float on=ks(abs(yy)*26.-t*2.6,8.); c+=g*g*neon*(on*.95+.1*ks(t*1.3+u.x*7.,2.)); c+=tc*smoothstep(.25,.7,G)*sa*on*.16;
      float rg=fract(t*.13),rr=length(vec2((u.x-.5)*as,yy)); c+=tc*smoothstep(.02,.14,L-G)*cor*exp(-pow((rr-rg*1.15)*13.,2.))*(1.-rg)*1.6; float r2=fract(t*.13+.5); c+=tc*smoothstep(.02,.14,L-G)*cor*exp(-pow((rr-r2*1.15)*13.,2.))*(1.-r2)*1.1;
      vec2 gr=floor(u*vec2(as,1.)*110.); float e=h1(gr); d+=fin*(1.-cor)*step(.5,e)*smoothstep(.1,.5,sin(t*(.25+e*.5)+e*60.))*.8; c+=vec3(.35,.5,1.)*pow(fb(q*3.+vec2(t*.05,0.)),3.)*.3*(1.-neon)*(1.-cor*.7);
      vec2 z=vec2((px.x-R.x-R.z*.5),(px.y-R.y-R.w*K))/min(S.x*1.2,S.y); float so=1.-smoothstep(.35,.9,L)*.6; c+=meteo(FA,z,A,1.)*mia*so*.75; c+=meteo(FB,z,B,-1.)*(1.-mia)*so*.75; }
    else { vec2 z=(u-Q.zw)*vec2(as,1.); float r=max(length(z),.004),lr=log(r); float w=ks(lr*5.5-t*2.8,7.); c+=g*g*smoothstep(.45,.85,L)*(w*1.25+.12*ks(t*1.2,2.)); c+=g*smoothstep(.25,.7,G)*w*.22; float an=atan(z.y,z.x),k=floor(an*26.),e=h1(vec2(k,4.)),f=fract(lr*.32-t*(.16+e*.22)+e*9.); c+=mix(vec3(.4,.95,1.),vec3(1.,.35,.75),e)*step(.72,e)*smoothstep(.5,.0,abs(fract(an*26.)-.5))*smoothstep(.93,1.,f)*smoothstep(.05,.3,r)*.9; c+=vec3(.6,.7,1.)*exp(-r*16.)*(.35+.25*sin(t*2.)); c+=vec3(.35,.25,.9)*pow(fb(vec2(an*2.,lr*3.-t*.7)),3.)*.55*smoothstep(.03,.3,r); }
    c=min(c,vec3(1.)); d=clamp(d,0.,.9); o=vec4(c*(1.-d*.5),d); }`;
  // cambia i colori dei neon di un tavolo: dalla tua parte gli azzurri, dalla parte dell'altro i rossi
  const FT = `#version 300 es
  precision highp float; uniform sampler2D T; uniform vec2 S; uniform float K; uniform vec4 A,B; out vec4 o;
  vec3 hsv(vec3 c){ vec4 K1=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K1.wz),vec4(c.gb,K1.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x); }
  vec3 rgb(vec3 c){ vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.); return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y); }
  float vic(float a,float b,float l){ float d=abs(fract(a-b+.5)-.5); return smoothstep(l,l*.55,d); }
  void main(){ vec2 u=gl_FragCoord.xy/S; u.y=1.-u.y; vec3 c=texture(T,u).rgb,h=hsv(c); float m=smoothstep(K-.02,K+.02,u.y); float wa=m*vic(h.x,.57,.17)*A.w,wb=(1.-m)*vic(h.x,.965,.13)*B.w; vec3 n=c; n=mix(n,rgb(vec3(A.x+(h.x-.57)*.25,min(1.,h.y*A.y),min(1.,h.z*A.z))),wa); n=mix(n,rgb(vec3(B.x+(fract(h.x-.965+.5)-.5)*.25,min(1.,h.y*B.y),min(1.,h.z*B.z))),wb); o=vec4(n,1.); }`;
  const VS = "#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }";
  const puo = () => !window.MOTO_RIDOTTO && typeof imp === "function" && imp().effetti !== false && imp().grafica !== "2d";
  function programma(gl, fs) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || "shader"); gl.attachShader(p, x); }
    gl.linkProgram(p); gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const c = {}; return { p, u: n => c[n] || (c[n] = gl.getUniformLocation(p, n)) };
  }
  function trama(gl, im, lato) { // al massimo «lato» pixel: per la luce che corre basta e avanza
    let s = im; const k = lato / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height); if (k < 1) { s = document.createElement("canvas"); s.width = Math.round((im.naturalWidth || im.width) * k); s.height = Math.round((im.naturalHeight || im.height) * k); s.getContext("2d").drawImage(im, 0, 0, s.width, s.height); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); return t;
  }
  // o = { modo, img, posto: () => [x, y, larghezza, altezza] dell'immagine in pixel di pagina, q: [4 numeri], k, a, b, fa, fb, mostra: () => bool }
  function vivo(box, o) {
    if (!puo()) return null; const cv = document.createElement("canvas"); cv.className = "vivo"; cv.setAttribute("aria-hidden", "true"); let gl, P;
    try { gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" }); if (!gl) return null; P = programma(gl, FS); } catch (e) { console.warn("sfondo fermo", e); return null; }
    const info = gl.getExtension("WEBGL_debug_renderer_info"), senzaScheda = !!info && /swiftshader|llvmpipe|basic render|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || "");   // senza scheda grafica: due fotogrammi al secondo
    let vivoAdesso = true, ult = 0, lento = 0, k = 1, tr = null, img = null; const t0 = performance.now(); box.appendChild(cv);
    const api = {
      o, metti(im) { if (im === img || !vivoAdesso) return; img = im; if (tr) gl.deleteTexture(tr); tr = trama(gl, im, 2048); },
      ferma() { if (!vivoAdesso) return; vivoAdesso = false; const e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); cv.remove(); },
    };
    if (o.img) api.metti(o.img);
    const giro = ora => {
      if (!vivoAdesso) return; requestAnimationFrame(giro); if (ora - ult < (senzaScheda ? 500 : 30) || document.hidden || !tr || (o.mostra && !o.mostra())) return; const dt = ora - ult; ult = ora;
      if (dt > 60 && dt < 400) { if (++lento > 25 && k > .45) { k *= .75; lento = 0; } } else if (lento > 0) lento -= .5;   // se il dispositivo fatica si abbassa la risoluzione
      const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const s = Math.min(1.25, Math.sqrt(1.3e6 / (w * h))) * k, W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const r = o.posto(); if (!r) return; const q = W / w, U = P.u; gl.viewport(0, 0, W, H); gl.uniform4f(U("R"), r[0] * q, r[1] * q, r[2] * q, r[3] * q); gl.uniform2f(U("S"), W, H); gl.uniform1f(U("t"), (ora - t0) / 1000 % 3600); gl.uniform1i(U("M"), o.modo); gl.uniform4fv(U("Q"), o.q); gl.uniform1f(U("K"), o.k ?? 1); gl.uniform3fv(U("A"), o.a || [.2, .75, 1]); gl.uniform3fv(U("B"), o.b || [1, .2, .35]); gl.uniform1i(U("FA"), o.fa || 0); gl.uniform1i(U("FB"), o.fb || 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }; requestAnimationFrame(giro); return api;
  }
  // l'immagine di un tavolo con i colori dei due lati. a, b = [tinta 0-1, saturazione ×, luce ×, quanto 0-1]. Si fa una volta sola e si tiene
  const tinti = {};
  function tingi(im, chiave, kY, a, b) {
    return tinti[chiave] || (tinti[chiave] = new Promise((ok, no) => {
      const cv = document.createElement("canvas"); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) return no(new Error("webgl"));
      const P = programma(gl, FT); trama(gl, im, 9999); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(P.u("S"), cv.width, cv.height); gl.uniform1f(P.u("K"), kY); gl.uniform4fv(P.u("A"), a); gl.uniform4fv(P.u("B"), b); gl.drawArrays(gl.TRIANGLES, 0, 3);
      cv.toBlob(x => { const e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); x ? ok(URL.createObjectURL(x)) : no(new Error("blob")); }, "image/webp", .92);
    }).catch(e => { delete tinti[chiave]; throw e; }));
  }
  return { vivo, tingi, puo };
})();

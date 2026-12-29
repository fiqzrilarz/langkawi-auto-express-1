/* Surroundings: sky, sea with the twin wake, islands on the horizon, quay, dry dock, light for each time of day. */
'use strict';
{
  const { mix, add, sub, mul, unit } = LAE.V, { Bag, rect, circle, region, C } = LAE, both = fn => [1, -1].forEach(fn);
  const col = h => new THREE.Color(h), W = (x, y, z) => new THREE.Vector3(x, z, -y);          /* ship axes -> scene axes */

  /* one palette per time of day; sun is a direction in ship axes */
  const TIME = {
    siang: { sun: [.5, -.58, .64], sunC: 0xfff4e2, sunI: 2.7, sky: 0xeff3f6, ground: 0xa2a29a, hemi: 1.9, env: .5, zen: 0x2f6fb5, mid: 0x86b8de, hor: 0xdbe9ee, deep: 0x14403e, lit: 0x3b796d, cloud: .62, cloudC: 0xffffff, stars: 0, expo: .98, glow: 0, isle: 0x2f4d4e },
    senja: { sun: [.62, -.76, .17], sunC: 0xffb878, sunI: 3.0, sky: 0xb9bcd8, ground: 0x5a5560, hemi: .95, env: .55, zen: 0x34507f, mid: 0xb98f94, hor: 0xffc58a, deep: 0x17343d, lit: 0x4f6a66, cloud: .56, cloudC: 0xffc9a0, stars: .12, expo: 1.02, glow: .55, isle: 0x4c4a5c },
    malam: { sun: [-.42, -.56, .71], sunC: 0xa9c1ea, sunI: .5, sky: 0x4a6186, ground: 0x1c252c, hemi: .5, env: .32, zen: 0x040912, mid: 0x0b1626, hor: 0x1b2d42, deep: 0x04100f, lit: 0x0b2422, cloud: .7, cloudC: 0x24364c, stars: 1, expo: 1.12, glow: 1, isle: 0x0c1720 }
  };
  LAE.TIME = TIME;

  const NOISE = `
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}`;
  const SKY = `
    uniform vec3 uSun,uSunC,uZen,uMid,uHor,uCloudC;uniform float uCloud,uStars;
    vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.2,y));c=mix(c,uZen,smoothstep(.12,.75,y));float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,6.)*.07+pow(s,48.)*.16)*(1.-uStars*.7);return c;}`;

  let sea, dome, isles, sun, hemi, scene, renderer, pm, envRT, quay, dock, U, mode = 'siang', place = 'laut';

  const makeSky = () => {
    dome = new THREE.Mesh(new THREE.SphereGeometry(3800, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: NOISE + SKY + `varying vec3 vD;uniform float uEnv;uniform vec3 uDeep;
      void main(){vec3 d=normalize(vD);vec3 c=sky(d);
        if(d.y>.005){vec2 p=d.xz/(d.y+.14);float n=fbm(p*1.15+vec2(4.2,1.3)),m=smoothstep(uCloud-.14,uCloud+.2,n+.12*fbm(p*5.));float l=.72+.28*smoothstep(uCloud,uCloud+.3,fbm(p*1.15+vec2(4.2,1.3)+uSun.xz*.12));c=mix(c,uCloudC*l,m*.85*smoothstep(.0,.16,d.y));
          float s=dot(d,uSun);c+=uSunC*smoothstep(.99955,.99985,s)*(1.-m)*2.2;
          if(uStars>.05){vec2 q=vec2(atan(d.z,d.x)*60.,asin(d.y)*60.);vec2 g=floor(q);float r=h21(g);vec2 o=fract(q)-.5-vec2(h21(g+7.)-.5,h21(g+3.)-.5)*.7;c+=vec3(.9,.95,1.)*step(.93,r)*smoothstep(.09,.0,length(o))*uStars*(.35+.65*h21(g+11.))*(1.-m);}}
        else if(uEnv>.5)c=mix(uHor,uDeep*1.5,smoothstep(0.,.25,-d.y));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); dome.frustumCulled = false; dome.renderOrder = -10; return dome;
  };

  const makeSea = () => {
    const g = new THREE.CircleGeometry(3700, 96); g.rotateX(-Math.PI / 2);
    sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: NOISE + SKY + `varying vec3 vW;uniform float uT,uFlow,uWake,uGlow,uBow,uLvl;uniform vec3 uDeep,uLit,uShipL,uShipD;uniform float uPx,uCut;uniform vec2 uMax;
      vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);float a=h21(i),b=h21(i+vec2(1,0)),c=h21(i+vec2(0,1)),d=h21(i+vec2(1,1));return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
      /* the ship as boxes. Below deck: the hull on the ray's side in four steps that narrow with the waterline, and the slab that joins both hulls */
      float hit(vec3 o,vec3 d,vec3 a,vec3 b){b.x=min(b.x,uMax.x);a.z=max(a.z,-uMax.y);if(a.x>=b.x||a.z>=b.z)return 1e5;vec3 t0=(a-o)/d,t1=(b-o)/d,n=min(t0,t1),f=max(t0,t1);float x=max(max(n.x,n.y),n.z),y=min(min(f.x,f.y),f.z);return (y>max(x,0.))?max(x,0.):1e5;}
      float hull(vec3 o,vec3 d,float x0,float x1,float w){if(o.x<uMax.x+99.&&x0>=uMax.x)return 1e5;vec3 t0=(vec3(x0,-2.8,-w)-o)/d,t1=(vec3(min(x1,uMax.x),0.,w)-o)/d,n=min(t0,t1),f=max(t0,t1);float x=max(max(n.x,n.y),n.z),y=min(min(f.x,f.y),f.z);return (y>max(x,0.))?max(x,0.):1e5;}
      float ship(vec3 o,vec3 d,out float k){k=0.;float t=1e5,h;
        float m=abs(o.z)>4.4?sign(o.z):(d.z<0.?-1.:1.);vec3 O=vec3(o.x,o.y,o.z*m-6.7),E=vec3(d.x,d.y,d.z*m);
        h=hull(O,E,-.2,38.,2.24);if(h<t){t=h;k=1.;}h=hull(O,E,38.,46.,1.6);if(h<t){t=h;k=1.;}h=hull(O,E,46.,51.,.8);if(h<t){t=h;k=1.;}h=hull(O,E,51.,54.,.16);if(h<t){t=h;k=1.;}
        h=hit(o,d,vec3(-.2,-1.1,-9.),vec3(55.4,0.,9.));if(h<t){t=h;k=1.;}
        h=hit(o,d,vec3(25.4,0.,-8.8),vec3(51.,1.35,8.8));if(h<t){t=h;k=2.;}
        h=hit(o,d,vec3(51.,0.,-8.),vec3(57.6,2.6,8.));if(h<t){t=h;k=2.;}
        h=hit(o,d,vec3(-1.,0.,-9.),vec3(25.4,7.1,9.));if(h<t){t=h;k=2.;}
        h=hit(o,d,vec3(.1,7.1,-6.8),vec3(20.4,9.4,6.8));if(h<t){t=h;k=2.;}
        h=hit(o,d,vec3(19.,7.1,-3.6),vec3(25.2,9.7,3.6));if(h<t){t=h;k=2.;}return t;}
      void main(){
        vec3 V=cameraPosition-vW;float D=length(V);V/=D;vec2 P=vec2(vW.x,-vW.z);vec2 q=vec2(vW.x+uT*uFlow,vW.z);
        /* short waves are the steep ones; those too small to see at this distance go into 'rough', which dulls and lifts the mirror instead of drawing streaks */
        vec2 s=vec2(0.);float f=.09,rough=0.;mat2 R=mat2(.8,.6,-.6,.8);vec2 r=q;float px=D*uPx;
        for(int i=0;i<6;i++){float a=.075*(.4+.12*float(i)),fade=1.-smoothstep(.12,.7,px*f*(1.+3.*(1.-V.y)));rough+=a*a*(1.-fade);if(fade>0.){vec3 n=nd(r*f+vec2(uT*(.28+.09*float(i)),-uT*.17));vec2 g=n.yz;for(int k=0;k<i;k++)g=g*R;s+=g*a*fade;}r=R*r;f*=1.93;}s/=1.+D/1500.;
        /* distance to the outside of the nearer hull at the waterline */
        float hx=clamp((P.x-33.)/21.6,0.,1.),hw=2.32*(1.-pow(hx,2.3)),dh=abs(abs(P.y)-6.7)-hw,ins=step(0.,P.x)*step(P.x,min(54.6,uMax.x))*step(P.y,uMax.y);
        if(uCut>.5&&ins>.5&&dh<-.05)discard;                                   /* a hull that is cut open stays dry inside */
        float foam=0.,calm=0.,cov=0.;
        if(uWake>.01&&abs(P.y)<60.&&P.x<58.){float n=clamp((fbm(q*.45)*.55+fbm(q*1.7+7.)*.45-.27)/.42,0.,1.),ay=abs(P.y);n=clamp(n+(fbm(q*5.5+3.)-.47)*.75*(1.-smoothstep(30.,190.,D)),0.,1.);
          /* astern: a broad white band behind each hull, broken water between them, spreading and thinning */
          if(P.x<3.){float A=max(-P.x,0.),wd=2.5+.06*A,core=1.-smoothstep(wd*.45,wd*1.25,abs(ay-6.7+.012*A));cov=core*(1.08*exp(-A/130.)+.14*exp(-A/330.));cov=max(cov,(1.-smoothstep(2.,5.4,ay))*.6*exp(-A/48.));calm=(1.-smoothstep(8.,12.+.08*A,ay))*exp(-A/260.);}
          /* along the sides from the stems, and the bow waves running out from them */
          float t=max(54.4-P.x,0.),o=ay-6.7-hw,arm=abs(o-.17*t)-(.18+.02*t);
          cov=max(cov,ins*step(0.,dh)*(1.-smoothstep(.12,.45+.02*min(t,34.),dh))*mix(1.,.55,smoothstep(6.,44.,t)));
          cov=max(cov,(1.-smoothstep(.3,1.7,length((P-vec2(54.1,sign(P.y)*6.7))*vec2(.7,1.))))*.95);
          cov=max(cov,(1.-smoothstep(0.,.35+.03*t,arm))*step(0.,o)*step(.2,t)*.74*exp(-t/28.));
          foam=smoothstep(.84-cov,1.2-cov,n)*step(.03,cov)*uWake;}
        s*=1.-.45*calm;s+=foam*(vec2(vn(q*5.),vn(q*5.+9.))-.5)*.5;
        vec3 N=normalize(vec3(-s.x,1.,-s.y)),I=reflect(-V,N);I.y=abs(I.y)+.004+.7*sqrt(rough);I=normalize(I);
        float nv=max(dot(N,V),0.);nv=sqrt(nv*nv+.7*rough);float F=.02+.98*pow(1.-min(nv,1.),5.);F=min(F,.8);
        vec3 c=sky(I),L=uSunC;float g=max(dot(I,uSun),0.),e=mix(900.,90.,smoothstep(20.,900.,D));c+=L*pow(g,e)*(e/900.)*9.*(1.-uStars*.6);
        /* the ship's own reflection, four spread samples so that the edges stay soft; then its shadow on the water */
        float k,sh=1.;if(uLvl>.5&&length(P-vec2(28.,0.))<170.){vec3 acc=vec3(0.);float hits=0.,j0=vn(q*3.1)-.5,sd=max(clamp(vW.z/5.,-1.,1.)*uSun.z,0.);
          for(int i=0;i<3;i++){float w=(float(i)-1.+j0)*.62;vec3 J=normalize(I+vec3(w*.05,.015+abs(w)*.09,w*.06));float t=ship(vW,J,k);if(t<9e4){float z=vW.y+J.y*t;acc+=(k<1.5?mix(vec3(.24,.06,.045),vec3(.03,.12,.36),smoothstep(-2.5,-2.1,z)):vec3(.62,.63,.6))*(uShipD+uShipL*sd);hits+=1.;}}
          c=mix(c,acc/max(hits,1.),.8*hits/3.);
          float kk;if(uSun.y>.05){float m=0.;for(int i=0;i<3;i++)if(ship(vW+vec3(0.,.02,0.),normalize(uSun+vec3(.02,.0,.03)*(float(i)-1.+j0)),kk)<9e4)m+=1.;sh=1.-.55*m/3.;}}
        float cr=clamp(.5+.9*dot(s,normalize(uSun.xz+1e-4)),0.,1.);vec3 body=mix(uDeep,uLit,.22+.5*cr*max(uSun.y,.1)+.25*vn(q*.021));body*=mix(1.,sh,.55);body=mix(body,(uShipD+uSunC*.35*(1.-uStars))*vec3(.3,.52,.48),.4*clamp(cov,0.,1.)*uWake);
        float ao=ins*(1.-smoothstep(0.,1.6,max(dh,0.)));body*=1.-.55*ao;
        vec3 o=mix(body,c,F);float lit=(.25+.75*max(uSun.y,.18))*sh;vec3 fc=(uShipD*.95+mix(L,vec3(dot(L,vec3(.333))),.6)*lit*.55*(1.-uStars*.75));o=mix(o,fc,foam*.88);
        o=mix(o,uHor,1.-exp(-pow(D/2300.,2.2)));gl_FragColor=vec4(o,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); sea.renderOrder = -5; sea.frustumCulled = false; return sea;
  };

  /* wooded limestone islands: three layers of humps, bluer and paler with distance; both ends run down below the water */
  const makeIsles = () => {
    const g = new THREE.Group(), rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(1207);
    [[3300, .56, 9], [2700, .36, 9], [2100, .17, 6]].forEach(([R, haze, n], layer) => {
      const p = [], c = [], put = (q, y) => p.push(Math.cos(q[0]) * R, y ? q[1] : -20, Math.sin(q[0]) * R), m = 110;
      for (let i = 0; i < n; i++) {
        const a0 = i / n * 6.283 + rnd() * .5 + layer * .4, w = .06 + rnd() * .32, H = Math.min(30 + rnd() * 100, w * R * .3) * (1.06 - layer * .16), k = rnd() * 9, humps = Array.from({ length: 2 + (rnd() * 4 | 0) }, () => { const a = .35 + .65 * rnd(); return [.16 + .68 * rnd(), Math.max(.07, (.75 + .9 * rnd()) * a * H / (w * R)), a]; }); let q = null;
        for (let j = 0; j <= m; j++) {
          const t = j / m, e = Math.min(1, t / .07) * Math.min(1, (1 - t) / .07), h = humps.reduce((v, [x, s, a]) => Math.max(v, a * Math.exp(-(((t - x) / s) ** 2))) + .1 * a * Math.exp(-(((t - x) / s / 1.8) ** 2)), .16), rough = .035 * Math.sin(t * 23 + k) + .022 * Math.sin(t * 57 + 2 * k) + .01 * Math.sin(t * 131 + k);
          const v = [a0 + w * t, -9 + (H * (h + rough) + 9) * Math.sqrt(Math.max(0, e * (2 - e)))];
          if (q) { put(q, 0); put(v, 0); put(v, 1); put(q, 0); put(v, 1); put(q, 1); [0, 0, 1, 0, 1, 1].forEach(y => c.push(haze, y, 0)); } q = v;
        }
      }
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('k', new THREE.Float32BufferAttribute(c, 3)); g.add(new THREE.Mesh(o, isles.mat));
    }); return g;
  };

  /* ---------- quay with a linkspan-like apron: built for the bow, turned round for the stern ---------- */
  const QZ = -.72; LAE.QUAY = QZ;
  /* tiling ground texture: two tones mixed by smooth noise, with fine grain and a few hairline cracks */
  const ground = (A, B, o = {}) => {
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), a = new THREE.Color(A), b = new THREE.Color(B), hex = v => [v.r, v.g, v.b].map(q => Math.pow(q, 1 / 2.2) * 255), p = hex(a), q = hex(b);
    let s = o.seed || 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, oct = [4, 9, 21, 47, 101].map(f => ({ f, g: Float32Array.from({ length: f * f }, r) }));
    const val = ({ f, g }, u, v) => { const X = u * f, Y = v * f, i = X | 0, j = Y | 0, s0 = X - i, t0 = Y - j, sx = s0 * s0 * (3 - 2 * s0), sy = t0 * t0 * (3 - 2 * t0), at = (m, l) => g[(l % f) * f + m % f]; return (at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy; };
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const u = i / n, v = j / n, m = val(oct[0], u, v) * .45 + val(oct[1], u, v) * .3 + val(oct[2], u, v) * .25, t = Math.min(1, Math.max(0, (m - .5) * (o.mix || 2.2) + .5)), g = 1 + (val(oct[3], u, v) - .5) * (o.mid || .08) + (val(oct[4], u, v) - .5) * (o.mid || .08) + (r() - .5) * (o.grain || .08); for (let h = 0; h < 3; h++) im.data[k + h] = (p[h] * (1 - t) + q[h] * t) * g; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0); x.strokeStyle = 'rgba(40,38,34,.32)'; x.lineWidth = .9; for (let i = 0; i < (o.cracks || 0); i++) { let X = r() * n, Y = r() * n, d = r() * 6.28; x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 26; k++) { d += (r() - .5) * .9; X += Math.cos(d) * 9; Y += Math.sin(d) * 9; x.lineTo(X, Y); } x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const slab = (x0, x1, y0, y1, z, tex, k, tint = 0xffffff) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0), m = tex.clone(); m.repeat.set((x1 - x0) / k, (y1 - y0) / k); m.needsUpdate = true; const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: m, color: tint, roughness: .95 })); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.receiveShadow = true; return o; };
  const makeQuay = () => {
    const g = new THREE.Group(), b = new Bag(), X = 62.3, zt = QZ, con = 0xa9a69c, dk = 0x8d8a80; g.name = 'jeti';
    b.box(con, X, 128, -24, 24, zt - 1.1, zt - .002, '+z'); b.box(dk, X + .05, X + .6, -24, 24, zt - 2.6, zt - 1.1); for (let y = -22.5; y <= 22.6; y += 4.5) b.tube(0x6f8594, [X + 1.4, y, -9], [X + 1.4, y, zt - 1], .42, 12); for (let x = X + 8; x < 126; x += 9) [-22.5, 22.5].forEach(y => b.tube(0x6f8594, [x, y, -9], [x, y, zt - 1], .42, 12));
    /* fender piles either side of the ramp, as at the Kuala Perlis berth */
    both(s => { [5.6, 9.4].forEach(y => { b.tube(0x7e93a1, [X - .55, y * s, -9], [X - .55, y * s, .75], .48, 18, .48, true); b.box(0x1f2326, X - 1.22, X - .98, ...[(y - .32) * s, (y + .32) * s].sort((p, q) => p - q), -2.6, .35); b.tube(0x9a4634, [X - .55, y * s, .75], [X - .55, y * s, .82], .5, 18, .46, true); }); b.tube(0x7e93a1, [X - .55, 5.6 * s, -.2], [X - .55, 9.4 * s, -.2], .22, 12);
      [[X + 1.6, 12.5], [X + 1.6, 17.5]].forEach(([x, y]) => { b.tube(0x2b2f32, [x, y * s, zt], [x, y * s, zt + .5], .17, 14, .15); b.tube(0x2b2f32, [x, y * s, zt + .5], [x, y * s, zt + .62], .28, 14, .2, true); b.box(0x2b2f32, x - .3, x + .3, y * s - .3, y * s + .3, zt, zt + .05); });
      b.rail(0xd9b23a, [[X + .5, 6.2 * s, zt], [X + 14, 6.2 * s, zt]], { h: 1.05, step: 1.7, n: 2, r: .035 }); b.rail(0xd9b23a, [[X + .4, 8.2 * s, zt], [X + .4, 23.6 * s, zt], [X + 40, 23.6 * s, zt]], { h: 1.05, step: 2.2, n: 2, r: .035 });
      [X + 21, X + 45].forEach(x => { b.tube(0xc9cdcd, [x, 21.5 * s, zt], [x, 21.5 * s, zt + 7.6], .09, 8, .05); b.bar(0xc9cdcd, [x, 21.5 * s, zt + 7.5], [x, 19.8 * s, zt + 7.7], .06, .06); b.use('lamp', () => b.boxs(s, 0xfff6de, x - .14, x + .14, 19.6, 20.3, zt + 7.62, zt + 7.68)); b.boxs(s, 0x6d7375, x - .17, x + .17, 19.55, 20.35, zt + 7.68, zt + 7.76); });
      for (let i = 0; i < 4; i++) { const x = X + 2.4 + i * 3.2, y = 4.2 * s; b.box(0x22262a, x - .16, x + .16, y - .16, y + .16, zt, zt + .04); b.tube(0xe8562a, [x, y, zt + .04], [x, y, zt + .62], .12, 10, .025); b.tube(0xf4f4f0, [x, y, zt + .28], [x, y, zt + .42], .085, 10, .057); } });
    b.use('decal', () => { [-3.4, 3.4].forEach(y => b.quad(C.yellow, [X + 3.6, y - .07, zt + .006], [128, y - .07, zt + .006], [128, y + .07, zt + .006], [X + 3.6, y + .07, zt + .006])); for (let x = X + 6; x < 126; x += 4) b.quad(0xf3f3ee, [x, -.06, zt + .006], [x + 2, -.06, zt + .006], [x + 2, .06, zt + .006], [x, .06, zt + .006]);
      for (let i = 0; i < 3; i++) { const x = X + 9 + i * 16; both(s => b.poly(0xf3f3ee, [[x, 1.7 * s, zt + .007], [x + 1.1, 1.35 * s, zt + .007], [x + 1.1, 1.62 * s, zt + .007], [x + 2.6, 1.62 * s, zt + .007], [x + 2.6, 1.78 * s, zt + .007], [x + 1.1, 1.78 * s, zt + .007], [x + 1.1, 2.05 * s, zt + .007]])); } });
    /* ticket hut */
    b.box(0xf1f1ec, X + 22, X + 26, 12, 15.5, zt, zt + 2.7); b.box(0x1b55a6, X + 21.6, X + 26.4, 11.6, 15.9, zt + 2.7, zt + 2.95); b.box(0x20282e, X + 21.98, X + 22, 12.5, 15, zt + 1, zt + 2.2); b.box(0x20282e, X + 22.6, X + 25.4, 11.98, 12, zt + 1, zt + 2.2);
    /* mooring lines from the bow openings */
    both(s => [[[LAE.D.bow(LAE.openings[s][4]), 7.95, .45], [X + 1.6, 12.5, zt + .45]], [[LAE.D.bow(46.3), 8.8, .45], [X + 1.6, 17.5, zt + .45]]].forEach(([p, q]) => { const o = []; for (let i = 0; i <= 14; i++) { const t = i / 14; o.push([mix(p[0], q[0], t), mix(p[1], q[1], t) * s, mix(p[2], q[2], t) - 1.1 * 4 * t * (1 - t) * .55]); } b.pipe(0xd8c48e, o, .035, 6); }));
    g.add(b.build('jeti'), slab(X, 128, -24, 24, zt, ground('#b0ab9f', '#96928a', { cracks: 7, mid: .07 }), 14)); return g;
  };

  const makeDock = () => {
    const g = new THREE.Group(), b = new Bag(), zg = -5.45; g.name = 'limbungan';
    /* launching airbags under both hulls, long and with conical ends as on the yard photo */
    for (let i = 0; i < 10; i++) { const x = 3 + i * 5.75, tilt = Math.sin(i * 2.7) * .035, off = Math.sin(i * 4.1) * .9, len = 13.6;
      b.surf(i % 3 ? 0x4b4743 : 0x56504a, 0, 0, (u, v) => { const a = v * 6.283185, y = mix(-len, len, u), k = Math.min(1, .1 + Math.pow((len - Math.abs(y)) / 2.3, .8) * .9), z = zg + .02 + .475 * (1 + Math.sin(a) * k) - (1 - k) * .2; return [x + y * tilt + .82 * Math.cos(a) * k, y + off, Math.max(z, zg + .01)]; }, { us: [0, .012, .03, .055, .085, .3, .5, .7, .915, .945, .97, .988, 1], vs: Array.from({ length: 19 }, (_, i) => i / 18), wrapV: true });
      both(s => b.tube(0x7d7a74, [x + s * len * tilt, s * len + off, zg + .29], [x + s * (len + .16) * tilt, s * (len + .16) + off, zg + .29], .07, 8, .07, true)); }
    for (let x = 5.87; x < 53; x += 5.75) both(s => { b.boxs(s, 0x7a6a52, x - .3, x + .3, 6.1, 7.3, zg, zg + .32); b.boxs(s, 0x6b5c47, x - .26, x + .26, 6.3, 7.1, zg + .32, zg + .64); b.boxs(s, 0x7a6a52, x - .3, x + .3, 6.1, 7.3, zg + .64, zg + .94); });
    const t = ground('#c2a679', '#a39682', { seed: 5, mid: .16, grain: .16, mix: 1.8 }), q = slab(-900, 900, -900, 900, zg, t, 26); q.material.onBeforeCompile = s => { s.uniforms.uHor = U.uHor; s.fragmentShader = 'uniform vec3 uHor;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nfloat dd=length(vViewPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,uHor,1.-exp(-pow(dd/330.,2.)));'); }; g.add(b.build('limbungan'), q); return g;
  };

  LAE.env = {
    init(r, s) {
      renderer = r; scene = s; pm = new THREE.PMREMGenerator(r); const v = x => ({ value: x });
      U = { uSun: v(new THREE.Vector3()), uSunC: v(col(0)), uZen: v(col(0)), uMid: v(col(0)), uHor: v(col(0)), uCloudC: v(col(0)), uCloud: v(.6), uStars: v(0), uEnv: v(0), uDeep: v(col(0)), uLit: v(col(0)), uT: v(0), uFlow: v(3.2), uWake: v(1), uGlow: v(0), uBow: v(1), uLvl: v(1), uShipL: v(col(0)), uShipD: v(col(0)), uPx: v(.0012), uCut: v(0), uMax: v(new THREE.Vector2(99, 99)) };
      hemi = new THREE.HemisphereLight(0xffffff, 0x777777, 1); sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.bias = -.00016; sun.shadow.normalBias = .035; Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 24, bottom: -24, near: 10, far: 190 }); sun.target.position.copy(W(27, 0, 2)); s.add(hemi, sun, sun.target);
      isles = { mat: new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uHor: U.uHor, uIsle: v(col(0)) }, vertexShader: 'attribute vec3 k;varying vec3 vK,vP;void main(){vK=k;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + 'uniform vec3 uHor,uIsle;varying vec3 vK,vP;void main(){vec2 p=vec2(atan(vP.z,vP.x)*2600.,vP.y);float n=fbm(p*vec2(.016,.034)),m=vn(p*vec2(.09,.13));vec3 c=uIsle*(.62+.62*n+.2*m);gl_FragColor=vec4(mix(c,uHor,min(1.,vK.x+.2*exp(-max(vP.y,0.)/22.))),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }) };
      const w = new THREE.Group(); w.add(makeSky(), makeSea()); this.isles = makeIsles(); w.add(this.isles); s.add(w); this.sun = sun; this.U = U; this.sea = sea; return this;
    },
    shadowSize(n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } },
    level(z) { sea.position.y = z; },
    /* scene: laut | jeti (side 1 bow, -1 stern) | limbungan; ship group receives quay and dock, both in ship axes */
    place(p, side, ship) {
      place = p; if (p === 'jeti' && !quay) ship.add(quay = makeQuay()); if (p === 'limbungan' && !dock) ship.add(dock = makeDock());
      if (quay) { quay.visible = p === 'jeti'; quay.rotation.z = side < 0 ? Math.PI : 0; quay.position.x = side < 0 ? 55.6 : 0; } if (dock) dock.visible = p === 'limbungan'; sea.visible = p !== 'limbungan'; this.isles.position.y = p === 'limbungan' ? -6 : 0;
      this.cut();
    },
    /* the sea around a ship that is cut across (x < ahead) or lengthwise (y < port), or taken apart: no wake, and water only where hull is left */
    cut(ahead = 99, port = 99, open = false, whole = true) {
      const under = place === 'laut' && ahead > 90 && port > 90; U.uMax.value.set(ahead, port); U.uCut.value = open ? 1 : 0; U.uLvl.value = whole ? 1 : 0; U.uFlow.value = under ? 5.2 : .25; U.uWake.value = under ? 1 : 0;
    },
    time(t) {
      const m = TIME[mode = t], d = new THREE.Vector3(m.sun[0], m.sun[2], -m.sun[1]).normalize(); U.uSun.value.copy(d); U.uSunC.value.set(m.sunC); U.uZen.value.set(m.zen); U.uMid.value.set(m.mid); U.uHor.value.set(m.hor); U.uCloudC.value.set(m.cloudC); U.uCloud.value = m.cloud; U.uStars.value = m.stars; U.uDeep.value.set(m.deep); U.uLit.value.set(m.lit); U.uGlow.value = m.glow; isles.mat.uniforms.uIsle.value.set(m.isle);
      U.uShipL.value.set(m.sunC).multiplyScalar(m.sunI * .3); U.uShipD.value.set(m.sky).multiplyScalar(m.hemi * .3); sun.color.set(m.sunC); sun.intensity = m.sunI; sun.position.copy(sun.target.position).addScaledVector(d, 95); hemi.color.set(m.sky); hemi.groundColor.set(m.ground); hemi.intensity = m.hemi; renderer.toneMappingExposure = m.expo;
      U.uEnv.value = 1; const sc = new THREE.Scene(), keep = dome.parent; sc.add(dome); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const rt = pm.fromScene(sc, 0, 1, 5000); renderer.toneMapping = tm; keep.add(dome); U.uEnv.value = 0; if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; scene.environmentIntensity = m.env; return m;
    },
    update(dt, cam, h) { U.uT.value += dt; dome.position.copy(cam.position); U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / h; }
  };
}

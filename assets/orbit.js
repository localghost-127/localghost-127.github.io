/* The opening scene: Dadu district from orbit, in dots.
   Real data: terrain and flood water from Sentinel-1 radar, 15 windows of 12 days, July to December 2022.
   Scrolling pulls back to all of Sindh, where the grid shows minutes to the nearest hospital, and a tap builds one:
   the wave is the real route search of hospital-map/worker.js on its 100 m grid.
   The clouds are drawn. The pointer, or a satellite pass, looks through them as radar does. */
(function () {
  const root = document.getElementById('orbit'); if (!root) return; const track = root.parentNode;
  const cv = root.querySelector('canvas'), slider = root.querySelector('input'), elDay = root.querySelector('.o-day'), elKm = root.querySelector('.o-km'), elWho = root.querySelector('.o-who'), tip = root.querySelector('.o-tip'), bars = root.querySelector('.o-bars'), marks = [...root.querySelectorAll('.o-mark')];
  const AREA = [49.8, 221.5, 918.0, 842.7, 1124.7, 3862.8, 3787.7, 2710.1, 2270.9, 2009.3, 1822.6, 1562.1, 1376.1, 1134.4, 967.1], PEOPLE = [10696, 56913, 289643, 208010, 314141, 1189621, 1204084, 906058, 763042, 658989, 593929, 501727, 439158, 365626, 317151], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, day = (k, add = 0) => { const d = new Date(Date.UTC(2022, 6, 1 + 12 * k + add)); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; };
  bars.innerHTML = AREA.map(a => `<i style="height:${(a / 3862.8 * 100).toFixed(1)}%"></i>`).join('');

  const TRAIL = 12, VS = '#version 300 es\nin vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }';
  const SCENE = `#version 300 es
precision highp float; precision highp int;
layout(location=0) out vec4 oCol; layout(location=1) out vec4 oMark;
uniform vec2 res; uniform vec4 box; uniform vec4 sbox; uniform float cell, T, win, cover, sweep, fadeX, pull, waveAll, waveNew; uniform sampler2D land, wins, sindh, grid; uniform vec3 trail[${TRAIL}];
float hash(vec2 p){ uvec2 q=uvec2(ivec2(floor(p*10.+.5)))*uvec2(1597334677u,3812015801u); uint n=(q.x^q.y)*1597334677u; n^=n>>16; n*=2246822519u; n^=n>>13; n*=3266489917u; n^=n>>16; return float(n>>8)/16777216.; }
float noise(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.62,1.18,-1.18,1.62)*p+3.7; a*=.5; } return s; }
float tile(float k, vec2 m){ vec2 c=vec2(mod(k,4.),floor(k/4.)); vec2 q=clamp(m*vec2(104.,135.),vec2(.5),vec2(103.5,134.5)); return texture(wins,(c*vec2(104.,135.)+q)/vec2(416.,540.)).r; }
float cloud(vec2 p){ vec2 q=p/235.; q.x-=T*.021; q.y+=T*.006; vec2 w=vec2(fbm(q*1.3+T*.012),fbm(q*1.3+9.-T*.010)); return fbm(q*1.55+w*1.25); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y/cell-gl_FragCoord.y)*cell, m=(p-box.xy)/box.zw; bool in_=m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.;
  float edge=in_?smoothstep(0.,fadeX,m.x)*smoothstep(0.,.03,m.y)*smoothstep(1.,.97,m.y)*smoothstep(1.,.985,m.x):0.;
  vec3 L=in_?texture(land,m).rgb:vec3(0.); float n=noise(p*.09);
  // terrain, as the radar saw it
  float h=pow(L.r,1.05)*edge; vec3 c=mix(vec3(.066,.090,.104),vec3(.70,.75,.73),h*.95); float wt=.14+h*.80, dash=0., ang=0.;
  float gone=1.-smoothstep(.50,.92,pull); c=mix(vec3(.066,.090,.104),c,gone); wt=mix(.12,wt,gone);
  // all of Sindh, once the camera pulls back
  float cy=0.; if(pull>.01){ vec2 q=(p-sbox.xy)/sbox.zw; vec3 S=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture(sindh,q).rgb:vec3(0.); float in2=smoothstep(.30,.62,S.g), show=smoothstep(.04,.50,pull)*(1.-edge*gone), mn=S.r*255.;
    float past=smoothstep(mn-1.,mn+3.,waveAll), front=past*(1.-smoothstep(1.,13.,waveAll-mn))*step(mn,61.)*step(waveAll,72.), near_=past*(1.-smoothstep(4.,66.,mn));
    vec3 k=mix(mix(vec3(.21,.27,.29),vec3(.66,.74,.75),exp(-mn/17.)*.85),vec3(.13,.17,.19),past*smoothstep(45.,75.,mn)); k=mix(k,vec3(.20,.53,.62),near_*.86); k*=.80+.40*n; k=mix(k,vec3(.62,.95,1.),front*.9);
    float w2=.34+.20*n+max(near_*.24,exp(-mn/17.)*.34)+front*.24; c=mix(c,k,in2*show); wt=mix(wt,w2,in2*show);
    float rv=smoothstep(.10,.45,S.b)*show; c=mix(c,vec3(.12,.42,.60),rv*.9); wt=mix(wt,.40,rv);
    ivec2 at=ivec2(int(gl_FragCoord.x),int(gl_FragCoord.y)); vec4 g4=texelFetch(grid,at,0)*255.; float seen=smoothstep(.96,1.,pull);
    float mNew=g4.g-1., mOld=g4.b-1.; bool hitN=mNew>=0.&&mNew<=waveNew, hitO=mOld>=0.; float ed=hitN?(1.-smoothstep(0.,9.,waveNew-mNew))*step(waveNew,66.):0.;
    if(hitN||hitO){ float mm=hitN&&hitO?min(mNew,mOld):hitN?mNew:mOld; c=mix(c,mix(vec3(.22,.78,.93),vec3(.09,.40,.50),smoothstep(0.,60.,mm)),in2*seen*.95); wt=mix(wt,.52+.14*n,seen*in2); c=mix(c,vec3(.80,.98,1.),ed*seen); wt+=ed*.3*seen; }
    if(g4.r>.5){ float beat=.86+.14*sin(T*2.1+n*40.), on=seen*smoothstep(58.,70.,waveAll); bool safe=hitN||hitO; c=mix(c,safe?vec3(1.):vec3(.98,.64,.21)*(.88+.24*beat),on); wt=mix(wt,clamp(.40+g4.r/255.*.62,0.,.98)*beat,on); }
  }
  // flood water in this window and the next
  float k0=floor(win), f=win-k0, a=0., b=0.; if(in_){ a=tile(k0,m); b=tile(min(k0+1.,14.),m); }
  float near6=1.-smoothstep(1.,4.,abs(win-6.5)), w0=mix(a,b,smoothstep(0.,1.,f)); w0=max(w0,min(w0*1.9,L.g)*near6);
  float wet=smoothstep(.34,.60,w0+(n-.5)*.16)*edge*(1.-L.b)*gone, lake=smoothstep(.4,.6,L.b)*edge*gone;
  if(wet>.01||lake>.01){
    vec2 q=p/46.; float t=T*.30; vec2 wv=vec2(noise(q+vec2(0.,-t)),noise(q*1.1+vec2(7.,-t*1.2)));
    float s1=noise(vec2(q.x*1.7+wv.x*1.6,q.y*.9-t*1.6+wv.y)), s2=noise(vec2(q.x*4.2+wv.y*2.,q.y*2.2-t*3.1)); float glint=smoothstep(.52,.86,s1*.68+s2*.42);
    vec3 fl=mix(vec3(.035,.36,.50),vec3(.22,.78,.93),smoothstep(.18,.72,s1*.7+s2*.3)); fl=mix(fl,vec3(.72,.95,1.),glint*.72);
    float fresh=smoothstep(.25,.8,b-a)*sin(3.1416*clamp(f,0.,1.)); fl=mix(fl,vec3(.62,.95,1.),fresh*.38);
    c=mix(c,fl,wet); wt=mix(wt,.52+glint*.40+.12*s1,wet); dash=step(.5,wet)*step(glint,.25); ang=(wv.x-.5)*1.5;
    c=mix(c,mix(vec3(.05,.15,.27),vec3(.13,.34,.52),smoothstep(.35,.8,s1)),lake); wt=mix(wt,.42+.2*s1,lake); if(lake>.5) dash=1.;
  }
  // where the radar is looking: behind the passing satellite, and along the pointer's path
  float look=0., rim=0.; float sx=(p.x+p.y*.20)-sweep; if(sweep>-900.){ look=smoothstep(26.,0.,sx)*exp(min(sx,0.)/(res.x*.34)); rim=exp(-sx*sx/160.); }
  float d=1e9; for(int i=0;i<${TRAIL};i++) if(trail[i].z>0.){ float r=trail[i].z, q=distance(p,trail[i].xy)/r; look=max(look,smoothstep(1.06,.72,q+(n-.5)*.14)); if(i==0) rim=max(rim,exp(-pow((q-1.)*r,2.)/30.)*.75); }
  float text=mix(1.,.18,smoothstep(.52,.10,p.x/res.x)*step(700.,res.x));
  float clr=1.-smoothstep(.02,.34,pull); float cl=clr>0.?cloud(p):0., dens=smoothstep(.64-cover*.24,.90-cover*.20,cl+.06)*text*clr, sha=smoothstep(.64-cover*.24,.88-cover*.20,clr>0.?cloud(p-vec2(20.,30.))+.06:0.)*text*clr;
  c*=1.-.50*sha*(1.-look*.85); wt*=1.-.22*sha*(1.-look);
  float lit=dens>0.?clamp(.46+(cl-cloud(p-vec2(-9.,-12.)))*5.2,0.,1.):0.; vec3 cc=mix(vec3(.34,.42,.47),vec3(.90,.95,.96),lit*.72+dens*.26); float al=dens*(1.-look);
  c=mix(c,cc,al*.97); wt=mix(wt,.34+.50*dens*(.55+.45*lit),al); if(al>.4) dash=0.;
  rim*=clr; look*=clr;
  if(pull>.02&&pull<.98){ vec2 a2=abs(m-.5)-.5; vec2 px2=a2*box.zw; float o2=max(px2.x,px2.y); float fr=(1.-smoothstep(cell*.5,cell*.9,abs(o2)))*smoothstep(.02,.16,pull)*(1.-smoothstep(.74,.98,pull)); c=mix(c,vec3(.75,.97,1.),fr*.9); wt=mix(wt,.62,fr); }   // the frame of the first scene
  c+=vec3(.12,.52,.64)*rim*(.45+.55*edge); wt+=rim*.18; c+=vec3(.05,.16,.19)*look*step(.5,mod(p.y/cell,3.))*.18*edge;
  oCol=vec4(clamp(c,0.,1.),1.); oMark=vec4(fract(ang/3.14159265+1.),dash,clamp(wt,.10,.98),1.);
}`;
  const BLUR = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D s; uniform vec2 px, dir; uniform float cut;
void main(){ vec2 uv=gl_FragCoord.xy*px; vec3 c=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/14.); vec3 v=texture(s,uv+dir*float(i)).rgb; if(cut>0.) v*=smoothstep(cut,1.,max(v.b,v.g))*(.35+1.3*clamp((v.b-v.r)*1.6,0.,1.)); c+=v*k; w+=k; } o=vec4(c/w,1.); }`;
  const LOOK = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D col, mark, near, wide; uniform vec2 dims; uniform float size, off;
void main(){ vec2 g=(gl_FragCoord.xy+vec2(0.,off))/size, uv=g/dims, f=fract(g)-.5; ivec2 id=ivec2(floor(g)); vec3 k=texelFetch(col,id,0).rgb; vec4 m=texelFetch(mark,id,0); vec3 bed=texture(col,uv).rgb;
  float a=-m.x*3.14159265, l=m.y>.5?.32:0.; vec2 d=vec2(cos(a),sin(a)); float s=clamp(dot(f,d),-l,l), q=length(f-d*s), aa=.75/size, r=m.z*(m.y>.5?.36:.5);
  vec3 g0=vec3(.0706,.0941,.1059); vec3 c=mix(mix(g0,bed*.62,.52),k*1.05,1.-smoothstep(r-aa,r+aa,q));
  c=1.-(1.-c)*(1.-texture(near,uv).rgb*.42)*(1.-texture(wide,uv).rgb*.55); o=vec4(c,1.); }`;

  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) { root.classList.add('flat'); return; }
  const make = fs => { const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; return { p, u: n => u[n] ??= gl.getUniformLocation(p, n) }; };
  let scene, blur, look; try { scene = make(SCENE); blur = make(BLUR); look = make(LOOK); } catch (e) { console.warn(e); root.classList.add('flat'); return; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (w, h, smooth, img) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = smooth ? gl.LINEAR : gl.NEAREST; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const target = (...ts) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };

  const GEO = { rows: 5696, cols: 5332, west: 66.6679164148517, north: 28.474583420760357, res: .0008333333299886871 }, IN = { x: .1200, y: .2243, w: .2692, h: .2964 };
  const BEST = [[25.0183, 70.5258], [24.545, 70.7392], [27.1167, 68.9425], [24.225, 68.0217], [27.6367, 67.5358]], MINE = 365358, ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const panels = [...root.querySelectorAll('.o-words')], hint = root.querySelector('.o-hint'), pinsEl = root.querySelector('.o-pins'), out = root.querySelector('.o-out'), sayEl = root.querySelector('.o-say'), again = root.querySelector('.o-again'), mineBtn = root.querySelector('.o-mine');
  const fmt = v => (Math.round(v / 1000) * 1000).toLocaleString('en-GB'), WAVE = 2.3; let building = false, worker = null, ready = false, far = null, people = null, sites = [], asked = 0, busy = false, queue = [], waveAll = 0, waveNew = 99, total = 0, hosp = null;
  let W = 0, H = 0, dpr = 1, sharp = 1, cell = 4, gw = 0, gh = 0, bw = 0, bh = 0, G = null, box = [0, 0, 1, 1], boxA = [0, 0, 1, 1], sbox = [0, 0, 1, 1], sA = [0, 0, 1, 1], sB = [0, 0, 1, 1], pull = -1, prog = 0, landT, winT, sindhT, gridT, data = null;
  let clock = 0, win = 0, play = still ? 0 : 1, hold = 0, pass = -1000, nextPass = 1.2, pts = [], ptr = null, visible = true, last = 0, slow = 16, seen = 0;
  function layout() {
    const r = root.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; const wideView = W >= 700;
    dpr = Math.min(devicePixelRatio || 1, 2) * sharp; cell = wideView ? Math.max(3.8, Math.sqrt(W * H / 62000)) : 3.3; gw = Math.ceil(W / cell) + 1; gh = Math.ceil(H / cell) + 1; bw = Math.ceil(gw / 3); bh = Math.ceil(gh / 3); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    // wide: the map fills the right side. Narrow: it fills the screen, with the flood in the middle
    if (wideView) { const h = Math.max(H * 1.16, W * .56 / .7595), w = h * .7595; boxA = [W - w * .985, -h * .015, w, h]; } else { const h = Math.max(H * .80, W * 1.32), w = h * .7595; boxA = [W * .5 - w * .43, 0, w, h]; }
    // where the scene lies in Sindh: 67.201 to 68.397 E, 27.410 to 26.003 N
    { const w = boxA[2] / IN.w, h = boxA[3] / IN.h; sA = [boxA[0] - IN.x * w, boxA[1] - IN.y * h, w, h]; }
    { const h = wideView ? Math.min(H * .88, W * .52 / .842) : Math.min(H * .55, (W - 12) / .842), w = h * .842; sB = wideView ? [W - w - Math.max(24, W * .045), (H - h) / 2 + 14, w, h] : [(W - w) / 2, 78, w, h]; }
    if (G) { G.t.forEach(t => gl.deleteTexture(t)); G.f.forEach(f => gl.deleteFramebuffer(f)); }
    const c = tex(gw, gh, true), k = tex(gw, gh, false), a = tex(gw, gh, true), b = tex(gw, gh, true), d = tex(bw, bh, true), e = tex(bw, bh, true); G = { t: [c, k, a, b, d, e], f: [target(c, k), target(a), target(b), target(d), target(e)] };
    pull = -1; camera(); fillGrid();
  }
  // a zoom about one fixed point, from the first scene to all of Sindh
  function camera() {
    const t = Math.max(0, Math.min(1, (prog - .13) / .42)), e = t * t * (3 - 2 * t); if (e === pull) return; pull = e; const wide = W >= 700;
    const mix4 = k => { const w = sA[2] * Math.pow(sB[2] / sA[2], e), h = w * (sA[3] / sA[2] + (sB[3] / sB[2] - sA[3] / sA[2]) * e), f = (w - sA[2]) / (sB[2] - sA[2]); return [sA[0] + (sB[0] - sA[0]) * f, sA[1] + (sB[1] - sA[1]) * f, w, h]; };
    sbox = mix4(); box = e ? [sbox[0] + IN.x * sbox[2], sbox[1] + IN.y * sbox[3], IN.w * sbox[2], IN.h * sbox[3]] : boxA.slice();
    for (const m of marks) { let X, Y, on; if (m.dataset.at) { const [x, y] = m.dataset.at.split(',').map(Number); X = box[0] + x * box[2]; Y = box[1] + y * box[3]; on = e < .22 && X > 8 && X < W - 70 && Y > 70 && Y < H - (wide ? 40 : H * .42); } else { const [la, lo] = m.dataset.geo.split(',').map(Number); X = sbox[0] + (lo - GEO.west) / GEO.res / GEO.cols * sbox[2]; Y = sbox[1] + (GEO.north - la) / GEO.res / GEO.rows * sbox[3]; on = e > .97; } m.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; m.classList.toggle('on', on); }
    const bar = root.querySelector('.o-scale i'); if (bar) { bar.style.width = (box[2] * 101 / 600).toFixed(0) + 'px'; bar.parentNode.style.opacity = e < .3 ? 1 : 0; } placePins();
  }
  function story() {
    const r = track.getBoundingClientRect(), span = r.height - H; prog = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0; camera(); root.style.setProperty('--p', prog.toFixed(4));
    const first = 1 - ease(.05, .17, prog), mid = ease(.20, .28, prog) * (1 - ease(.46, .54, prog)), last = ease(.57, .66, prog);
    panels.forEach((el, i) => { const v = [first, mid, last][i]; el.style.opacity = v; el.style.transform = `translateY(${((1 - v) * (i ? 14 : -14)).toFixed(1)}px)`; const off = v < .5; if (el.inert !== off) el.inert = off; el.style.visibility = v < .01 ? 'hidden' : 'visible'; }); hint.style.opacity = prog > .04 ? 0 : '';
    building = pull > .97; root.classList.toggle('building', building); if (prog > .05) begin();
  }
  const wetAt = (k, x, y) => data[((k >> 2) * 135 + Math.min(134, y * 135 | 0)) * 416 + (k & 3) * 104 + Math.min(103, x * 104 | 0)] > 100;
  let sd = null; const pick = (x, y, c) => sd ? sd[(Math.min(469, y * 470 | 0) * 440 + Math.min(439, x * 440 | 0)) * 4 + c] : 0, landAt = (x, y) => pick(x, y, 1), minsAt = (x, y) => pick(x, y, 0);
  function readTip() {
    if (!ptr || !data) { tip.hidden = true; return; } if (pull > .05) { const x = (ptr.x - sbox[0]) / sbox[2], y = (ptr.y - sbox[1]) / sbox[3]; if (!building || !ptr.live || x < 0 || y < 0 || x > 1 || y > 1 || landAt(x, y) < 90) { tip.hidden = true; return; } const m = minsAt(x, y); tip.hidden = false; tip.textContent = m < 60 ? `${Math.max(1, Math.round(m))} min to a hospital` : m > 250 ? 'over 4 hours to a hospital' : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min to a hospital`; if (sites.length) tip.textContent = tip.textContent.replace('to a hospital', 'before you built'); tip.classList.toggle('wet', m < 60); tip.style.transform = `translate(${Math.min(W - tip.offsetWidth - 12, ptr.x + 16).toFixed(0)}px,${Math.max(12, ptr.y - 42).toFixed(0)}px)`; return; }
    const x = (ptr.x - box[0]) / box[2], y = (ptr.y - box[1]) / box[3]; if (x < .06 || x > 1 || y < 0 || y > 1 || !ptr.live) { tip.hidden = true; return; }
    let n = 0, first = -1; for (let k = 0; k < 15; k++) if (wetAt(k, x, y)) { n++; if (first < 0) first = k; } tip.hidden = false;
    tip.textContent = n ? `${wetAt(Math.round(win), x, y) ? 'under water' : 'dry now'} · flooded in ${n} of 15 passes, first ${day(first)}` : 'stayed dry in all 15 passes'; tip.classList.toggle('wet', !!n);
    tip.style.transform = `translate(${Math.min(W - tip.offsetWidth - 12, Math.max(12, ptr.x + 18)).toFixed(0)}px,${Math.max(12, ptr.y - 46).toFixed(0)}px)`;
  }
  function label() { const r = Math.round(win); elDay.textContent = `${day(r)} to ${day(r, 11)}${W < 700 ? '' : ' 2022'}`; elKm.textContent = Math.round(AREA[r]).toLocaleString('en-US'); { const v = PEOPLE[r], k = v < 1e5 ? 1e3 : 1e4; elWho.textContent = v >= 1e6 ? (v / 1e6).toFixed(1) + ' million' : (Math.round(v / k) * k).toLocaleString('en-US'); } [...bars.children].forEach((b, i) => b.classList.toggle('on', i <= r)); if (document.activeElement !== slider || play) slider.value = win; slider.setAttribute('aria-valuetext', `${elDay.textContent}, ${elKm.textContent} square kilometres under water`); }
  function step(dt) {
    clock += dt; if (building) waveAll = Math.min(120, waveAll + dt * 21); else if (pull < .5) waveAll = 0; if (waveNew < 99) { waveNew = Math.min(99, waveNew + dt * 60 / WAVE); tell(); } if (wait > 0 && (wait -= dt) <= 0) next();
    if (pull > .02) { if (pass > -900) pass = -1000; } if (hold > 0) { hold -= dt; if (hold <= 0 && !still) play = 1; }
    if (play) { win += dt * (win > 4.6 && win < 6.6 ? .34 : win < 4.6 ? .72 : .62); if (win >= 14) { win = 14; play = 0; hold = 3.5; wrap = true; } } else if (hold <= 0 && wrap) { wrap = false; }
    if (wrap && hold < .2) { win = 0; wrap = false; play = 1; hold = 0; }
    if (pass > -900) { pass += dt * W * .30; if (pass > W * 1.75) { pass = -1000; nextPass = 5; } } else if (pull < .02 && !ptr?.live && (nextPass -= dt) < 0) pass = -40;
    for (const q of pts) q.t += dt; pts = pts.filter(q => q.t < 2.6); if (ptr?.live) { const l = pts[0]; if (!l || Math.hypot(l.x - ptr.x, l.y - ptr.y) > 26 || l.t > .5) { pts.unshift({ x: ptr.x, y: ptr.y, t: 0 }); pts = pts.slice(0, TRAIL - 1); } }
  }
  let wrap = false, wait = 0; const U = new Float32Array(TRAIL * 3);
  function draw() {
    if (!G || !landT || !winT) return; const R = Math.min(W * .17, 118) * (W < 700 ? 1.5 : 1); U.fill(0); if (ptr?.live) U.set([ptr.x, ptr.y, R], 0); pts.forEach((q, i) => { const s = 1 - Math.pow(q.t / 2.6, 2.2); U.set([q.x, q.y, Math.max(.01, R * s)], (i + 1) * 3); });
    const run = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }, bind = (t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }; for (let i = 0; i < 4; i++) bind(null, i); bind(sindhT, 2); bind(gridT, 3);
    const storm = Math.exp(-Math.pow((win - 4.6) / 2.6, 2)); gl.useProgram(scene.p); bind(landT, 0); bind(winT, 1); gl.uniform1i(scene.u('land'), 0); gl.uniform1i(scene.u('wins'), 1); gl.uniform1i(scene.u('sindh'), 2); gl.uniform1i(scene.u('grid'), 3); gl.uniform4f(scene.u('sbox'), ...sbox); gl.uniform1f(scene.u('pull'), pull); gl.uniform1f(scene.u('waveAll'), still ? 99 : waveAll); gl.uniform1f(scene.u('waveNew'), waveNew); gl.uniform2f(scene.u('res'), W, gh * cell); gl.uniform4f(scene.u('box'), ...box); gl.uniform1f(scene.u('cell'), cell); gl.uniform1f(scene.u('T'), clock); gl.uniform1f(scene.u('win'), Math.min(win, 13.999)); gl.uniform1f(scene.u('cover'), .30 + storm * .62); gl.uniform1f(scene.u('sweep'), pass); gl.uniform1f(scene.u('fadeX'), (W >= 700 ? .26 : .01) * (1 - Math.min(1, pull * 2.2)) + .012); gl.uniform3fv(scene.u('trail'), U); run(G.f[0], gw, gh);
    const [c, k, a, b, d, e] = G.t; gl.useProgram(blur.p); gl.uniform1i(blur.u('s'), 0); const soft = (src, f, w, h, dx, dy, cut) => { bind(src, 0); gl.uniform2f(blur.u('px'), 1 / w, 1 / h); gl.uniform2f(blur.u('dir'), dx, dy); gl.uniform1f(blur.u('cut'), cut); run(f, w, h); };
    bind(null, 1); soft(c, G.f[1], gw, gh, .55 / gw, 0, .46); soft(a, G.f[2], gw, gh, 0, .55 / gh, 0); soft(b, G.f[3], bw, bh, 1.1 / bw, 0, 0); soft(d, G.f[4], bw, bh, 0, 1.1 / bh, 0);
    gl.useProgram(look.p); [c, k, b, e].forEach((t, i) => { bind(t, i); gl.uniform1i(look.u(['col', 'mark', 'near', 'wide'][i]), i); }); gl.uniform2f(look.u('dims'), gw, gh); gl.uniform1f(look.u('size'), cell * dpr); gl.uniform1f(look.u('off'), gh * cell * dpr - cv.height); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /* ---------- hospitals ---------- */
  function begin() {
    if (worker) return; const base = root.dataset.map || 'hospital-map/'; try { worker = new Worker(base + 'worker.js?v=2'); } catch { worker = {}; failed(); return; } worker.onerror = () => failed(); fetch(base + 'data/meta.json').then(r => r.json()).then(m => { hosp = m.hospitals.map(h => h[0]); fillGrid(); }).catch(() => {});
    worker.onmessage = ({ data: d }) => {
      if (d.type === 'failed') return failed();
      if (d.type === 'ready') { far = d.far; people = d.people; ready = true; fillGrid(); tell(); return; }
      if (d.id !== asked) return; busy = false; if (d.water) { sayEl.textContent = 'That’s water. Try a spot on land.'; next(); return; }
      sites.push(d); waveNew = still ? 99 : 0; wait = WAVE + .5; fillGrid(); placePins(); tell(); if (still) { next(); draw(); }
    };
  }
  function failed() { ready = false; sayEl.textContent = 'The live map couldn’t load here.'; }
  function next() { if (!busy && queue.length && sites.length < 5) build(queue.shift()); }
  function build(cell) { if (!ready || busy || sites.length >= 5) return; busy = true; asked++; worker.postMessage({ type: 'reach', id: asked, cell }); sayEl.textContent = 'Finding every road out of here…'; }
  const cellOf = (la, lo) => Math.floor((GEO.north - la) / GEO.res) * GEO.cols + Math.floor((lo - GEO.west) / GEO.res), spot = c => [sbox[0] + (c % GEO.cols + .5) / GEO.cols * sbox[2], sbox[1] + (Math.floor(c / GEO.cols) + .5) / GEO.rows * sbox[3]];
  function placePins() { while (pinsEl.children.length > sites.length) pinsEl.lastChild.remove(); sites.forEach((d, i) => { let el = pinsEl.children[i]; if (!el) { el = document.createElement('b'); el.textContent = i + 1; pinsEl.append(el); } const [x, y] = spot(d.start); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }); }
  // what the grid of dots knows: people over an hour away, minutes to the newest hospital, and to the ones before it
  function fillGrid() {
    if (!G) return; const g = new Uint8Array(gw * gh * 4), at = c => { const x = Math.floor((sB[0] + (c % GEO.cols + .5) / GEO.cols * sB[2]) / cell), y = Math.floor((sB[1] + (Math.floor(c / GEO.cols) + .5) / GEO.rows * sB[3]) / cell); return x >= 0 && y >= 0 && x < gw && y < gh ? (gh - 1 - y) * gw + x : -1; };
    if (far) { const sum = new Float32Array(gw * gh); for (let i = 0; i < far.length; i++) { const k = at(far[i]); if (k >= 0) sum[k] += people[i]; } for (let k = 0; k < sum.length; k++) if (sum[k] > 12) g[k * 4] = Math.min(255, 26 + Math.sqrt(sum[k]) * 5.2); }
    sites.forEach((d, n) => { const a = d.area, ch = n === sites.length - 1 ? 1 : 2; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const c = ((x + .5) * cell - sB[0]) / sB[2] * GEO.cols, r = ((y + .5) * cell - sB[1]) / sB[3] * GEO.rows, i = Math.floor((c - a.x) / a.size), j = Math.floor((r - a.y) / a.size); if (i < 0 || j < 0 || i >= a.w || j >= a.h) continue; let v = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const I = i + p, J = j + q; if (I >= 0 && J >= 0 && I < a.w && J < a.h) { const t = a.mins[J * a.w + I]; if (t && (!v || t < v)) v = t; } } if (v) { const k = ((gh - 1 - y) * gw + x) * 4 + ch; if (!g[k] || v < g[k]) g[k] = v; } }
      d.hit.forEach((h, i) => { const k = at(far[h]); if (k >= 0) { const q = k * 4 + ch, v = Math.floor(d.mins[i]) + 1; if (!g[q] || v < g[q]) g[q] = v; } }); });
    if (gridT) gl.deleteTexture(gridT); gridT = tex(gw, gh, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, g);
  }
  function reached() { const got = new Set(); sites.forEach((d, n) => { const m = n === sites.length - 1 ? waveNew : 99; d.hit.forEach((h, i) => { if (d.mins[i] <= m) got.add(h); }); }); let t = 0; got.forEach(i => { t += people[i]; }); return t; }
  function tell() {
    const n = sites.length; again.hidden = !n; mineBtn.hidden = n > 0; if (!n) { out.textContent = '915,000'; out.classList.remove('up'); sayEl.textContent = ready ? 'people live more than an hour from a hospital. Tap the map to build one near them.' : 'people live more than an hour from a hospital.'; return; }
    total = reached(); out.textContent = '+' + fmt(total); out.classList.add('up'); const t = waveNew < 60 ? 0 : 1;
    sayEl.textContent = n < 5 ? `more people within an hour, with ${n} of 5 built. ${n === 1 ? 'Where next?' : 'Keep going.'}` : !t ? 'more people within an hour.' : Math.abs(total - MINE) < 2500 ? 'more people within an hour. That’s as good as my best five.' : total > MINE ? 'more people within an hour. You beat my best five!' : `more people within an hour. My best five reach ${fmt(MINE)}.`;
  }
  root.addEventListener('click', e => { if (!building || !ready || e.target.closest('.o-words,a,button')) return; const r = root.getBoundingClientRect(), x = (e.clientX - r.left - sbox[0]) / sbox[2], y = (e.clientY - r.top - sbox[1]) / sbox[3]; if (x < 0 || y < 0 || x > 1 || y > 1 || sites.length >= 5 || busy) return; if (landAt(x, y) < 90) return; ptr = null; tip.hidden = true; queue = []; build(Math.floor(y * GEO.rows) * GEO.cols + Math.floor(x * GEO.cols)); });
  again.addEventListener('click', () => { sites = []; queue = []; busy = false; asked++; waveNew = 99; fillGrid(); placePins(); tell(); if (still) draw(); });
  mineBtn.addEventListener('click', () => { queue = BEST.map(b => cellOf(...b)); next(); });
  const move = e => { const r = root.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top, live: true, touch: e.pointerType !== 'mouse' }; root.classList.add('looked'); }, leave = () => { if (ptr) ptr.live = false; };
  root.addEventListener('pointermove', e => { if (e.target.closest('.o-panel,a,button')) leave(); else move(e); }); root.addEventListener('pointerdown', e => { if (!e.target.closest('.o-panel,a')) move(e); }); root.addEventListener('pointerleave', leave); for (const k of ['pointerup', 'pointercancel']) root.addEventListener(k, e => { if (e.pointerType !== 'mouse') setTimeout(leave, 900); });
  slider.addEventListener('input', () => { win = +slider.value; play = 0; wrap = false; hold = still ? 0 : 7; label(); if (still) draw(); });
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }), at = root.dataset.assets || 'assets/';
  Promise.all([load(at + 'img/dadu.webp'), load(at + 'img/dadu-windows.png'), load(at + 'img/sindh.webp')]).then(([a, b, z]) => {
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); landT = tex(0, 0, true, a); winT = tex(0, 0, true, b); sindhT = tex(0, 0, true, z); { const k = document.createElement('canvas'); k.width = 440; k.height = 470; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(z, 0, 0); sd = x.getImageData(0, 0, 440, 470).data; } const k = document.createElement('canvas'); k.width = 416; k.height = 540; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, 416, 540).data; data = new Uint8Array(416 * 540); for (let i = 0; i < data.length; i++) data[i] = d[i * 4];
    layout(); addEventListener('resize', () => { layout(); if (still) draw(); }); root.classList.add('ready');
    if (still) { win = 5.4; clock = 20; pass = W * .9; label(); story(); tell(); draw(); addEventListener('scroll', () => { story(); draw(); }, { passive: true }); return; }
    new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(root); tell(); window.orbit = { story, sites: () => sites, state: () => ({ prog, pull, ready, total, waveAll, building }), step, draw, label, set(w, p) { win = w; pass = p; }, at(x, y) { ptr = { x, y, live: true }; readTip(); } };
    // a sample of Sindh's dots as they stand on the screen, for the portrait (moments.js)
    window.orbitDots = n => { const o = []; let tries = 0; if (far) for (let i = 0; i < n * .16; i++) { const k = Math.random() * far.length | 0, [x, y] = spot(far[k]); o.push([x, y, sites.length ? [120, 205, 230] : [240, 166, 58], cell * .42]); }
      while (o.length < n && tries++ < n * 30) { const x = Math.random(), y = Math.random(); if (landAt(x, y) < 130) continue; const m = Math.exp(-minsAt(x, y) / 40); o.push([sB[0] + x * sB[2], sB[1] + y * sB[3], [40 + 60 * m, 90 + 90 * m, 104 + 100 * m], cell * (.3 + .14 * m)]); } return o; };
    const frame = t => { requestAnimationFrame(frame); if (!visible || document.hidden || window.orbitStill || root.away) { last = t; return; } const gap = t - last; last = t; if (gap < 200) { slow += (gap - slow) * .06; if (++seen > 80 && slow > 24 && sharp > .5) { sharp *= .8; seen = 0; layout(); } } story(); step(Math.min(.05, gap / 1000)); draw(); label(); readTip(); }; requestAnimationFrame(frame);
  }).catch(() => root.classList.add('flat'));
})();

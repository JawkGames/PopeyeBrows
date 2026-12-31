import * as T from '../../lib/three.module.js';
import { pbrTextures } from '../textures.js';

export const {sin,cos,abs,sqrt,PI:pi}=Math, tau=2*pi;
export const mix=(a,b,t)=>a+(b-a)*t, clamp=x=>Math.min(1,Math.max(0,x));
export const V=(x,y,z)=>new T.Vector3(x,y,z);
export const gold=0xffc554, brass=0xb17435, steel=0xa0a9b6, leather=0x65372a, sole=0x281d26, cream=0xffedcd;
export const sides=[-1,1];

// Yüzey malzeme kimlikleri (tek çizim çağrısında gerçek çoklu PBR yüzey)
export const M = {
  CLOTH: 0, // kumaş, halat, mat organik (Popeye üniforması varsayılan)
  SCALE: 1, // ıslak deniz canavarı pulu / amfibi deri (pul normal + ıslak cila + SSS)
  METAL: 2, // dövme demir, pirinç, altın, çelik (gerçek metalness + IBL yansıma)
  STONE: 3, // kaya, mercan, kemik, bazalt, kabuk (çatlak normal + derin oyuk AO)
  ICE:   4, // kristal buzul buzu (faset normal + düşük pürüz + mavi SSS)
  WOOD:  5, // denizci kalası, bambu, kereste (ahşap lif normali + nemli parlaklık)
  EYE:   6, // ıslak göz korneası, inci, emaye, fildişi (ayna cila + yanardönerlik)
  SKIN:  7, // organik sıcak ten / et (Popeye elleri, yumuşak gözenek + sıcak SSS)
  FIN:   8, // yarı saydam yüzgeç zarı, yosun yaprağı, yarasa kanadı (arkadan ışıklı SSS)
};

const metals=new Set([gold,brass,steel,0x61718a,0x454459,0xcb8148,0xffdf89,0xd2a26e,0xffc23a,0xa0a8b8,0x8a8f9a,0x3c3f4c,0x5a5e6e]);
const colors=new Map();
function color(c){
  if(!colors.has(c))colors.set(c,new T.Color(c));
  return colors.get(c);
}

// Paylaşılan canlı shader uniformları (tüm studioMaterial örnekleri aynı anda güncellenir)
export const MAT_UNIFORMS = {
  uUltra: { value: 1.0 },
  uTime:  { value: 0.0 },
};
export function setUltraDetail(v) { MAT_UNIFORMS.uUltra.value = v; }
export function updateMaterialTime(t) { MAT_UNIFORMS.uTime.value = t; }

// Nonuniform design stations along a seam, interpolated in local coordinates.
export function sample(rows,t){
  const n=rows.length-1,x=clamp(t)*n,i=Math.min(n-1,Math.floor(x)),u=x-i;
  const a=rows[Math.max(i-1,0)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,n)];
  return b.map((v,j)=>v+.5*u*(c[j]-a[j]+u*(2*a[j]-5*v+4*c[j]-d[j]+u*(3*(v-c[j])+d[j]-a[j]))));
}

// One indexed batch per rigid bone. Finish, microstructure and PBR surface type
// share vertex attributes so mixing scales, cloth, bone, eyes and brass needs no draw split.
export class Sculpt {
  p=[]; c=[]; f=[]; m=[]; idx=[];
  mat=0;
  grid(col,n,m,fn,wrap=true,flip=false,finish=metals.has(col)?1:0,grain=.65,mat=null,scale=1){
    const base=this.p.length/3,w=n+(wrap?0:1),tint=color(col);
    const matId = mat !== null ? mat : (finish < 0 ? M.SKIN : metals.has(col) ? M.METAL : this.mat);
    for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
      const [x,y,z,light=1]=fn(i/n,j/m);
      this.p.push(x,y,z);this.c.push(tint.r*light,tint.g*light,tint.b*light);
      this.f.push(finish,grain);
      this.m.push(matId,scale);
      if(j<m&&i<n){
        const a=base+j*w+i,b=base+j*w+(i+1)%w;
        if(flip)this.idx.push(a,a+w,b,b,a+w,b+w);
        else this.idx.push(a,b,a+w,b,b+w,a+w);
      }
    }
  }
  // [height, half width, half depth, depth offset, lateral offset, shade]
  loft(col,rows,{n=32,steps=(rows.length-1)*2,shape=1,warp,finish,grain,mat=null,scale=1}={}){
    const sp=x=>Math.sign(x)*Math.pow(abs(x),shape);
    this.grid(col,n,steps,(u,v)=>{
      const [y,w,d,z=0,x=0,l=1]=sample(rows,v),a=u*tau;
      const p=[x+sp(sin(a))*w,y,z+sp(cos(a))*d,l];
      return warp?warp(p,a,v):p;
    },true,false,finish,grain,mat,scale);
  }
  // Variable-radius sweep with parallel transport. A width or depth of zero
  // tapers the ends of cloth ties, fingers and ornamental reliefs.
  sweep(col,rows,{n=10,steps=(rows.length-1)*3,axis=[1,0,0],shape=1,finish,grain,warp,mat=null,scale=1}={}){
    const pts=Array.from({length:steps+1},(_,i)=>sample(rows,i/steps));
    let x=V(...axis),z;
    this.grid(col,n,steps,(u,v)=>{
      const k=Math.round(v*steps),[a,b,c,w,d=w,l=1]=pts[k];
      if(!u){
        const y=V(...pts[Math.min(steps,k+1)]).sub(V(...pts[Math.max(0,k-1)])).normalize();
        if(abs(x.dot(y))>.999)x=abs(y.z)<.9?V(0,0,1):V(0,1,0);
        z=x.clone().cross(y).normalize();x=y.cross(z).normalize();
      }
      const angle=u*tau,sp=t=>Math.sign(t)*Math.pow(abs(t),shape);
      const s=sp(sin(angle))*w,t=sp(cos(angle))*d;
      const p=[a+x.x*s+z.x*t,b+x.y*s+z.y*t,c+x.z*s+z.z*t,l];
      return warp?warp(p,angle,v):p;
    },true,false,finish,grain,mat,scale);
  }
  line(col,r,pts,opts={}){
    this.sweep(col,pts.map(([x,y,z])=>[x,y,z,r]),{n:7,steps:Math.max(4,pts.length*2),...opts});
  }
  stud(col,x,y,z,w,h=w,d=.5*w,opts={}){
    this.grid(col,opts.n||14,opts.m||8,(u,v)=>{
      const a=tau*u,b=pi*(v-.5);
      return [x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b),.84+.2*v];
    },true,false,opts.finish,opts.grain ?? .25,opts.mat ?? null,opts.scale ?? 1);
  }
  oval(col,r,x,y,z,w,h,opts={}){
    this.line(col,r,Array.from({length:29},(_,i)=>[x+w*sin(tau*i/28),y+h*cos(tau*i/28),z]),{axis:[0,0,1],steps:28,...opts});
  }
  // Convex inset plaque, raised corners and a soft bevel.
  patch(col,pts,h=.018,trim=0,r=.012,mat=null){
    const center=[0,1,2].map(k=>pts.reduce((s,p)=>s+p[k],0)/pts.length);
    const edge=pts.flatMap((p,i)=>[.1,.9].map(t=>p.map((a,j)=>mix(a,pts[(i+1)%pts.length][j],t))));
    const flip=pts.reduce((s,[x,y],i)=>s+x*pts[(i+1)%pts.length][1]-y*pts[(i+1)%pts.length][0],0)<0;
    this.grid(col,edge.length,4,(u,v)=>{
      const p=edge[Math.round(u*edge.length)],k=[0,.045,.14,.55,1][v*4];
      return [mix(p[0],center[0],k),mix(p[1],center[1],k),mix(p[2],center[2],k)+h*[0,.76,.95,1,1][v*4],.66+.34*clamp(v*4)];
    },true,flip,undefined,.65,mat);
    if(trim)this.line(trim,r,[...edge,edge[0]].map(([x,y,z])=>[x,y,z+h*.52]),{axis:[0,0,1]});
  }
  geo(){
    const g=new T.BufferGeometry();
    for(const [name,data,size] of [['position',this.p,3],['color',this.c,3],['uv',this.f,2],['aMat',this.m,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size));
    g.setIndex(this.idx);g.computeVertexNormals();contact(g);
    return g;
  }
}

// Ultra PBR Çoklu-Yüzey Gölgelendiricisi:
// Gerçek metalness, triplanar prosedürel normal kabartması (pul, taş, ahşap, metal, buz),
// ıslak cila yansımaları, yarı saydam SSS yüzgeç/deri ışık geçişi ve yanardönerlik.
export function studioMaterial(){
  const tex = pbrTextures();
  const mat=new T.MeshStandardMaterial({
    vertexColors:true,
    roughness:.58,
    metalness:0.0,
    envMapIntensity:1.15,
    side:T.DoubleSide,
  });
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uUltra = MAT_UNIFORMS.uUltra;
    shader.uniforms.uTime  = MAT_UNIFORMS.uTime;
    shader.uniforms.tScale = { value: tex.scale };
    shader.uniforms.tStone = { value: tex.stone };
    shader.uniforms.tWood  = { value: tex.wood };
    shader.uniforms.tMetal = { value: tex.metal };
    shader.uniforms.tIce   = { value: tex.ice };

    const vHead = `
      attribute vec2 aMat;
      varying vec2 vFinish;
      varying vec2 vMatInfo;
      varying vec3 vLocalP;
      varying vec3 vLocalN;
      varying vec3 vAxisX;
      varying vec3 vAxisY;
      varying vec3 vAxisZ;
    `;
    shader.vertexShader = vHead + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vLocalN = objectNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFinish = uv;
        vMatInfo = aMat;
        vLocalP = position;
        vAxisX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0) + vec3(1e-5));
        vAxisY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0) + vec3(1e-5));
        vAxisZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0) + vec3(1e-5));`);

    const fHead = `
      uniform float uUltra;
      uniform float uTime;
      uniform sampler2D tScale;
      uniform sampler2D tStone;
      uniform sampler2D tWood;
      uniform sampler2D tMetal;
      uniform sampler2D tIce;
      varying vec2 vFinish;
      varying vec2 vMatInfo;
      varying vec3 vLocalP;
      varying vec3 vLocalN;
      varying vec3 vAxisX;
      varying vec3 vAxisY;
      varying vec3 vAxisZ;

      // Tam çözünürlüklü analitik triplanar normal + yükseklik + oyuk örnekleme
      void sampleTriPBR(sampler2D tex, vec3 p, vec3 nObj, vec3 w, float freq, out vec3 nPerturbObj, out float hOut, out float cavOut) {
        vec4 sx = texture2D(tex, p.yz * freq);
        vec4 sy = texture2D(tex, p.xz * freq);
        vec4 sz = texture2D(tex, p.xy * freq);
        vec2 gx = sx.rg * 2.0 - 1.0;
        vec2 gy = sy.rg * 2.0 - 1.0;
        vec2 gz = sz.rg * 2.0 - 1.0;
        // Her projeksiyon düzleminin teğet sapması nesne uzayında birleştirilir
        vec3 px = vec3(0.0, gx.x, gx.y);
        vec3 py = vec3(gy.x, 0.0, gy.y);
        vec3 pz = vec3(gz.x, gz.y, 0.0);
        nPerturbObj = px * w.x + py * w.y + pz * w.z;
        hOut = sx.b * w.x + sy.b * w.y + sz.b * w.z;
        cavOut = sx.a * w.x + sy.a * w.y + sz.a * w.z;
      }
    `;

    shader.fragmentShader = fHead + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float uQ = clamp(uUltra, 0.0, 1.0);
        float mId = floor(vMatInfo.x + 0.5);
        float mScale = max(0.25, vMatInfo.y);
        float polish = max(vFinish.x, 0.0);
        float skinMask = max(-vFinish.x, 0.0);

        float isCloth = step(abs(mId - 0.0), 0.4);
        float isScale = step(abs(mId - 1.0), 0.4);
        float isMetal = step(abs(mId - 2.0), 0.4);
        float isStone = step(abs(mId - 3.0), 0.4);
        float isIce   = step(abs(mId - 4.0), 0.4);
        float isWood  = step(abs(mId - 5.0), 0.4);
        float isEye   = step(abs(mId - 6.0), 0.4);
        float isSkin  = max(skinMask, step(abs(mId - 7.0), 0.4));
        float isFin   = step(abs(mId - 8.0), 0.4);

        vec3 nObj = normalize(vLocalN + vec3(1e-5));
        vec3 triW = pow(max(vec3(0.0001), abs(nObj)), vec3(4.0));
        triW /= max(triW.x + triW.y + triW.z, 0.0001);

        // Yüzey türüne göre özel PBR prosedürel normal + yükseklik + oyuk haritası
        vec3 nPerturbObj = vec3(0.0);
        float hVal = 0.5;
        float cavRaw = 0.5;
        float bumpStr = 0.0;
        if (uQ > 0.05) {
          if (isScale > 0.5)      { sampleTriPBR(tScale, vLocalP, nObj, triW, 1.75 * mScale, nPerturbObj, hVal, cavRaw); bumpStr = 0.42; }
          else if (isStone > 0.5) { sampleTriPBR(tStone, vLocalP, nObj, triW, 0.72 * mScale, nPerturbObj, hVal, cavRaw); bumpStr = 0.58; }
          else if (isWood > 0.5)  { sampleTriPBR(tWood,  vLocalP, nObj, triW, 0.65 * mScale, nPerturbObj, hVal, cavRaw); bumpStr = 0.45; }
          else if (isMetal > 0.5) { sampleTriPBR(tMetal, vLocalP, nObj, triW, 1.45 * mScale, nPerturbObj, hVal, cavRaw); bumpStr = 0.24; }
          else if (isIce > 0.5)   { sampleTriPBR(tIce,   vLocalP, nObj, triW, 0.85 * mScale, nPerturbObj, hVal, cavRaw); bumpStr = 0.48; }
        }

        // Mesafeye bağlı mikro-detay yumuşatması (parlamasız, keskin)
        vec3 pixel = fwidth(vLocalP);
        float detailFade = 1.0 - smoothstep(0.004, 0.028, max(pixel.x, max(pixel.y, pixel.z)));

        // Kumaş dokusu & organik mikro-pürüz (Popeye üniforması ve mat yüzeyler)
        vec3 cell = fract(floor(vLocalP * 235.0) * vec3(0.1031, 0.11369, 0.13787));
        cell += dot(cell, cell.yzx + 19.19);
        float grain = fract((cell.x + cell.y) * cell.z) - 0.5;
        float weave = sin(dot(vLocalP, vec3(404., 155., 186.))) * sin(dot(vLocalP, vec3(-288., 474., 119.)));
        float clothDetail = detailFade * vFinish.y * (grain * 0.21 + weave * 0.065 * (1.0 - isSkin));
        diffuseColor.rgb *= 1.0 + isCloth * clothDetail;

        // Prosedürel PBR kabartma oyuğu ve renk derinliği (pul kenarları, taş çatlakları, ahşap lifleri)
        float cav = (cavRaw - 0.5) * 2.0;
        diffuseColor.rgb *= 1.0 + uQ * (
          isScale * (cav * 0.22 + (hVal - 0.5) * 0.18) +
          isStone * (cav * 0.32 + (hVal - 0.5) * 0.24) +
          isWood  * (cav * 0.26 + (hVal - 0.5) * 0.28) +
          isMetal * (cav * 0.14 + (hVal - 0.5) * 0.12) +
          isIce   * (cav * 0.20 + (hVal - 0.5) * 0.16)
        );
        float upFace = clamp(nObj.y * 0.5 + 0.5, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 1.08, 1.12), uQ * isIce * upFace * 0.25);

        // Yüzey türüne göre fiziksel pürüzlülük (roughnessFactor)
        float baseR = mix(0.66, 0.28, polish);
        baseR = mix(baseR, mix(0.22, 0.42, 1.0 - hVal), isScale * uQ);
        baseR = mix(baseR, mix(0.14, 0.36, 1.0 - hVal), isMetal);
        baseR = mix(baseR, mix(0.74, 0.94, 1.0 - hVal), isStone * uQ);
        baseR = mix(baseR, mix(0.05, 0.20, 1.0 - hVal), isIce);
        baseR = mix(baseR, mix(0.52, 0.84, 1.0 - hVal), isWood * uQ);
        baseR = mix(baseR, 0.04, isEye);
        baseR = mix(baseR, 0.54, isSkin);
        baseR = mix(baseR, 0.30, isFin);
        roughnessFactor = clamp(baseR, 0.04, 0.96);
      `)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        float mAuto = isMetal * mix(0.74, 0.95, polish);
        float mIce  = isIce * 0.16;
        metalnessFactor = clamp(max(mAuto, mIce), 0.0, 0.96);
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Tam çözünürlüklü analitik triplanar normal haritası (sıfır 2x2 bloklaşma, sıfır dikiş çizgisi)
        if (uQ > 0.05 && bumpStr > 0.001) {
          float bFade = mix(0.55, 1.0, detailFade) * uQ * bumpStr * (0.85 + 0.3 * vFinish.y);
          vec3 nPerturbView = vAxisX * nPerturbObj.x + vAxisY * nPerturbObj.y + vAxisZ * nPerturbObj.z;
          normal = normalize(normal + nPerturbView * bFade + vec3(1e-5));
        }
      `)
      .replace('#include <opaque_fragment>', `
        vec3 viewDir = normalize(vViewPosition + vec3(1e-5));
        float ndv = clamp(dot(normal, viewDir), 0.0, 1.0);
        float fres3 = pow(max(0.0001, 1.0 - ndv), 3.0);
        float fres5 = pow(max(0.0001, 1.0 - ndv), 5.0);
        vec3 refl = reflect(-viewDir, normal);
        float lightbox = smoothstep(0.82, 0.99, dot(refl, normalize(vec3(-0.52, 0.68, 0.58))));
        float catch2   = smoothstep(0.92, 0.998, dot(refl, normalize(vec3(0.48, 0.55, 0.68))));
        float band = pow(max(0.0001, 1.0 - abs(refl.y - 0.25)), 6.0);

        // Stüdyo & ıslak cila (clearcoat) yansımaları
        outgoingLight += polish * (vec3(0.09) + 0.65 * diffuseColor.rgb) * (lightbox * 0.85 + band * 0.42 + fres3 * 0.38);

        // Islak deniz canavarı pulu: parlak mukus clearcoat + su altı kenar parıltısı
        float wetSpec = pow(max(0.0001, dot(refl, normalize(vec3(-0.35, 0.78, 0.52)))), 36.0);
        outgoingLight += uQ * isScale * (vec3(0.68, 0.84, 1.0) * (wetSpec * 0.45 + fres5 * 0.28) + diffuseColor.rgb * fres3 * 0.26);

        // Parlak ıslak göz korneası & inci: ikili keskin ışık noktası + ince sedef yanardönerliği
        vec3 irid = 0.5 + 0.5 * cos(6.2831 * (ndv * 1.4 + vec3(0.0, 0.33, 0.67)));
        outgoingLight += isEye * (vec3(1.45, 1.48, 1.55) * (lightbox * 0.9 + catch2 * 1.1) + irid * fres3 * 0.22 * uQ);

        // Kristal buz: keskin iç saçılım (cyan SSS) + ayna kenar yansıması
        outgoingLight += uQ * isIce * (vec3(0.28, 0.72, 1.0) * (fres3 * 0.55 + 0.14) + vec3(1.1, 1.25, 1.35) * (lightbox * 0.7 + catch2 * 0.5));

        // Yarı saydam yüzgeç zarı & yosun yaprağı: güneşten arkadan sızan SSS ışık geçişi
        outgoingLight += uQ * isFin * (diffuseColor.rgb * (0.28 + fres3 * 0.75) + vec3(0.18, 0.26, 0.22) * fres3);

        // Ten & sıcak organik SSS (Popeye elleri/kolları ve canlı yüzeyler)
        outgoingLight += fres3 * (vec3(0.05, 0.06, 0.085) + isSkin * vec3(0.24, 0.075, 0.02));
        outgoingLight += isSkin * diffuseColor.rgb * vec3(0.14, 0.065, 0.042);

        // Kumaş kadife kenar parıltısı (sheen)
        outgoingLight += uQ * isCloth * diffuseColor.rgb * fres3 * 0.16;

        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'pb-ultra-pbr-v3';
  return mat;
}

// Local contact shading stays attached to the moving part. Trace short
// hemisphere rays through a coarse voxelisation once at wardrobe change.
// Smooth the result along triangle edges without crossing material seams.
const rays=[];
for(let i=0;i<24;i++){
  const y=(i+.5)/12-1,r=sqrt(1-y*y),a=2.399963*i;
  rays.push([r*cos(a),y,r*sin(a)]);
}
function contact(g){
  const {position,normal,color}=g.attributes,n=position.count,idx=g.index.array;
  const p=position.array,N=normal.array,C=color.array;
  g.computeBoundingBox();
  const {min,max}=g.boundingBox,k=39;
  const w=Math.ceil(k*(max.x-min.x))+14,h=Math.ceil(k*(max.y-min.y))+14,d=Math.ceil(k*(max.z-min.z))+14;
  const grid=new Uint8Array(w*h*d),xy=w*h,pts=new Float32Array(p.length);
  for(let j=0;j<p.length;j+=3){
    const x=pts[j]=7+k*(p[j]-min.x),y=pts[j+1]=7+k*(p[j+1]-min.y),z=pts[j+2]=7+k*(p[j+2]-min.z);
    grid[(x|0)+w*(y|0)+xy*(z|0)]=1;
  }
  let ao=new Float32Array(n),tmp=new Float32Array(n),weight=new Float32Array(n);
  for(let i=0;i<n;i++){
    const j=i*3,x=pts[j],y=pts[j+1],z=pts[j+2];
    let sum=0;
    for(let u=0;u<rays.length;u++){
      const dir=rays[u],dx=dir[0],dy=dir[1],dz=dir[2];
      const f=dx*N[j]+dy*N[j+1]+dz*N[j+2];
      if(f<.24)continue;
      for(let t=1.61;t<5;t+=1.04){
        if(grid[((x+t*dx)|0)+w*((y+t*dy)|0)+xy*((z+t*dz)|0)]){
          sum+=f*(1.21-.178*t);break;
        }
      }
    }
    ao[i]=Math.max(.33,1-.155*sum);
  }
  for(let pass=0;pass<2;pass++){
    weight.fill(0);tmp.fill(0);
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2],v=ao[a]+ao[b]+ao[c];
      tmp[a]+=v;tmp[b]+=v;tmp[c]+=v;weight[a]+=3;weight[b]+=3;weight[c]+=3;
    }
    for(let i=0;i<n;i++)if(weight[i])ao[i]=tmp[i]/weight[i];
  }
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)C[3*i+j]*=ao[i];
}

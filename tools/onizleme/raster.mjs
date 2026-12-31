// Önizleme: basit yazılım rasterleyici (vertex renkli, lambert). Kullanım: node raster.mjs out.raw W H cols [roty]
import * as T from '../../www/lib/three.module.js';
export function renderObjects(objs, W, H, {roty=0.6, rotx=-0.15, cols=4, cell=256, bg=[200,215,230]}={}){
  const img=new Uint8Array(W*H*3); for(let i=0;i<W*H;i++){img[i*3]=bg[0];img[i*3+1]=bg[1];img[i*3+2]=bg[2];}
  const zb=new Float32Array(W*H).fill(-1e9);
  const L=new T.Vector3(-0.4,0.7,0.8).normalize();
  objs.forEach((root,idx)=>{
    root.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(root); const size=box.getSize(new T.Vector3()); const ctr=box.getCenter(new T.Vector3());
    const sc=(cell*0.85)/Math.max(size.x,size.y,size.z*0.8);
    const ox=(idx%cols)*cell+cell/2, oy=Math.floor(idx/cols)*cell+cell/2;
    const rot=new T.Matrix4().makeRotationY(roty).premultiply(new T.Matrix4().makeRotationX(rotx));
    root.traverse(m=>{
      if(!m.isMesh||!m.visible)return; const g=m.geometry; const P=g.attributes.position, Cc=g.attributes.color; if(!P)return;
      const idxA=g.index?g.index.array:null; const n=idxA?idxA.length:P.count;
      const mw=m.matrixWorld; const v=[new T.Vector3(),new T.Vector3(),new T.Vector3()]; const s=[[],[],[]];
      const glow=m.material.type==='MeshBasicMaterial'; const mc=m.material.color||new T.Color(1,1,1);
      for(let t=0;t<n;t+=3){
        for(let k=0;k<3;k++){const vi=idxA?idxA[t+k]:t+k; v[k].fromBufferAttribute(P,vi).applyMatrix4(mw).sub(ctr).applyMatrix4(rot); s[k]=[ox+v[k].x*sc, oy-v[k].y*sc, v[k].z, vi];}
        const nrm=new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0])); if(nrm.lengthSq()===0)continue; nrm.normalize();
        if(nrm.z<0) nrm.negate();
        const lam=glow?1:0.35+0.75*Math.max(0,nrm.dot(L));
        let col=[1,1,1]; if(Cc){col=[0,0,0];for(let k=0;k<3;k++){col[0]+=Cc.getX(s[k][3])/3;col[1]+=Cc.getY(s[k][3])/3;col[2]+=Cc.getZ(s[k][3])/3;}} else col=[mc.r,mc.g,mc.b];
        const c=col.map(x=>Math.min(255,Math.pow(Math.max(0,x)*lam,1/2.2)*255));
        const minx=Math.max(0,Math.floor(Math.min(s[0][0],s[1][0],s[2][0]))),maxx=Math.min(W-1,Math.ceil(Math.max(s[0][0],s[1][0],s[2][0])));
        const miny=Math.max(0,Math.floor(Math.min(s[0][1],s[1][1],s[2][1]))),maxy=Math.min(H-1,Math.ceil(Math.max(s[0][1],s[1][1],s[2][1])));
        const [a,b,cc]=s; const area=(b[0]-a[0])*(cc[1]-a[1])-(b[1]-a[1])*(cc[0]-a[0]); if(Math.abs(area)<1e-9)continue;
        for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){
          const w0=((b[0]-x)*(cc[1]-y)-(b[1]-y)*(cc[0]-x))/area, w1=((cc[0]-x)*(a[1]-y)-(cc[1]-y)*(a[0]-x))/area, w2=1-w0-w1;
          if(w0<0||w1<0||w2<0)continue; const z=w0*a[2]+w1*b[2]+w2*cc[2]; const i=y*W+x; if(z<=zb[i])continue; zb[i]=z; img[i*3]=c[0];img[i*3+1]=c[1];img[i*3+2]=c[2];
        }
      }
    });
  });
  return img;
}

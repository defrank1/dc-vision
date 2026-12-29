// Coordinates are in meters. Keep the original cheap canopy as a shadow proxy.
(function (root) {
  const T = root.THREE;
  let pack = null;
  async function load(tile, fallback) {
    try {
      // one packed file for the whole city: a shared page may hold at most 512 files
      pack = pack || Promise.all([fetch('canopy/all.json').then(r => r.json()), fetch('canopy/all.bin').then(r => r.arrayBuffer())]);
      const [index, buffer] = await pack, at = index[tile]; if (!at) return fallback;
      const data = new DataView(buffer, at[0], at[1]), trees = [];
      if (data.byteLength % 7) return fallback;
      for (let i=0;i<data.byteLength;i+=7) {
        const kind=data.getUint8(i+6), height=Math.min(31,data.getUint8(i+4)/2);
        const radius=Math.min(height*.59,Math.max(height*.19,data.getUint8(i+5)/4));
        if (height >= 2) trees.push([data.getInt16(i,true)/2,data.getInt16(i+2,true)/2,height,radius,(kind&7)%5,kind>>3]);
      }
      return trees;
    } catch {return fallback;}
  }
  function make(scene,base,capacity,redraw,far=false) {
    const atlas=new T.TextureLoader().load('leaf.webp',()=>{trees.ready=true;redraw()});
    atlas.anisotropy=4;
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:base({atlas:{value:atlas}}),
      vertexShader:`
      attribute vec3 tint;
      attribute float twig;
      attribute vec3 shade;
      varying vec3 vWorld, vColor, vNorm;
      varying vec2 lUV;
      varying float branch;
      void main(){
        vec4 w=instanceMatrix*vec4(position,1.);
        vWorld=w.xyz; vColor=tint*shade; vNorm=normalize(mat3(instanceMatrix)*normal);
        branch=twig;lUV=uv;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader:`
      precision highp float;uniform sampler2D atlas; uniform float night,fogD; uniform vec3 sky;
      varying vec3 vWorld,vColor,vNorm;
      varying vec2 lUV;
      varying float branch;
      ${root.Near.GL}
      void main(){
        vec3 n=normalize(vNorm);
        vec3 c;
        if (branch<.5){
          vec4 leaf=texture2D(atlas,lUV);
          if(leaf.a<.415)discard;
          float sun=dot(n,normalize(vec3(-.45,.62,.64)));
          if(q_light>.5){vec3 al=toL(vColor*(leaf.rgb*vec3(1.04,1.02,.90)+vec3(.05,.065,.03)));al=mix(vec3(dot(al,vec3(.3,.59,.11))),al,.62)*vec3(1.06,.95,.86);float nd=dot(n,sunD),bk=pow(max(0.,dot(normalize(vWorld-cameraPosition),sunD)),4.);float in_=clamp(dot(vColor,vec3(.42)),.45,1.15);vec3 L=sunC*(.62*max(nd*.72+.28,0.)+.10+bk*.35)*in_+mix(gndC,skyC,n.y*.5+.5)*(.55+.45*in_)*1.15;gl_FragColor=fin(al*L*1.75,vec3(0.),vWorld,vec3(1.));return;}
          float back=pow(max(0.,dot(normalize(vWorld-cameraPosition),normalize(vec3(-.45,.62,.64)))),3.);
          c=vColor*(leaf.rgb*vec3(1.08,1.06,.91)+vec3(.036,.065,.02));
          c*=vec3(.60,.65,.74)+vec3(.65,.59,.37)*(.48+.52*sun)+vec3(.43,.54,.18)*back;
          c=mix(c,vec3(dot(c,vec3(.27,.63,.10))),.29)*vec3(.95,.89,.96);
        }else{
          float a=fract(lUV.x*13.+sin(lUV.y*3.)*.22);
          c=vec3(.28,.23,.19)*(.82+a*.3)*(.8+.32*dot(n,vec3(-.45,.62,.64)));
        }
        if(q_light>.5)c=litL(toL(vec3(.42,.37,.32)*(.8+.3*fract(lUV.x*13.))),n,vWorld,.2,n);
        gl_FragColor=fin(c,vec3(0.),vWorld,vec3(.15,.17,.27));
      }`
    });
    if(far)mat.fragmentShader=mat.fragmentShader.replace('leaf.a<.415','leaf.a<.29');
    const variants=buildTreeModels(T,far), models=variants.map(g=>{
      const m=new T.InstancedMesh(g,mat,capacity);
      g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(capacity*3),3));
      m.count=0; m.frustumCulled=false; scene.add(m); return m;
    });
    const scale=new T.Matrix4().makeScale(.20,1/14,.20), scratch=new T.Matrix4();
    const trees={
      ready:false,models,
      clear(){for(const m of models)m.count=0;},
      add(q,transform,seed){
        const m=models[(q[5]+(seed>.5?1:0))%models.length], i=m.count++;
        m.setMatrixAt(i,scratch.copy(transform).multiply(scale));
        m.geometry.attributes.tint.setXYZ(i,.78+seed*.34,.88+seed*.20,.74+seed*.30);
      },
      finish(){for(const m of models){m.instanceMatrix.needsUpdate=true;m.geometry.attributes.tint.needsUpdate=true;}}
    };
    return trees;
  }

  // Try several points on the opposite sidewalk. Test the trunk and crown along
  // rays to both the entrance and upper windows. Retain an uncluttered center.
  function compose(tiles,x,y,F,w,len,height){
    const trees=[];
    for(const t of tiles.values())if(t.near)for(const [u,v,h,r] of t.near.T){
      const dx=u+t.gx-x,dy=v+t.gy-y;
      if(Math.hypot(dx,dy)<w+28) trees.push([dx*F.t[0]+dy*F.t[1],dx*F.n[0]+dy*F.n[1],h,r]);
    }
    const side=Math.min(14,len*.5+7);
    let winner,score=Infinity;
    for (const off of [side, -side, .7*side,-.7*side, .38*side,-.38*side,0,side+5,-side-5]){
      let loss=.025*Math.abs(Math.abs(off)-.65*side);
      for(const [u,v,h,r] of trees){
        if(v< -1 || v>w+1)continue;
        if(Math.hypot(u+off,v)<2.5)loss+=8;
        const t=Math.max(0,Math.min(1,v/w));
        for(const d of [-1.6,0,1.6]){
          const lateral=Math.abs(u+off*(1-t)-d*t);
          if(lateral<.36) loss+=d===0?12:3;
          for(const level of [1.7,height*.48,height*.78]){
            const z=1.7+(level-1.7)*t;
            loss+=Math.max(0,1-Math.hypot(lateral/r,(z-h*.64)/(.39*h)))*(d===0?6:2);
          }
        }
      }
      if(loss<score){winner=off;score=loss;}
    }
    return winner;
  }
  root.Canopy={make,load,compose};
})(window);

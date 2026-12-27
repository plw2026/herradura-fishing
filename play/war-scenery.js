// Art only. These functions share the existing materials, noise texture and clock.
// The generator uses its own seed. No map or simulation random state is consumed.
export function paintCanopy(ctx,autumn,rand){
 const palette=autumn?
 ['#56341d','#79441f','#9b5821','#be782e','#d99e40','#ecb64b']:
 ['#202e1b','#30422a','#425934','#58743d','#718844','#99a75c'];
 const twigs=[],leaves=[];
 function shoot(x,y,a,len,w,tone){
   const dx=Math.cos(a),dy=Math.sin(a);
   twigs.push([x,y,x+dx*len,y+dy*len,w]);
   for(let j=0;j<12;j++){
     const t=.15+.85*rand(),side=j%2?-1:1,h=side*(rand()*13+3);
     const s=5.4+rand()*7.3;
     leaves.push([x+dx*t*len-dy*h,y+dy*t*len+dx*h,a+side*(.35+rand()*1.1),s,
      s*(.31+rand()*.28),Math.max(0,Math.min(5,Math.floor(tone+t*1.05+rand()*2.8-1)))])
   }
 }
 for(let i=0;i<19;i++){
   const a=i*2.39996+rand()*.18,dx=Math.cos(a),dy=Math.sin(a);
   const len=145+78*rand(),light=rand()*1.2;
   twigs.push([256,256,256+dx*len,256+dy*len,2+rand()*3]);
   for(let j=0;j<(autumn?7:9);j++){
     const t=.13+.74*j/8,side=j%2?-1:1;
     shoot(256+dx*t*len,256+dy*t*len,a+side*(.38+rand()*.88),35+(1-t)*rand()*78,1.6,light+t*2.3)
   }
   shoot(256+dx*(len-44),256+dy*(len-44),a,50,1.5,light+2.3)
 }
 // Drape short sprigs over the hub so the branches meet under the canopy.
 for(let i=0;i<14;i++){
   const a=i*2.39996,b=a+.9*rand(),len=42+rand()*51;
   shoot(256-Math.cos(a)*20,256-Math.sin(a)*20,b,len,1.7,.55+rand()*1.3)
 }
 for(const [u,v,x,y,w] of twigs){
   ctx.strokeStyle=w>2?'#463424':'#59402b';ctx.lineWidth=w;
   ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.stroke()
 }
 // A darker half-leaf and lit edge are still visible when the crown is seen up close.
 for(const [x,y,a,s,h,k] of leaves){
   ctx.save();ctx.translate(x,y);ctx.rotate(a);
   ctx.beginPath();ctx.moveTo(-s,0);ctx.bezierCurveTo(-s*.53,-h*1.48,s*.33,-h*1.05,s,-h*.22);
   ctx.bezierCurveTo(s*.1,h*1.28,-s*.48,h*1.26,-s,0);ctx.fillStyle=palette[k];ctx.fill();
   ctx.beginPath();ctx.moveTo(-s,0);ctx.quadraticCurveTo(-s*.1,h*1.65,s,-h*.22);
   ctx.fillStyle='rgba(15,26,16,.24)';ctx.fill();
   if(k>2){ctx.strokeStyle='rgba(245,236,167,.36)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-s,0);ctx.lineTo(s*.76,-h*.16);ctx.stroke()}
   ctx.restore()
 }
}

export const breeze=`
  float branch=max(0.0,vD-.28)*smoothstep(.18,1.8,vHt);
  float gust=sin(time*1.68+dot(vHw.xz,vec2(.42,.27)))+.32*sin(time*3.65+vHw.z*1.45+vHt*1.5);
  transformed.xz+=vec2(.064,.025)*branch*gust;
`;
export const grain=`
  if(vR<.5){
    // Long vertical fissures follow the trunk. On lower branches the grain fades.
    float furrow=vn(vec2((vP.x+vP.z)*39.+vP.y*.62,vP.y*2.25));
    float wood=mix(.77,1.12,smoothstep(.22,.81,furrow));
    diffuseColor.rgb*=mix(wood,1.,smoothstep(1.7,3.9,vP.y))*mix(.57,1.,smoothstep(.02,.94,vP.y));
  }
`;

// The bank is at about five metres from the centreline. Leave bars and fords visible.
export function shallows(autumn,storm,detail){
 const deep=autumn?'vec3(.031,.064,.057)':'vec3(.017,.074,.082)';
 return `
  float wwDepth=1.-smoothstep(1.1,5.15,rv);
  float wwSwirl=vn(vW*.38+vec2(.12,-.09)*time);
  vec3 wwSilt=mix(vec3(.092,.104,.078),vec3(.165,.137,.085),wwSwirl);
  vec3 wwPool=${deep}*(.84+.29*wwSwirl);
  diffuseColor.rgb=mix(wwSilt,wwPool,wwDepth);
  diffuseColor.a=mix(.45,.91,wwDepth);
  ${detail?`
  float wwRipple=vn(vW*vec2(2.7,5.)+vec2(.95,.46)*time+wwSwirl);
  float wwLine=abs(rv-4.65+(wwSwirl-.5)*.64+(wwRipple-.5)*.22);
  float wwFoam=(1.-smoothstep(.02,.34,wwLine))*smoothstep(.32,.79,wwRipple);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.52,.49),wwFoam*${storm?'.73':'.49'});
  diffuseColor.a=max(diffuseColor.a,wwFoam*.83);
  `:''}
 `
}
export const riverLight=`
  {
    float fres=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float refl=.035+.63*fres*fres*fres;
    float shore=mix(.53,1.,smoothstep(.12,.9,wwDepth));
    totalEmissiveRadiance+=skyc*vec3(.91,.995,1.)*refl*shore;
    diffuseColor.a=max(diffuseColor.a,min(1.,refl*1.44));
  }
`;

// Projected detail uses the same local axes and world-space scale as the wall atlas.
// Reference the pre-existing chip, dust and snow masks so they remain on top.
export function weathering(storm,detail){
 return `
  float wwGloss=0.;
  if(ro==0&&vUp>.52&&cid>7.5&&cid<10.5){
    bool tin=cid<8.5;
    vec2 tile=tin?vB*vec2(3.,2.):cid<9.5?vB*vec2(4.,3.):vB*13.+vec2(0.,.4);
    float tint=vn(floor(tile)*.71+hh);
    float fade=1.-smoothstep(.0025,.0084,max(length(gx),length(gy)));
    float stain=smoothstep(.53,.93,nb*.6+nq*.4);
    cc*=1.+(tint-.5)*(tin?.21:.34)*fade;
    cc=mix(cc,cc*(tin?vec3(1.12,.69,.50):vec3(.54,.69,.46)),stain*.68);
    ${detail?`
    float seam=tin?fract(tile.x):fract(tile.y);
    float edge=(1.-smoothstep(.015,.14,seam))-.32*smoothstep(.90,1.,seam);
    cc*=1.-edge*fade*.28;
    `:''}
    wwGloss=(tin?.27:.09)+${storm?'.31':'.04'}*(.5+.5*nb);
  }else if((ro==0||ro==1)&&abs(vUp)<.3){
    float foot=1.-smoothstep(.1,1.7,vWp.y+.32*(nq-.5));
    cc*=1.-foot*.19;
    ${detail?`
    float runs=vn(vec2((vWp.x+vWp.z)*4.6+hh,vWp.y*.27));
    float wallAge=smoothstep(.54,.86,runs*.68+nb*.32);
    cc*=mix(vec3(1.),vec3(.69,.65,.60),wallAge*(.39+.61*nq));
    `:''}
    wwGloss=${storm?'.23':'.045'}*(.45+foot*.55);
  }else if(ro==3&&gls>.5){
    float skyBand=smoothstep(.87,2.36,vL.y+.11*nq);
    cc+=skyc*vec3(.040,.081,.115)*skyBand*(1.-min(1.,glow*2.));
    float wwPane=min(abs(vL.x),abs(vL.y-1.89));
    cc*=.56+.44*smoothstep(.0,.16,wwPane);
    cc*=.77+.23*smoothstep(.01,.22,abs(abs(vL.x)-.62));
  }
 `
}

// Three oblique wave bands keep the highlights from lining up with the terrain grid.
// Same three noise reads per height sample as the original water.
export const waveHeight=`
float wv(vec2 p){
 vec2 flow=p+vec2(.29,.035)*time;
 float broad=vn(mat2(.61,.37,-.23,1.43)*flow);
 float crest=vn(mat2(1.05,-.87,.42,3.93)*flow+vec2(.36*time,broad*.86));
 float fleck=vn(mat2(2.18,1.15,-1.04,6.82)*flow+vec2(.34*crest,-time*.91));
 return broad*.47+crest*.31+fleck*.15;
}`;

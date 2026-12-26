// People of the street and the police: hoodies, caps, jeans, and what each one carries.
import {T,Mesh3,loft} from './models.js?v=p18';
const PI=Math.PI,B={hips:0,spine:1,chest:2,head:3,armL:4,foreL:5,handL:6,armR:7,foreR:8,handR:9,thighL:10,shinL:11,footL:12,thighR:13,shinR:14,footR:15,gun:16};
const R1=.3;
/* roles: 0 top 1 second layer 2 skin 3 metal 4 dark shoes 5 hat 6 crew colour 7 trousers 8 white 9 hair or wood */
export function person(kind){const m=new Mesh3(),cop=kind==='cp',sw=kind==='sw',civ=kind[0]==='v',lady=kind==='v2'||kind==='v4',big=kind==='bg'||kind==='bs'||kind==='v3',k=big?1.17:lady?.88:1;
 const L=(r,o,s=12)=>m.add(loft(r.map(([y,a,b,x=0,z=0])=>[y,a*k,b*k,x,z]),s),o);
 // trousers sit low and loose, the top hangs over them
 L([[.1,.15,.112],[0,.172,.13],[-.08,.168,.132],[-.15,.11,.10]],{bone:B.hips,role:7});
 L([[.13,.17,.128],[.0,.182,.138],[-.05,.176,.134]],{bone:B.hips,role:cop||sw?4:0},14);
 L([[.21,.168,.122],[.08,.16,.12],[-.06,.166,.126]],{bone:B.spine,role:0});
 L([[.33,.07,.066],[.295,.145,.092],[.21,.198,.124],[.08,.188,.134],[-.05,.166,.122]],{bone:B.chest,role:0},14);
 if(cop||sw){m.box(.33*k,.35,.29,{bone:B.chest,role:1,p:[0,.07,0]});for(const x of [-.1,0,.1])m.box(.07,.12,.05,{bone:B.chest,role:sw?1:4,p:[x,-.03,.165]});m.box(.24,.075,.01,{bone:B.chest,role:8,p:[0,.16,-.15]});m.box(.05,.06,.012,{bone:B.chest,role:6,p:[.09,.17,.15]});m.box(.07,.1,.06,{bone:B.hips,role:4,p:[-.19,-.02,.02]}).box(.05,.09,.07,{bone:B.hips,role:4,p:[.18,-.01,.06]})}
 else{ // hood down the back, pocket, zip and drawstrings, chain
  if(!lady)m.ball(.105,10,7,{bone:B.chest,role:kind==='r'||kind==='mo'||kind==='v1'?0:1,p:[0,.27,-.095],s:[1.2,.72,.8]});if(lady){L([[.10,.176,.132],[-.10,.196,.152],[-.26,.206,.168]],{bone:B.hips,role:0},14);m.ball(.075,9,7,{bone:B.chest,role:0,p:[.062,.12,.085],s:[.9,.95,.75]}).ball(.075,9,7,{bone:B.chest,role:0,p:[-.062,.12,.085],s:[.9,.95,.75]})}if(kind==='v4')m.box(.09,.2,.24,{bone:B.hips,role:6,p:[.24,.02,.0]}).box(.025,.62,.02,{bone:B.chest,role:6,p:[.05,.04,.135],r:[0,0,.55]}).box(.025,.62,.02,{bone:B.chest,role:6,p:[.05,.04,-.135],r:[0,0,.55]});if(kind==='v1')m.box(.27,.34,.14,{bone:B.chest,role:6,p:[0,.08,-.21]}).box(.2,.12,.05,{bone:B.chest,role:4,p:[0,.02,-.29]});m.box(.24*k,.11,.04,{bone:B.spine,role:1,p:[0,.02,.125*k]});if(kind!=='bg')m.box(.012,.34,.01,{bone:B.chest,role:8,p:[0,.1,.135*k]});
  if(!civ)m.add(new T.TorusGeometry(.085,.008,5,16,PI),{bone:B.chest,role:big||kind==='sg'?6:3,p:[0,.27,.075],r:[-.55,0,PI]});
  if(!civ)m.box(.34*k,.045,.012,{bone:B.chest,role:6,p:[0,.03,-.137*k]});if(kind==='md')m.box(.27,.32,.13,{bone:B.chest,role:6,p:[0,.06,-.2]}).box(.13,.045,.012,{bone:B.chest,role:8,p:[0,.08,-.27]}).box(.045,.13,.012,{bone:B.chest,role:8,p:[0,.08,-.27]});if(kind==='mo')m.box(.2,.24,.1,{bone:B.chest,role:9,p:[-.08,-.02,-.18],r:[0,0,.2]}).cyl(.022,.03,.16,7,{bone:B.chest,role:5,p:[-.04,.16,-.18]}).cyl(.022,.03,.16,7,{bone:B.chest,role:5,p:[-.11,.16,-.18]})}
 // head, ears, nose, eyes, brows, beard, hair
 const H={bone:B.head};m.ball(.1,14,11,{...H,role:2,p:[0,.135,.012],s:[.9,1.2,1.03]});m.cyl(.053,.066,.12,9,{...H,role:2,p:[0,.01,-.005]});m.ball(.066,9,7,{...H,role:2,p:[0,.075,.045],s:[.95,.72,.9]});
 for(const x of [-1,1]){m.ball(.024,6,5,{...H,role:2,p:[x*.093,.13,.0],s:[.5,1.1,.8]});m.box(.026,.011,.008,{...H,role:8,p:[x*.036,.147,.106]});m.box(.011,.012,.01,{...H,role:4,p:[x*.036,.147,.108]});m.box(.036,.009,.012,{...H,role:9,p:[x*.036,.168,.106],r:[0,0,-x*.12]})}
 m.box(.022,.04,.03,{...H,role:2,p:[0,.122,.115],r:[-.25,0,0]});m.box(.045,.009,.01,{...H,role:4,p:[0,.081,.103]});
 if(kind==='ak'||kind==='bg'||kind==='bs'||kind==='sn')m.ball(.074,9,6,{...H,role:9,p:[0,.066,.045],s:[.98,.62,.96]});
 const cap=(back,role)=>{m.add(new T.SphereGeometry(.112,14,7,0,PI*2,0,PI*.5),{...H,role,p:[0,.168,.004],s:[.95,.92,1.08]});m.add(new T.CylinderGeometry(.088,.088,.012,12,1,false,-PI/2,PI),{...H,role,p:[0,.175,back?-.085:.09],r:[back?-.1:.12,back?PI/2:-PI/2,0],s:[1,1,1.05]})};
 const beanie=role=>{m.add(new T.SphereGeometry(.113,14,8,0,PI*2,0,PI*.52),{...H,role,p:[0,.158,-.003],s:[.96,1.12,1.06]});L([[.185,.107,.118],[.15,.111,.122]],{...H,role,p:[0,0,-.002]},14)};
 const hair=()=>m.add(new T.SphereGeometry(.108,12,7,0,PI*2,0,PI*.5),{...H,role:9,p:[0,.152,-.008],s:[.95,1,1.04]});
 const rag=()=>m.add(loft([[.115,.099,.114],[.06,.092,.108],[.0,.05,.075,0,.03]],12),{...H,role:6,p:[0,0,.012]});
 if(cop){cap(false,5);m.box(.04,.035,.01,{...H,role:6,p:[0,.205,.112]})}else if(sw){m.add(new T.SphereGeometry(.135,12,7,0,PI*2,0,PI*.56),{...H,role:5,p:[0,.162,-.005],s:[.96,1,1.1]});m.box(.17,.055,.05,{...H,role:3,p:[0,.15,.112]});m.add(loft([[.12,.1,.112],[.0,.06,.08]],10),{...H,role:4,p:[0,0,.012]})}
 else if(kind==='v1'){hair();cap(R1<.5,5)}else if(kind==='v2'){hair();m.ball(.112,12,9,{...H,role:9,p:[0,.125,-.03],s:[.98,1.1,.92]});L([[.12,.10,.075,0,-.05],[-.02,.115,.06,0,-.065],[-.16,.10,.045,0,-.075]],{...H,role:9},12)}else if(kind==='v4'){hair();m.ball(.108,12,8,{...H,role:9,p:[0,.14,-.02],s:[.97,1,.98]});L([[.17,.03,.03,0,-.12],[.06,.045,.04,0,-.165],[-.10,.02,.02,0,-.17]],{...H,role:9},9)}else if(kind==='v3'){hair();m.ball(.076,9,6,{...H,role:9,p:[0,.066,.045],s:[.98,.62,.96]})}
 else if(kind==='r'){hair();cap(false,6)}else if(kind==='sg'){hair();rag()}else if(kind==='ak')beanie(6);else if(kind==='mo'){hair();cap(true,5);rag()}else if(kind==='md'){hair();m.add(new T.TorusGeometry(.104,.014,5,18),{...H,role:6,p:[0,.178,0],r:[PI/2,0,0],s:[.96,1.1,1]})}else if(kind==='sn'){m.ball(.128,10,8,{...H,role:0,p:[0,.14,-.028],s:[.98,1.12,1.0]});m.ball(.098,10,8,{...H,role:2,p:[0,.13,.024],s:[.86,1.1,1]})}else if(kind==='bg'){m.add(new T.TorusGeometry(.1,.02,6,18),{...H,role:6,p:[0,.18,0],r:[PI/2,0,0],s:[.98,1.1,1]})}else if(kind==='bs'){hair();m.box(.155,.035,.03,{...H,role:3,p:[0,.147,.105]});m.add(new T.TorusGeometry(.1,.016,6,18,PI*1.2),{bone:B.chest,role:6,p:[0,.25,.09],r:[-.5,0,PI*.9]})}
 // arms, sleeves pushed up on some, sneakers
 const bare=kind==='bg'||kind==='ak';for(const [K,s] of [['L',1],['R',-1]]){
  L([[.05,.054,.058],[-.02,.076,.078],[-.15,.062,.066],[-.31,.052,.057]],{bone:B['arm'+K],role:0});L([[.03,.052,.056],[-.10,.049,.053],[-.22,.041,.045]],{bone:B['fore'+K],role:bare?2:0});L([[-.2,.044,.047],[-.245,.042,.045]],{bone:B['fore'+K],role:bare?6:1});L([[-.235,.03,.036],[-.30,.034,.045],[-.355,.02,.028]],{bone:B['fore'+K],role:sw?4:2},7);
  L([[.05,.088,.095],[-.1,.095,.102],[-.3,.08,.086],[-.45,.074,.08]],{bone:B['thigh'+K],role:7});L([[.05,.074,.078],[-.12,.072,.078],[-.32,.066,.074],[-.41,.069,.08]],{bone:B['shin'+K],role:7});
  if(cop||sw)m.box(.095,.09,.25,{bone:B['foot'+K],role:4,p:[0,-.045,.055]});else m.box(.098,.03,.265,{bone:B['foot'+K],role:8,p:[0,-.078,.055]}).box(.092,.065,.24,{bone:B['foot'+K],role:kind==='r'||kind==='md'?6:kind==='sg'?8:4,p:[0,-.035,.05]}).box(.05,.012,.09,{bone:B['foot'+K],role:8,p:[0,.0,.075]})}
 if(civ)return m.make();
 const G=B.gun,g=(x,y,z,p,r,role=3)=>m.box(x,y,z,{bone:G,role,p,r}),c=(r,l,p,role=3,s=9)=>m.cyl(r,r,l,s,{bone:G,role,p,r:[PI/2,0,0]});
 if(kind==='sg'){c(.017,.66,[0,.028,.46]);c(.019,.5,[0,-.006,.38]);c(.028,.17,[0,-.006,.36],9);g(.045,.07,.22,[0,.005,.02]);g(.036,.075,.27,[0,-.035,-.2],[.16,0,0],9)}
 else if(kind==='ak'||kind==='bs'){const w=kind==='bs'?6:9;g(.042,.07,.28,[0,.0,.04]);g(.04,.045,.17,[0,.0,.26],undefined,w);c(.011,.3,[0,.018,.47]);c(.011,.2,[0,.045,.35]);g(.03,.13,.06,[0,-.09,.13],[.35,0,0]);g(.03,.09,.05,[0,-.165,.175],[.75,0,0]);g(.034,.08,.24,[0,-.02,-.2],[.08,0,0],w);g(.03,.08,.035,[0,-.07,-.03],[-.3,0,0],w);g(.012,.05,.012,[0,.045,.58])}
 else if(kind==='sn'){g(.042,.06,.36,[0,0,.02],undefined,9);c(.013,.6,[0,.02,.5]);c(.024,.22,[0,.078,.08]);g(.036,.09,.26,[0,-.03,-.24],[.1,0,0],9)}
 else if(kind==='bg'){g(.05,.085,.36,[0,.01,.06]);c(.02,.42,[0,.02,.44]);c(.026,.2,[0,.02,.42],4);m.cyl(.085,.085,.05,14,{bone:G,role:3,p:[0,-.1,.12],r:[0,0,PI/2]});g(.036,.09,.2,[0,-.02,-.2]);g(.03,.09,.035,[0,-.07,-.05],[-.3,0,0]);g(.02,.07,.02,[0,-.04,.36])}
 else if(kind==='sw'){g(.044,.075,.27,[0,.0,.05]);g(.04,.05,.22,[0,.005,.29]);c(.012,.2,[0,.012,.47]);g(.03,.15,.055,[0,-.1,.12],[.25,0,0]);g(.035,.085,.2,[0,-.015,-.18]);g(.035,.05,.12,[0,.065,.07]);c(.016,.08,[.035,-.01,.36],3)}
 else if(kind==='cp'||kind==='mo'||kind==='md'){g(.032,.05,.2,[0,.03,.12]);g(.03,.11,.045,[0,-.03,.045],[-.2,0,0],kind==='cp'?3:4)}
 else{g(.042,.075,.24,[0,.01,.08]);c(.014,.12,[0,.02,.25]);g(.03,.17,.036,[0,-.10,.03]);g(.026,.05,.16,[0,.005,-.13]);g(.03,.05,.03,[0,-.04,.18])}
 return m.make()}

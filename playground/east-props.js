import * as T from 'three'
const red=0xe93442,gold=0xffbc22,ink=0x173951,steel=0xa9bbc7,white=0xfff8df,sea=0x008e87

// Job props don't create hidden physics bodies after the contract ends.
// They share a single parent so cancelling works during every animation.
export function props({root,group,cyl,egg,box,mesh,east}){
 const stage=group(root)
 const bin=group(stage)
 box(bin,sea,0,.61,0,.841,.946,.719,.086)
 box(bin,ink,0,1.123,0,.916,.12,.805,.052)
 box(bin,gold,0,1.198,.034,.864,.071,.733,.036)
 for(const s of [-1,1]){
   cyl(bin,ink,s*.347,.162,-.207,.155,.132).rotation.z=Math.PI/2
   for(let i=0;i<3;i++){
     const a=i*2.094
     box(bin,white,Math.sin(a)*.128,.65+.128*Math.cos(a),s*.365,.218,.087,.033).rotation.z=-a
   }
 }
 const bins=[bin,...Array.from({length:3},()=>{const copy=bin.clone();stage.add(copy);return copy})]
 const cot=group(stage)
 box(cot,steel,0,.41,0,.917,.132,2.067,.064)
 box(cot,white,0,.535,0,.864,.178,2.013,.079)
 egg(cot,0xffd051,0,.824,.591,.338)
 egg(cot,0x459be9,0,.701,-.251,.344,.234,.639)
 box(cot,red,0,.919,-.273,.611,.098,.641,.037)
 box(cot,white,0,.978,-.273,.367,.037,.13)
 box(cot,white,0,.978,-.273,.13,.037,.367)
 for(const s of [-1,1]){
   box(cot,steel,s*.402,.74,0,.082,.102,2.271)
   box(cot,ink,s*.124,1.145,.551,.076,.031,.024)
   egg(cot,ink,s*.122,.664,-.825,.113,.11,.15)
   for(const t of [-1,1]){
     cyl(cot,steel,s*.39,.465,t*.846,.037,.612)
     cyl(cot,ink,s*.39,.162,t*.846,.139,.111).rotation.z=Math.PI/2
   }
 }
 const boxStack=group(stage)
 for(const s of [-1,1]){
   cyl(boxStack,gold,s*.44,0,0,.482,.838).rotation.x=Math.PI/2
   for(const t of [-1,1])cyl(boxStack,0x8c5729,s*.44,0,t*.225,.488,.037).rotation.x=Math.PI/2
 }
 const smoke=group(stage)
 for(let i=0;i<4;i++)egg(smoke,i%2?steel:0x556977,0,0,0,.225+i*.045)
 const zone=group(stage)
 const ring=mesh(zone,new T.RingGeometry(1.48,1.74,32),gold,0,.109,0)
 ring.rotation.x=-Math.PI/2
 const chute=group(stage)
 box(chute,0xff941b,0,.455,0,1,.883,.767,.062)
 box(chute,white,0,.455,0,.154,.89,.788)
 box(chute,white,0,.455,0,1.009,.143,.789)
 for(let i=0;i<8;i++){
   const geo=new T.SphereGeometry(1.177,6,9,Math.PI*i/4,Math.PI/4,0,Math.PI/2)
   mesh(chute,geo,i%2?white:red,0,2.015,0).scale.y=.656
   const x=Math.cos(i*.786),z=Math.sin(i*.786)
   const string=cyl(chute,ink,x*.777,1.425,z*.777,.023,1.49)
   string.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x*.731,1.19,z*.731).normalize())
 }
 const flock=group(stage),sheep=east.animals[0].g.clone()
 flock.add(sheep)
 box(flock,0xf98a21,0,.353,0,1.174,.165,1.583,.079)
 for(const s of [-1,1])box(flock,red,s*.546,.652,0,.057,.509,1.5)
 const cable=cyl(stage,ink,0,0,0,.044,1)
 function clear(){
   for(const o of stage.children)o.visible=false
 }
 clear()
 return {clear,bins,cot,boxStack,smoke,chute,zone,flock,cable}
}

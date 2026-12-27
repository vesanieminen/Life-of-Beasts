// Stable IDs identify purchases in save files. A garage licence lets its
// owner call a vehicle. Public vehicles remain available to everyone.
export const vehicles=[
 {id:'bike',name:'Bicycle',price:40},{id:'scooter',name:'Scooter',price:60},
 {id:'pickup',name:'Pickup',price:90},{id:'forklift',name:'Forklift',price:110},
 {id:'boat',name:'Boat',price:125},{id:'fire',name:'Fire engine',price:150},
 {id:'helicopter',name:'Helicopter',price:200},{id:'plane',name:'Plane',price:250},
 {id:'garbage',name:'Bin truck',price:110},{id:'ambulance',name:'Ambulance',price:160},
 {id:'bulldozer',name:'Dozer',price:190},{id:'tow',name:'Tow truck',price:150},
 {id:'tractor',name:'Tractor',price:140}
]
export const cottages=[
 {id:'lemon',height:4,name:'Lemon Cove',area:'West of Bay Threads',price:100,x:-19.4,z:8.3,w:11.6,d:6.5,color:0xffec94,roof:0x2aaeac},
 {id:'mint',height:5.5,name:'Mint Lodge',area:'North of the market',price:150,x:-24,z:-29,w:9.3,d:6,color:0x8fe7cb,roof:0x16877c},
 {id:'rose',height:4,name:'Rose House',area:'North of Rescue',price:175,x:0,z:-29,w:9.3,d:6,color:0xf89aaa,roof:0xef473c},
 {id:'honey',height:7,name:'Honey Hill',area:'North of the garage',price:200,x:24,z:-29,w:9.3,d:6,color:0xffe6a2,roof:0x193559},
 {id:'orchid',name:'Iris Villa',area:'North Gardens · West',price:380,x:-30,z:-53,w:13.6,d:11.2,height:5.5,color:0xdfbeff,roof:0x7045ae,villa:true},
 {id:'tide',name:'Tide Manor',area:'North Gardens · East',price:520,x:-10,z:-53,w:15,d:12,height:5.5,color:0xadf2ea,roof:0x176bb8,villa:true},
 {id:'reef',name:'Reef Flat',area:'North Quay · West',price:85,x:-55,z:-53,w:8,d:6,height:6.52,floor:3.6,apartment:true,color:0x8be4f3,roof:0x007892},
 {id:'dusk',name:'Dusk Loft',area:'North Quay · East',price:115,x:-45,z:-53,w:8,d:6,height:6.52,floor:3.6,apartment:true,color:0xffb394,roof:0xca4269}
]
export const furniture=[
 {id:'plant',name:'Palm',price:15},{id:'lamp',name:'Lamp',price:20},
 {id:'bed',name:'Bed',price:35},{id:'arcade',name:'Arcade',price:50},
 {id:'stereo',name:'Stereo',price:28}
]
export const milestones=[0,3,7,12,20]
export function levelFor(n){
 let level=1
 while(level<milestones.length&&n>=milestones[level])level++
 return level
}
export const rewards=[
 {name:'Comet boots',target:5,index:3},
 {name:'Star wand',target:10,index:4},
 {name:'Starbound',target:15},
 {name:'Dragon',target:3,career:true}
]

export const colors=[
 ['Default',null],['Mango',0xffbd18],['Lagoon',0x32cedd],['Lavender',0xc58bff],['Kiwi',0x88d547],
 ['Coral',0xff6744],['Peach',0xffae85],['Bubblegum',0xff78b1],['Sky',0x68a6ff],['Mint',0x50e4a6],
 ['Cream',0xffefd4],['Cocoa',0xb87348],['Plum',0x9752ab]
]
// The first four named swatches are the original P1–P4 body colors.
// Use the same selection for 3D materials, the map and menu indicators.
const skinIndex=(slot,profile)=>profile?.color||slot%4+1
const swatches=colors.map(([,hex])=>hex&&'#'+hex.toString(16).padStart(6,'0'))
export const skinTone=(slot,profile)=>colors[skinIndex(slot,profile)][1]
export const skinColor=(slot,profile)=>swatches[skinIndex(slot,profile)]
export function inkOn(color){
 const rgb=parseInt(color.slice(1),16)
 const brightness=.299*(rgb>>16)+.587*(rgb>>8&255)+.114*(rgb&255)
 return brightness<120?'#fff':'#102744'
}
export const shapes=[
 // Name, face width and height, chest width and height, arm and leg girth.
 ['Classic',1,1,1,1,1],['Bean',.93,1.08,.88,1.12,.86],['Plump',1.09,.94,1.24,1,1.19],
 ['Brawny',.9,.92,1.19,1.04,1.34],['Chibi',1.18,1.1,.89,.92,.92]
]
export const finishes=['plain','stripe','rally']
export const upgrades=[
 {id:'garden',name:'Garden',price:55},{id:'tank',name:'Aquarium',price:75},
 {id:'pad',name:'Roof pad',price:115}
]
export const pearls=[
 {id:'maze',name:'Secret garden',clue:'Trace the hedges north of town',x:-20,y:.85,z:-36.5},
 {id:'orchard',name:'Old orchard',clue:'Behind the western villa',x:-33,y:1,z:-61.5},
 {id:'nest',name:'Eagle’s nest',clue:'Above the eastern villa',x:-8,y:7.54,z:-56},
 {id:'reef',name:'Jade reef',clue:'Dive south of the west bridge',x:-47,y:-3.8,z:14},
 {id:'wreck',name:'Lost galleon',clue:'Dive east of the ferry docks',x:31,y:-3.8,z:39},
 {id:'lens',name:'Hidden cove',clue:'Swim behind the lighthouse',x:12,y:-2.6,z:-58}
]
export const feats=[
 {name:'Triple crown',item:'Victory cap',tip:'Win 3 battles',target:3,key:'win',index:0,n:14},
 {name:'Master mechanic',item:'Golden wrench',tip:'Make 5 repairs',target:5,key:'repair',index:4,n:12},
 {name:'Harbor legend',item:'Festival kite',tip:'Finish 12 job types',target:12,key:'variety',index:4,n:13},
 {name:'Pearl diver',item:'Jelly hood',tip:'Find all 6 pearls',target:6,key:'found',index:0,n:15}
]

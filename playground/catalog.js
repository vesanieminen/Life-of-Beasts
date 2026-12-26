// Stable IDs identify purchases in save files. A garage licence lets its
// owner call a vehicle. Public vehicles remain available to everyone.
export const vehicles=[
 {id:'bike',name:'Bicycle',price:40},{id:'scooter',name:'Scooter',price:60},
 {id:'pickup',name:'Pickup',price:90},{id:'forklift',name:'Forklift',price:110},
 {id:'boat',name:'Boat',price:125},{id:'fire',name:'Fire engine',price:150},
 {id:'helicopter',name:'Helicopter',price:200},{id:'plane',name:'Plane',price:250}
]
export const cottages=[
 {id:'lemon',name:'Lemon Cove',area:'West of Bay Threads',price:100,x:-18,z:8.3,w:9,d:6.5,color:0xffec94,roof:0x2aaeac},
 {id:'mint',name:'Mint Lodge',area:'North of the market',price:150,x:-24,z:-29,w:8,d:6,color:0x8fe7cb,roof:0x16877c},
 {id:'rose',name:'Rose House',area:'North of Rescue',price:175,x:0,z:-29,w:8,d:6,color:0xf89aaa,roof:0xef473c},
 {id:'honey',name:'Honey Hill',area:'North of the garage',price:200,x:24,z:-29,w:8,d:6,color:0xffe6a2,roof:0x193559}
]
export const furniture=[
 {id:'plant',name:'Palm',price:15},{id:'lamp',name:'Lamp',price:20},
 {id:'bed',name:'Bed',price:35},{id:'arcade',name:'Arcade',price:50}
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

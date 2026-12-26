// Stable part IDs are scoped to a licensed vehicle type in one player's
// garage. These offers are also the source of truth for save validation.
export const tuning=[
 {id:'motor',name:'Power',price:75,description:'+20% speed, +25% acceleration'},
 {id:'brakes',name:'Brakes',price:40,description:'+40% braking force'},
 {id:'grip',name:'Handling',price:55,description:'+15% turning rate and less drift'},
 {id:'armor',name:'Armor',price:90,description:'+4 durability points'}
]

// A model can be shared by different local drivers. Derive every setting
// from stock so boarding, repainting and repeat calls cannot stack a bonus.
// Preserve the damage fraction when a different driver brings armor.
export function equipVehicle(car,profile){
 const {part}=car
 const stock=car.stock??={speed:car.maxSpeed,durability:part.max}
 const installed=id=>profile?.tuned?.(car.kind,id)
 const power=installed('motor'),grip=installed('grip')
 car.powerRatio=power?1.2:1
 car.maxSpeed=stock.speed*car.powerRatio
 car.acceleration=power?25:20
 car.braking=installed('brakes')?51.8:37
 car.turnRatio=grip?1.15:1
 car.traction=(car.water?5:11)*(grip?1.5:1)
 const durability=stock.durability+(installed('armor')?4:0)
 if(part.max!==durability){
   part.hp=part.hp/part.max*durability
   part.max=durability
 }
}

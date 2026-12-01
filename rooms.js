Object.assign(rooms,{
 class:["5학년 교실","v31-class.jpg"],
 studio:["방송실","v31-studio.jpg"],
 desk:["행사 준비실","v31-desk.jpg"],
 vault:["행사 보관실","v31-vault.jpg"]
});
const physicalPositions={
 stage:{schedule:[20,67,15,10],empty:[50,82,41,23],recorder:[78,67,8,8],list:[86,59,11,9],left:[20,67,15,10],cameraPhoto:[78,58,7,10]},
 hall:{cameraMap:[68,51,7,11]},
 class:{card:[29,78,13,10],list:[64,82,12,13]},
 studio:{receive:[24,77,18,15],monitor:[57,56,23,28],replicas:[83,76,29,29],notice:[49,79,8,6],right:[57.5,80,9,12]},
 desk:{route:[25,79,23,19],receipt:[52,79,13,20],crate:[78,70,26,32],header:[60,30,7,10],memo:[70,33,7,10]},
 vault:{list:[50,82,22,13],locker:[[30,63,34,20],[69,63,34,20]]}
};
function sceneTarget(room,id,index,x,y){
 const item=physicalPositions[room]?.[id];
 if(Array.isArray(item?.[0]))return item[index];
 return item||[x,y,10,12];
}

// A small local service loop. Vehicles use the city's existing spacing, signals,
// stopping and collision rules. Only the Street drive start adds this traffic.
const beachTraffic13 = (() => {
  const movers = [];
  function clear() {
    for (const t of movers) {
      t.obj.removeFromParent();
      const i = traffic.indexOf(t);
      if (i >= 0) traffic.splice(i,1);
    }
    movers.length = 0;
  }
  function begin() {
    clear();
    const circuits = [
      [pt(363,363),pt(363,-123),pt(117,-123),pt(117,363)],
      [pt(357,-117),pt(357,357),pt(123,357),pt(123,-117)]
    ];
    const offsets = [[93,153,283,490,729,918,1106,1228,1374], [247,331,381,444,586,748,898,1060,1275]];
    circuits.forEach((points,loop) => {
      const route = trafficPath13(points);
      offsets[loop].forEach((offset,j) => {
        const cruise=8.2+(j*3+loop*2)%6;
        const t = {route,pos:(route.path[6].start+offset)%route.len,cruise,speed:cruise};
        aiPosition(t);
        if (dist(P,t)<18 || parked.some(p=>dist(p,t)<10) || traffic.some(o=>dist(o,t)<12) || metro.bumper(t.x,t.z,3)) return;
        t.obj=aiModels[(j*5+loop*3+1)%aiModels.length].clone();
        t.obj.visible=false;
        traffic.push(t); movers.push(t); scene.add(t.obj);
      });
    });
  }
  return {begin,clear};
})();

// Signs live on the existing elevated decks and leave the full road clearance.
function coastSigns13() {
  const struts = new Parts();
  const routes = [
    [360,0,'North Key','Sun Pier','08','02'],
    [240,0,'Glass Mile','East Beach','01','02'],
    [0,1,'Old Harbor','North Key','05','08'],
    [0,3,'Hill Gardens','North Key','04','08'],
    [-240,2,'Old Harbor','Hill Gardens','05','04'],
    [360,2,'Glass Mile','East Beach','01','02']
  ];
  for (const [x,index,left,ahead,a,b] of routes) {
    const [,z,,width,soffit] = coastCover13[index];
    const y=soffit+1.43, face=z+width*.5+.36;
    const map=canvasTex(1024,160,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#286b5a'); g.addColorStop(1,'#115048');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      c.strokeStyle='#eff4db';c.fillStyle='#fff6dc';c.lineWidth=4;
      for (let i=0;i<2;i++) {
        const dx=512*i;
        c.strokeRect(dx+7,7,498,146);
        c.font='700 47px Deck,Arial'; c.textBaseline='middle';c.textAlign='left';
        c.fillText(i?ahead:left,dx+113,62,363);
        c.fillStyle='#f4ca76'; c.fillRect(dx+114,100,64,33);
        c.fillStyle='#182924';c.font='700 23px Meter,monospace';c.fillText(i?b:a,dx+131,117);
        c.fillStyle='#fff6dc'; c.font='500 22px Meter,monospace';
        c.fillText(i?'THRU TRAFFIC':'LEFT LANE',dx+193,117);
        c.save(); c.translate(dx+63,81); if(!i)c.rotate(-PI/2);
        c.beginPath(); c.moveTo(-32,1);c.lineTo(0,-33);c.lineTo(32,1);c.lineTo(11,1);
        c.lineTo(11,37);c.lineTo(-11,37);c.lineTo(-11,1);c.closePath();c.fill();c.restore();
      }
    });
    const faceMat=new T.MeshBasicMaterial({map,color:0xd8e0d6});
    plane(x,y,face,17.6,2.75,faceMat,0,0);
    struts.box(x,y,face-.17,17.85,2.91,.267,0x526061);
    for(const side of [-1,1]){
      struts.box(x+side*5,y-1.415,face+.16,1.58,.103,.46,0x3b4647);
      struts.box(x+side*5,y-1.348,face+.16,1.26,.057,.34,0xffe9ab,0,0,0,3);
    }
  }
  struts.bake();
}

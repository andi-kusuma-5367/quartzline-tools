// One more way into Free mode. The same car, job, navigation and save state are
// used throughout; setting a destination is not a new mission or a reward.
function streetDrive13() {
  if (mode !== 'title' || menuPage || after9.active()) return;
  freeDrive(false);
  putCar(363.3, 303, 0, homeCar);
  cabin.select(0, false);
  beachTraffic13.begin();
  if (!life.motionState().profile.job) {
    pin = {x:3.3, z:-737, title:'North Key • via Luma Bridge'};
  }
  updateObjective();
  $('callout').hidden = true;
  hintT = 5;
}

// Skip the projection onto the road centre line: that short lateral offset is
// not a turn. Use the first real change of bearing on the current itinerary.
function nextTurn13(path, heading, remaining) {
  if (path.length < 2) return null;
  let previous = null, meters = 0;
  const first = path.length > 2 && path[1].edge ? 1 : 0;
  for (let j = first+1; j < path.length; j++) {
    const a = path[j-1], b = path[j];
    const span = dist(a,b);
    if (span < .65 || (j === path.length-1 && path.length > 2 && !b.edge)) continue;
    const bearing = atan(b.x-a.x,a.z-b.z);
    if (previous === null) {
      if (abs(ad(bearing,heading)) > 2.41 && span > 14) return ['↶','U-turn',''];
    } else {
      const delta = ad(bearing,previous);
      if (abs(delta) > .52) return [delta>0?'↱':'↰', delta>0?'Right':'Left', Math.round(meters)+' m'];
    }
    meters += span;
    previous = bearing;
  }
  if (remaining < 23) return ['◆','Arriving',''];
  return ['↑', 'Ahead', Math.round(meters || remaining)+' m'];
}

function roadHud13() {
  const road = mode === 'world' && session === 'free' && !loft8.active() && !air.active() &&
    !tide.active() && !metro.active() && !fair.active() && !black10.active() &&
    !riviera.bay12.active() && !hound.busy();
  document.body.classList.toggle('onStreet13',road);
  if (!road) return;
  const el = $('turn13');
  const next = navTarget && P.driving && !cabin.on() && nextTurn13(route,P.a,routeLen);
  el.hidden = !next;
  if (!next) return;
  const [symbol, instruction, distance] = next;
  if (el.firstElementChild.textContent !== symbol) el.firstElementChild.textContent = symbol;
  if (el.children[1].textContent !== instruction) el.children[1].textContent = instruction;
  if (el.lastElementChild.textContent !== distance) el.lastElementChild.textContent = distance;
}

function coastMenu13() {
  const cue = document.createElement('div');
  cue.id='turn13'; cue.hidden=true;
  cue.innerHTML='<b aria-hidden="true"></b><span></span><strong></strong>';
  $('nav').prepend(cue);
  const launch = document.createElement('section');
  launch.id='port13';
  launch.innerHTML=`<div class="coastStamp"><i aria-hidden="true"></i> PORT LUMA <span>/</span> BLUEWATER</div>
    <h1 aria-label="Coastshift">COAST<br><em>SHIFT</em></h1>
    <div class="coastActions"><button type="button" id="drive13"><span>Street drive</span><kbd>D</kbd></button></div>
    <div class="more13"><button id="activities13" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>Activities</button></div>`;
  $('front').append(launch);
  launch.querySelector('.coastActions').append($('free'));
  launch.querySelector('.more13').append($('start'));
  $('drive13').onclick=streetDrive13;
  const sheet13=document.createElement('dialog');
  sheet13.id='activitiesList13';
  sheet13.setAttribute('aria-labelledby','activitiesTitle13');
  sheet13.innerHTML=`<header><h2 id="activitiesTitle13">Activities</h2><button aria-label="Close activities" id="close13">×</button></header>`;
  document.body.append(sheet13);
  // Move the existing controls intact, so shortcut keys and progress labels still work.
  for (const [heading,ids] of [
    ['Coast & sky',['bwLaunch','waterStart','airStart','pierStart']],
    ['City life',['btStart','expressStart','pentStart','packStart','busStart','driveStart']],
    ['Stories & challenges',['relay','scenes','rob']]
  ]) {
    const label=document.createElement('h3'), list=document.createElement('div');
    label.textContent=heading;
    for (const id of ids) list.append($(id));
    sheet13.append(label,list);
  }
  const seatButton=$('driveStart');
  const textNode=[...seatButton.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
  if (textNode) textNode.textContent='Driver’s seat';
  seatButton.title='Driver’s seat · K';
  $('intro').hidden=true;
  $('activities13').onclick=()=>sheet13.showModal();
  $('close13').onclick=()=>sheet13.close();
  sheet13.addEventListener('click',e=>{
    if (e.target.closest('button')) sheet13.close();
    else if (e.target===sheet13) {
      const r=sheet13.getBoundingClientRect();
      if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) sheet13.close();
    }
  },true);
  sheet13.addEventListener('keydown',e=>e.stopPropagation());
}

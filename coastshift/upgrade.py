#!/usr/bin/env python3
"""Build an offline Coastshift edition from the original Bluewater HTML, without modifying it."""

import argparse
from hashlib import sha256
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BLUEWATER = '03f0b51d9e181d470acc280795058ca5b36cc6794706e0695b89aa9a98263767'


def source(name):
    return (ROOT / name).read_text(encoding='utf-8')


def upgrade(raw):
    # Do not patch unrelated HTML, a different release, or an already upgraded copy.
    if sha256(raw).hexdigest() != BLUEWATER:
        raise ValueError('Choose the original Coastshift Bluewater HTML. This is not the expected edition.')
    header, script, game = raw.decode('utf-8').rpartition('<script>')
    if not script or header.count('</head>') != 1:
        raise ValueError('Missing the Bluewater script or header')
    header = header.replace('</head>', '<link rel="icon" href="data:,"><style>\n' + source('menu.css') + '</style></head>')

    def swap(before, after, count=1):
        nonlocal game
        found = game.count(before)
        if found != count:
            raise ValueError(f'{before[:76]!r}: expected {count} instance(s), got {found}')
        game = game.replace(before, after)

    def section(start, stop, body):
        nonlocal game
        a = game.index(start)
        b = game.index(stop, a + len(start))
        game = game[:a] + body + game[b:]

    # Sky, bay and streets use a single sun and a single reflection target.
    section('void main(){vec3 d=normalize(dir);float h=max(d.y,0.);', '`}));dome.frustumCulled', source('sky.frag'))
    section('void main(){vec3 v=dir-cameraPosition;float r=length(v);', '`}));water.rotation.x', source('ocean.frag'))
    section('function shadowFocus(x,z){', 'const G=120,END=360', source('lighting.js').replace('coastShadow13', 'shadowFocus') + '\n')
    swap('unif.agSky.value.copy(skyVars.uHaze.value)', 'coastLight13(skyHour(),day);unif.agSky.value.copy(skyVars.uHaze.value)')
    swap('uniform float agNight;uniform vec3 agSky;uniform sampler2D uCapture;',
         'uniform sampler2D coastAtlas;uniform float lowShadow,agRain,agNight;uniform vec3 agLight,agSun,agSky;uniform sampler2D uCapture;')
    swap('if(uStrength<.03)outgoingLight=mix(outgoingLight,agSky*.79+vec3(.057,.096,.127),(.16+agNight*.115)*facing9);',source('ground.glsl'))
    swap('uDamp*smoothstep(.16,.74,dirt.r+.13*(grit.r-.5))', 'uDamp*smoothstep(.281,.655,dirt.r+.22*(grit.r-.5))')
    swap('(.045+.49*graz*graz)*waterAmount', '(.048+.637*graz*graz)*waterAmount')
    swap('function reflectFloor(space,inside){', 'function reflectFloor(space,inside,bay=false){')
    swap('const enabled=!lightweight&&(inside||wetness>.14)&&camera.position.y>.28;',
         'const enabled=!lightweight&&!conserve&&(inside||bay||wetness>.14)&&camera.position.y>(bay?-1.15:.28);')
    swap("if(quality==='Auto'&&reflectStamp===artTime&&reflectedRoom===inside)return;reflectedRoom=inside;reflectStamp=artTime;", 'reflectedRoom=inside;reflectStamp=artTime;')
    swap('const y=inside?.029:.052;reflectCam', 'const y=bay?water.position.y:inside?.029:.052;reflectCam')
    swap('[...mirrors,directions,gate,rainLines,scene.userData.weatherDeck9]', '[...mirrors,water,directions,gate,rainLines,scene.userData.weatherDeck9]')
    swap('mirrorUniforms.uStrength.value=1\n}', 'if(bay)skyVars.bayStrength.value=1;else mirrorUniforms.uStrength.value=1\n}')
    swap('if((conserve||lightweight)&&mirrorUniforms.uStrength)mirrorUniforms.uStrength.value=0;', 'coastLook13.startView();')
    swap('reflectFloor(scene,false);bookView12()', 'reflectFloor(scene,false,true);bookView12()')
    swap('renderer.render(deep?reef.sc:scene,camera)', 'if(deep)renderer.render(reef.sc,camera);else{reflectFloor(scene,false,true);coastLook13.draw(scene,camera)}')
    swap('// Port Luma viaducts, suspended wires', 'const coastCover13=[];\n// Port Luma viaducts, suspended wires')
    swap('const z=zz-1;for(let x=-360;', 'const z=zz-1;coastCover13.push([0,z,780,20.32,height-1]);for(let x=-360;')
    swap('function coverDrop(x,y,z){', '''function coverDrop(x,y,z){
  for(const roof of coastCover13)if(y<roof[4]&&abs(z-roof[1])<roof[3]*.5&&abs(x-roof[0])<roof[2]*.5)return true;
  ''')
    # Preserve day and night window artwork, without switching abruptly at 19:02.
    swap('after9.glass(new T.MeshBasicMaterial({map:studioWindow(false)}))', 'after9.glass(new T.MeshBasicMaterial({map:studioWindow(false)}),studioWindow(true))')
    section("const dark=lighting==='Night'||lighting==='Live'&&(hour>19.03||hour<6);", 'const narrow=W/H<.94,span=wide?', '\n  ')
    swap("function glass(material){onMat(material,'ag-windows9',s=>{s.fragmentShader=fUniforms+`", "function glass(material,late){onMat(material,'ag-windows13',s=>{s.uniforms.late13={value:late};s.fragmentShader=fUniforms+`uniform sampler2D late13;")
    swap('float upAG=smoothstep(.07,.92,vMapUv.y);', '''float upAG=smoothstep(.07,.92,vMapUv.y);
 outgoingLight=mix(outgoingLight,texture2D(late13,vMapUv).rgb,smoothstep(.01,.94,agNight));''')
    swap("function installMaterials(){Object.assign(mirrorUniforms,unif);", """function installMaterials(){Object.assign(mirrorUniforms,unif);
 for(const id of [AUTO, WINDSHIELD, CHROME]){
  onMat(moveMat[id],'clearcoat13-'+id,s=>{
    s.fragmentShader=fUniforms+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eye13=normalize(vViewPosition);
    float edge13=pow(1.-clamp(dot(eye13,normal),0.,1.),3.);
    vec3 bounce13=inverseTransformDirection(reflect(-eye13,normal),viewMatrix);
    float key13=pow(max(0.,dot(bounce13,agSun)),124.)*(1.-agNight)*(1.-agRain*.91);
    vec3 coat13=mix(agSky,agTop,smoothstep(.0,.87,bounce13.y));
    float clear13=(.035+.42*edge13)*smoothstep(-.28,.24,bounce13.y);
    outgoingLight=mix(outgoingLight,coat13,clear13)+agLight*key13*(.5+edge13*.65);
    #include <opaque_fragment>`);
  });
 }
 """)

    # Free driving feels the wet surface; do not change timed story or relay handling.
    swap("slide=pressed('Space');P.braking=", "slide=pressed('Space');const wetGrip=mode==='world'&&session==='free'&&!P.jumping?wetness*ease(1.2,13,absV):0;P.braking=")
    swap('(absV*.33+7.68)*dt', '(absV*.33+7.68)*(1-.12*wetGrip)*dt')
    swap('toward(P.speed,0,29*dt)', 'toward(P.speed,0,(29-3.5*wetGrip)*dt)')
    swap('toward(P.speed,0,31*dt)', 'toward(P.speed,0,(31-4.6*wetGrip)*dt)')
    swap('const sideForce=-P.steer*absV*(slide?.437:.12)*Math.sign(P.speed);P.slide+=blend(sideForce-P.slide,slide?3.52:8.63,dt);',
         '''const sideForce=-P.steer*absV*(slide?.437:.12)*(1+.28*wetGrip)*Math.sign(P.speed);
 P.slide+=blend(sideForce-P.slide,(slide?3.52:8.63)*(1-.16*wetGrip),dt);
 if(abs(P.speed)<.05&&!P.jumping)P.slide=0;''')
    swap("move(dx*step,dz*step);P.t+=dt*P.speed*1.94;stepSnd-=dt;if(stepSnd<=0){if(!P.jumping)after9.step('heel',P,sprint?1:.671);stepSnd=sprint?.222:.337}",
         """const fromX=P.x,fromZ=P.z;move(dx*step,dz*step);
  const stride=hyp(P.x-fromX,P.z-fromZ);P.t+=stride*1.94;
  if(!P.jumping&&dt>0){P.speed=min(P.speed,stride/dt);if(stride>.0001){stepSnd-=stride;
   if(stepSnd<=0){after9.step('heel',P,sprint?1:.671);stepSnd=sprint?1.69:1.36}}}""")
    swap('function resetKinetics(a){stablePose=null;', 'function resetKinetics(a){stepSnd=0;stablePose=null;')
    # Independent of steering input. Moving water, not the throttle, creates a wake.
    wake = game[game.index('function wake(dt){foam.visible='):]
    old = wake[:wake.index('\n }')]
    new = old.replace('rate', 'flow13').replace('if(!foam.visible)return;', 'if(!foam.visible)return;const flow13=sat(abs(P.speed)/(riding?12.5:4.9));')
    new = new.replace("if(!stunt||['board','slip'].includes(stunt.kind))", "if(flow13>.045&&(!stunt||['board','slip'].includes(stunt.kind)))")
    swap(old,new)

    # The view leads turns rather than pointing directly into the trunk. Retain the
    # existing sweep against buildings, manual orbit, wide, hood and interior views.
    swap('const closeHall=indoor&&shoulder;const base=', "const street13=mode==='world'&&session==='free'&&!indoor;const follow13=street13&&riding&&!far;const foot13=street13&&!riding;const closeHall=indoor&&shoulder;const base=")
    swap("mode==='relay'?7.28:7.79)+v*.029", "mode==='relay'?7.28:follow13?8.62:7.79)+v*(follow13?.032:.029)")
    swap('indoor?5.3:5.64,up=riding?', 'indoor?5.3:foot13?(narrow?4.57:3.87):5.64,up=riding?')
    swap("mode==='relay'?2.83:3.82)+min(v,48)*.008", "mode==='relay'?2.83:follow13?3.26:3.82)+min(v,48)*.008")
    swap('indoor?3.37:3.07;', 'indoor?3.37:foot13?2.24:3.07;')
    swap('lead=riding?4.25:', 'lead=follow13?6.47+sat(v/46)*2.57:foot13?4.43:riding?4.25:')
    swap('indoor?.62:.26;', 'indoor?.62:foot13?(narrow?.35:.684):.26;')
    swap('look=local(P.x,P.z,a,0,lead*pull);', 'look=local(P.x,P.z,a,follow13&&!lookBack&&!drag&&dragHold<=0?P.steer*ease(3,22,v)*2.08*pull:0,lead*pull);')
    swap('const fov=riding?(far?58:60)+min(v,52)*.149+(P.burning?4:0):indoor?57:60;', 'const fov=riding?(far?58:follow13?54:60)+min(v,52)*.149+(P.burning?4:0):indoor?57:foot13?55:60;')

    # Share the ordinary traffic path sampler, lamp logic, ramps and collisions.
    swap('if(c<0)ps.reverse();const path=[];function near(a,b)',
         'if(c<0)ps.reverse();return trafficPath13(ps)}\nfunction trafficPath13(ps){const path=[];function near(a,b)')
    swap('function unstage(){', 'function unstage(){beachTraffic13.clear();')
    swap('if(route.length>1&&d>12&&drive){directions.visible=true;',
         "if(route.length>1&&d>12&&drive){const city13=session==='free'&&mode==='world';directions.visible=true;routeMat.color.setHex(city13?0x94eed4:0xf6ff78);routeMat.opacity=city13?.49:.83;")
    swap('for(let j=0;j<23;j++){const p=dirAlong(route,9+j*6.09+',
         'for(let j=0;j<(city13?6:23);j++){const p=dirAlong(route,9+j*6.09+')

    # A dry overcast sky is independent of the rain and grip controls.
    swap("const patterns=['Coastal','Clear','After rain','Drizzle','Rain'],seasons=['Passing showers','Clear','After rain','Drizzle','Rain']",
         "const patterns=['Coastal','Clear','After rain','Drizzle','Rain','Overcast'],seasons=['Passing showers','Clear','After rain','Drizzle','Rain','Overcast']")
    swap("${['Coastal','Clear','After rain','Drizzle','Rain'].map((s,j)=>", "${patterns.map((s,j)=>")
    swap("else if(v==='Clear'){r=0;w=0}", "else if(v==='Clear'||v==='Overcast'){r=0;w=0}")
    swap("wetness=w==='Rain'?1:w==='Clear'?0:.64;", "wetness=w==='Rain'?1:(w==='Clear'||w==='Overcast')?0:.64;")
    swap("if(r>.031&&s<r+.066){", "if(r>.031&&s<r+.066&&!coverDrop(x,h,z)){")

    # On the title screen, let the browser move focus and activate a focused
    # button. Space must not launch the relay while a different button is focused.
    swap("const k=e.code;if((menuPage==='groove'||menuPage==='pocket')", "const k=e.code;if(mode==='title'&&!menuPage&&(k==='Tab'||k==='Space'&&document.activeElement?.tagName==='BUTTON'))return;if((menuPage==='groove'||menuPage==='pocket')")

    # Keep the detailed map intact; reduce clutter on the rotating driving inset.
    swap("c.strokeStyle=mode==='relay'?'#59f4ee':'#deff5e';", "c.strokeStyle=mode==='relay'?'#59f4ee':!large&&session==='free'?'#6fffe5':'#deff5e';")
    swap('mx-w*.392*sin(ang),h*.5-h*.393*cos(ang)', 'mx-w*.392*sin(ang),h*.5-h*(session===\'free\'&&mode===\'world\'?.287:.393)*cos(ang)')
    swap('function draw(dt){after9.frame(dt);', 'function draw(dt){after9.frame(dt);roadHud13();')
    swap("if(mode==='title'){if(code==='KeyN')", "if(mode==='title'){if(code==='KeyD')return streetDrive13();if(code==='KeyN')")
    swap("lock:false,cover:true,audio:true},readCustom", "lock:false,cover:true,audio:true,film:true},readCustom")
    swap('cover:o?.cover!==false,audio:o?.audio!==false', 'cover:o?.cover!==false,audio:o?.audio!==false,film:o?.film!==false')
    swap('<div id="agConditions">', '<div id="agConditions"><button data-ag="film" title="Depth, glare and color grading"><i></i>Cinematic</button>')
    swap('min(126000,max(87000,W*H*.29))', 'min(424000,max(168000,W*H*.39))', 2)
    swap('min(455000,max(176000,W*H*.54))', 'min(715000,max(243000,W*H*.62))')
    # Present only the primary scene. Auxiliary screens and the rear-view camera
    # keep their own render targets. Photographs use the same pass as gameplay.
    for args, count in [('scene,camera',11), ('inside?hall:scene,camera',1), ('r.sc,camera',1),
                        ('inside()?room.sc:scene,camera',1), ('motion().room?.sc||scene,camera',1),
                        ('set.sc,camera',1), ('studio,camera',1), ('annex,camera',1)]:
        swap('renderer.render('+args+')','coastLook13.draw('+args+')',count)
    camera = source('camera.js').replace('/* COAST FILM */',source('film.frag'))
    swap('// Inputs and main loop', camera + '\n' + source('boulevard.js') + '\n' + source('street.js') + '\n// Inputs and main loop')
    swap('riviera.bay12.boot();titleScreen();', 'riviera.bay12.boot();coastLook13.boot();coastSigns13();coastMenu13();titleScreen();')
    return (header + script + game).encode('utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('original', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.output.resolve() == args.original.resolve():
        parser.error('Use a different output path; the original must stay intact.')
    args.output.write_bytes(upgrade(args.original.read_bytes()))


if __name__ == '__main__':
    main()

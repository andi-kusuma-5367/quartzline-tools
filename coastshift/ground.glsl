// Approximate occlusion of the sky by the actual city. This remains available when
// the quality budget cannot afford a second view of the road in the mirror.
vec2 coastXZ=vFloorWorld.xz;
// Shallow wheel wear and staggered tar repairs only on the actual carriageways.
vec2 streets=abs(mod(coastXZ+60.,120.)-60.);
float lane=min(streets.x,streets.y);
float crossing=smoothstep(12.,19.,max(streets.x,streets.y));
float asphaltMask=(1.-smoothstep(10.78,11.81,lane))*crossing;
float tracks=abs(mod(lane,5.68)-2.84);
float rub=(1.-smoothstep(.08,.55,abs(tracks-.86)))*asphaltMask;
float tar=smoothstep(.382,.416,texture2D(uStains,coastXZ*vec2(.13,.086)).r);
outgoingLight*=1.-asphaltMask*(1.-tar)*.108-.24*rub*(.49+grit.b*.74);
waterAmount=clamp(waterAmount*(.948+rub*.19+.08*grit.g),0.,1.);
vec2 atlasUV=(coastXZ+vec2(512.,960.))/vec2(1024.,1536.);
vec2 lightStep=agSun.xz/vec2(1024.,1536.);
vec3 atlasSample=texture2D(coastAtlas,atlasUV).rgb;
float occluded=0.;
float slope=max(agSun.y,.195);
for(int ci=1;ci<=5;ci++){
    float cd=float(ci*ci)*1.68;
    float block=texture2D(coastAtlas,atlasUV+lightStep*cd).r*146.;
    occluded=max(occluded,smoothstep(cd*slope,cd*slope+2.6,block));
}
float hardShadow=occluded*(1.-agNight)*(1.-.83*agRain);
float shelter=atlasSample.b;
outgoingLight*=1.-atlasSample.g*.304;
outgoingLight*=1.-max(.38*shelter,mix(.079,.404,lowShadow)*hardShadow);
vec2 toward=normalize(coastXZ-cameraPosition.xz+vec2(.0001));
float sunline=pow(max(0.,dot(toward,normalize(agSun.xz))),42.);
float golden=1.-smoothstep(.115,.55,agSun.y);
float cracks=smoothstep(.16,.73,dirt.r+.27*(grit.r-.5));
float glaze=waterAmount*fade*(.22+.78*pow(graz,2.3))*(1.-shelter*.88);
float skyshine=glaze*(1.-occluded*.8)*(1.-agNight)*(1.-.91*agRain);
if(uStrength<.03){
    vec2 skylineStep=toward/vec2(1024.,1536.);
    float lineHeight=texture2D(coastAtlas,atlasUV+skylineStep*(22.+4.*dirt.b)).r;
    float lineHeight2=texture2D(coastAtlas,atlasUV+skylineStep*(56.+8.*grit.r)).r;
    float reflected=1.-smoothstep(.008,.087,max(lineHeight,lineHeight2*.58));
    vec3 gleam=mix(vec3(.029,.044,.054),agSky*(.29+.28*cracks),reflected);
    outgoingLight=mix(outgoingLight,gleam,glaze*(.36+.14*agRain));
}
outgoingLight+=agLight*sunline*skyshine*(.053+.4*golden)*(.42+cracks*.65);

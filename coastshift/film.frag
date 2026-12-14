uniform sampler2D plate, depthMap;
uniform vec2 texel, clipRange;
uniform vec3 flare;
uniform float evening, nightfall, rain, interior, adapt, roadWater;
uniform mat4 clipToWorld, worldToClip;
uniform vec3 eyeWorld;
uniform sampler2D roadNoise;
varying vec2 st;
float lightness(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float depthAt(vec2 pos){
    float z=texture2D(depthMap,pos).x;
    return (clipRange.x*clipRange.y)/(clipRange.y-z*(clipRange.y-clipRange.x));
}
// A balanced pair rejects gently sloping surfaces such as the road itself.
float pocket(vec2 dp, float depth, float radius){
    vec2 delta=(vec2(depth)-vec2(depthAt(st+dp),depthAt(st-dp)))/radius;
    vec2 valid=vec2(1.)-smoothstep(vec2(.57),vec2(1.35),abs(delta));
    return clamp(dot(delta,valid)*2.9,0.,1.);
}
vec3 glow(vec2 uv){
    vec3 rgb=texture2D(plate,uv).rgb;
    return rgb*smoothstep(.57,.99,max(rgb.x,max(rgb.y,rgb.z)));
}
// Lite substitutes reflected rays from the visible street for a second city pass.
// Only pixels reconstructed on the ground can receive these reflections.
vec3 wetReflection(vec3 c,float depth){
    float z=texture2D(depthMap,st).r;
    vec4 sceneP=clipToWorld*vec4(st*2.-1.,2.*z-1.,1.);
    vec3 world=sceneP.xyz/sceneP.w;
    if(abs(world.y-.023)>.065+depth*.00026 || abs(world.x)>402. || world.z>395. || world.z< -887.)return c;
    vec2 grime=texture2D(roadNoise,world.xz*.036).rb;
    vec3 ripple=texture2D(roadNoise,world.xz*vec2(.58,1.75)).rgb;
    float amount=smoothstep(.27,.624,grime.r+.16*(ripple.r-.45));
    if(amount<.035)return c;
    vec3 ray=normalize(world-eyeWorld);
    vec3 bounce=reflect(ray,vec3(0.,1.,0.));
    vec4 origin=vec4(st*2.-1.,z*2.-1.,1.)*depth;
    vec4 delta=worldToClip*vec4(bounce,0.);
    vec2 wobble=vec2(.005,.018)*(ripple.gb+grime-.985);
    float previous=.12;
    for(int i=1;i<=8;i++){
        float travel=.49*float(i*i)+float(i)*.43;
        vec4 q=origin+delta*travel;
        vec2 uv=q.xy/q.w*.5+.5;
        if(min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))<.009 || q.w<.01)break;
        float gap=q.w-depthAt(uv);
        if(gap>=0.){
            // Reject foreground occluders instead of smearing the player over the road.
            if(gap>travel-previous+1.34)return c;
            float t=max(previous,travel-gap/max(.35,delta.w));
            q=origin+delta*t;
            uv=q.xy/q.w*.5+.5;
            vec3 image=texture2D(plate,uv+wobble).rgb;
            image=mix(image,texture2D(plate,uv+wobble*1.25+vec2(0.,.006)).rgb,.38);
            float facing=1.-clamp(-ray.y,0.,1.);
            float weight=amount*roadWater*(.19+.39*facing*facing)*(1.-smoothstep(53.,91.,depth));
            return mix(c,image*vec3(.78,.83,.84),weight);
        }
        previous=travel;
    }
    return c;
}
void main(){
    vec3 src=texture2D(plate,st).rgb;
    vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);
    vec3 sides=.25*(texture2D(plate,st+x).rgb+texture2D(plate,st-x).rgb+texture2D(plate,st+y).rgb+texture2D(plate,st-y).rgb);
    float depth=depthAt(st);
    float radius=clamp(.48+depth*.027,.52,1.85);
    vec2 dp=texel*clamp(.052*radius/(texel.y*max(1.,depth)),1.5,13.);
    float occlusion=0.;
    if(depth<99.){
        occlusion=pocket(vec2(dp.x,0.),depth,radius)+pocket(vec2(0.,dp.y),depth,radius);
        occlusion+=pocket(dp*vec2(.69,.69),depth,radius)+pocket(dp*vec2(-.69,.69),depth,radius);
    }
    // Keep text and small glints intact. The plate is linear; output is display RGB.
    vec3 sharpen=clamp(src-sides,-.19*src,.19*src);
    float edge=smoothstep(.051,.265,length(src-sides));
    vec3 c=mix(max(vec3(0.),src+.26*sharpen),sides,.224*edge);
    if(roadWater>.04 && depth<92.) c=wetReflection(c,depth);
    c*=1.-occlusion*.083*(1.-smoothstep(40.,99.,depth));
    vec2 radiusUV=texel*clamp(1./texel.y*.0067,2.,11.);
    vec3 bloom=glow(st+radiusUV)+glow(st-radiusUV)+glow(st+vec2(radiusUV.x,-radiusUV.y))+glow(st+vec2(-radiusUV.x,radiusUV.y));
    bloom+=glow(st+x*6.)+glow(st-x*6.)+glow(st+y*3.)+glow(st-y*3.);
    float highlights=1.-smoothstep(.32,.91,lightness(src));
    c+=bloom*(.004+.005*nightfall+.002*rain)*highlights;
    c=pow(max(vec3(0.),c),vec3(.454545));
    float luma=lightness(c);
    float wet=rain*(1.-interior);
    float shadow=1.-smoothstep(.08,.49,luma);
    float sunlit=smoothstep(.43,.96,luma)*evening*(1.-interior*.62);
    // A restrained toe on the curve keeps dark alley details distinct at night.
    c=mix(vec3(luma),c,.86-.09*wet+.05*nightfall);
    c*=vec3(1.-.102*shadow,1.-.014*shadow,1.+.011*shadow);
    c*=mix(vec3(1.),vec3(.904,1.01,.982),wet);
    c+=sunlit*vec3(.044,.029,-.019);
    c=mix(c,c*c*(3.-2.*c),.22-.11*nightfall);
    c*=.954+.05*interior+.058*nightfall;
    c+=vec3(.008,.015,.021)*shadow;
    c*=adapt;
    if(flare.z>.001){
        vec2 d=st-flare.xy;
        d.x*=texel.y/texel.x;
        // Sample the actual depth at the sun to suppress glare behind the skyline.
        float sky=smoothstep(.99955,.99997,texture2D(depthMap,flare.xy).r);
        float radiance=smoothstep(.54,.92,lightness(texture2D(plate,flare.xy).rgb));
        float halo=exp(-length(d)*5.)+.28*exp(-abs(d.x)*8.-abs(d.y)*137.);
        c+=vec3(.216,.156,.066)*halo*flare.z*sky*radiance;
    }
    vec2 vignette=st*(1.-st);
    c*=.857+.143*pow(max(0.,16.*vignette.x*vignette.y),.54);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor=vec4(clamp(c+(grain-.5)*.008,0.,1.),1.);
}

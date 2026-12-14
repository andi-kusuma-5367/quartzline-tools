// Two cloud decks. The noise is anchored to the sky, not to the camera's screen.
uniform sampler2D coastNoise;
float volume(vec3 p) {
    vec3 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 uv=i.xy+f.xy+vec2(37.,17.)*i.z;
    vec2 n=texture2D(coastNoise,(uv+.5)/256.).rg;
    return mix(n.r,n.g,f.z);
}
float billows(vec3 q) {
    float v=volume(q)*.54;
    q=q.yzx*2.09+vec3(3.5,8.1,4.);
    v+=volume(q)*.26;
    q=q.yzx*2.04+vec3(-2.1,3.2,6.9);
    return v+volume(q)*.135+volume(q*2.13)*.065;
}
void main() {
    vec3 d=normalize(dir), sun=normalize(uSun);
    float h=max(0.,d.y), l=length(d-sun), day=1.-uNight;
    float gold=day*(1.-smoothstep(.08,.52,sun.y));
    float sunward=smoothstep(-.42,1.,dot(d,sun));
    vec3 horizon=mix(uHaze,uMid,.26*(1.-sunward)*day);
    vec3 c=mix(horizon,uMid,smoothstep(-.02,.35,h));
    c=mix(c,uTop,smoothstep(.14,.85,h));
    vec3 solar=mix(vec3(1.,.93,.74),vec3(1.,.72,.33),gold);
    float clearSun=day*(1.-.94*uRain);
    c+=clearSun*solar*(.39*exp(-l*3.6)+.51*exp(-l*15.));
    float wind=uTime*(.014+.012*uRain);
    if(h>.001){
        vec2 plane=d.xz/(h+.104);
        vec2 p=plane*vec2(1.6,4.1)+vec2(wind*.47,.26);
        float silk=volume(vec3(p,7.3))*.55+volume(vec3(p*2.3,4.))*.3+volume(vec3(p*6.1,1.))*.15;
        c=mix(c,mix(vec3(.94,.95,.96),vec3(1.,.82,.63),gold),day*.26*smoothstep(.43,.76,silk)*smoothstep(.02,.36,h));
        // Round cloud banks occupy a shallower layer at the horizon. Sample along the
        // light vector too, so the illuminated rims always face the actual sun.
        vec3 ray=vec3(d.x,d.y*1.42,d.z);
        vec3 q=ray*(1.29/(h+.194))+vec3(13.2+wind,9.7,13.);
        vec3 turn=vec3(.4*volume(q*1.12),.33*volume(q.zxy),.44*volume(q.yzx));
        q+=turn;
        float mound=billows(q);
        float farBank=billows(ray*5.3+vec3(16.7+wind*.41,2.2,10.7));
        float lift=.063*(1.-smoothstep(.03,.25,h))-.089*smoothstep(.32,.82,h);
        float base=.526-lift-.214*uRain;
        float body=mound+.215*(farBank-.46);
        float shade=billows(q+sun*.19+vec3(0.,.151,0.));
        float edge=clamp((body-shade)*4.72+.48+.18*h,0.,1.);
        float fullness=smoothstep(base-.018,base+.24,body);
        float cover=smoothstep(base-.051,base+.057,body)*smoothstep(.001,.083,h);
        float filigree=volume(q*24.8)*.054+volume(q*53.)*.033;
        vec3 dark=mix(vec3(.33,.417,.454),vec3(.235,.231,.269),gold);
        vec3 pearl=mix(vec3(1.,.995,.934),vec3(1.03,.841,.558),gold);
        dark=mix(dark,vec3(.157,.215,.239),uRain);
        pearl=mix(pearl,vec3(.725,.774,.765),uRain);
        float scattering=clamp(.59*edge+.48*(1.-fullness)+filigree-.063,0.,1.);
        vec3 mass=mix(dark,pearl,scattering);
        mass+=clearSun*solar*exp(-3.67*l)*(.176+.73*(1.-fullness)+.5*edge);
        mass=mix(mass,mix(vec3(.045,.073,.119),vec3(.181,.214,.264),scattering),uNight);
        mass=mix(horizon,mass,.69+.31*smoothstep(.01,.23,h));
        c=mix(c,mass,cover*(.96-.13*uNight));
        float occlusion=1.-cover*(.44+.51*fullness);
        c+=clearSun*occlusion*(vec3(1.,.966,.806)*(1.-smoothstep(.018,.022,l))+.56*solar*exp(-l*27.));
        vec2 stars=d.xz/(d.y+.24)*238.;
        float star=step(.995,hash(floor(stars)))*(1.-smoothstep(.03,.32,length(fract(stars)-.5)));
        float moon=length(d-normalize(vec3(.31,.47,-.93)));
        c+=vec3(.716,.821,.987)*uNight*(1.-.94*uRain)*occlusion*(.34*star*smoothstep(.04,.3,h)+.25*exp(-moon*7.)+.79*(1.-smoothstep(.024,.025,moon)));
    }
    gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
    #include <colorspace_fragment>
}

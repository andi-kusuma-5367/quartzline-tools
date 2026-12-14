uniform sampler2D coastNoise, bayCapture;
uniform mat4 bayProjection;
uniform float bayStrength;
float waterNoise(vec2 v){return texture2D(coastNoise,(v+.5)/256.).r;}
float swell(vec2 p,float t){
    vec2 u=p*vec2(.61,2.45);
    return .53*waterNoise(u+vec2(.71,-1.36)*t)+.29*waterNoise(vec2(u.x*.37+u.y,-u.x+.36*u.y)*2.78+t*.66)+.18*waterNoise(5.6*u+vec2(-1.15,.69)*t);
}
void main(){
    vec3 ray=dir-cameraPosition;
    float range=max(.001,length(ray));
    vec3 gaze=ray/range;
    vec2 p=dir.xz;
    float t=uTime*(.72+.53*uRain);
    float a=swell(p,t), b=waterNoise(p*vec2(.023,.058)+vec2(.031,-.017)*t);
    float closeWater=1.-smoothstep(22.,206.,range);
    vec2 slope=vec2(a-swell(p+vec2(.089,0.),t),a-swell(p+vec2(0.,.085),t));
    slope*=(.31+.69*closeWater)*(.79+.48*uRain);
    slope+=vec2(.031*sin(dot(p,vec2(.26,.37))+t),.045*sin(dot(p,vec2(.52,-.17))-t*.73));
    vec3 normal=normalize(vec3(slope.x,1.,slope.y));
    vec3 ref=reflect(gaze,normal);
    float facing=clamp(dot(normal,-gaze),0.,1.);
    float fresnel=.06+.88*pow(1.-facing,3.65);
    float dusk=(1.-uNight)*(1.-smoothstep(.11,.59,uSun.y));
    vec3 dark=mix(vec3(.024,.156,.158),vec3(.013,.047,.071),uNight);
    vec3 shallow=mix(vec3(.068,.446,.437),vec3(.039,.119,.153),uNight);
    vec3 c=mix(dark,shallow,clamp(.16+.72*b+.26*(a-.5)-.19*uRain-.13*dusk,0.,1.));
    vec3 environment=mix(uHaze,uMid,smoothstep(-.02,.32,ref.y));
    environment=mix(environment,uTop,smoothstep(.23,.9,ref.y));
    environment*=.73+.12*a;
    if(bayStrength>.01){
        vec4 mirror=bayProjection*vec4(dir,1.);
        vec2 uv=mirror.xy/max(.001,mirror.w);
        uv+=slope*vec2(.063,.184)*(.38+.62*closeWater);
        vec2 edge=min(uv,1.-uv);
        float seen=smoothstep(.001,.076,min(edge.x,edge.y))*step(.01,mirror.w);
        vec3 image=pow(max(vec3(0.),texture2D(bayCapture,uv,.34).rgb),vec3(.45455));
        environment=mix(environment,image*vec3(.84,.91,.94),seen*bayStrength);
    }
    c=mix(c,environment,clamp(fresnel+.17*bayStrength,0.,.94));
    vec3 key=normalize(mix(uSun,vec3(.31,.47,-.93),uNight));
    float spec=max(0.,dot(ref,key));
    float ribbon=pow(max(0.,dot(normalize(gaze.xz+vec2(.00001)),normalize(key.xz+vec2(.00001)))),63.);
    float shards=smoothstep(.52,.8,a+.052*b);
    vec3 lamp=mix(mix(vec3(1.,.966,.809),vec3(1.,.663,.272),dusk),vec3(.299,.473,.649),uNight);
    c+=lamp*(.37*pow(spec,36.)+1.24*pow(spec,342.)+ribbon*(.046+.64*shards)*(.56+.44*dusk))*(1.-.916*uRain);
    float surf=1.-smoothstep(.0,1.28,abs(p.x-410.2)-.65*(a-.5));
    float foam=surf*step(abs(p.y),395.9)*smoothstep(.24,.65,a*.7+b*.3);
    c+=mix(vec3(.72,.847,.809),vec3(.18,.283,.319),uNight)*(foam*.71+shards*.118*closeWater);
    c=mix(c,uHaze,.84*smoothstep(86.,787.,range));
    gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
    #include <colorspace_fragment>
}

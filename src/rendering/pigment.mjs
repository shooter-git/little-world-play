// Split the key into sun, penumbra and sky. Use the real shadowed light
// and surface color so the paint stays attached at every time of day.
// Applied only to lit materials. No depth prepass, target or extra sampler.
export function installPigment(chunks){
 if(chunks.opaque_fragment.includes('avenPortrait'))return;
 chunks.opaque_fragment=`
#if defined(STANDARD) && NUM_DIR_LIGHTS > 0 && !defined(SUNLEAF)
 {
 vec3 avenKey=directionalLights[0].direction;
 float avenDay=smoothstep(.03,1.1,dot(directionalLights[0].color,vec3(.32,.51,.17)));
 float avenN=dot(normal,avenKey);
 float avenBand=smoothstep(.08,.28,avenN)*.64+smoothstep(.47,.78,avenN)*.36;
 float avenFacing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 float avenPortrait=1.-smoothstep(9.,46.,length(vViewPosition));
 float avenLight=dot(reflectedLight.directDiffuse,vec3(.32,.51,.17));
 float avenSky=1.-smoothstep(.001,.085,avenLight);
 vec3 cool=mix(vec3(.82,.95,1.20),vec3(.94,1.,1.11),avenBand);
 vec3 lit=mix(vec3(.89,.89,.92),vec3(1.15,1.08,.975),avenBand);
 outgoingLight*=mix(vec3(.97,1.,1.13),mix(lit,cool,avenSky),avenDay);
 float rim=(1.-avenFacing)*(1.-avenFacing);
 float edge=smoothstep(.02,.45,avenN)*rim*rim;
 vec3 ink=diffuseColor.rgb;
 vec3 skyBounce=mix(vec3(.008,.017,.029),vec3(.028,.066,.115),avenDay);
 outgoingLight+=ink*avenSky*skyBounce;
 outgoingLight+=avenPortrait*(rim*skyBounce*.42+edge*vec3(1.,.69,.29)*avenDay*.36);
 float avenLum=dot(outgoingLight,vec3(.2126,.7152,.0722));
 outgoingLight=max(vec3(0.),mix(vec3(avenLum),outgoingLight,1.065));
 }
#endif
`+chunks.opaque_fragment;
}

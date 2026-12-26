// Same inertial frame on the ground, above the atmosphere and on approach.
// Differentiate the shortest longitude across the wrap to keep the mip stable.
export const STAR_WASH=`
uniform sampler2D skyMap;
vec3 paintedStrip(sampler2D atlas, vec2 uv){
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 return textureGrad(atlas,uv,dx,dy).rgb;
}
vec3 sampleRiver(vec3 ray){
 vec3 d=vec3(ray.x,.6*ray.y+.8*ray.z,.6*ray.z-.8*ray.y);
 float u=.28+atan(d.x,d.z+.000001)*.15915494;
 float v=.5+asin(clamp(d.y,-1.,1.))*.31830989;
 vec3 pigment=paintedStrip(skyMap,vec2(u,v));
 return mix(vec3(.002,.004,.013),pigment,1.-smoothstep(.925,.999,abs(d.y)));
}`;

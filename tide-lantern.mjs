import {Vector3,Matrix4,Mesh,MeshBasicMaterial} from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.mjs';

// Build the two fixed shells once per kit. Retain the named authored
// sockets for the emitter, grip, bench previews and camp collectibles.
export function lampAssembly(kit,paint){
 const proto=kit.getObjectByName('tide-lantern');
 const small=kit.getObjectByName('lantern-distance');
 if(!small)return null;
 const fittings=proto.children.filter(c=>c.name!=='lantern-light');
 const geo=mergeGeometries(fittings.map(m=>{
  m.updateMatrix();
  return m.geometry.clone().applyMatrix4(m.matrix);
 }));
 const metal=new MeshBasicMaterial({vertexColors:true});
 if(paint){
  metal.map=paint;
  metal.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
    'diffuseColor.rgb*=clamp(.35+1.3*texture2D(map,vec2(.51)+.48*vMapUv).r,.76,1.23);');
  };
 }
 // Vertex paint includes the deep shadows around each ferrule. A small
 // diffuse variation from the shared brush sheet breaks up uniform bands.
 const low=new MeshBasicMaterial({vertexColors:true});
 const glass=new MeshBasicMaterial({vertexColors:true});
 return {
  attach(obj){
   const lens=obj.getObjectByName('lantern-light');
   for(const mesh of obj.children)if(mesh!==lens)mesh.visible=false;
   lens.material=glass;
   const shell=new Mesh(geo,metal),far=new Mesh(small.geometry,low);
   shell.name='Tide fittings';far.name='Tide silhouette';far.visible=false;
   obj.add(shell,far);
   return {lens,shell,far};
  },
  dispose(){geo.dispose();small.geometry.dispose();metal.dispose();low.dispose();glass.dispose()}
 };
}

export function lampDetail(parts,distance,hero=false){
 if(!parts)return;
 const small=distance>(hero?(parts.far.visible?8.5:9.5):(parts.far.visible?4.6:5.4));
 parts.far.visible=small;parts.shell.visible=parts.lens.visible=!small;
}

const axis=new Vector3(),front=new Vector3(),down=new Vector3(),scale=new Vector3(.65,.65,.65);
const basis=new Matrix4();
// The crosspiece spans the four finger pads. Keep the flame below that
// crosspiece on the local planetary vertical as the wrist rolls.
export function placeLamp(obj,socket,normal,at){
 socket.updateWorldMatrix(true,false);
 at.set(0,-.046,0).applyMatrix4(socket.matrixWorld);
 axis.set(0,0,1).transformDirection(socket.matrixWorld);
 front.crossVectors(axis,normal);
 if(front.lengthSq()<1e-6)front.set(1,0,0).transformDirection(socket.matrixWorld).cross(axis);
 front.normalize();
 down.crossVectors(front,axis);
 obj.matrix.copy(basis.makeBasis(axis,down,front)).scale(scale);
 at.addScaledVector(down,-.706*.65);
 obj.matrix.setPosition(at);
}

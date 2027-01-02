export const AVEN_RADIUS=420;
// Authored gameplay units, not measurements inferred from the small sky meshes.
// Chapter Three adds a bounded Aster arrival region, with its own physics.
export const PLANET_PHYSICS=Object.freeze({
 'little-world':Object.freeze({id:'little-world',surfaceGravity:27,status:'shipped',surfaceRadius:AVEN_RADIUS}),
 aster:Object.freeze({id:'aster',surfaceGravity:16.2,gravityRelativeToHome:.6,status:'arrival-region',surfaceRadius:140,
  compositionStatus:'design-provisional',surface:'Rocky silicate crust with extensive liquid-water basins',chemistry:'Basaltic rock and dissolved salts are design candidates; exact composition is unmeasured',atmosphere:'Thin, non-breathable atmosphere; independent air required. Detailed chemistry remains unmeasured',life:'Unknown; neither inhabitants nor absence of life has been established'})
});
export function planetPhysics(id){const p=PLANET_PHYSICS[id];if(!p)throw Error('No surface physics profile for '+id);return p;}
export function surfaceGravity(id){return planetPhysics(id).surfaceGravity;}

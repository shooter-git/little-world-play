export const SWIM_SPEED=4.5;
export const SWIM_SPRINT_SPEED=7;
export const swimEffort=speed=>Math.max(0,Math.min(1,(speed-SWIM_SPEED)/(SWIM_SPRINT_SPEED-SWIM_SPEED)));
export const swimCadence=speed=>3.5+swimEffort(speed)*1.8;

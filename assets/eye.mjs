import {mountBarbara} from './barbara-orbital.mjs?v=final20261201';
export const PLAN_SPEEDS=Object.freeze({starter:1,pro:1,full:1});
export function createEye(canvas,onState=()=>{}){const orbital=mountBarbara(canvas);return{estado(value){canvas.dataset.state=value;if(['repouso','erro'].includes(value))orbital.setSpeechLevel(0);onState(value)},level(_input,output){orbital.setSpeechLevel(output||0)},plano(){},destroy(){orbital.destroy()}};}

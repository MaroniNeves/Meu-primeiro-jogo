import impl from './node_modules/@recast-navigation/wasm/dist/recast-navigation.wasm.js';
import {init,importNavMesh,NavMeshQuery,Crowd} from '@recast-navigation/core';
export const inicia=()=>init(impl);export {importNavMesh,NavMeshQuery,Crowd};

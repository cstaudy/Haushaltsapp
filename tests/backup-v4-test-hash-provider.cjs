'use strict';
const {sha256}=require('../public-demo/vendor/noble-hashes-2.4.0/sha2.js');
module.exports=()=>Object.freeze({algorithm:'SHA-256',chunkSize:64*1024,create(){const state=sha256.create();let finished=false;return {update(bytes){if(finished||!(bytes instanceof Uint8Array))throw Error('invalid update');state.update(bytes)},digest(){if(finished)throw Error('already finalized');finished=true;return state.digest()}}}});

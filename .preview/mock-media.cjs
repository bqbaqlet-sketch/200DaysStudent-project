// Geometry checks need media lifecycle methods, but do not decode or play audio.
// Native playback/decoding is tested separately in Edge.
module.exports=function mockMedia(window){
 const playing=new WeakSet(),prototype=window.HTMLMediaElement.prototype;
 Object.defineProperty(prototype,'paused',{configurable:true,get(){return !playing.has(this);}});
 prototype.play=function(){playing.add(this);return Promise.resolve();};
 prototype.pause=function(){playing.delete(this);};
};

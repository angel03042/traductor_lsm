self.exports = {};
importScripts('./vendor/vision_bundle.js');
const { FilesetResolver, HandLandmarker } = self.exports;
let model;
self.onmessage=async ({data})=>{
  try {
    if(data.type==='init') {
      const files=await FilesetResolver.forVisionTasks(new URL('./vendor/wasm',self.location.href).href);
      model=await HandLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:new URL('./vendor/hand_landmarker.task',self.location.href).href,delegate:'CPU'},
        runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:0.6,minHandPresenceConfidence:0.6,minTrackingConfidence:0.6
      });
      self.postMessage({type:'ready'});
    } else if(data.type==='frame') {
      try {
        const result=model.detectForVideo(data.frame,data.time);
        self.postMessage({type:'result',result,time:data.time});
      } finally { data.frame.close(); }
    }
  } catch(error) { self.postMessage({type:'error',message:error.message}); }
};

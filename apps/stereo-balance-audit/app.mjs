const db=value=>value>0?(20*Math.log10(value)).toFixed(2):'−∞';

export function levels(left,right) {
  let meanLeft=0,meanRight=0,meanCross=0,peakLeft=0,peakRight=0;
  for (let i=0;i<left.length;i++) {
    const a=left[i],b=right[i];
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('Invalid decoded samples. Try a different stereo export.');
    meanLeft+=a*a;
    meanRight+=b*b;
    meanCross+=a*b;
    peakLeft=Math.max(peakLeft,Math.abs(a));
    peakRight=Math.max(peakRight,Math.abs(b));
  }
  return {rmsLeft:Math.sqrt(meanLeft/left.length),rmsRight:Math.sqrt(meanRight/right.length),peakLeft,peakRight,
    similarity:meanLeft&&meanRight?meanCross/Math.sqrt(meanLeft*meanRight):null};
}

export async function solve({ files,threshold }) {
  if (files.length!==1 || files[0].size>12*1024*1024) throw new Error('Choose one audio file up to 12 MiB.');
  const limit=Number(threshold);
  if (!threshold.trim() || !Number.isFinite(limit) || limit<0 || limit>30) throw new Error('Use a channel difference threshold of 0 to 30 dB.');
  let audio;
  try {
    const context=new OfflineAudioContext(2,1,48000);
    audio=await context.decodeAudioData(await files[0].arrayBuffer());
  } catch {
    throw new Error('The browser could not decode the selected audio file.');
  }
  if (audio.numberOfChannels!==2 || !audio.length || audio.duration>180) throw new Error('Use stereo audio up to 180 seconds.');
  const value=levels(audio.getChannelData(0),audio.getChannelData(1));
  const silent=value.rmsLeft===0 || value.rmsRight===0;
  const gap=silent?Infinity:20*Math.log10(value.rmsLeft/value.rmsRight);
  const status=value.rmsLeft===0 && value.rmsRight===0?'Both channels silent':silent?'Includes a silent channel':Math.abs(gap)>limit+1e-7?'Above the channel difference limit':'Within the channel difference limit';
  return {
    summary:audio.duration.toFixed(3)+' s stereo · '+status,
    note:(silent?'':(gap>0?'Left is louder. ':gap<0?'Right is louder. ':'Equal RMS. '))+'Levels are measured on the decoded 48 kHz samples. The channel similarity uses the full selection.',
    columns:['Measure','Left','Right','Summary'],
    rows:[
      ['RMS (dBFS)',db(value.rmsLeft),db(value.rmsRight),silent?'—':gap.toFixed(2)+' dB left minus right'],
      ['Sample peak (dBFS)',db(value.peakLeft),db(value.peakRight),'—'],
      ['Stereo similarity','—','—',value.similarity===null?'Undefined':value.similarity.toFixed(3)]
    ]
  };
}
export const app={
  slug:'stereo-balance-audit',title:'Stereo Balance Audit',theme:'plum',layout:'wide',action:'Measure stereo levels',
  description:'Measure left and right signal levels in a stereo audio file and flag imbalances beyond a chosen threshold.',
  fields:[
    {id:'files',label:'Stereo audio file',kind:'files',types:'audio/*,.wav,.mp3,.ogg,.m4a',wide:true},
    {id:'threshold',label:'Maximum RMS difference (dB)',initial:'3'}
  ],
  sample:{threshold:'3',files:[['unbalanced.wav',{base64:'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',type:'audio/wav'}]]},solve
};

const rate=48000;

export function blendLoop(channels,start,end,fade) {
  const length=end-start-fade;
  const middle=length-fade;
  return channels.map(input=>{
    const output=new Float32Array(length);
    output.set(input.subarray(start+fade,end-fade));
    for (let i=0;i<fade;i++) {
      const weight=(1-Math.cos(Math.PI*i/(fade-1)))/2;
      output[middle+i]=input[end-fade+i]*(1-weight)+input[start+i]*weight;
    }
    return output;
  });
}

export function pcm(channels) {
  const frames=channels[0].length;
  const stride=channels.length*2;
  const buffer=new ArrayBuffer(44+frames*stride);
  const view=new DataView(buffer);
  const tag=(offset,word)=>Array.from(word).forEach((character,i)=>view.setUint8(offset+i,character.charCodeAt(0)));
  tag(0,'RIFF');
  view.setUint32(4,buffer.byteLength-8,true);
  tag(8,'WAVE');
  tag(12,'fmt ');
  view.setUint32(16,16,true);
  view.setUint16(20,1,true);
  view.setUint16(22,channels.length,true);
  view.setUint32(24,rate,true);
  view.setUint32(28,rate*stride,true);
  view.setUint16(32,stride,true);
  view.setUint16(34,16,true);
  tag(36,'data');
  view.setUint32(40,frames*stride,true);
  for (let frame=0;frame<frames;frame++) for (const [channel,samples] of channels.entries()) {
    const sample=Math.min(1,Math.max(-1,samples[frame]));
    view.setInt16(44+frame*stride+channel*2,Math.round(sample*(sample<0?32768:32767)),true);
  }
  return new Blob([buffer],{type:'audio/wav'});
}

export async function solve({ files,start,end,overlap }) {
  if (files.length!==1 || files[0].size>20*1024*1024) throw new Error('Choose one audio file up to 20 MiB.');
  const [from,to,time]=[start,end,overlap].map(value=>value.trim()?Number(value):NaN);
  if (![from,to,time].every(Number.isFinite) || from<0 || to<=from || to-from>60 ||
      time<5 || time>1500 || time/1000*2>=to-from) {
    throw new Error('Choose a clip up to 60 seconds, with a 5 to 1,500 ms overlap shorter than half the clip.');
  }
  let decoded;
  try {
    const context=new OfflineAudioContext(1,1,rate);
    decoded=await context.decodeAudioData(await files[0].arrayBuffer());
  } catch {
    throw new Error('The browser could not decode this audio file.');
  }
  if (decoded.numberOfChannels>2 || Math.round(to*rate)>decoded.length) {
    throw new Error('Use mono or stereo audio and an endpoint within the source duration.');
  }
  const startFrame=Math.round(from*rate),endFrame=Math.round(to*rate),fadeFrames=Math.round(time*rate/1000);
  if (2*fadeFrames>=endFrame-startFrame) throw new Error('Shorten the overlap to less than half the selected samples.');
  const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
  const processed=blendLoop(channels,startFrame,endFrame,fadeFrames);
  const blob=pcm(processed);
  return {
    summary:(processed[0].length/rate).toFixed(3)+' s loop · '+time+' ms overlap',
    note:'The overlap blends the tail into the opening samples and shortens the resulting period. The player repeats the export.',
    columns:['Source start (s)','Source end (s)','Export sample rate','Channels'],
    rows:[[from,to,rate+' Hz',decoded.numberOfChannels]],
    audio:{blob,label:'Loop playback',loop:true},
    artifact:{extension:'wav',body:blob,type:blob.type}
  };
}

export const app={
  slug:'loop-seam',title:'Loop Seam',theme:'earth',layout:'wide',action:'Create crossfaded loop',
  description:'Blend the end of an audio selection back into the start, audition the loop, and export it as a WAV.',
  fields:[
    {id:'files',label:'Source audio',kind:'files',types:'audio/*,.wav,.mp3,.ogg,.m4a',wide:true},
    {id:'start',label:'Start time (seconds)',initial:'0'},
    {id:'end',label:'End time (seconds)'},
    {id:'overlap',label:'Crossfade overlap (ms)',kind:'number',initial:'35'}
  ],
  sample:{start:'0',end:'0.45',overlap:'35',files:[['studio-loop.wav',{base64:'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',type:'audio/wav'}]]},solve
};

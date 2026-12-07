function pcm(buffer,start,end) {
  const channels=buffer.numberOfChannels,length=end-start,rate=buffer.sampleRate;
  const bytes=44+length*channels*2;
  const out=new ArrayBuffer(bytes),view=new DataView(out);
  const letters=(offset,name)=>[...name].forEach((char,i)=>view.setUint8(offset+i,char.charCodeAt(0)));
  letters(0,'RIFF');view.setUint32(4,bytes-8,true);letters(8,'WAVE');letters(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);
  view.setUint32(24,rate,true);view.setUint32(28,rate*channels*2,true);
  view.setUint16(32,channels*2,true);view.setUint16(34,16,true);letters(36,'data');view.setUint32(40,bytes-44,true);
  const data=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));
  for (let cursor=0;cursor<length;cursor++) for (let channel=0;channel<channels;channel++) {
    const v=Math.max(-1,Math.min(1,data[channel][start+cursor]));
    view.setInt16(44+2*(cursor*channels+channel),Math.round(v*(v<0?32768:32767)),true);
  }
  return new Blob([out],{type:'audio/wav'});
}
export async function solve({files,start,end}) {
  if (files.length!==1||files[0].size<1||files[0].size>20*1024*1024) throw new Error('Choose one audio file up to 20 MiB.');
  const from=Number(start),to=Number(end);
  if (!start.trim()||!end.trim()||!Number.isFinite(from)||!Number.isFinite(to)||from<0||to<=from||to-from>120) throw new Error('Choose a positive clip length up to 120 seconds.');
  const context=new AudioContext();
  let audio;
  try {audio=await context.decodeAudioData(await files[0].arrayBuffer());}
  catch {throw new Error('Could not decode the selected audio file.');}
  finally {await context.close();}
  if (to>audio.duration+1e-4||audio.numberOfChannels>2) throw new Error('Use a mono or stereo source and an end within the audio duration.');
  const begin=Math.round(from*audio.sampleRate),finish=Math.min(audio.length,Math.round(to*audio.sampleRate));
  if (finish<=begin) throw new Error('Use a clip at least one sample long.');
  const seconds=(finish-begin)/audio.sampleRate;
  const blob=pcm(audio,begin,finish);
  return {summary:seconds.toFixed(3)+' s clip · '+audio.numberOfChannels+(audio.numberOfChannels===1?' channel':' channels'),
    columns:['Source','Duration','WAV sample rate'],rows:[[files[0].name,audio.duration.toFixed(3)+' s',audio.sampleRate+' Hz']],
    audio:{blob},artifact:{extension:'wav',body:blob,type:blob.type}};
}

export const app = { ...{
  "slug": "audio-cut",
  "title": "Audio Cut",
  "theme": "plum",
  "action": "Trim clip",
  "description": "Choose a portion of a local audio file, preview the result, and download it as a PCM WAV.",
  "fields": [
    {
      "id": "files",
      "label": "Audio file",
      "kind": "files",
      "wide": true,
      "types": "audio/*,.wav,.mp3,.m4a,.ogg,.aac"
    },
    {
      "id": "start",
      "label": "Start seconds",
      "kind": "number",
      "initial": "0"
    },
    {
      "id": "end",
      "label": "End seconds",
      "kind": "number"
    }
  ],
  "sample": {
    "files": [
      [
        "sample.wav",
        {
          "base64": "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",
          "type": "audio/wav"
        }
      ]
    ],
    "start": "0.1",
    "end": "0.3"
  }
}, solve };

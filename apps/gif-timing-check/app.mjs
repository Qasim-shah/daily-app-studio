export function inspect(buffer) {
  const data=new Uint8Array(buffer);
  const header=String.fromCharCode(...data.subarray(0,6));
  if (!['GIF87a','GIF89a'].includes(header) || data.length<14) throw new Error('Use a readable GIF file.');
  const view=new DataView(buffer);
  let offset=13;
  const checked=size=>{
    if (offset+size>data.length) throw new Error('The GIF ends inside a data block.');
  };
  function table(flags) {
    if (!(flags&128)) return;
    const size=3*2**((flags&7)+1);
    checked(size);
    offset+=size;
  }
  function skipBlocks() {
    let size;
    do {
      checked(1);
      size=data[offset++];
      checked(size);
      offset+=size;
    } while(size);
  }
  function word(at) {
    return view.getUint16(at,true);
  }
  const frames=[];
  let duration=0, timing=null;
  table(data[10]);
  while (offset<data.length) {
    const kind=data[offset++];
    if (kind===0x3b) {
      if (!frames.length) throw new Error('No image frames were found.');
      return {frames,duration};
    }
    if (kind===0x21) {
      checked(1);
      const extension=data[offset++];
      if (extension===0xf9) {
        checked(6);
        if (data[offset]!==4 || data[offset+5]!==0) throw new Error('Invalid GIF timing extension.');
        timing=word(offset+2)*10;
        offset+=6;
      } else {
        skipBlocks();
        if (extension===0x01) timing=null;
      }
      continue;
    }
    if (kind!==0x2c) throw new Error('Unrecognized GIF block at byte '+(offset-1)+'.');
    checked(9);
    const width=word(offset+4),height=word(offset+6),flags=data[offset+8];
    if (!width || !height || frames.length>=5000) throw new Error('Use a GIF with valid dimensions and at most 5,000 frames.');
    offset+=9;
    table(flags);
    checked(1);
    offset++;
    skipBlocks();
    duration+=timing??0;
    frames.push([frames.length+1,width,height,timing??'Unset',duration]);
    timing=null;
  }
  throw new Error('The GIF is missing its closing block.');
}

export async function solve({ files }) {
  if (files.length!==1 || files[0].size>16*1024*1024) throw new Error('Choose one GIF up to 16 MiB.');
  const {frames,duration}=inspect(await files[0].arrayBuffer());
  return {
    summary:frames.length+(frames.length===1?' frame · ':' frames · ')+duration+' ms declared delay',
    note:'The report lists delay values stored in the GIF. Individual players can apply their own playback timing.',
    columns:['Frame','Width','Height','Declared delay (ms)','Cumulative delay (ms)'],rows:frames
  };
}
export const app={
  slug:'gif-timing-check',title:'GIF Timing Check',theme:'ink',layout:'wide',action:'Inspect frame timing',
  description:'Read GIF frame delays and dimensions to check the timing recorded in an animation file.',
  fields:[{id:'files',label:'GIF file',kind:'files',types:'.gif,image/gif',wide:true}],
  sample:{files:[['timing-demo.gif',{base64:'R0lGODlhAQABAIAAAAAAAP///yH5BAAIAAAALAAAAAABAAEAAAICRAEAIfkEAAwAAAAsAAAAAAEAAQAAAgJEAQAh+QQADwAAACwAAAAAAQABAAACAkQBADs=',type:'image/gif'}]]},solve
};

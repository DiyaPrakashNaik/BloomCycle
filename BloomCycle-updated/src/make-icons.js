import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc(b){let c=0xffffffff;for(const n of b)c=table[(c^n)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE(crc(Buffer.concat([name,data])));return Buffer.concat([len,name,data,sum]);}
for(const size of [192,512]){
 const pixels=Buffer.alloc(size*(size*4+1));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const a=(x/size-.5)*2,b=(y/size-.43)*2,r=Math.hypot(a,b),angle=Math.atan2(b,a);
   let color=[248,235,228];
   if(r<.58+.14*Math.cos(7*angle))color=[169,82,112];
   if(r<.16)color=[237,176,103];
   if(y/size>.63&&Math.abs(x/size-.5)<.035)color=[101,125,89];
   if(((x/size-.39)/.14)**2+((y/size-.78)/.065)**2<1||((x/size-.61)/.14)**2+((y/size-.72)/.065)**2<1)color=[101,125,89];
   const i=y*(size*4+1)+1+x*4;pixels.set([...color,255],i);
 }
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(size,0);hdr.writeUInt32BE(size,4);hdr[8]=8;hdr[9]=6;
 writeFileSync(new URL('../public/icon-'+size+'.png',import.meta.url),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]));
}

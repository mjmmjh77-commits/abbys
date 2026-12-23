const sprites: Record<string,string> = {
line:'...yyyy.../..oyyyyo../...wwww.../...ssss.../...wwwwwww/...ssss..w/...wwww..w/..oyyyyo.w/...yyyy..w/........ww',
reel:'...ssss.../..swwwws../.swccccws./.swcyycws./.swcyycws./.swccccws./..swwwwso./...ssssoo./.......ooo/........oo',
captain:'...wwwwww.../.wwwwwwwwww./wwwwbyybwwww/.bbbbbbbbbb./..rrpppprr../.rppbppbppr./.rppppppppr./..wwwppwww../..wwwwwwww../.bbwwwwwwbb./bbbwrrrwbbbb/bbbwryrwbbbb',
coin:'...yyyy.../.yywwwwyy./.ywyoooyy./ywyoyyyoyo/ywyoyoyoyo/yyyooyyoyo/oyyoooooyo/.oyyyyyyo./.oooooooo./...oooo...',
book:'..yyyyyyy./.owwwwwwwy/oryrrrrrrr/oryrrrrrrr/oryryyyrrr/oryrywyrrr/oryryyyrrr/oryrrrrrrr/oryrrrrrrr/.oooooooo.',
'fish-forge':'..ppppppp./..pwwwwwp./pppvvvvvp./pvpvwywvp./pvpvyyyvp./pvpvwywvp./pvpvvvvvp./pvppppppp./pvvvvvp.../ppppppp...',
market:'..rrrrrr../.rwwrrwwr./rrwwrrwwrr/oorr oorr oo/o........o/o..yy....o/o..yy.yy.o/yyyyyyyyyy/oooooooooo/oyyoyyoyyo'.replaceAll(' ',''),
shop:'....ww..../...wssw.../..wssssw../..sssssww./....osswsw/...oy.ssws/..oy...ss./.oy......./oy......../o.........',
expedition:'...yyyy.../.yywwwwyy./.ywwwwrry./ywwwrrowwy/ywwrrowwwy/ywwsbwww wy/ywsbbwwwwy/.ybbwwwwy./.yywwwwyy./...oooo...'.replaceAll(' ',''),
ranking:'..yyyyyy../yywyyyyyyy/yo wyyyyyoy/yoyyyyyyoy/.oyyyy yyo./...oyyo.../....yo..../....yo..../..yyyyyy../.oooooooo.'.replaceAll(' ',''),
quests:'..yyyyyy../.owwwwwwy./.owwoooow./.owwwwwwy./.owooowwy./.owwwwwwy./.owoooowy./.owwwwwwy./yyyyyyyyy./.ooooooo..',
study:'...wwww.../..wccccw../.wcwwcccw./.wcwccccw./.wccccccw./..wccccw../...wwwwos./.......oyo/........oy',
settings:'....ss..../.ss.ww.ss./.swwwwwws./..wwssww../swws..swws/swws..swws/..wwssww../.swwwwwws./.ss.ww.ss./....ss....',
sound:'....w...../...ww..c../..www...c./wwwww.c..c/wwwww..c.c/wwwww..c.c/wwwww.c..c/..www...c./...ww..c../....w.....',
depth:'....ww..../....ww..../.w..ww..w./..wwwwww../...wwww.../....ww..../........../.cc..cc.../c..cc..cc./.........c',
cast:'......oo../.....owwo./......oo../......wo../......wo../.o....wo../oww...wo../ow....wo../.owwwwo.../..oooo....',
lock:'...ssss.../..sw..ws../..sw..ws../.yyyyyyyy./.ywwyyyyo./.yyyboyyo./.yyyboyyo./.yyyyyyyo./.oooooooo.',
flag:'.wrrrr..../.wrrrrrrr./.wrrrrrrr./.wrrrr..../.w......../.w......../.w......../.w......../sss.......'
};
export function icon(key:string){
 const c=document.createElement('canvas'),rows=sprites[key].split('/');
 c.width=c.height=rows.length;
 const g=c.getContext('2d')!,palette:Record<string,string>={w:'#fff5d8',p:'#ffb798',b:'#14304b',y:'#ffcf46',o:'#b56128',r:'#ed6042',s:'#89b9c9',c:'#47dace',v:'#9258cf'};
 rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(palette[k]){g.fillStyle=palette[k];g.fillRect(x,y,1,1)}}));
 c.className='glyph';return c;
}

// The five chart thumbnails are drawn on the same low resolution grid.
export function chartArt(index:number){
 const art=document.createElement('canvas');art.width=64;art.height=32;art.className='chartArt';
 const g=art.getContext('2d')!;
 function block(x:number,y:number,w:number,h:number,c:string){g.fillStyle=c;g.fillRect(x,y,w,h)}
 const glow=['#fff4b2','#60ecff','#ff9ee7','#ff6947','#92ffe7'][index];
 block(0,0,64,32,['#85d3ee','#166aa0','#563684','#442232','#151a41'][index]);
 if(!index){block(44,3,8,8,glow);block(0,13,64,20,'#128799');block(0,12,64,1,'#fff9ce')}
 for(let i=0;i<13;i++){
  const h=3+i*7%6+(Math.abs(6-i)*[1,0,1,0,3][index]);
  block(i*5,32-h,5,h,'#092841');block(i*5,32-h,5,1,index===0?'#f68770':'#225573');
  block(i*11%64,i*7%22+6,index===1?8:1,1,glow)
 }
 for(const x of [12,31,49]){
  const y=x%6+9;
  if(index===0){block(x,19,2,9,'#ff7756');block(x-3,22,7,2,'#ffa46d');block(x+3,18,2,5,'#ff7756')}
  if(index===1){for(let j=0;j<4;j++)block(x+j*3,y-j,4,1,glow)}
  if(index===2){block(x-3,y,8,4,glow);block(x-1,y-2,4,2,glow);for(let j=0;j<3;j++)block(x+j*2-2,y+5,1,j+3,'#d488ff')}
  if(index===3){block(x-2,y,6,18,'#1b1423');block(x-3,y,8,2,glow);block(x,y-4,2,5,'#ffb344')}
  if(index===4){block(x,y,3,3,glow);block(x+1,y-2,1,7,glow)}
 }
 return art;
}

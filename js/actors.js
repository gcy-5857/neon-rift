// Low-resolution cutout animation. All poses use the same pixel grid, including
// rotated blades and jointed limbs. Positive local Y points down from each joint.
(() => {
  'use strict';
  const {sin, cos, abs, round, max, min, PI} = Math;
  const W = 208, H = 140, X = 92, Y = 123, POOL = 48;
  // Rotate independent offscreen canvases so deferred GPU drawImage (notably iOS WebKit)
  // never reads pixels overwritten by another actor drawn later in the same frame.
  const pool = [];
  let cursor = 0;
  function nextSheet() {
    let slot = pool[cursor];
    if (!slot) {
      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      slot = pool[cursor] = {canvas, pen: canvas.getContext('2d'), dirty: null};
    }
    cursor = (cursor + 1) % POOL;
    return slot;
  }
  const pixels = nextSheet().pen.createImageData(W, H);
  const ink = new Uint32Array(pixels.data.buffer);
  const rgb = n => 0xff000000 | ((n & 255) << 16) | (n & 65280) | (n >> 16);
  const [edge, k, s, m, l, hi, rim, red, ruby, rose, pink, hot, y0, y1, y2, y3, ice, cyan, white] =
    [0x050814,0x101225,0x222743,0x384466,0x627898,0x9dbdd6,0x4fd1ec,
     0x61213d,0xaa2042,0xed2748,0xff6262,0xffb47c,0xa54b15,0xf29009,0xffdb0b,0xfff575,
     0x0b8faa,0x18ffef,0xefffff].map(rgb);
  const [mint,jade,purple,violet,lilac,blush,peach,magenta,wine,brass,marine,blue,skin,tan,flame] =
    [0x38ffb3,0x00bc8a,0x473086,0x8857ff,0xc2a2ff,0xff78a0,0xffbdd5,0xf43691,0x991957,
      0xd17b3d,0x164882,0x3a8bdc,0xffc39a,0xcf7557,0xff641a].map(rgb);
  // Cloth shadow, midtone, key light, rim light and electric inlay.
  const uniforms = {
    ronin: [y0,y1,y2,y3,cyan], guard: [red,ruby,rose,pink,rose],
    hacker: [s,rgb(0x07575b),jade,mint,mint], gunner: [red,ruby,flame,y1,y2],
    tank: [s,marine,blue,hi,rim], medic: [l,hi,white,white,rose],
    ninja: [s,purple,violet,lilac,lilac], engineer: [red,y0,brass,hot,cyan],
    gambler: [red,wine,magenta,blush,y2]
  };

  let ox = X, oy = Y, u = 1, v = 0, b = 0, d = 1;
  function at(x, y, r, draw, scaleX = 1, scaleY = 1) {
    const old = [ox, oy, u, v, b, d];
    ox += x*u + y*b; oy += y*d + x*v;
    const cr = cos(r), sr = sin(r);
    u = (old[2]*cr + old[4]*sr) * scaleX;
    v = (old[3]*cr + old[5]*sr) * scaleX;
    b = (old[4]*cr - old[2]*sr) * scaleY;
    d = (old[5]*cr - old[3]*sr) * scaleY;
    draw();
    [ox, oy, u, v, b, d] = old;
  }
  function joint(x, y, x2, y2, len, draw) {
    at(x, y, Math.atan2(x-x2, y2-y), draw, 1, Math.hypot(x-x2,y-y2) / len);
  }
  const cross = [];
  let left, top, right, bottom;
  function include(x,y) {
    left = min(left,x); right = max(right,x);
    top = min(top,y); bottom = max(bottom,y);
  }
  function p(c, ...q) {
    const n = q.length;
    let start = H, end = 0;
    for (let i=0; i<n; i+=2) {
      const x = q[i], y = q[i+1];
      q[i] = ox + u*x + b*y;
      q[i+1] = oy + v*x + d*y;
      include(q[i],q[i+1]);
      start = min(start,q[i+1]); end = max(end,q[i+1]);
    }
    for (let row=max(0,round(start)); row<min(H,round(end)); row++) {
      const y = row+.5;
      let count = 0;
      for (let i=0, j=n-2; i<n; j=i,i+=2) {
        const yi=q[i+1], yj=q[j+1];
        if ((yi<y)===(yj<y)) continue;
        const x = round(q[i] + (q[j]-q[i])*(y-yi)/(yj-yi));
        let h=count++;
        while (h && cross[h-1]>x) { cross[h]=cross[h-1]; h--; }
        cross[h]=x;
      }
      for (let i=0; i<count; i+=2) {
        for(let x=max(cross[i],0); x<min(cross[i+1],W); x++) ink[row*W+x]=c;
      }
    }
  }
  function box(c,x,y,w=1,h=1) {
    p(c,x,y,x+w,y,x+w,y+h,x,y+h);
  }
  function line(c,...q) {
    let x0,y0;
    for (let i=0; i<q.length; i+=2) {
      const x=round(ox+u*q[i]+b*q[i+1]), y=round(oy+v*q[i]+d*q[i+1]);
      if (!Number.isFinite(x+y)) return;
      include(x,y);
      if (i) {
        const dx=abs(x-x0), dy=-abs(y-y0), sx=x>x0?1:-1, sy=y>y0?1:-1;
        let err=dx+dy;
        while(true) {
          if (x0>=0 && x0<W && y0>=0 && y0<H) ink[y0*W+x0]=c;
          if(x0===x && y0===y) break;
          const e=2*err;
          if(e>=dy) { err+=dy; x0+=sx; }
          if(e<=dx) { err+=dx; y0+=sy; }
        }
      } else { x0=x; y0=y; }
    }
  }
  const pulse = a => a>0 ? sin(PI * Math.pow(a,.78)) : 0;

  function stepLeg(t,front,move,low,reach,role,a) {
    const side = front ? -1 : 1;
    const f = t + (front ? PI : 0);
    const relaxed=a.relaxed, tucked=a.airborne&&a.move!=='slam';
    const rise=tucked?min(1,(a.z||0)/55):0;
    const lift = tucked ? (front?9:13)*rise : move ? max(0,-cos(f))*(relaxed?4:9) : 0;
    const foot = tucked ? (front?-15:8)*rise : move ? sin(f)*(relaxed?8:12) - 3 :
      a.move==='slam'&&a.airborne ? side*5 : side*((relaxed?6:10)+6*low+3*reach) - 4*reach;
    const knee = tucked ? (front?-4:14) : move ? 2+7*sin(f)+lift*.6 : side*(relaxed?5:7) + 3 + 4*low;
    const hy = -24 + (move ? round((relaxed?1:3)*abs(cos(f))) : 0) + low*6 + reach*4;
    const ky = -14-lift*.65 + low*3 + reach*2 - (front?0:3)*rise;
    const body = front ? m : s, glint = front ? l : m;
    const heavy=role==='tank', doctor=role==='medic';
    const accent=uniforms[role][2];
    joint(side*3, hy, knee, ky, 11, () => {
      p(k,-5,0,-3,-3,2,-3,5,0,3,12,-3,12);
      p(body,-4,0,-2,-1,3,0,3,5,1,10,-2,8);
      p(s,-4,0,-1,0,0,5,-3,7);
      if (front) {
        box(k,-4,3,8,2); box(glint,-4,3,3); box(k,-6,2,5,6);
        box(m,-5,2,3,4); box(accent,-5,2,3);
      }
      line(glint,3,0,3,4,2,7);
      if (heavy) {
        p(marine,-7,0,4,0,4,8,-5,8);
        box(blue,-6,1,8,2); box(k,-5,4,7,3); box(rim,-5,4,5);
      }
    });
    joint(knee,ky,foot,-3-lift,11,() => {
      p(k,-3,-1,3,-1,3,6,2,12,-3,12,-4,5);
      p(body,-3,1,2,2,1,8,-2,7);
      line(glint,-3,2,-2,5,-1,6);
      p(k,-2,0,-1,-3,3,-3,4,0,1,3);
      p(glint,0,-2,3,-2,2,1,0,1);
      box(accent,-3,7,5,1);
      box(s,-4,8,7,2);
      if (heavy || doctor) {
        p(heavy?marine:hi,-5,-2,3,-3,5,-1,3,9,-4,9);
        p(heavy?blue:white,-4,-2,3,-3,3,1,-1,3,-4,2);
        box(heavy?rim:rose,-3,4,6,2);
      }
    });
    at(foot,-lift, tucked?(front?.87:.34):lift*.064,() => {
      p(k,-4,0,-4,-4,-2,-6,2,-6,6,-3,8,-3,8,0);
      p(body,-3,-4,2,-5,5,-2,-3,-2); box(glint,4,-3,3);
      box(front?glint:s,-3,-1,10); box(accent,-3,-3,2);
      if(heavy) {
        box(k,-6,-5,16,5); box(m,-5,-5,9,3); box(blue,3,-4,6,2);box(rim,-4,-4,3);
      }
    });
    return hy;
  }
  function fist(big,far) {
    if (big) {
      p(edge,-7,-5,-3,-7,4,-7,7,-4,7,4,3,7,-6,5);
      p(far?y1:y2,-6,-4,-2,-6,3,-6,6,-3,5,2,0,4,-6,2);
      p(y0,-6,-2,-3,1,3,1,2,4,-5,3);
      box(k,1,-5,5,9); box(ice,2,-4,4,7);
      box(cyan,4,-4,2,7); box(white,5,-4,1,5);
      box(k,-5,-3,4,4); box(cyan,-4,-2,2,2);
    } else {
      p(edge,-3,-2,1,-3,3,-2,3,2,1,3,-3,2);
      box(m,-2,-2,4,2); box(l,1,-2,1,2);
    }
  }
  function pistol(far,flash) {
    p(edge,-4,-6,14,-6,14,0,6,0,4,2,1,2,0,5,-4,5,-2,-2);
    box(far?l:hi,-3,-5,16,3); box(far?s:m,2,-3,11,2);
    box(far?hi:white,1,-5,9); box(k,10,-6,3,6); box(flame,11,-5,2,3);
    box(ruby,-2,-4,4,2); box(hot,-2,-4,3); box(y2,6,-2,3);
    box(k,-2,-7,2,2); box(rose,9,-7,2,2);
    if(flash) {
      p(flame,13,-4,20,-9,18,-5,28,-4,19,-2,20,2,13,-2);
      p(y3,13,-4,24,-4,15,-2); box(white,13,-4,4,2);
    }
  }
  function weapon(a,t) {
    if(a.weapon==='gauntlet') return;
    const firing=a.move==='heavy'&&a.weapon==='pistol' ?
      a.attack>.19&&a.attack<.87&&sin(a.attack*PI*9)<0 :
      a.attack>=.25 && a.attack<.42 && !abilityTypes.has(a.action?.type);
    if(a.weapon==='pistol') {
      pistol(false,firing && a.stage!==2);
    } else if(a.weapon==='rifle') {
      // Rail, offset magazine, telescopic sight and two exposed induction coils.
      p(edge,-11,-5,-6,-5,-3,-7,20,-7,24,-5,43,-5,43,-1,18,-1,15,1,9,1,8,7,3,6,3,1,-3,1,-8,-1,-12,2);
      box(m,-10,-4,30,3);box(s,3,0,5,5);box(l,4,1,2,4);
      box(hi,-5,-6,24,2);box(white,1,-6,15);
      box(ice,14,-4,29,2);box(cyan,15,-4,27);
      box(k,38,-6,5,6);box(m,36,-6,5,2);box(cyan,40,-4,2,2);
      for(let i=0;i<2;i++) {
        box(m,20+i*8,-6,4,6); box(rim,21+i*8,-6,2,5);
      }
      box(k,-1,-10,13,4);box(l,0,-9,11);box(ice,9,-11,3,5);box(cyan,11,-11,2,5);
      box(y2,5,-3,5);box(s,-10,-3,5);
      if(firing) {
        p(rim,42,-4,49,-11,47,-5,66,-3,47,-1,51,4,42,-2);
        box(white,42,-4,12,2);
      }
    } else if(a.weapon==='hammer') {
      box(edge,-10,-2,46,5);box(l,-10,-1,42);box(y1,-9,-2,3,4);
      for(let i=0;i<5;i++) box(s,5+i*3,-2,2,4);
      p(edge,20,-9,24,-14,36,-14,40,-10,40,10,37,14,24,14,20,10);
      box(m,21,-10,18,20);box(hi,22,-10,16,2);box(k,21,-6,18,12);
      box(y0,24,-12,12,24);box(y1,25,-11,9,21);box(y2,26,-10,3,18);
      box(edge,24,-5,12,11);box(s,26,-4,8,8);box(flame,27,-3,6,6);box(y3,28,-2,4,4);
      for(const y of [-13,9]) {
        box(s,22,y,16,4); box(l,23,y+1,14,2);box(y2,26,y+1,8,2);
      }
      box(rim,21,-5,2,10);
    } else if(a.weapon==='disc') {
      if (a.action && a.attack>.39 && a.attack<.78 && a.action.type!=='pulse') return;
      at(7,-1,t*4+a.attack*PI*3,()=>{
        for(let i=0;i<3;i++) at(0,0,2*PI*i/3,()=>{
          p(edge,-3,-5,-6,-9,1,-11,7,-8,12,-1,5,-2,1,0);
          p(violet,-2,-5,-5,-9,2,-10,7,-7,10,-2,5,-4,0,-1);
          line(lilac,-4,-9,2,-10,6,-7,9,-3);
          line(cyan,-2,-6,2,-7,6,-5);
        });
        box(k,-4,-4,8,8);box(rim,-3,-3,6,6);box(white,-2,-2,4,4);
      });
    } else if(a.weapon==='katana') {
      box(k,-12,-2,20,4);
      for(let i=0;i<5;i++) line(ruby,-10+i*3,1,-9+i*3,-1);
      box(y2,-12,-2,2,4);box(wine,5,-5,4,10);box(hot,6,-5,2,10);
      p(ruby,9,-2,33,-2,47,-4,55,-8,49,-2,36,1,9,2);
      p(rose,9,-1,35,-1,48,-4,55,-8,49,-2,36,1,9,2);
      line(peach,9,1,34,0,47,-3,54,-7);box(white,10,0,11);
    } else if(a.weapon==='spear') {
      p(edge,-29,-2,28,-2,29,2,-29,2);
      box(l,-29,-1,57); box(ice,-27,0,49);
      for(let i=-27;i<=23;i+=7) box(k,i,-1,2,3);
      p(k,18,4,24,-5,34,-5,50,0,30,4);
      p(cyan,23,3,30,-4,49,0,29,3);
      p(white,26,2,32,-2,49,0);
      p(m,20,-3,34,-4,28,0,22,1);
      box(y2,22,-3,4); box(cyan,-28,-1,2,2);
    } else if (a.kind==='guard') {
      p(edge,-6,-2,7,-2,9,-4,26,-4,29,0,27,3,7,3,5,1,-6,1);
      box(m,7,-3,19,5); box(s,8,-2,18,3);
      box(rose,9,1,18); box(hot,19,1,8); box(pink,7,-4,2,7);
      box(l,24,-3,2,4);
    } else {
      box(k,-8,-2,14,4); box(l,-7,-1,12);
      box(y2,-7,-2,2,3); box(edge,4,-5,3,10); box(hi,5,-4,1,7);
      p(ice,7,-2,37,-2,45,-4,39,0,32,2,7,2);
      p(cyan,7,-1,35,-1,45,-4,39,0,32,2,7,2);
      p(white,8,0,35,0,42,-2,37,1,8,1);
      box(k,7,-2,7,2); box(y2,9,-1,3);
    }
  }
  function face(role) {
    if(role==='hacker') {
      p(k,-13,6,-11,-5,-6,-10,4,-11,10,-6,9,0,8,7,3,9,-9,8);
      p(jade,-13,6,-11,-5,-6,-10,4,-11,10,-6,3,-6,-2,-4,-6,6,-11,8);
      p(ice,-11,6,-10,-4,-6,-7,1,-8,-4,-4,-7,5);
      line(mint,-10,-5,-5,-10,4,-10,9,-6);
      p(s,-4,0,-1,-4,5,-5,9,-4,9,4,4,7,-4,5);
      box(edge,-3,-3,13,6);box(mint,-2,-2,12,4);box(white,0,-2,8);
      box(k,3,-1,2,3);box(jade,-3,4,2);box(jade,1,4,2);box(jade,5,4,2);
      line(k,-9,0,-12,-4,-12,-11); box(mint,-13,-12,3,3);
      return;
    }
    if(role==='tank') {
      p(edge,-10,4,-10,-5,-6,-10,5,-10,11,-5,11,3,7,8,-4,8);
      p(marine,-9,-4,-5,-9,5,-9,10,-5,10,0,5,5,-8,4);
      p(blue,-9,-4,-5,-9,5,-9,10,-5,-3,-3,-8,0);
      line(hi,-7,-6,-4,-9,5,-9,9,-6);
      p(k,-4,-2,11,-4,10,2,4,4,-4,2);
      line(rim,-2,0,10,-2);line(cyan,0,1,9,-1); box(white,6,-1,4);
      p(l,-2,4,5,2,10,3,8,7,0,7);
      box(k,2,4,6,2);box(k,-10,-3,7,8);box(blue,-9,-2,5,6);box(rim,-9,-1,3,2);
      box(s,-8,-11,3,8);box(hot,-8,-10,3,2);
      return;
    }
    if(role==='ninja') {
      p(edge,-9,3,-8,-5,-3,-9,6,-8,9,-2,7,5,3,8,-5,6);
      p(purple,-8,0,-7,-6,-1,-9,6,-7,10,-2,6,-3,0,1);
      p(m,-10,-3,-8,-8,0,-9,5,-7,-2,-5,-5,-1);
      p(violet,-9,-1,-5,-4,7,-5,11,-2,0,-1,-8,3);
      line(lilac,-5,-4,6,-5,10,-2);
      p(k,-2,2,7,0,9,4,6,7,0,6);
      line(blush,1,1,8,0);box(white,6,0,2);
      line(l,-1,4,4,3,7,4);box(lilac,-6,-2,3,2);
      return;
    }
    if(role==='gunner'||role==='engineer'||role==='medic'||role==='gambler') {
      p(tan,-7,-3,-2,-7,5,-6,8,-3,7,1,9,3,7,7,2,8,-6,5);
      p(skin,-2,-4,6,-5,7,1,9,3,6,4,6,6,2,6,0,3);
      line(k,1,1,6,0);box(ice,5,1,2);box(k,4,5,3);
      if(role==='gunner') {
        p(ruby,-11,2,-8,-3,-13,-6,-4,-6,-8,-12,0,-8,4,-11,8,-5,11,-4,6,-1,2,-3,-4,4,-4,7,-8,5);
        p(flame,-12,-5,-4,-5,-8,-12,0,-8,4,-11,7,-5,11,-4,4,-3,-1,-5,-6,0);
        p(y1,-8,-10,0,-8,4,-10,6,-6,4,-7,2,-5);
        line(hot,-5,-10,0,-8,4,-10);box(y2,-5,3,2,3);
        p(edge,-5,0,9,-2,8,2,5,3,1,2,-1,1,-5,1);
        line(l,2,0,7,-1);box(white,6,-1,2);line(y3,7,5,11,6);
      } else if(role==='medic') {
        p(wine,-13,8,-10,2,-9,-5,-3,-9,6,-7,10,-2,6,0,4,-2,1,2,-2,-2,-1,7,-5,11,-10,6);
        p(blush,-12,8,-9,0,-8,-5,-4,-8,7,-6,10,-2,6,-1,4,-3,2,1,0,-3,-3,2,-3,6,-6,9,-6,4);
        line(peach,-10,4,-7,-2,-4,-4,3,-5,7,-3);
        p(white,-8,-5,-8,-11,3,-12,6,-6);
        box(rose,-4,-11,2,5);box(rose,-6,-9,6,2);
        p(hi,-1,3,8,2,7,7,2,8);
        line(white,0,4,7,3);box(white,4,5,3);
      } else if(role==='engineer') {
        p(y0,-11,3,-8,-6,-4,-9,5,-9,10,-4,-2,-2,-6,6,-9,4);
        p(brass,-9,-2,-6,-8,3,-9,7,-6,4,-5,-2,-6);
        line(hot,-6,-7,-3,-9,3,-9);
        box(k,-9,-4,19,5);box(y1,-9,-3,6,2);
        box(k,-3,-6,8,9);box(k,6,-6,5,8);
        box(hot,-2,-5,6,7);box(hot,6,-5,4,7);
        box(ice,-1,-4,4,5);box(ice,7,-4,3,5);
        line(cyan,0,-1,2,-3);box(white,1,-3,2);box(cyan,8,-3,2);
        box(m,-7,1,4,4);box(y1,-6,2,2,2);
        p(y0,1,6,6,5,7,8,3,9);box(s,4,5,4);
      } else {
        p(s,-9,7,-9,-4,-4,-8,6,-6,8,-2,0,-3,-2,5,-6,8);
        line(m,-6,5,-5,-2,1,-3);
        p(k,-13,-2,-8,-5,-9,-14,5,-14,7,-6,14,-4,10,-2,2,-1);
        p(s,-8,-13,4,-13,5,-9,-7,-8);
        line(l,-8,-13,4,-13,5,-11);line(m,-11,-3,7,-5,12,-4);
        box(magenta,-7,-8,13,3);box(blush,-6,-8,5);box(white,-6,-10,4,5);
        box(rose,-5,-9,2,2);box(magenta,-4,3,2,4);
        line(wine,1,1,7,0);box(magenta,5,1,2);
      }
      return;
    }
    if (role==='guard') {
      p(edge,-9,4,-9,-4,-5,-8,3,-8,8,-5,9,0,7,6,3,8,-4,7);
      p(m,-8,-3,-4,-7,3,-7,7,-5,8,-3,-3,-1,-7,3);
      p(l,-6,-5,-4,-7,3,-7,4,-6,-3,-6);
      p(s,-5,-3,-2,-6,2,-6,0,-2);
      p(ruby,-3,0,9,-2,8,2,0,3);
      line(rose,-2,0,7,-1,9,-1); line(hot,2,0,8,-1);
      p(m,-2,4,5,2,8,3,6,7,1,7); box(k,2,4,4,2);
      box(rose,-8,-1,4,4); box(k,-7,0,2,2); box(l,-8,3,3);
      box(k,-7,-11,2,9); box(rose,-7,-11,2);
      return;
    }
    // A layered, wind-swept bob, optic at the temple and a respirator.
    p(k,-8,-3,-3,-7,5,-6,8,-2,7,2,9,3,7,7,1,8,-7,6);
    p(rgb(0xe98970),-1,-4,7,-4,7,3,1,4);
    p(rgb(0xffc8a0),2,-2,7,-3,7,2,3,2);
    p(edge,0,1,7,0,7,2,4,3,2,3);
    box(cyan,5,1,2); line(s,0,4,7,2,8,3);
    box(m,2,5,4); box(rim,6,4);
    p(l,-14,1,-9,-3,-12,-3,-6,-6,-8,-9,-1,-8,4,-8,9,-6,7,-5,10,-2,7,-2,4,0,4,-3,0,3,-2,1,-4,7,-7,3,-11,5,-9,1);
    p(hi,-13,-3,-6,-5,-7,-8,1,-7,5,-7,10,-4,6,-4,8,-2,6,-2,5,0,4,-4,-1,2,-1,-1,-8,3,-7,-1,-12,0,-8,-2);
    p(white,-10,-3,-4,-5,-7,-8,-1,-7,5,-7,10,-4,5,-5,7,-2,4,-4,0,1,1,-4,-5,-1,-3,-4);
    line(rim,-10,1,-8,0,-6,-1); box(k,-6,0,5,5);
    box(ice,-5,1,3,3); box(cyan,-5,1,2,2); box(white,-4,1);
    line(hi,-2,3,-1,5,0,3,1,0);
  }
  function shoulder(role,flipped) {
    const [,mid,lit,light,accent]=uniforms[role];
    if (role==='tank') {
      p(edge,-12,2,-11,-5,-7,-9,3,-9,8,-4,8,5,3,9,-10,7);
      p(marine,-11,2,-10,-5,-6,-8,3,-8,7,-3,6,5,3,7,-9,6);
      p(blue,-11,1,-10,-5,-6,-8,3,-8,7,-3,-4,-3,-8,5);
      line(hi,-9,-5,-6,-8,3,-8,6,-5);
      p(s,-6,-1,-3,-4,3,-4,5,0,2,5,-5,4);
      box(k,-4,-2,7,5);box(rim,-3,-1,5,2);box(white,-1,-1,3);
      box(l,-10,3,2,2);box(hi,-7,5,2);
      return;
    }
    if (role==='gambler'||role==='ninja') {
      p(k,-8,-5,-2,-6,4,-3,5,2,2,5,-5,5);
      p(mid,-7,-4,-2,-5,3,-3,4,2,-4,4);
      p(lit,-7,-4,-2,-5,3,-3,-2,-2,-5,2);
      if(role==='gambler') {
        at(-2,0,-.25,()=>{box(white,-2,-3,5,6);box(magenta,-1,-1,3,2);box(rose,0,1);});
      } else {
        line(lilac,-6,-4,-2,-5,1,-4);
        line(lilac,-4,0,1,-2);line(lilac,-3,2,2,0);
      }
      return;
    }
    p(edge,-8,3,-8,-1,-5,-5,2,-6,6,-2,5,4,2,6,-6,6);
    p(mid,-7,3,-7,-1,-4,-4,2,-5,5,-1,4,3,-1,5);
    p(lit,-7,0,-4,-4,2,-5,5,-1,4,2,-1,4,-5,3);
    line(light,-6,-2,-3,-4,1,-4);
    if(role==='guard') {
      p(k,-4,-2,2,-2,2,1,-1,3,-4,1);
      box(rose,-3,-1,4); box(rose,-2,0,2);
    } else if(role==='medic') {
      box(rose,-2,-3,2,6); box(rose,-4,-1,6,2);
    } else if(role==='hacker') {
      box(k,-5,-3,8,6); line(accent,-4,-2,-2,0,-4,1); box(mint,-1,1,3);
    } else if(role==='gunner') {
      p(k,-5,-3,3,-3,-1,0,1,0,-5,4,-2,0,-4,0);
      box(y2,-2,-2,3);
    } else if(role==='engineer') {
      box(k,-5,-3,8,6);box(m,-4,-2,6,4);box(cyan,-2,-1,2,2);
    } else {
      at(-1,-2,0,() => {
        box(k,-3,0,3,4); box(lit,-2,1,1,2);
        box(k,1,0,3); line(k,3,1,2,2,2,3);
      },flipped?-1:1);
    }
  }
  // Long silhouettes move separately from the torso. Drawing these first keeps
  // the bright weapon edges and hands readable over the coat and utility pack.
  function accessories(role,t,tail) {
    const wave=round(sin(t*8)*2);
    if(role==='hacker'||role==='medic'||role==='gambler') {
      const [base,mid,lit,,accent]=uniforms[role];
      const len=role==='medic'?25:role==='hacker'?23:20;
      const edgeY=len-tail+wave;
      p(base,-8,2,-1,4,0,16,-6,len,-10,len-4,-21-tail,edgeY,-13,11);
      p(mid,-8,4,-4,2,-6,16,-18-tail,edgeY-1,-11,11);
      p(lit,-6,2,-3,11,-5,len-2,-9,16,-9,11);
      line(accent,-12,13,-18-tail,edgeY-1);
      if(role==='hacker') {
        line(mint,-8,9,-10,14,-12,14,-15,18-tail);
        box(k,-14,-3,6,14);box(ice,-13,-2,4,8);box(mint,-12,0,2,4);
      }
      if(role==='medic') {
        box(l,-15,-4,8,15);box(white,-14,-2,6,10);
        box(rose,-12,0,2,6);box(rose,-14,2,6,2);
      }
    } else if(role==='ninja') {
      p(purple,-3,-8,-13,-6,-24,-10+wave,-40-tail,-4-wave,-32-tail,-4,-36-tail,0,-26,-4+wave,-13,0,-4,-2);
      line(lilac,-6,-7,-15,-6,-24,-9+wave,-38-tail,-4-wave);
      line(violet,-7,-5,-15,-2,-24,-6+wave,-33-tail,-3-wave);
      p(violet,-6,-4,-18,2,-31-tail,6-wave,-24,0-wave,-15,-2);
      p(s,-1,-17,-9,-20,-19,-16+wave,-22,-9+wave,-16,-11,-19,-8+wave,-7,-15,-1,-14);
      line(violet,-18,-15+wave,-9,-19,-5,-18);
      box(magenta,-9,-20,3,5);
    } else if(role==='tank') {
      box(k,-18,-11,11,20);box(marine,-17,-9,7,16);box(blue,-16,-8,5,14);
      box(hi,-17,-11,8,2);box(k,-16,-7,6,6);box(rim,-15,-6,4,2);
      p(marine,-9,-2,9,-6,12,4,7,11,-8,11);box(blue,-7,3,15,5);
    } else if(role==='engineer') {
      line(k,-7,11,-17,12,-20,6,-19,0,-12,-2);
      line(y1,-8,10,-16,11,-19,7,-18,1,-12,-3);
      box(k,-17,-6,10,15);box(m,-16,-5,8,12);box(brass,-15,-4,6,7);
      box(k,-16,-12,4,9);box(l,-16,-11,3,6);box(y1,-15,-8,2,3);
      box(cyan,-13,-2,3,3);box(k,-15,4,6,2);
    } else if(role==='gunner') {
      p(ruby,-5,-6,-20,2,-14,0,-17,4,-7,2);
      line(flame,-6,-5,-18,1);
      box(k,-13,7,9,8);box(brass,-12,8,6,5);box(y2,-10,9,2);
    }
  }
  const abilityTypes=new Set(['pulse','hack','barrage','aegis','heal','dance','turret','dice']);
  function runner(a,t) {
    const guard = a.kind==='guard', fistMode = !a.relaxed&&a.weapon==='gauntlet';
    const role = guard?'guard':Object.hasOwn(uniforms,a.role)?a.role:'ronin';
    const [base,mid,lit,light,accent]=uniforms[role];
    const heavy=role==='tank', dual=!a.relaxed&&a.weapon==='pistol', longGun=!a.relaxed&&a.weapon==='rifle';
    const katana=a.weapon==='katana', hammer=a.weapon==='hammer', disc=a.weapon==='disc';
    const f = -t*(a.relaxed?10:guard?9.5:15), move = a.moving&&!a.dash&&!a.airborne;
    // Attack contact is at 28% for players and immediately after the red tell for guards.
    const z = a.attack, skill = abilityTypes.has(a.action?.type);
    const power=a.move==='heavy', slam=a.move==='slam', pursuit=a.move==='pursuit';
    const charge=a.charging ? .3+.7*(a.charge||0) : 0;
    const burst=power&&(fistMode||dual)&&z>.15&&z<.86;
    const hit = guard ? (z ? 1-z*z : 0) : burst ? .88+.12*sin(z*PI*10) : pulse(z**.7);
    const low = a.dash ? 1 : skill ? hit*.85 : slam ? (a.airborne?0:hit*.86) :
      pursuit?hit*.7 : charge ? charge*.82 : power&&katana?.84*hit : a.windup;
    const cross = a.stage===2 && hit && !skill, finisher = a.stage===3 && hit && !skill;
    const back = a.hurt*4, lean = (move?(a.relaxed?1:4):0) + low*3 + hit*(finisher?9:6) - back +
      (a.dash?7:0) - charge*5 + (a.airborne?3:0)+(pursuit?5*hit:0);
    const bob = move?0:round(sin(t*4.5));
    stepLeg(f,false,move,low,hit,role,a);
    const hy = stepLeg(f,true,move,low,hit,role,a);
    const recoil = burst ? abs(sin(z*PI*9)) : (dual||longGun)&&!skill&&z>=.25&&z<.49 ? 1-(z-.25)/.24 : 0;
    const cx = 1+lean-(longGun?4:1)*recoil, cy = hy-11+bob+low*2-(heavy?3:0);
    // The back hand balances the weapon. The shoulder mark stays readable in both directions.
    const sway=move?-sin(f)*(a.relaxed?3:5):0;
    const jab=fistMode&&(burst?sin(z*PI*9)>0:cross);
    const farHand = a.relaxed?cx+6+2*sway:longGun ? cx+18+3*hit : dual ? cx+14+6*hit :
      cx+13+2*sway+(jab?10:-14)*hit-(a.dash?12:0);
    const fy = a.relaxed ? cy+15: dual ? cy+1+hit*5+abs(sway)*.3 : longGun ? cy+10-8*hit :
      cy+(fistMode?-2:5)+abs(sway)+(jab?5*hit:0);
    joint(cx+4,cy,farHand-5,cy+9,10,() => {
      box(k,-4,-3,8,14); box(base,-3,-2,6,10);box(mid,1,-2,2,8);
    });
    joint(farHand-5,cy+9,farHand,fy,9,() => {
      box(k,-3,0,6,10);box(m,-2,0,3,8);box(mid,-2,4,4,2);
    });
    if (dual) at(farHand,fy,-.39*(1-hit)-(cross?.29:.08)*recoil,()=>{
      pistol(true,burst?sin(z*PI*9)>0:!!recoil&&(cross||finisher));
    });
    at(farHand,fy,0,()=>fist(fistMode,true));
    const tail = (a.airborne||pursuit)?8:(move||a.dash)?5:0;
    at(cx,cy,0,()=>accessories(role,t,tail));
    if (role==='ronin') {
      const flutter = round(sin(t*9)*2);
      p(k,2,hy-3,-10,hy,-22-tail,hy+6-tail+flutter,-18-tail,hy+2-tail+flutter,-9,hy-3);
      line(y1,-5,hy-2,-13,hy,-23-tail,hy+3-tail+flutter);
      line(cyan,-4,hy-1,-8,hy+2,-19,hy+7-tail-flutter);
    }
    p(k,-7,hy+2,-7,hy-4,cx-7,cy+3,cx-3,cy-4,cx+5,cy-4,cx+9,cy+2,7,hy+2);
    p(s,cx-2,cy-1,cx+8,cy+1,5,hy-4,1,hy-3);
    p(m,cx+2,cy,cx+7,cy+1,cx+6,cy+4,cx+3,cy+4);
    line(l,cx+7,cy+1,cx+6,cy+4,5,hy-4);
    box(edge,-7,hy-3,14,4); box(m,-6,hy-2,11,2);
    box(hi,2,hy-3,4,3); box(k,3,hy-2,2); box(accent,-4,hy-2,3);
    p(base,-9,hy-4,cx-11,cy,cx-7,cy-4,cx-1,cy-4,3,hy-4);
    p(mid,-9,hy-6,cx-10,cy,cx-5,cy-4,cx,cy-3,0,hy-5);
    p(lit,cx+3,cy-4,cx+7,cy-4,cx+10,cy+1,cx+7,cy+6,cx+5,cy);
    p(lit,-6,hy-5,cx-4,cy,cx-1,cy,1,hy-6);
    line(k,cx-2,cy,2,hy-5);
    at(cx+2,cy-12+low*.5,-.05+lean*.018,()=>face(role));
    at(cx,cy,0,()=>{
      if (role==='gambler') {
        p(white,-2,-6,4,-5,8,-5,5,5);
        box(wine,2,-4,5,2);box(magenta,4,-3,2,4);
        line(blush,-9,-3,-2,-4,3,5);
        return;
      }
      if (heavy) {
        p(s,-11,-5,5,-2,11,-4,10,6,5,9,-10,4);
        p(blue,-9,-3,4,0,10,-2,8,3,4,5);
        line(rim,1,3,5,5,9,2);
        return;
      }
      if (role==='gunner') {
        for(let j=0;j<5;j++) box(y2,8-j*2,j*2,2,3);
      }
      p(edge,-9,-1,-12,-8,-4,-7,4,-4,9,-6,7,-1,2,2);
      p(base,-10,-4,-12,-9,-5,-8,1,-5,4,-1,-3,-1);
      p(lit,-10,-4,-12,-9,-5,-8,1,-4,-3,-2);
      line(light,-11,-8,-5,-7,-2,-5);
      line(accent,4,0,7,-3,8,-5);
    });
    const sx=cx-(heavy?7:5), sy=cy+1;
    const ex = sx-5-sway*.6+hit*(jab?-3:15)-low*2, ey=sy+8-6*hit;
    let hx = sx+(fistMode?5:1)-sway*1.2+hit*(jab?-8:finisher?21:18)-low*8;
    let wy = sy+(fistMode?2:12)+abs(sway)*.3-(fistMode?4:cross?7:13)*hit-low*4;
    if(!skill) {
      if (dual) { hx=sx+2+17*hit-2*recoil;wy=sy+13-16*hit; }
      if (longGun) { hx=cx+5+3*hit;wy=sy+9-8*hit; }
      if (katana) { hx+=9*(1-hit);wy-=1+4*hit; }
      if (hammer) { hx-=3*(1-hit);wy+=hit*5; }
      if (disc) { hx+=8*(1-hit);wy-=4*hit; }
    }
    if(a.relaxed){hx=sx-sway*2;wy=sy+16;}
    else if(charge){
      hx=sx+(longGun||dual?11:disc?1:-3)*charge;
      wy=sy+10-(hammer?15:dual||longGun?7:4)*charge;
    }else if(slam){
      hx=cx+7+5*hit;
      wy=sy+(a.airborne?6:3);
    }else if(power){
      if(hammer){hx+=3*hit;wy=sy-9+12*hit;}
      if(katana){hx=cx+10*hit;wy=sy+5;}
      if(fistMode){hx+=jab?0:5*hit;wy+=sin(z*PI*9)*3;}
    }
    joint(sx,sy,ex,ey,9,()=>{
      p(k,-5,0,5,0,5,9,2,12,-4,11,-6,7);
      p(mid,-4,1,4,1,4,9,-3,9,-5,7);
      p(lit,-4,2,3,2,2,6,-4,8);
      line(base,-3,6,3,5);
    });
    at(sx,sy,0,()=>shoulder(role,a.dir===-1));
    joint(ex,ey,hx,wy,10,() => {
      p(edge,-4,-1,4,-1,3,10,-3,10);
      box(s,-3,1,6,7); box(m,-2,1,3,6); box(l,-2,1,2,3);
      box(accent,-3,5,5,1); box(mid,-3,0,6,2);
      if (role==='engineer'||heavy) {
        box(k,-5,-1,10,10); box(heavy?blue:brass,-4,0,8,8);box(s,-3,0,5,7);
        box(accent,-2,1,2,5);box(heavy?hi:hot,2,1,1,6);box(l,-4,8,9,2);
      }
    });
    const spear=a.weapon==='spear';
    const rest = guard ? -.56 : spear?-.27:2.89;
    let angle=rest;
    if (skill) {
      angle = longGun||dual?-.35:-PI/2;
    } else if (dual) {
      angle = .93*(1-hit)-recoil*(cross?.05:.29);
    } else if (longGun) {
      angle = .15*(1-hit)-recoil*.1;
    } else if (hammer) {
      angle = -2.58*(1-hit)+.32*hit;
    } else if (katana) {
      angle = -.68*(1-hit)+(cross?-.39:.22)*hit;
      if (z>0&&z<.28) angle-=1.6*sin(PI*z/.28);
      if (a.dash) angle=PI;
    } else if (disc) {
      angle = -.45+hit*.47;
    } else if(z>0) {
      const start = guard ? -.3 : spear ? -.5 : cross ? .26 : -2.85;
      angle = z < .28 ? start*(1-z/.28)**2 : sin((z-.28)*PI/.72)*(cross?-.65:.32);
      if(z>.66) angle += ((z-.66)/.34)**2 * (rest>2?rest-2*PI:rest);
    } else if (a.dash) angle = PI-.04;
    else angle += low*(guard?-1.1:.3);
    if(charge){
      angle=hammer?-2.25:katana?PI-.1:dual?-.18:longGun?-.06:fistMode?0:
        spear?-.13:disc?-.9:PI+.35;
    }else if(slam){
      angle=a.airborne?1.24:hammer?.2:spear?.3:dual||longGun?.22:.35;
    }else if(a.move==='air'){
      angle=dual||longGun?.38:disc?.5:1.4*hit-.66;
    }else if(power){
      if(dual||longGun)angle=-(longGun?.18:.25)*recoil;
      else if(hammer)angle=z<.25?-2.35+2.7*(z/.25)**2:.35-2.93*max(0,(z-.61)/.39)**2;
      else if(katana)angle=z<.23?PI+.14:sin(z*PI*2)*.09;
      else if(spear)angle=-.04;
      else if(a.weapon==='blade')angle=-.25+.65*sin(z*2*PI);
    }
    const extension = skill||slam ? 0 : hit*(spear?(power?.65:.38):guard?.26:finisher&&!dual&&!longGun?.16:0);
    if(!a.relaxed){
      if(power&&a.weapon==='blade'){
        const sweep=cos((z-.28)*PI*2);
        at(hx,wy,angle,()=>weapon(a,t),sweep*(1+extension));
      }else at(hx,wy,angle,()=>weapon(a,t),1+extension);
    }
    at(hx,wy,0,()=>fist(fistMode,false));
    if(skill) at(hx,wy,0,()=>{
      const r=round(3+hit*4);
      p(accent,-r,0,0,-r,r,0,0,r);
      box(white,-2,-2,4,4);
    });
  }

  // Practice targets are spring-mounted holograms. The base stays anchored on hit.
  function practiceTarget(a,t) {
    const tilt=sin(t*2)*.015+a.hurt*.24;
    p(edge,-19,0,-16,-6,-9,-9,9,-9,16,-6,19,0);
    p(m,-17,-2,-13,-6,13,-6,17,-2);
    box(ice,-16,-3,32,2);box(cyan,-11,-3,22,1);
    box(k,-8,-8,16,4);box(l,-4,-7,8,2);
    at(0,-7,tilt,()=>{
      box(k,-5,-26,10,25);box(m,-3,-26,6,25);box(ice,-2,-21,2,18);
      for(let i=0;i<3;i++)box(l,-4,-5-i*4,8,1);
      p(k,-13,-34,-8,-42,8,-42,13,-34,12,-19,5,-13,-5,-13,-12,-19);
      p(s,-12,-33,-7,-40,7,-40,12,-33,10,-20,4,-14,-4,-14,-10,-20);
      box(k,-8,-48,16,10);box(m,-7,-47,14,8);
      box(cyan,-6,-45,12,3);box(white,-4,-44,8);
      for(const side of [-1,1])at(0,0,0,()=>{
        p(edge,10,-37,16,-38,20,-34,19,-23,14,-21,11,-25);
        p(m,11,-36,16,-37,19,-33,18,-24,15,-23,13,-25);
        box(y1,14,-35,3,9); box(y3,14,-35,2,4);
        box(rim,16,-24,3,1);
      },side);
      for(let i=0;i<5;i++){
        const r=[13,11,8,5,3][i], h=r*.45;
        p([edge,ice,cyan,edge,y2][i],-r,-28-h,-h,-28-r,h,-28-r,r,-28-h,r,-28+h,h,-28+r,-h,-28+r,-r,-28+h);
      }
      box(white,-1,-29,2,2);
      box(rim,-10,-28,5,1);box(rim,6,-28,5,1);
    });
  }

  function hound(a,t) {
    const bite = pulse(a.attack), crouch=a.windup, run=a.moving||a.dash;
    const f=14*t, y=-17+5*crouch - bite*6+(run?2*cos(f*2):sin(4*t));
    for(const near of [false,true]) {
      if(near) {
        at(-14,y,0,()=>{
          // Flexible segmented dorsal cable.
          for(let i=1;i<8;i++) {
            const h=round(-1.65*i+sin(t*8-i*.45)*i*.55);
            box(edge,-i*3-2,h-2,6,4);
            box(i===7?pink:m,-i*3-2,h-2,4,2);
          }
          p(k,-9,1,-6,-5,4,-6,15,-4,24,-9,32,-5,29,6,15,5,5,2,0,6);
          line(l,-5,-5,3,-6,13,-4,20,-7);
          line(ruby,-1,2,8,0,19,3);
          for(let i=0;i<4;i++) {
            p(s,4+i*3,-4,7+i*3,-4,10+i*3,2,7+i*3,1);
            line(m,5+i*3,-3,7+i*3,0);
          }
          p(red,13,-6,21,-10,26,-9,30,-5,27,1,20,2);
          p(rose,14,-6,21,-10,26,-9,24,-7,18,-5);
        });
        at(17+bite*4-crouch*4,y-3,.08+crouch*.22-bite*.16,()=>{
          p(k,-7,-3,-10,-13,0,-7,5,-6,8,-2,17,0,14,6,4,5,-6,1);
          p(m,-6,-4,-9,-12,-3,-7,3,-5,7,-1,1,-1);
          p(rose,-7,-8,-3,-6,-5,-5); line(l,-7,-10,-1,-6,4,-5);
          p(s,5,0,13,0,16,2,13,4,5,3); box(ruby,14,1,3,2);
          p(rose,-2,-2,7,0,2,2,-1,1); line(hot,2,0,5,0);
          p(white,8,4,11,4,10,7); p(l,12,4,14,4,13,6);
          at(2,5,.1+bite*.45+crouch*.25,()=>{
            p(k,-4,-2,12,1,10,4,4,4,0,3); line(m,0,2,5,3,10,2);
            p(hi,5,0,6,-2,8,1);
          });
        });
      }
      for(const fore of [false,true]) {
        const x=fore?10:-14;
        const st=f+((near===fore)?PI:0);
        const step=run?8*sin(st):0;
        const lift=(run?max(0,cos(st))*7:0)+bite*4;
        const paw=x+(near?0:7)+(fore?0:-4)+step+bite*(fore?10:-8);
        const knee=x+(fore?-4:6)+step*.6;
        const ky=(y+2-lift)*.5;
        const color=near?m:s;
        joint(knee,ky,paw,-2-lift,8,()=>{
          box(k,-2,-1,5,10); box(color,-1,0,2,8);
          box(near?pink:red,-2,5,5,2); box(l,1,1,1,3);
        });
        at(paw,-lift,0,()=>{
          p(k,-3,0,-2,-4,1,-4,6,-2,6,0);
          box(color,0,-3,4,2);box(near?hi:m,3,-1,3);
        });
        joint(x,y,knee,ky,9,()=>{
          p(k,-5,-1,-2,-4,4,-4,6,2,3,10,-2,10);
          p(color,-4,0,-1,-3,4,-3,4,1,1,7,-1,7);
          box(red,-2,1,5,2); box(color,-2,8,4,2);
        });
        if(near) at(x,y,0,()=>{
          p(edge,-8,-4,-2,-8,5,-7,8,-2,4,4,-4,5);
          p(ruby,-7,-4,-2,-7,4,-6,6,-2,1,3,-4,3);
          p(rose,-7,-4,-2,-7,4,-6,-1,-4,-4,2);
          line(pink,-6,-4,-2,-6,2,-6);
          box(k,-3,-3,6,6); box(m,-2,-2,4,4); box(hot,-1,-1,2,2);
          if(fore) {
            p(k,-9,-7,-1,-9,5,-7,-6,-4);
            line(rose,-8,-7,-2,-8,3,-7);
          }
        });
      }
    }
  }

  function drone(a,t) {
    const shock=pulse(a.attack), aim=a.windup, sweep = a.moving?.16:0;
    at(-5*shock,-39+3*sin(t*4),sweep-.19*shock,()=>{
      for (const side of [1,-1]) {
        at(side*14,-2,-side*(.25+sin(t*5)*.06+aim*.2),()=>{
          const flame=round(4+sin(t*42)*1.5+shock*5);
          p(ruby,-4,8,4,8,0,13+flame);
          p(hot,-3,8,3,8,0,8+flame);
          p(edge,-6,1,-4,-7,3,-7,6,1,4,9,-5,9);
          box(m,-4,1,8,5);box(k,-4,3,8,2);box(rose,-4,7,8,2);
          box(hot,-3,7,6);
          at(0,0,0,()=>{
            p(k,-5,-4,2,-10,12,-13,9,-5,4,3,-6,4);
            p(ruby,-4,-3,2,-9,11,-12,7,-4,1,1,-4,2);
            p(rose,-3,-4,2,-9,11,-12,6,-8);
            line(pink,2,-9,10,-12);
            line(s,-1,0,6,-6); line(k,1,0,7,-5);
            box(hot,3,-7,2,1);
          },side);
        });
      }
      p(k,-13,-3,-8,-9,0,-12,9,-9,13,-2,11,6,5,11,-5,11,-13,5);
      p(m,-12,-4,-7,-8,0,-11,8,-8,11,-5,4,-7,-5,-4,-8,3,-11,3);
      p(l,-7,-8,0,-11,8,-8,2,-9,-3,-7);
      p(ruby,-9,-2,-4,-6,3,-8,10,-5,12,0,10,6,4,9,-4,6);
      p(edge,-7,-1,-3,-5,4,-6,10,-3,10,3,5,7,-3,5);
      p(rose,-4,-2,0,-4,6,-4,9,-1,8,3,4,5,0,4,-4,1);
      box(aim>.5 ? white:hot,0,-2,6,5); box(white,3,-2,3,2);
      box(k,-5,8,14,5);box(m,-4,9,12,2);box(pink,5,11,4,2);
      for(let i=0;i<3;i++)box(l,-12+2*i,4+i,1,2);
    });
  }

  function mechLeg(near,hy,motion,step,low,lit) {
    const side=near?-1:1, f=step+(near?0:PI), lift=motion?9*max(0,cos(f)):0;
    const foot=motion?side*8+13*sin(f):side*(19+7*low);
    const knee=side*13+7+(motion?9*sin(f):5*low), ky=-20-lift*.65+3*low;
    const shade=near?m:s, metal=near?l:m;
    joint(side*9,hy,knee,ky,18,()=>{
      p(edge,-10,-1,-6,-6,8,-6,10,2,7,18,-6,19,-10,10);
      p(shade,-9,0,7,-5,8,5,4,15,-5,16,-8,8);
      p(k,-7,3,2,-2,5,6,1,16,-6,14);
      line(metal,-7,2,-5,12,-2,14);
      box(near?ruby:red,3,0,4,12);
      box(lit,5,4,2,6); box(edge,-7,12,11,2);
    });
    joint(knee,ky,foot,-5-lift,16,()=>{
      p(k,-10,-2,-6,-8,7,-8,10,0,7,15,-9,18);
      p(shade,-9,2,-4,-2,4,0,6,12,-1,15,-8,12);
      p(metal,-8,3,-5,1,-4,12,-8,11);
      box(k,-4,6,6,7); box(lit,0,6,1,7);
      p(red,-4,-5,-1,-8,7,-6,9,0,5,6,0,6);
      p(near?rose:ruby,-4,-5,-1,-8,7,-6,5,1,1,4);
      line(pink,-2,-6,0,-7,5,-6);box(k,0,-4,6,2);
    });
    at(foot,-lift,0,()=>{
      p(edge,-12,-1,-11,-8,-5,-12,5,-11,11,-6,15,-5,15,0,-10,0);
      p(shade,-10,-3,-9,-8,-5,-10,5,-9,8,-5);
      p(metal,4,-4,10,-6,14,-4,14,-2,5,-2);
      box(k,-8,-8,9,4); box(lit,-7,-7,5,2);
      box(m,-9,-2,12,1);
      for(let x=-6;x<11;x+=5) box(edge,x,-2,2,2);
    });
  }

  function mechArm(near,lit,fire,pose) {
    const {sx,sy,ex,ey,hx,hy,angle}=pose;
    joint(sx,sy,ex,ey,21,()=>{
      box(k,-9,-3,18,24); box(m,-6,-3,11,22);
      box(l,-4,-3,2,21); box(s,0,-3,5,23);box(ruby,1,9,3,8);
      box(edge,-8,14,16,3);
    });
    joint(ex,ey,hx,hy,20,()=>{
      p(edge,-13,2,-8,-6,7,-6,13,1,11,21,-10,21);
      p(s,-11,2,-6,-5,5,-5,11,2,8,19,-9,18);
      p(near?m:s,0,-2,6,-4,11,2,8,18,1,18);
      box(k,-8,0,7,16); box(lit,-7,2,3,11);
      box(m,-5,2,2,11); box(l,8,3,1,6);
      p(near?ruby:red,-1,1,6,-1,7,9,3,14,0,11);
      line(near?pink:rose,0,2,5,0,6,5);
      box(k,-9,13,17,4);
      for(let i=0;i<4;i++) line(near?hot:m,-8+i*4,16,-6+i*4,14);
    });
    at(hx,hy,angle,()=>{
      p(edge,-12,-7,-6,-12,6,-12,12,-6,12,7,8,11,-8,11,-12,6);
      p(near?ruby:red,-11,-6,-5,-10,5,-10,9,-7,8,1,-3,5,-10,3);
      p(near?rose:ruby,-10,-6,-5,-10,6,-10,4,-6,-6,-2);
      line(near?pink:rose,-8,-7,-4,-10,4,-10);
      box(k,-6,-4,8,6); box(lit,-4,-3,5,3);
      for(let i=0;i<3;i++) {
        box(near?m:s,5,i*5-6,6,4);box(near?hi:l,9,i*5-5,2,2);
        box(m,i*4-8,5,3,4);
      }
      if(fire) {
        box(k,5,-5,7,11);box(rose,7,-4,6,9);box(hot,10,-3,4,7);
      }
    });
    at(sx,sy,0,()=>{
      p(edge,-18,-4,-10,-15,7,-15,15,-8,14,7,6,13,-14,10,-18,5);
      p(red,-16,-4,-9,-13,6,-13,13,-7,12,6,5,11,-14,7);
      p(near?ruby:red,-16,-4,-9,-13,6,-13,11,-8,8,4,-7,7,-15,3);
      p(near?rose:ruby,-16,-4,-9,-13,6,-13,10,-9,-6,-8,-11,0,-15,2);
      line(near?pink:rose,-15,-5,-9,-12,5,-12);
      p(k,-9,-3,-6,-7,6,-7,9,-4,7,3,1,7,-9,3);
      p(m,-7,-2,-4,-5,5,-5,6,-3,4,2,0,5,-7,2);
      p(edge,-6,0,-3,-4,5,-4,3,1,0,3);
      box(lit,-4,-2,7,2);box(lit,-2,0,3,1);
      box(k,-16,4,6,2);box(m,-13,7,6,1);box(l,9,5,2,2);
    });
  }
  function boss(a,t) {
    const type=a.action?.type||'rush', rage=a.phase===2, wind=a.windup;
    const hit=pulse(a.attack), force=wind+(a.attack?1-a.attack**2:0);
    const slam=type==='slam'||type==='quake', rush=type==='rush', fan=type==='fan';
    const low=rush?.66*force:slam?hit:0;
    const f=t*10, stride=a.moving||a.dash;
    const hy=-37+low*8+(stride?3*abs(sin(f)):0);
    const cx=3+(stride?3:0)+(rush?11:6)*low-a.hurt*2;
    const cy=hy-24+4*low+(stride?0:sin(t*4));
    const lit=rage?hot:rose, core=wind>.68?white:rage?y3:hot;
    mechLeg(false,hy,stride,f,low,lit);
    mechLeg(true,hy,stride,f,low,lit);
    const stretch = fan?force:rush?hit:0;
    mechArm(false,lit,fan&&force>.3,{
      sx:cx+17,sy:cy-5,ex:cx+26+15*stretch,ey:cy+13-15*stretch,
      hx:cx+36+23*stretch,hy:cy+22-24*stretch,angle:0
    });
    at(cx,cy,0,()=>{
      // Folding vent stacks open and flare when the reactor overloads.
      for(const side of [-1,1]) {
        at(side*14,-8,side*(.34+(rage?.28:0)),()=>{
          const deploy=type==='mines'?wind*9:0;
          box(k,-7,-23-deploy,14,31+deploy);
          box(m,-5,-22-deploy,10,24+deploy);
          box(l,-4,-21-deploy,4,2);
          for(let i=0;i<4;i++) box(rage||deploy?lit:k,-4,-18-deploy+i*4,8,2);
          if (rage||deploy) {
            const spark=sin(t*33+side)*3;
            p(rose,-5,-23-deploy,-7,-34-deploy+spark,-3,-30-deploy,0,-39-deploy-spark,4,-23-deploy);
            p(hot,-3,-24-deploy,-2,-32-deploy-spark,2,-24-deploy);
          }
        });
      }
      p(edge,-23,-13,-8,-22,10,-22,24,-10,20,10,14,26,0,32,-19,26,-18,9);
      p(s,-18,-9,16,-9,19,7,10,22,-12,25);
      for(let i=0;i<3;i++) {
        p(k,-12,7+i*4,14,7+i*4,11,12+i*4,-9,12+i*4);
        line(m,-8,9+i*4,1,11+i*4,11,9+i*4);
        box(rage?lit:l,3,10+i*4,4);
      }
      p(ruby,-17,-14,-8,-17,14,-17,23,-10,18,2,4,9,-15,4);
      p(rose,-18,-14,-8,-17,13,-17,21,-12,4,-8);
      p(m,-14,-9,3,-6,21,-10,19,0,5,10,-12,3);
      p(k,-12,-7,4,-4,21,-9,18,0,5,8,-10,1);
      p(lit,-6,-3,6,0,17,-5,12,1,5,5);
      p(core,1,0,6,1,12,-1,6,3);
      p(k,-10,-28,-6,-34,8,-34,14,-29,13,-19,10,-13,-6,-13,-10,-17);
      p(m,-9,-27,-5,-33,8,-33,12,-28,2,-27,-4,-23,-8,-21);
      p(l,-6,-31,-4,-33,7,-33,9,-31,-2,-31,-8,-26);
      p(s,-4,-23,11,-23,12,-17,9,-13,0,-13);
      p(edge,-5,-25,14,-28,14,-22,7,-20,-2,-21);
      line(lit,-3,-23,13,-25);line(core,5,-23,12,-24);
      box(rose,-9,-25,5,6);box(k,-8,-24,3,4);
      for(let i=0;i<3;i++) box(k,2+3*i,-18,2,4);
      box(edge,-13,21,24,6);box(m,-12,22,21,4);box(k,1,22,8,4);box(lit,3,23,5,2);
    });
    const raise=slam?wind:0;
    const punch=rush?hit:0;
    mechArm(true,lit,false,{
      sx:cx-18+14*punch+10*(slam?hit:0),sy:cy-4-10*raise,
      ex:cx-31+48*punch-11*wind+27*(slam?hit:0),ey:cy+13-20*punch-28*raise,
      hx:cx-19+65*punch-15*wind+38*(slam?hit:0),hy:cy+30-33*punch-65*raise+4*(slam?hit:0),angle:.2-.8*raise
    });
  }

  window.drawActor = function(ctx,a,time=0) {
    if (a.attack == null || a.hurt == null || a.windup == null) {
      a = {...a, attack:a.attack||0, hurt:a.hurt||0, windup:a.windup||0};
    }
    left=W; top=H; right=bottom=0;
    ink.fill(0);
    const t=time;
    // Map new roguelite enemy kinds to distinct silhouettes/loadouts
    const kindMap = {
      punk:       {kind:'guard', role:'gunner', weapon:'pistol'},
      berserker:  {kind:'guard', role:'ninja',  weapon:'katana'},
      shielder:   {kind:'guard', role:'tank',   weapon:'hammer'},
      sniper:     {kind:'guard', role:'hacker', weapon:'rifle'},
      eliteguard: {kind:'guard', role:'ronin',  weapon:'spear'}
    };
    const drawA = kindMap[a.kind] ? {...a, ...kindMap[a.kind]} : a;
    if(a.dummy && a.dummy!=='parry')practiceTarget(a,t);
    else switch(a.kind) {
      case 'hound': hound(a,t); break;
      case 'drone':
      case 'bomber': drone(a,t); break;
      case 'boss': boss(a,t); break;
      default: runner(drawA,t);
    }
    // One-pixel keyline around the silhouette. Use a private sentinel so it
    // never spreads from an outline into a second outline.
    left=max(0,round(left)-1); top=max(0,round(top)-1);
    right=min(W,round(right)+2); bottom=min(H,round(bottom)+2);
    const width=right-left, height=bottom-top;
    if (!(width>0 && height>0)) return;
    const hitFlash = a.hurt>.62;
    const hyperRim = a.hyper>0 || a.kind==='bomber';
    const brokenPulse = a.broken>0 && sin(t*22)>0;
    const guardRim = a.guarding && a.parryWindow>0;
    const frozenRim = a.freezeT>0;
    const fireRim = a.statuses?.fire>0;
    const toxicRim = a.statuses?.toxic>0;
    const outlineCol = frozenRim ? cyan : guardRim ? y3 : hyperRim ? flame : fireRim ? flame : toxicRim ? hi : brokenPulse ? rose : a.kind==='shielder' ? blue : a.kind==='sniper' ? hi : edge;
    for(let row=top; row<bottom; row++) {
      for(let i=row*W+left; i<row*W+right; i++) {
        if (ink[i]===0 || ink[i]===1) continue;
        if (!ink[i-1]) ink[i-1]=1;
        if (!ink[i+1]) ink[i+1]=1;
        if (!ink[i-W]) ink[i-W]=1;
        if (!ink[i+W]) ink[i+W]=1;
        if (hitFlash) ink[i]=white;
      }
    }
    for(let row=top; row<bottom; row++) {
      for(let i=row*W+left; i<row*W+right; i++) if(ink[i]===1) ink[i]=outlineCol;
    }
    const slot=nextSheet();
    if (slot.dirty) slot.pen.clearRect(...slot.dirty);
    slot.pen.putImageData(pixels,0,0,left,top,width,height);
    slot.dirty=[left,top,width,height];
    ctx.save(); ctx.imageSmoothingEnabled=false;
    if (a.stealth>0) ctx.globalAlpha = .38;
    if (a.broken>0) ctx.translate(0, 7);
    else if (a.react==='heavy' && a.hurt>.25) ctx.rotate(-a.dir*.12*a.hurt);
    ctx.scale(a.dir===-1?-2:2,2);
    ctx.drawImage(slot.canvas,left,top,width,height,left-X,top-Y,width,height);
    ctx.restore();
  };
})();

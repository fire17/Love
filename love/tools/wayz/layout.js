
// Share wrapping and widths between the Love collision solver and the final
// glyph pass. Never cache glyph pixels or suppress a Canvas draw command.
const wayzLayout = (() => {
  const byFont = new Map();
  let count = 0;
  function reset(){ byFont.clear(); count = 0; }
  for (const event of ['loading','loadingdone','loadingerror']) document.fonts?.addEventListener(event,reset);
  return function layout(c,text,width,most,alwaysWrap=false) {
    const ready = document.fonts?.status === 'loaded';
    let bucket;
    if (ready) {
      const key=c.font+'|'+c.direction+'|'+c.fontKerning+'|'+c.fontStretch+'|'+c.fontVariantCaps+'|'+c.letterSpacing+'|'+c.wordSpacing+'|'+c.textRendering+'|'+width+'|'+most+'|'+alwaysWrap;
      bucket=byFont.get(key);
      if (bucket) {
        const old=bucket.get(text);
        if (old) return old;
      } else {
        if (count >= 1024) reset();
        byFont.set(key,bucket=new Map());
      }
    }
    const rows=width || alwaysWrap ? lines(c,text,width,most) : [String(text)];
    let w=-Infinity;
    for(const t of rows) w=Math.max(w,c.measureText(t).width);
    const result={rows,width:w};
    if (bucket) {
      if (count >= 1024) reset();
      else {bucket.set(text,result);count++;}
    }
    return result;
  };
})();

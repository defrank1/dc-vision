// The catalog contains only explicit observations. Missing fields inherit the procedural model.
(() => {
  const key='rezone-dc.facades.v1', norm=a=>String(a||'').toUpperCase().replace(/[.,]/g,'').trim().replace(/\s+/g,' ');
  const colors=['wall','trim','sash','door'], parse=data=>{
    if(!Array.isArray(data))throw Error('Expected an array of facade observations.');
    const byAddress=new Map();
    for(const item of data){
      const address=norm(item?.address);
      if(!address || address.length>150 || !item.source?.trim())throw Error('Include the address and source for every entry.');
      const row={address,source:item.source.trim().slice(0,300)};
      for(const k of colors)if(item[k]){
        if(!/^#[0-9a-f]{6}$/i.test(item[k]))throw Error('Use a six-digit hex color for '+k);
        row[k]=item[k];
      }
      for(const [k,allowed] of Object.entries({material:['brick','paint','siding'],entrance:['left','right'],lintel:['flat','arch','jack']})){
        if(!item[k])continue;
        if(!allowed.includes(item[k]))throw Error('Invalid '+k);
        row[k]=item[k];
      }
      if(item.porch){
        if(!['inside','outside','none'].includes(item.porch))throw Error('Invalid porch');
        row.porch=item.porch;
      }
      for(const [k,max] of [['floors',4],['bays',5]]){
        if(item[k]==null||item[k]==='')continue;
        if(!['string','number'].includes(typeof item[k])||!/^\d$/.test(String(item[k]))||+item[k]<1||+item[k]>max)throw Error('Invalid '+k);
        row[k]=+item[k];
      }
      if(Object.keys(row).length===2)throw Error('Choose at least one feature for '+address);
      if(byAddress.has(address))throw Error('Duplicate address '+address);
      byAddress.set(address,row);
    }
    return byAddress;
  };
  function local(){
    try{return parse(JSON.parse(localStorage.getItem(key)||'[]'))}catch{return new Map()}
  }
  const save=records=>localStorage.setItem(key,JSON.stringify([...parse(records).values()]));
  const catalog=new Map();
  async function load(){
    const response=await fetch('facades.json',{cache:'no-cache'});
    if(response.ok)for(const [a,b] of parse(await response.json()))catalog.set(a,b);
    for(const [a,b] of local())catalog.set(a,b);
  }
  // In a shared claude.ai page files are saved through the page's own save prompt; opened locally, as a normal download.
  const saver=window.claude&&claude.use?claude.use('downloads').catch(()=>null):null;
  async function download(blob,name){
    const d=saver&&await saver;
    if(d){try{await d.save({filename:name,data:blob})}catch(e){}return}
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  const frame=(canvas,name)=>canvas.toBlob(blob=>{if(blob)download(blob,name.replace(/[^a-zA-Z0-9.-]+/g,'-')+'.png')},'image/png');
  window.Facades={norm,colors,parse,save,local,download,frame,catalog,
    ready:load().catch(e=>{console.warn('Catalog unavailable',e);for(const [a,b] of local())catalog.set(a,b)}),
    read:a=>catalog.get(norm(a))||{}};
})();

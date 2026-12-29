(async()=>{
  const $=id=>document.getElementById(id), F=Facades, status=s=>$('msg').textContent=s;
  await F.ready;
  const entries=F.local(), fields=['source','entrance','lintel','material','floors','bays','porch'];
  const swatches=['#955c48','#ded9ca','#313838','#234438'];
  F.colors.forEach((k,i)=>{
    const row=document.createElement('label');
    row.innerHTML='<input type="checkbox" id="check-'+k+'"><input type="color" id="'+k+'" value="'+swatches[i]+'" aria-label="'+k+' color">'+k[0].toUpperCase()+k.slice(1);
    $('swatches').append(row);
    $(k).oninput=()=>{$('check-'+k).checked=true};
  });
  let previous="";
  function show(a){
    previous=F.norm(a);
    const row=F.read(a);
    $('address').value=a;
    for(const k of fields)$(k).value=row[k]||'';
    F.colors.forEach((k,i)=>{$(k).value=row[k]||swatches[i];$('check-'+k).checked=!!row[k]});
    $('restore').disabled=!entries.has(F.norm(a));
    status('');
  }
  function list(){
    $('count').textContent=F.catalog.size+' saved addresses';
    $('records').replaceChildren();
    for(const key of [...F.catalog.keys()].sort().slice(0,75)){
      const button=document.createElement('button');button.type='button';
      button.textContent=key; button.onclick=()=>show(key); $('records').append(button);
    }
    if(F.catalog.size>75)$('count').textContent+=' · First 75 shown';
  }
  $('address').onchange=()=>{
    const value=$('address').value.trim();
    if(previous!==F.norm(value) && (previous||F.catalog.has(F.norm(value))))show(value);
    else previous=F.norm(value);
  };
  $('clear').onclick=()=>{show('');$('address').focus()};
  $('photo').onchange=async e=>{
    const file=e.target.files[0]; if(!file)return;
    try{
      const image=await createImageBitmap(file),cv=$('ref'),s=Math.min(1,3200/Math.max(image.width,image.height));
      cv.width=Math.round(image.width*s);cv.height=Math.round(image.height*s);
      cv.getContext('2d',{willReadFrequently:true}).drawImage(image,0,0,cv.width,cv.height);
      image.close(); $('blank').hidden=true;cv.hidden=false;
    }catch{status('Use a PNG, JPEG or WebP photograph.')}
  };
  $('ref').onclick=e=>{
    const cv=e.currentTarget,r=cv.getBoundingClientRect(),width=Math.min(13,cv.width,cv.height);
    const locate=(n,sz)=>Math.min(sz-width,Math.max(0,Math.round(n*sz-width/2)));
    const data=cv.getContext('2d').getImageData(locate((e.clientX-r.left)/r.width,cv.width),locate((e.clientY-r.top)/r.height,cv.height),width,width).data;
    const value='#'+[0,1,2].map(i=>data.filter((v,j)=>j%4===i).sort()[Math.floor(width*width/2)].toString(16).padStart(2,'0')).join('');
    const k=$('field').value.toLowerCase();$(k).value=value;$('check-'+k).checked=true;
    status('Sampled '+k+' '+value+'. Save to keep this change.');
  };
  function merge(rows){
    const fresh=new Map(entries);
    for(const [key,r] of F.parse(rows))fresh.set(key,r);
    F.save([...fresh.values()]);
    for(const [key,r] of fresh){entries.set(key,r);F.catalog.set(key,r)}
    list();
  }
  $('editor').onsubmit=e=>{
    e.preventDefault();
    const row={address:$('address').value};
    for(const k of fields)row[k]=$(k).value;
    for(const k of F.colors)if($('check-'+k).checked)row[k]=$(k).value;
    try{merge([row]);$('restore').disabled=false;status('Saved. Reload either view to apply.')}catch(e){status(e.message)}
  };
  $('restore').onclick=()=>{
    const a=F.norm($('address').value);
    if(!entries.has(a)||!confirm('Remove the local override for '+a+'?'))return;
    try{F.save([...entries.values()].filter(r=>r.address!==a));location.reload()}catch(e){status(e.message)}
  };
  $('importer').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      const rows=JSON.parse(await f.text()), checked=F.parse(rows);
      const duplicates=[...checked.keys()].filter(a=>F.catalog.has(a)).length;
      if(duplicates&&!confirm('Replace '+duplicates+' matching records?'))return;
      merge(rows);show($('address').value);status('Imported '+rows.length+' records.');
    }catch(e){status(e.message)}finally{e.target.value=''}
  };
  $('exporter').onclick=()=>F.download(new Blob([JSON.stringify([...F.catalog.values()],null,2)],{type:'application/json'}),'facades.json');
  show(new URLSearchParams(location.search).get('address')||'');list();
})();

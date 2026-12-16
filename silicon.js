(() => {
  const panel = document.querySelector('#morph-lab .ml-grid > div:last-child');
  if (!panel) return;

  // Register-level behavior in rtl/morph_top.v after completed SPI writes.
  // Same column order as the Icarus trace in the replay.
  function advance([a,w,b,v,sum,acc,state,done], command) {
    if (state === 1) return [a,w,b,v,a*w+b*v,acc,2,0];
    if (state === 2) return [a,w,b,v,sum,(acc+sum)|0,0,1];
    if (command === 'clear') return [a,w,b,v,sum,0,0,0];
    return [a,w,b,v,sum,acc,1,0];
  }

  const calculator = document.createElement('details');
  calculator.innerHTML = `<summary>Try your own inputs · behavioral model</summary>
    <p>Enter two signed samples (−128 to 127) and weights (−8 to 7). START loads the operands and issues the command. Step twice to add the result. This models completed register writes and MAC clocks, without SPI timing or physical delays.</p>
    <form>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px"></div>
      <button>START</button> <button type="button">Clear ACC</button>
      <output aria-live="polite"></output>
    </form>`;
  panel.insertBefore(calculator,panel.querySelector('details'));
  const form = calculator.querySelector('form');
  const fields = ['A0','W0','A1','W1'].map((label,i) => {
    const wrap = document.createElement('label');
    const limit = i%2 ? 8 : 128;
    const input = document.createElement('input');
    Object.assign(input,{type:'number',min:-limit,max:limit-1,required:true,value:[3,4,5,2][i]});
    input.style.cssText='display:block;width:100%;box-sizing:border-box;background:#fff5db;color:#062c31;font:inherit;padding:8px;min-height:44px';
    wrap.append(label,input);
    form.querySelector('div').append(wrap);
    return input;
  });
  const [step,clear] = form.querySelectorAll('button');
  let registers = [3,4,5,2,0,0,0,0];
  function show() {
    const [a,w,b,v,sum,acc,state,done] = registers;
    fields.forEach(el=>el.disabled=!!state);
    clear.disabled=!!state;
    step.textContent = ['START','Clock edge 1','Clock edge 2'][state];
    const bytes = (acc>>>0).toString(16).padStart(8,'0').match(/../g).join(' ').toUpperCase();
    form.querySelector('output').textContent = [
      'Latched: '+a+' × '+w+' + '+b+' × '+v,
      'Sum '+sum+'   ACC '+acc,
      'Busy '+Number(!!state)+'   Done '+done,
      '20–23 hex: '+bytes
    ].join('\n');
  }
  form.onsubmit = e => {
    e.preventDefault();
    if (!registers[6]) registers.splice(0,4,...fields.map(f=>f.valueAsNumber));
    registers = advance(registers,'start');
    show();
  };
  clear.onclick = () => { registers=advance(registers,'clear'); show(); };
  show();

  if (!window.DecompressionStream) return;
  const routes = document.createElement('details');
  routes.innerHTML = `<summary>Inspect routes in the V0 GDS</summary>
    <p>These are PATH records from morph_top, grouped by their GDS labels. Cell interiors, vias and pad geometry are omitted. A label highlights static geometry only. It does not establish connectivity or switching.</p>
    <p role="status">Loading route geometry…</p>`;
  panel.previousElementSibling.append(routes);
  const status = routes.querySelector('[role=status]');
  routes.addEventListener('toggle',async () => {
    if (!routes.open || routes.dataset.loaded) return;
    routes.dataset.loaded='yes';
    const script=document.createElement('script');
    try {
      await new Promise((resolve,reject)=>{
        script.onload=resolve;
        script.onerror=reject;
        script.src='assets/silicon-paths.js';
        document.head.append(script);
      });
      const bytes=Uint8Array.from(atob(script.dataset.paths),c=>c.charCodeAt(0));
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const nets=await new Response(stream).json();
      const ui=document.createElement('div');
      ui.innerHTML=`<label>GDS label <select></select></label>
        <label>Layer <select><option value="0">Both</option><option>8</option><option>10</option></select></label>
        <div tabindex="0" role="region" aria-label="Scrollable routing view" class="ml-view"><canvas width="2048" height="2048" style="display:block;width:100%"></canvas></div>
        <label>Route zoom <select><option>1×</option><option>2×</option><option>4×</option><option>8×</option></select></label>`;
      routes.insertBefore(ui,status);
      const [net,layer,zoom]=ui.querySelectorAll('select');
      for(const name of Object.keys(nets)) net.add(new Option(name,name));
      net.value='SCLK';
      const canvas=ui.querySelector('canvas'), ctx=canvas.getContext('2d');
      const paths=Object.values(nets).flat();
      function draw(){
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,2048,2048);
        const scale=2048/2400000;
        ctx.setTransform(scale,0,0,-scale,-300000*scale,2700000*scale);
        const visible=([id])=>!+layer.value || id===+layer.value;
        const selected=nets[net.value].filter(visible);
        for(const [id,x,y,w,h] of paths.filter(visible)){
          ctx.fillStyle=id===8?'#306363':'#48647c';
          ctx.fillRect(x,y,w,h);
        }
        ctx.fillStyle=ctx.strokeStyle='#ffca76';
        ctx.lineWidth=2200;
        for(const [,x,y,w,h] of selected){
          ctx.fillRect(x,y,w,h);
          ctx.strokeRect(x,y,w,h);
        }
        status.textContent=net.value+' · '+selected.length+' of '+nets[net.value].length+' segments highlighted in amber. Layer 8 is teal and layer 10 is blue.';
        canvas.setAttribute('aria-label',status.textContent);
      }
      net.onchange=layer.onchange=draw;
      zoom.onchange=()=>{
        const box=canvas.parentElement;
        const x=(box.scrollLeft+box.clientWidth/2)/box.scrollWidth;
        const y=(box.scrollTop+box.clientHeight/2)/box.scrollHeight;
        canvas.style.width=parseInt(zoom.value,10)*100+'%';
        box.scrollLeft=x*box.scrollWidth-box.clientWidth/2;
        box.scrollTop=y*box.scrollHeight-box.clientHeight/2;
      };
      draw();
    } catch {
      status.textContent='Route data unavailable. The annotated layout and V0 GDS link remain above.';
      delete routes.dataset.loaded;
    } finally { script.remove(); }
  });
})();

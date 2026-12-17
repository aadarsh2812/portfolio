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
  routes.innerHTML = `<summary>Inspect routes in the V0 GDS · 2D / 3D</summary>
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
        <label><input type="checkbox"> Isolate selected label</label>
        <label>View <select><option>2D plan</option><option>3D layers</option></select></label>
        <div hidden>
          <p>Layer spacing is illustrative. Each plane shows GDS path footprints without material thickness. Drag or use arrow keys to rotate. Choose Pan or hold Shift to move.</p>
          <label>Drag / arrows <select><option>Rotate</option><option>Pan</option></select></label>
          <label>Layer separation <input type="range" min="0" max="100" value="70" style="max-width:100%;vertical-align:middle"></label>
        </div>
        <div tabindex="0" role="region" aria-label="Scrollable routing view" class="ml-view"><canvas width="2048" height="2048" style="display:block;width:100%"></canvas></div>
        <label>Route zoom <select><option>1×</option><option>2×</option><option>4×</option><option>8×</option></select></label>
        <button type="button">Reset view</button>`;
      routes.insertBefore(ui,status);
      const [net,layer,mode,action,zoom]=ui.querySelectorAll('select');
      const [isolate,gap]=ui.querySelectorAll('input');
      const controls=gap.closest('div');
      for(const name of Object.keys(nets)) net.add(new Option(name,name));
      net.value='SCLK';
      const canvas=ui.querySelector('canvas'), ctx=canvas.getContext('2d');
      const box=canvas.parentElement;
      const layers=[8,10];
      const paths=Object.values(nets).flat();
      const planes=layers.map(id=>paths.filter(p=>p[0]===id));
      const spatial=()=>mode.selectedIndex===1;
      let yaw,tilt,panX,panY,drag,frame;
      // Orthographic projection of parallel GDS planes. Rotate about Z,
      // then tilt about screen X. Z is a display coordinate only.
      function draw(){
        frame=0;
        ctx.resetTransform();
        ctx.clearRect(0,0,2048,2048);
        const orbit=spatial();
        const scale=2048/2400000*(orbit ? .67*parseInt(zoom.value,10) : 1);
        const c=Math.cos(orbit ? yaw : 0), s=Math.sin(orbit ? yaw : 0);
        const t=orbit ? tilt : 0;
        const vertical=scale*Math.cos(t);
        const selected=nets[net.value];
        let count=0;
        function project(i){
          const z=orbit ? (i-.5)*gap.value*12000 : 0;
          ctx.setTransform(scale*c,-vertical*s,-scale*s,-vertical*c,
            1024+panX,1024+panY-scale*z*Math.sin(t));
          ctx.translate(-1500000,-1500000);
        }
        const visible=i=>!+layer.value || +layer.value===layers[i];
        if(!isolate.checked) planes.forEach((plane,i)=>{
          if(!visible(i)) return;
          project(i);
          ctx.fillStyle=i ? '#568bc0' : '#369a90';
          for(const [,x,y,w,h] of plane) ctx.fillRect(x,y,w,h);
        });
        // Highlight above both planes so overlying wires cannot hide the label.
        ctx.fillStyle=ctx.strokeStyle='#ffca76';
        ctx.lineWidth=2200;
        layers.forEach((id,i)=>{
          if(!visible(i)) return;
          project(i);
          for(const [layerId,x,y,w,h] of selected){
            if(layerId!==id) continue;
            count++;
            ctx.fillRect(x,y,w,h);
            ctx.strokeRect(x,y,w,h);
          }
        });
        const message=net.value+' · '+count+' of '+selected.length+' segments highlighted in amber. Layer 8 is teal and layer 10 is blue.';
        if(status.textContent!==message){
          status.textContent=message;
          canvas.setAttribute('aria-label',message);
        }
      }
      function redraw(){
        if(!frame) frame=requestAnimationFrame(draw);
      }
      function reset(){
        yaw=-.55;
        tilt=.98;
        panX=panY=0;
        drag=null;
        gap.value=70;
        action.selectedIndex=zoom.selectedIndex=0;
        controls.hidden=!spatial();
        canvas.style.width='100%';
        canvas.style.touchAction=spatial()?'none':'auto';
        canvas.style.cursor=spatial()?'grab':'auto';
        box.scrollTop=box.scrollLeft=0;
        box.setAttribute('aria-label',spatial()?'3D routing view. Arrow keys rotate or pan.':'Scrollable routing view');
        redraw();
      }
      mode.onchange=ui.querySelector('button').onclick=reset;
      net.onchange=layer.onchange=isolate.onchange=gap.oninput=redraw;
      function move(dx,dy,shift){
        if(shift || action.selectedIndex){
          panX+=2048*dx;
          panY+=2048*dy;
        } else {
          yaw+=dx*Math.PI;
          tilt=Math.max(0,Math.min(1.51,tilt+dy*Math.PI));
        }
        redraw();
      }
      canvas.onpointerdown=e=>{
        if(!spatial() || !e.isPrimary || e.button!==0) return;
        canvas.setPointerCapture(e.pointerId);
        drag=e;
      };
      canvas.onpointermove=e=>{
        if(drag?.pointerId!==e.pointerId) return;
        move((e.clientX-drag.clientX)/canvas.clientWidth,(e.clientY-drag.clientY)/canvas.clientHeight,e.shiftKey);
        drag=e;
      };
      canvas.onlostpointercapture=()=>{drag=null;};
      box.onkeydown=e=>{
        if(!spatial() || !e.key.startsWith('Arrow')) return;
        e.preventDefault();
        e.stopPropagation();
        move(((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.05,
          ((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.05,e.shiftKey);
      };
      zoom.onchange=()=>{
        if(spatial()) return redraw();
        const x=(box.scrollLeft+box.clientWidth/2)/box.scrollWidth;
        const y=(box.scrollTop+box.clientHeight/2)/box.scrollHeight;
        canvas.style.width=parseInt(zoom.value,10)*100+'%';
        box.scrollLeft=x*box.scrollWidth-box.clientWidth/2;
        box.scrollTop=y*box.scrollHeight-box.clientHeight/2;
      };
      reset();
    } catch {
      status.textContent='Route data unavailable. The annotated layout and V0 GDS link remain above.';
      delete routes.dataset.loaded;
    } finally { script.remove(); }
  });
})();


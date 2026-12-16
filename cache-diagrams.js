(function () {
  const panel = document.querySelector('#project-lab [data-pl-panel="cache"]');
  if (!panel || panel.querySelector('.cd-figures')) return;
  const style = document.createElement('style');
  style.textContent = `
  #project-lab .cd-figures { margin: 24px 0; }
  #project-lab .cd-figures figure { margin: 18px 0; padding: 14px; border: 1px solid #557174; background: #18373a; border-radius: 4px; }
  #project-lab .cd-figures figcaption { color: #f3eedf; margin-top: 10px; font-size: .9rem; }
  #project-lab .cd-figures .cd-scroll { overflow-x: auto; }
  #project-lab .cd-figures svg { display: block; width: 100%; min-width: 470px; height: auto; }
  #project-lab .cd-figures .cd-node { fill: #102a2d; stroke: #789294; stroke-width: 1.4; }
  #project-lab .cd-figures .cd-key { fill: #214347; stroke: #efbc67; stroke-width: 1.6; }
  #project-lab .cd-figures .cd-wire { fill: none; stroke: #c1d0c8; stroke-width: 1.5;  }
  #project-lab .cd-figures text { fill: #f3eedf; font: 14px system-ui,sans-serif; text-anchor: middle; }
  #project-lab .cd-figures .cd-label { fill: #efbc67; font: 12px ui-monospace,monospace; }
  #project-lab .cd-figures .cd-heading { color: #efbc67; font-weight: 700; font-size: .8rem; letter-spacing: .1em; text-transform: uppercase; }
  `;
  document.head.append(style);
  const wrap = document.createElement('div');
  wrap.className = 'cd-figures';
  const defs = '<defs><marker id="cd-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#c1d0c8"/></marker></defs>';
  const node = (x,y,w,h,lines,key=false) => '<rect class="'+(key?'cd-key':'cd-node')+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5"/>'+lines.map((s,i)=>'<text x="'+(x+w/2)+'" y="'+(y+h/2+(i-(lines.length-1)/2)*18+5)+'">'+s+'</text>').join('');
  const wire = d => '<path class="cd-wire" d="'+d+'"/>';
  const label = (x,y,s) => '<text class="cd-label" x="'+x+'" y="'+y+'">'+s+'</text>';
  const arch = [
    '<rect x="12" y="92" width="616" height="258" rx="8" fill="none" stroke="#557174" stroke-dasharray="5 4"/>',
    label(320,108,'cache_top'),
    node(220,8,200,54,['CPU interface']),
    wire('M275 62 V125'),wire('M365 125 V62'),
    wire('M220 35 H40 V270 H89 V284'),wire('M545 284 V74 H400 V62'),
    node(195,125,250,48,['cache_controller'],true),
    node(195,208,250,48,['cache_datapath'],true),
    wire('M255 173 V208'),wire('M385 208 V173'),
    label(110,184,'Control enables'),label(530,184,'Status: match, V, D'),
    node(25,284,128,48,['Request','register']),
    node(172,284,128,48,['Address','decoder']),
    node(319,284,138,48,['Tag / valid /','dirty arrays']),
    node(476,284,138,48,['Data array']),
    wire('M240 256 V270 H89 V284'),wire('M153 308 H172'),
    wire('M236 284 V270 H388 V284'),wire('M300 308 H309 V341 H545 V332'),
    wire('M545 284 V256 H418'),
    node(220,386,200,48,['Lower memory']),
    wire('M195 232 H3 V410 H220'),wire('M420 410 H637 V232 H445'),
    label(112,377,'Line request / write-back'),label(530,377,'Response / refill')
  ].join('');
  const fsm = [
    node(205,8,230,40,['IDLE'],true),
    wire('M320 48 V72'),label(410,64,'cpu_req_valid'),
    node(205,72,230,40,['TAG_CHECK']),
    wire('M320 112 V136'),
    node(205,136,230,40,['LOOKUP_WAIT'],true),
    wire('M205 156 H101 V208'),wire('M320 176 V208'),wire('M435 156 H539 V208'),
    label(99,199,'hit: read / write'),label(320,199,'init'),label(539,199,'miss'),
    node(12,208,178,56,['READ_DATA_ACCESS','or WRITE_DATA_ACCESS']),
    node(231,208,178,56,['INIT_DATA_ACCESS']),
    node(450,208,178,56,['REFILL_REQUEST','or dirty eviction']),
    wire('M101 264 V308 H250 V334'),wire('M320 264 V334'),
    node(205,334,230,40,['WAIT'],true),
    wire('M205 354 H7 V28 H205'),label(100,300,'cpu_resp_ready'),
    label(525,296,'Miss paths below')
  ].join('');
  const miss = [
    node(14,10,180,44,['EVICT_PREPARE']),
    wire('M104 54 V76'),node(14,76,180,44,['EVICT_REQUEST']),
    wire('M104 120 V142'),label(164,137,'ready'),
    node(14,142,180,44,['EVICT_WAIT']),
    wire('M104 186 V213 H320 V235'),label(202,208,'response valid'),
    node(230,235,180,44,['REFILL_REQUEST']),
    node(446,10,180,44,['Clean / invalid']),
    wire('M536 54 V257 H410'),
    wire('M320 279 V300'),label(382,296,'ready'),
    node(230,300,180,44,['REFILL_WAIT']),
    wire('M320 344 V366'),label(389,361,'response valid'),
    node(230,366,180,44,['REFILL_UPDATE']),
    wire('M320 410 V432'),node(230,432,180,44,['TAG_CHECK']),
    label(320,501,'Retry buffered request')
  ].join('');
  let figureId = 0;
  const figure = (title, drawing, height, caption) => '<figure><div class="cd-heading">'+title+'</div><div class="cd-scroll" tabindex="0" aria-label="Scrollable diagram"><svg viewBox="0 0 640 '+height+'" role="img" aria-label="'+title+'">'+(defs+drawing).replaceAll('cd-arrow','cd-arrow-'+(++figureId)).replaceAll('class="cd-wire"','class="cd-wire" marker-end="url(#cd-arrow-'+figureId+')"')+'</svg></div><figcaption>'+caption+'</figcaption></figure>';
  wrap.innerHTML = figure('Cache architecture',arch,444,'Logical connections in cache_top. The controller drives array enables and receives tag, valid and dirty status. The datapath contains the request register, address decoder and arrays. Arrows summarize interfaces, not individual RTL nets.')
    + figure('Controller states',fsm,390,'Lookup branches to read or write access on a valid tag hit, or to initialization for an init request. Access states enter WAIT until the CPU accepts the response. Misses follow the refill path below.')
    + figure('Miss and refill states',miss,514,'A valid dirty victim takes the eviction path before refill. A clean or invalid victim goes directly to REFILL_REQUEST. Request states wait for mem_req_ready; response states wait for mem_resp_valid. REFILL_UPDATE returns to TAG_CHECK.');
  panel.append(wrap);
})();



export function plot(canvas, keys, values, selected, fmt) {
  const {width:w,height:h}=canvas.getBoundingClientRect();
  if (!w || !h) return;
  const d = window.devicePixelRatio || 1;
  canvas.width = Math.round(w*d); canvas.height = Math.round(h*d);
  const g=canvas.getContext('2d'); g.scale(d,d);
  const left=42, right=w-12, top=12, bottom=h-24;
  const min=Math.floor((Math.min(100,...values)-1)/5)*5;
  const max=Math.ceil((Math.max(100,...values)+1)/5)*5;
  const x=i=>left+(right-left)*i/(values.length-1);
  const y=v=>bottom-(bottom-top)*(v-min)/(max-min);
  g.font='11px system-ui'; g.fillStyle='#55676e'; g.textAlign='right';
  for(let i=0;i<=4;i++) {
    const tick=min+(max-min)*i/4;
    g.fillText(fmt(tick,1),left-6,y(tick)+4);
    g.strokeStyle='#e0e6e2';g.beginPath();g.moveTo(left,y(tick));g.lineTo(right,y(tick));g.stroke();
  }
  g.setLineDash([4,4]);g.strokeStyle='#77918b';g.beginPath();g.moveTo(left,y(100));g.lineTo(right,y(100));g.stroke();g.setLineDash([]);
  g.beginPath(); values.forEach((v,i)=>i?g.lineTo(x(i),y(v)):g.moveTo(x(i),y(v)));
  g.lineWidth=2.8;g.strokeStyle='#6451a0';g.stroke();
  g.lineTo(right,bottom);g.lineTo(left,bottom);g.closePath();g.fillStyle='rgba(100,81,160,0.09)';g.fill();
  g.beginPath();g.arc(x(selected),y(values[selected]),5,0,2*Math.PI);g.fillStyle='#173f41';g.fill();
  for(const i of [0,12,24]) {
    g.textAlign=i===0?'left':i===24?'right':'center';g.fillStyle='#52636c';g.fillText(keys[i],x(i),h-4);
  }
}

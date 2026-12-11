// One placement rule for contextual actions and column help; flip only at viewport edges.
export function positionTooltip(tooltip,anchor){
 const box=anchor.getBoundingClientRect(),gap=8,edge=8;
 const width=tooltip.offsetWidth,height=tooltip.offsetHeight;
 tooltip.style.left=Math.max(edge,Math.min(innerWidth-width-edge,box.left+(box.width-width)/2))+'px';
 tooltip.style.top=Math.max(edge,Math.min(innerHeight-height-edge,box.top>=height+gap+edge?box.top-height-gap:box.bottom+gap))+'px';
}

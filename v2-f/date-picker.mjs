const desktopPicker = matchMedia("(min-width: 641px) and (hover: hover) and (pointer: fine)");
const monthLabel = new Intl.DateTimeFormat("en-US", {month:"long", year:"numeric", timeZone:"UTC"});
const dayLabel = new Intl.DateTimeFormat("en-US", {dateStyle:"full", timeZone:"UTC"});
const weekdays = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const iso = date => date.toISOString().slice(0,10);
const parse = value => new Date(value+"T12:00:00Z");
const stepDay = (date, offset) => {
 const next = new Date(date);
 next.setUTCDate(next.getUTCDate()+offset);
 return next;
};
const stepMonth = (date, offset) => {
 const next = new Date(date);
 const day = next.getUTCDate();
 next.setUTCDate(1);
 next.setUTCMonth(next.getUTCMonth()+offset);
 const last = new Date(next);
 last.setUTCMonth(last.getUTCMonth()+1,0);
 next.setUTCDate(Math.min(day,last.getUTCDate()));
 return next;
};
const calendarIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/></svg>';
const arrow = direction => '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(direction<0?"M10 3.5 5.5 8l4.5 4.5":"m6 3.5 4.5 4.5L6 12.5")+'"/></svg>';
let pickerSequence = 0;

export function enhanceDateFields(dialog, today){
 if(!HTMLElement.prototype.showPopover)return;
 const popup = document.createElement("div");
 const titleId = "desktop-date-month-"+(++pickerSequence);
 popup.id = titleId+"-picker";
 popup.className = "desktop-date-picker";
 popup.popover = "auto";
 popup.setAttribute("role","dialog");
 popup.setAttribute("aria-label","Choose a date");
 popup.innerHTML = '<div class="desktop-date-heading"><button type="button" data-month-step="-1" aria-label="Previous month">'+arrow(-1)+'</button>'+
  '<strong id="'+titleId+'" aria-live="polite"></strong><button type="button" data-month-step="1" aria-label="Next month">'+arrow(1)+'</button></div>'+
  '<table role="grid" aria-labelledby="'+titleId+'"><thead><tr>'+weekdays.map(day=>'<th scope="col" aria-label="'+day+'">'+day.slice(0,2)+'</th>').join("")+'</tr></thead><tbody></tbody></table>';
 dialog.append(popup);
 const title = popup.querySelector("strong");
 const days = popup.querySelector("tbody");
 const previous = popup.querySelector('[data-month-step="-1"]');
 const next = popup.querySelector('[data-month-step="1"]');
 let input, trigger, activeDate, listeners;
 const allowed = key => (!input.min||key>=input.min)&&(!input.max||key<=input.max);
 const clamp = date => {
  const key = iso(date);
  if(input.min&&key<input.min)return parse(input.min);
  if(input.max&&key>input.max)return parse(input.max);
  return date;
 };
 const draw = (focusDay = true) => {
  const first = new Date(activeDate);
  first.setUTCDate(1);
  const firstWeekDay = first.getUTCDay();
  const nextMonth = stepMonth(first,1);
  const lastDay = stepDay(nextMonth,-1).getUTCDate();
  title.textContent = monthLabel.format(first);
  previous.disabled = !allowed(iso(stepDay(first,-1)));
  next.disabled = !allowed(iso(nextMonth));
  days.innerHTML = Array.from({length:Math.ceil((firstWeekDay+lastDay)/7)},(_,week)=>'<tr>'+
   Array.from({length:7},(_,column)=>{
    const day = week*7+column-firstWeekDay+1;
    if(day<1||day>lastDay)return '<td></td>';
    const date = stepDay(first,day-1);
    const key = iso(date);
    return '<td aria-selected="'+(key===input.value)+'"><button type="button" data-date="'+key+'" aria-label="'+dayLabel.format(date)+'" tabindex="'+(key===iso(activeDate)?0:-1)+'"'+
     (key===today?' aria-current="date"':"")+(allowed(key)?"":" disabled")+'>'+day+'</button></td>';
   }).join("")+'</tr>').join("");
  if(focusDay)days.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
 };
 const position = () => {
  const anchor = input.getBoundingClientRect();
  const box = popup.getBoundingClientRect();
  const gutter = 8;
  const left = Math.max(gutter,Math.min(anchor.right-box.width,innerWidth-box.width-gutter));
  const below = anchor.bottom+gutter;
  const top = below+box.height<=innerHeight-gutter?below:Math.max(gutter,anchor.top-box.height-gutter);
  popup.style.left = left+"px";
  popup.style.top = top+"px";
 };
 const close = (restoreFocus = false) => {
  if(popup.matches(":popover-open"))popup.hidePopover();
  trigger?.setAttribute("aria-expanded","false");
  if(restoreFocus)trigger?.focus({preventScroll:true});
 };
 function open(field,button){
  if(!desktopPicker.matches||field.disabled||field.readOnly)return;
  if(popup.matches(":popover-open"))close();
  listeners?.abort();
  input=field;
  trigger=button;
  activeDate=clamp(parse(input.value||today));
  draw(false);
  popup.showPopover();
  button.setAttribute("aria-expanded","true");
  position();
  days.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  listeners=new AbortController();
  const options={signal:listeners.signal};
  dialog.addEventListener("scroll",position,{...options,capture:true});
  dialog.addEventListener("close",()=>close(),options);
  window.addEventListener("resize",position,options);
  desktopPicker.addEventListener("change",()=>{if(!desktopPicker.matches)close();},options);
 }
 popup.addEventListener("toggle",()=>{
  if(popup.matches(":popover-open"))return;
  trigger?.setAttribute("aria-expanded","false");
  listeners?.abort();
 });
 popup.addEventListener("click",event=>{
  const button=event.target.closest("button");
  if(!button)return;
  if(button.dataset.monthStep){
   activeDate=clamp(stepMonth(activeDate,Number(button.dataset.monthStep)));
   draw();
   position();
  }else if(button.dataset.date&&allowed(button.dataset.date)){
   input.value=button.dataset.date;
   input.dispatchEvent(new Event("input",{bubbles:true}));
   input.dispatchEvent(new Event("change",{bubbles:true}));
   close(true);
  }
 });
 popup.addEventListener("keydown",event=>{
  if(event.key==="Escape"){
   event.preventDefault();
   event.stopPropagation();
   close(true);
   return;
  }
  if(!event.target.matches("[data-date]"))return;
  const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-activeDate.getUTCDay(),End:6-activeDate.getUTCDay()}[event.key];
  const monthOffset=event.key==="PageUp"?-1:event.key==="PageDown"?1:0;
  if(offset===undefined&&!monthOffset)return;
  event.preventDefault();
  activeDate=clamp(monthOffset?stepMonth(activeDate,monthOffset*(event.shiftKey?12:1)):stepDay(activeDate,offset));
  draw();
  position();
 });
 for(const field of dialog.querySelectorAll('input[type="date"]')){
  const label=field.closest("label");
  if(!label)continue;
  const wrapper=document.createElement("div");
  wrapper.className="desktop-date-field";
  if(label.classList.contains("full"))wrapper.classList.add("full");
  const button=document.createElement("button");
  button.className="desktop-date-trigger";
  button.type="button";
  button.setAttribute("aria-label","Choose date: "+label.textContent.trim());
  button.setAttribute("aria-haspopup","dialog");
  button.setAttribute("aria-controls",popup.id);
  button.setAttribute("aria-expanded","false");
  button.innerHTML=calendarIcon;
  label.before(wrapper);
  wrapper.append(label,button);
  button.onclick=()=>open(field,button);
  field.addEventListener("keydown",event=>{
   if(!desktopPicker.matches||!event.altKey||event.key!=="ArrowDown")return;
   event.preventDefault();
   open(field,button);
  });
 }
}

import {darkColors,lightColors} from './colors';
function rgb(value:string,under='#FFFFFF'):number[]{
 if(value.startsWith('#'))return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
 const parts=value.match(/[\d.]+/g)!.map(Number);const bg=rgb(under);
 return parts.slice(0,3).map((channel,i)=>channel*parts[3]+bg[i]*(1-parts[3]));
}
function luminance(channels:number[]){return channels.map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[0.2126,0.7152,0.0722][i],0);}
function contrast(foreground:string,background:string,under?:string){const a=luminance(rgb(foreground));const b=luminance(rgb(background,under));return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);}

test('the requested primary colours and contrasting button labels are centralized',()=>{
 expect(darkColors.accent).toBe('#C7D1DB');expect(lightColors.accent).toBe('#37424D');
 expect(darkColors.onAccent).toBe('#161B20');expect(lightColors.onAccent).toBe('#FFFFFF');
});
test.each([['dark',darkColors],['light',lightColors]] as const)('%s primary/pressed buttons, interactive text and tinted selections meet AA',(_mode,c)=>{
 expect(contrast(c.onAccent,c.accent)).toBeGreaterThanOrEqual(4.5);
 expect(contrast(c.onAccent,c.accentPressed)).toBeGreaterThanOrEqual(4.5);
 for(const background of [c.background,c.surface]){
  expect(contrast(c.accent,background)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.accent,c.accentTint,background)).toBeGreaterThanOrEqual(4.5);
  // Selected move/input text remains readable over the translucent highlight.
  expect(contrast(c.ink,c.accentSoft,background)).toBeGreaterThanOrEqual(4.5);
 }
 expect(contrast(c.onAccent,c.accent)).toBeGreaterThanOrEqual(3); // active switch thumb
});
test('backgrounds and status colours retain their original semantic meanings',()=>{
 expect([lightColors.background,lightColors.surface,lightColors.win,lightColors.loss,lightColors.warning]).toEqual(['#F4F2EC','#FAF9F6','#2F7A5A','#C4574A','#B77A22']);
 expect([darkColors.background,darkColors.surface,darkColors.win,darkColors.loss,darkColors.warning]).toEqual(['#121417','#202329','#5FB58C','#E0756A','#DFA74A']);
});

test.each([['dark',darkColors],['light',lightColors]] as const)('%s copper navigation, selected details and readable status text meet AA',(_mode,c)=>{
 expect(c.tabActive).toBe(c.copper);expect(c.primary).toBe(c.accent);expect(c.primary).not.toBe(c.copper);
 for(const bg of [c.background,c.surface]){
  for(const fg of [c.copper,c.tabInactive,c.textMuted,c.inkSecondary,c.warningText,c.lossText,c.win])expect(contrast(fg,bg)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.copper,c.copperTint,bg)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.ink,c.selection,bg)).toBeGreaterThanOrEqual(4.5);
 }
 expect(contrast(c.onCopper,c.copper)).toBeGreaterThanOrEqual(4.5);
 expect(contrast(c.onDestructive,c.destructive)).toBeGreaterThanOrEqual(4.5);
 expect(contrast(c.onWin,c.win)).toBeGreaterThanOrEqual(4.5);
 expect(contrast(c.onLoss,c.loss)).toBeGreaterThanOrEqual(4.5);
});
test('the exact foundation swatches are preserved even when readable text needs a darker companion',()=>{
 expect([darkColors.background,darkColors.surface,darkColors.primary,darkColors.onPrimary,darkColors.secondary,darkColors.copper,darkColors.ink,darkColors.muted,darkColors.hairline]).toEqual(['#121417','#202329','#C7D1DB','#161B20','#8395A5','#E0A27D','#F0F1F3','#A3ADB5','#373C43']);
 expect([lightColors.background,lightColors.surface,lightColors.primary,lightColors.onPrimary,lightColors.secondary,lightColors.copper,lightColors.ink,lightColors.muted,lightColors.hairline]).toEqual(['#F4F2EC','#FAF9F6','#37424D','#FFFFFF','#BCC8D0','#985D42','#22282D','#777A7B','#DCDAD6']);
});

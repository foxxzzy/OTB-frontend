import rules from './name-rules.json';
const replacements:Record<string,string> = rules.lookalikes;
const reserved = new RegExp(rules.reservedPattern);
function folded(value:string){
 return [...value.normalize('NFKD').toLowerCase()].map(c=>replacements[c]??c).join('').replace(/[\u0300-\u036f]/g,'');
}
export function nameModerationError(value:string,kind:'username'|'display_name'):string|null {
 const normal=folded(value),compact=normal.replace(/[^a-z0-9]/g,'');
 if(reserved.test(compact))return 'Choose a name that doesn’t suggest an official OTB, ECF, FIDE or administrator account.';
 // Full tokens/identifiers only: never reject names such as Cockburn, Dick,
 // Scunthorpe, Fuchs, Wang, or Cassandra for containing a short substring.
 const words=normal.split(/[^a-z0-9]+/).filter(Boolean);
 const withoutSuffix=folded(value.replace(/[0-9]+$/, '')).replace(/[^a-z0-9]/g,'');
 const blocked=rules.prohibited.some(term=>compact===term||kind==='username'&&withoutSuffix===term||kind==='username'&&new RegExp(`^${term}[0-9]+$`).test(compact)||words.includes(term)||kind==='display_name'&&new RegExp(`(^|[^a-z0-9])${[...term].join('[^a-z0-9]*')}([^a-z0-9]|$)`).test(normal));
 return blocked?'Choose a name without abusive, discriminatory, explicit or threatening language.':null;
}
export function validateDisplayName(value:string):string|null {
 if(!value.trim())return 'Enter your name.';
 if(value.length>60)return 'Your name is too long. Use at most 60 characters.';
 if(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/.test(value))return 'Remove hidden or control characters from your name.';
 return nameModerationError(value,'display_name');
}

/** en-GB Intl uses the IANA timezone, including UK daylight-saving transitions. */
export function ukCalendarDay(date:Date):string {
  return new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
export function usedManualRefreshToday(last:string|null|undefined,now=new Date()):boolean {
  return !!last && ukCalendarDay(new Date(last))===ukCalendarDay(now);
}

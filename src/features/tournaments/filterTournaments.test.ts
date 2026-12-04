import {filterTournaments,getTournamentDateFilters} from './filterTournaments';
import type {Tournament} from './tournamentTypes';
const now=new Date('2030-11-05T10:00:00Z');
const event=(id:string,personal=false,patch:Partial<Tournament>={}):Tournament=>({id,personal,name:'Rapid evening',startsAt:'2030-11-06T19:00:00Z',timezone:'Europe/London',types:['Rapid'],entryFeePence:0,...patch} as Tournament);
test('My events combines with search, dates and event preferences across the complete list',()=>{
 const events=[event('official'),event('mine',true),event('later',true,{startsAt:'2031-01-01T19:00:00Z'}),event('standard',true,{types:['Standard']}),event('cancelled',true,{cancelled:true})];
 const dates=getTournamentDateFilters(now);const month=dates.find(d=>d.label==='This month');
 expect(filterTournaments(events,new Map(),'Rapid','evening',month,now,true).map(e=>e.id)).toEqual(['mine']);
 expect(filterTournaments(events,new Map(),'All','',undefined,now,true).map(e=>e.id)).toEqual(['mine','standard','later']);
 expect(filterTournaments(events,new Map(),'All','',undefined,now).map(e=>e.id)).toEqual(['official','mine','standard','later']);
});
test('date filters use UK numeric date parts rather than locale-specific date strings',()=>{
 expect(getTournamentDateFilters(now)[0].from).toBe('2030-11-05');
 expect(getTournamentDateFilters(new Date('2030-07-05T23:30:00Z'))[0].from).toBe('2030-07-06');
});

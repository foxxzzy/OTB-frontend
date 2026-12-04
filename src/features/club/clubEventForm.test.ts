import { eventPriceInput, parseEventPrice, parseTimeControlInputs, parseRatingSections, ratingSectionDrafts } from './clubEventForm';

test('prices preserve unknown, free and exact pence without rounding errors', () => {
  expect(parseEventPrice('')).toBeNull();
  expect(parseEventPrice(' 0 ')).toBe(0);
  expect(parseEventPrice('£5.50')).toBe(550);
  expect(parseEventPrice('1.1')).toBe(110);
  expect(parseEventPrice('0.29')).toBe(29);
  expect(eventPriceInput(null)).toBe('');
  expect(eventPriceInput(0)).toBe('0.00');
  expect(eventPriceInput(550)).toBe('5.50');
});

test.each(['-1', '3.999', 'abc', 'Infinity', '100000000'])('rejects invalid price %s', value => {
  expect(() => parseEventPrice(value)).toThrow();
});
test('custom clocks have explicit minutes and optional bonus seconds', () => {
  expect(parseTimeControlInputs('75', '10')).toBe('75+10');
  expect(parseTimeControlInputs('10', '')).toBe('10+0');
  expect(parseTimeControlInputs('0', '1')).toBe('0+1');
  for(const [base,bonus] of [['0','0'],['-1','2'],['1.5','0'],['10','-1'],['601','0'],['10','infinite']]) expect(()=>parseTimeControlInputs(base,bonus)).toThrow();
});
test('optional rating limits round-trip real sections and validate ranges without inventing eligibility', () => {
  const sections=[{name:'Entry requirements',rules:[{system:'ECF',min:null,max:1800}]}];
  const draft=ratingSectionDrafts(sections);
  expect(draft[0].rules[0]).toEqual({system:'ECF',min:'',max:'1800'});
  expect(parseRatingSections(draft)).toEqual(sections);
  expect(parseRatingSections([{name:'Entry requirements',rules:[{system:'FIDE',min:'',max:''}]}])).toEqual([]);
  expect(()=>parseRatingSections([{name:'Entry requirements',rules:[{system:'ECF',min:'2000',max:'1500'}]}])).toThrow('Minimum');
  expect(()=>parseRatingSections([{name:'Entry requirements',rules:[{system:'ECF',min:'-1',max:''}]}])).toThrow();
});

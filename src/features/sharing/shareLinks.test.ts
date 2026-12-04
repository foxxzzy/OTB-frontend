import {parseShareLink,receiveShareLink,pendingShareLink,clearShareLink,subscribeShareLinks} from './shareLinks';
jest.mock('expo-linking',()=>({createURL:()=> 'exp://localhost:8081/--/'}));
const id='11111111-1111-4111-8111-111111111111';
afterEach(()=>clearShareLink(id));
test('only the app share path with an opaque valid ID is accepted',()=>{
 expect(parseShareLink('otb://shares/'+id)).toBe(id);expect(parseShareLink('exp://localhost:8081/--/shares/'+id)).toBe(id);
 for(const url of ['https://evil.invalid/shares/'+id,'otb://shares/not-a-uuid','otb://shares/'+id+'/management','otb://shares/'+id+'?owner=forged'])expect(parseShareLink(url)).toBeNull();
});
test('cold-start delivery retains only an opaque ID until it is consumed, with listener cleanup',()=>{
 receiveShareLink('otb://shares/'+id);expect(pendingShareLink()).toBe(id);const listener=jest.fn(),remove=subscribeShareLinks(listener);expect(listener).toHaveBeenLastCalledWith(id);
 clearShareLink(id);expect(listener).toHaveBeenLastCalledWith(null);remove();receiveShareLink('otb://shares/'+id);expect(listener).toHaveBeenCalledTimes(2);
});

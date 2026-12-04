import {sharedGameTitle,sharedGameSearchText} from '@/features/sharing/presentation';
test('cards and search use exactly the server-projected white/black labels',()=>{
 expect(sharedGameTitle({whiteDisplayName:'White',blackDisplayName:'Black'})).toBe('White vs Black');
 expect(sharedGameSearchText({whiteDisplayName:'Opponent',blackDisplayName:'Approved name'})).toBe('Opponent vs Approved name');
});

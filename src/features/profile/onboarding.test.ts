import {birthDateBounds,birthInformationError,needsProfileCompletion} from './onboarding';
import {checkChessIdFormats} from './chessIds';
import type {Profile} from './profileTypes';
jest.mock('./chessIdVerification',()=>({verifyEcfCode:jest.fn(),verifyFideId:jest.fn()}));
const profile:Profile={id:'uuid',username:'player',displayName:'Player',playerId:'external-record',ecfCode:'123456A',fideId:null,notificationsEnabled:false,onboarding:{birthComplete:true,ecfComplete:true}};
test('completion requires server-confirmed birth information and ECF reference, but neither FIDE nor global sharing choices',()=>{
 expect(needsProfileCompletion(profile)).toBe(false);
 expect(needsProfileCompletion({...profile,onboarding:undefined})).toBe(true);
 expect(needsProfileCompletion({...profile,onboarding:{birthComplete:false,ecfComplete:true}})).toBe(true);
 expect(needsProfileCompletion({...profile,onboarding:{birthComplete:true,ecfComplete:false}})).toBe(true);
 expect(needsProfileCompletion({...profile,username:''})).toBe(true);
});
test.each(['','2027-01-01','2026-11-09','1800-01-01','2020-00-01','2020-13-01','2026-02-29','2020-04-31','2020-1-1','2000-01'])('rejects invalid or future birthday %s',date=>expect(birthInformationError(date,new Date('2026-11-08T00:00:00Z'))).toBeTruthy());
test.each(['2026-11-08','2008-02-29','1980-01-01','1906-11-08'])('accepts a valid full birthday %s',date=>expect(birthInformationError(date,new Date('2026-11-08T00:00:00Z'))).toBeNull());
test('picker bounds use the same UTC calendar-day and 120-year limits as server validation',()=>{
 expect(birthDateBounds(new Date('2026-11-08T23:59:59Z'))).toEqual({minimum:'1906-11-08',maximum:'2026-11-08'});
 expect(birthInformationError('1906-11-07',new Date('2026-11-08T00:00:00Z'))).toBeTruthy();
});
test('ECF uses the existing six-digit rating-code format, not the membership-number format',()=>{
 expect(checkChessIdFormats('123456A',null).ecfCode).toBeNull();expect(checkChessIdFormats('123456',null).ecfCode).toBeNull();
 expect(checkChessIdFormats('ME012345',null).ecfCode).toBeTruthy();expect(checkChessIdFormats('123456Z',null).ecfCode).toBeTruthy();
});

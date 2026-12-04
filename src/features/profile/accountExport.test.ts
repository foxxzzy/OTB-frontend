import {downloadAccountData,ACCOUNT_EXPORT_DEADLINE_MS} from './accountExport';
import {apiRequest} from '@/lib/api/client';
import {AppError} from '@/lib/network/errors';
jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
const packet={schema_version:1,account_id:'account',records:{profile:{display_name:'Private name'},games:[{moves:['e4','e5']}]},attachments:[],coverage:{},authentication:{}};
beforeEach(()=>jest.clearAllMocks());
test('uses a reauthenticated, account-bound POST with a separate export deadline',async()=>{
 jest.mocked(apiRequest).mockResolvedValue(packet);const signal=new AbortController().signal;
 expect(await downloadAccountData('account','current-password',signal)).toBe(packet);
 expect(apiRequest).toHaveBeenCalledWith('/me/account/export',{method:'POST',body:{password:'current-password'},expectedUserId:'account',signal,timeoutMs:ACCOUNT_EXPORT_DEADLINE_MS,overallTimeoutMs:ACCOUNT_EXPORT_DEADLINE_MS});
});
test.each([{...packet,account_id:'different-account'},{...packet,attachments:null},null])('rejects a mismatched/incomplete export rather than saving it: %o',async data=>{
 jest.mocked(apiRequest).mockResolvedValue(data);await expect(downloadAccountData('account','password')).rejects.toThrow(/complete account download/);expect(apiRequest).toHaveBeenCalledTimes(1);
});
test('export timeout is an actionable download error, never a save/deletion claim or automatic replay',async()=>{
 jest.mocked(apiRequest).mockRejectedValue(new AppError('timeout','Uncertain write'));await expect(downloadAccountData('account','password')).rejects.toThrow(/download/);expect(apiRequest).toHaveBeenCalledTimes(1);
});

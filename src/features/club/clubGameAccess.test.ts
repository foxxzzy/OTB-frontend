import {getShare,getShareRecord} from '@/features/sharing/sharingRepository';
import {apiRequest} from '@/lib/api/client';
jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
test('ordinary viewing and administrative records always use different routes',async()=>{
 jest.mocked(apiRequest).mockResolvedValueOnce({shareId:'publication',canManage:false,whiteDisplayName:'White',blackDisplayName:'Black',startPly:1,endPly:1,result:'*',eco:null,selectedMoves:['e4'],startingFen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'});
 await getShare('publication','club');expect(apiRequest).toHaveBeenLastCalledWith('/shares/publication?clubId=club',{signal:undefined});
 expect(apiRequest).toHaveBeenCalledTimes(1);
 await getShareRecord('club','publication');expect(apiRequest).toHaveBeenLastCalledWith('/clubs/club/share-records/publication',{signal:undefined});
});

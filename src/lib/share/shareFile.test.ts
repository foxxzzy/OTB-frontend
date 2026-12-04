import {shareTextFile} from './shareFile';
import * as Sharing from 'expo-sharing';
const mockDelete=jest.fn(),mockWrite=jest.fn(),mockCreate=jest.fn();
jest.mock('expo-file-system',()=>({Paths:{cache:'cache'},File:class{uri='cache/file.json';exists=true;delete=mockDelete;write=mockWrite;create=mockCreate;}}));
jest.mock('expo-sharing',()=>({isAvailableAsync:jest.fn(),shareAsync:jest.fn()}));
beforeEach(()=>{jest.clearAllMocks();jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);jest.mocked(Sharing.shareAsync).mockResolvedValue();});
test('sensitive account file is removed from cache once the share sheet closes',async()=>{await shareTextFile({name:'account.json',content:'private birth data',mimeType:'application/json',cleanupAfterSharing:true});expect(mockWrite).toHaveBeenCalledWith('private birth data');expect(mockDelete).toHaveBeenCalledTimes(1);});
test('sensitive cache file is also removed when sharing fails',async()=>{jest.mocked(Sharing.shareAsync).mockRejectedValueOnce(new Error('Cancelled'));await expect(shareTextFile({name:'account.json',content:'private',mimeType:'application/json',cleanupAfterSharing:true})).rejects.toThrow('Cancelled');expect(mockDelete).toHaveBeenCalledTimes(1);});
test('ordinary PGN sharing preserves the existing default behaviour',async()=>{await shareTextFile({name:'game.pgn',content:'1. e4',mimeType:'application/x-chess-pgn'});expect(mockDelete).not.toHaveBeenCalled();});

test('a failed file write cannot leave a partially written sensitive account file',async()=>{mockWrite.mockImplementationOnce(()=>{throw new Error('Disk full');});await expect(shareTextFile({name:'account.json',content:'private',mimeType:'application/json',cleanupAfterSharing:true})).rejects.toThrow('Disk full');expect(mockDelete).toHaveBeenCalledTimes(1);expect(Sharing.shareAsync).not.toHaveBeenCalled();});

import type {TableRow} from '../../lib/supabase/database.types.js';
export type EcfResult = Omit<TableRow<'ecf_game_results'>,'review_payload'|'fingerprint'|'group_key'|'source_key'> & {recordedGameId:string|null};
export type EcfArchive = {refreshMessage?:string|undefined;linked:boolean;results:EcfResult[];sync:TableRow<'ecf_result_sync'>[];refreshing:boolean;coverage:'api_subset'};

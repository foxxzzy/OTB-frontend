/** Ordinary publication DTOs never contain a source game ID or player identifiers. */
export type SharePreview={whiteDisplayName:string;blackDisplayName:string;startingFen:string;selectedMoves:string[];startPly:number;endPly:number;result:string;eco:string|null};
export type SharedGameDTO=SharePreview&{shareId:string;canManage:boolean};
export type ShareCard=Omit<SharedGameDTO,'startingFen'|'selectedMoves'>;
export type ShareInput={startPly:number;endPly:number;shareOwnName:boolean;clubIds:string[];sourceRevision:string;expectedVersion:number|null;confirmName:boolean};
export type ShareConfiguration={shareId:string;startPly:number;endPly:number;shareOwnName:boolean;clubIds:string[];sourceRevision:string;version:number;isActive:boolean;suspensionReason:string|null};
export type ShareEditorContext={moves:string[];colour:'white'|'black';result:string;sourceRevision:string;canShareName:boolean;requiresNameConfirmation:boolean;configuration:ShareConfiguration|null};
/** Full club records travel through a separately authorised route and type. */
export type ClubGameRecord={movesNeedReview?:boolean;recordId:string;whiteName:string;blackName:string;whiteEcf:string|null;blackEcf:string|null;whiteFide:string|null;blackFide:string|null;moves:string[];result:string;playedOn:string;colour:'white'|'black'};
export type SharePage={items:ShareCard[];hasMore:boolean};

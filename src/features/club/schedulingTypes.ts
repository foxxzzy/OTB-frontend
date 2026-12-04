export type ActivityKind='event'|'fixture';
export type SchedulingCommitment={kind:ActivityKind;id:string;club_id:string|null;name:string;starts_at:string;ends_at:string|null;version:string;can_view:boolean};
export type SchedulingContext={requiresPlaceConfirmation?:boolean;needsScheduleDetails?:boolean;canExpressConditional?:boolean;requestId:string;conflicts:SchedulingCommitment[];targetVersion:string|null;canSwitch:boolean;reason:string|null};

export type NotificationType='availability_requested'|'player_selected'|'selection_confirmed'|'fixture_reminder'|'fixture_changed'|'fixture_cancelled'|'selection_changed'|'player_withdrew'|'player_declined';
export interface InboxNotification {
 id:string;recipient_id:string;type:NotificationType;title:string;body:string;fixture_id:string|null;club_id:string|null;
 action:'fixture'|'availability'|'selection'|'captain';action_version:string|null;board:number|null;
 created_at:string;read_at:string|null;needs_action:boolean;can_open?:boolean;
}
export interface NotificationPage {notifications:InboxNotification[];unread_count:number;action_count:number;as_of:string}
export interface NotificationPreferences {push_enabled:boolean;requests_enabled:boolean;reminders_enabled:boolean}

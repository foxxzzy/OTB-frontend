import {nameModerationError,validateDisplayName} from './nameValidation';
import {validateUsername,joinDisplayName,prepareIdentity} from '@/features/profile/usernames';
import {identityFieldErrors} from '@/features/profile/components/IdentityFields';
test.each(['ordinary_player','j.smith_99','cockburn','scunthorpe','dicksmith','cassandra','fuchs','wang','adminchessfan','otbplayer'])('permits innocent username %s',value=>expect(validateUsername(value)).toBeNull());
test.each(['otb_admin','f.i.d.e','ecf_official','system','0tb_supp0rt','f.u.c.k','f4gg0t','fuck123','n1gger',' username','username ','аdmin','fide_security','otb_admin_bob','fideofficialemma','ecf_support99'])('rejects reserved, offensive or malformed username %s',value=>expect(validateUsername(value)).not.toBeNull());
test.each(['Dick Cockburn','Cassandra Fuchs','Élodie O’Connor','李 小龍','علي حسين','Anna-Maria Wang'])('preserves international or ambiguous personal name %s',value=>expect(validateDisplayName(value)).toBeNull());
test.each(['OTB Support','FIDE Official','F.u.c.k','F.u.c.k Smith','N i g g e r Smith','Fuck You','fаggot','I will kill you','','a'.repeat(61),'Bad\u200bName'])('rejects clearly inappropriate user-entered name %s',value=>expect(validateDisplayName(value)).not.toBeNull());
test('onboarding and edit form validation use the same name rules',()=>{
 const values={username:'realplayer',firstName:'OTB',lastName:'Support'};
 expect(joinDisplayName(values).ok).toBe(false);expect(prepareIdentity(values).ok).toBe(false);expect(identityFieldErrors(values).lastName).toContain('official');
 expect(nameModerationError('Jean-Luc Müller','display_name')).toBeNull();
});

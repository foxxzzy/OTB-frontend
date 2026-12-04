import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {legalDocuments} from './legalDocuments';

/** Information links only: this is neither Terms acceptance nor blanket GDPR consent. */
export function LegalLinks() {
  const navigation = useNavigation();
  return <View style={{gap: 4}}>
    <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20}}>
      <Button label="Privacy Policy" variant="link" size="small" multiline onPress={() => navigation.navigate('LegalDocument', {documentId: 'privacy'})}/>
      <Button label="Terms of Use" variant="link" size="small" multiline onPress={() => navigation.navigate('LegalDocument', {documentId: 'terms'})}/>
      <Button label="Junior Privacy Guide" variant="link" size="small" multiline onPress={() => navigation.navigate('LegalDocument', {documentId: 'children'})}/>
    </View>
    {legalDocuments.some(doc=>['privacy','terms','children'].includes(doc.id)&&!doc.approved) && <Text variant="footnote" tone="muted" align="center">Legal information is in draft and awaits approval.</Text>}
  </View>;
}

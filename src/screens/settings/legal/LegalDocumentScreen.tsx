import {useNavigation} from '@react-navigation/native';
import {useEffect, useRef, type ComponentRef} from 'react';
import {Linking, ScrollView, View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {legalDocuments, legalLinkTarget, SUPPORT_EMAIL, supportMailto, type LegalInline, type LegalBlock} from '@/features/legal/legalDocuments';
import {layout, useTheme} from '@/styles';

export function LegalDocumentScreen({route}: RootScreenProps<'LegalDocument'>) {
  const navigation = useNavigation();
  const showToast = useToast();
  const {colors} = useTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Record<string,number>>({top: 0});
  const lastDocument = useRef(route.params.documentId);
  const pendingAnchor = useRef<string | undefined>(route.params.anchor);
  const document = legalDocuments.find(item => item.id === route.params.documentId);
  const readable = __DEV__ || document?.approved;

  useEffect(() => {
    if(lastDocument.current !== route.params.documentId) {positions.current = {top:0};lastDocument.current = route.params.documentId;}
    pendingAnchor.current = route.params.anchor;
    if (route.params.anchor && positions.current[route.params.anchor] !== undefined) {
      scroll.current?.scrollTo({y: positions.current[route.params.anchor], animated: false});
      pendingAnchor.current = undefined;
    } else if (!route.params.anchor) scroll.current?.scrollTo({y: 0, animated: false});
  }, [route.params.documentId, route.params.anchor]);

  const back = () => {
    if (navigation.canGoBack()) {navigation.goBack(); return;}
    const routes = navigation.getState()?.routeNames ?? [];
    if (routes.includes('Welcome')) navigation.navigate('Welcome');
    else if (routes.includes('Settings')) navigation.navigate('Settings');
    else if (routes.includes('Startup')) navigation.navigate('Startup');
    else if (routes.includes('ProfileSetup')) navigation.navigate('ProfileSetup');
    else navigation.navigate('ResetPassword');
  };
  const openLink = (href: string) => {
    if (href.startsWith('#')) {
      scroll.current?.scrollTo({y: positions.current[href.slice(1)] ?? 0, animated: false});
      return;
    }
    const target = legalLinkTarget(href);
    if (target) {navigation.navigate('LegalDocument', target); return;}
    if (!href.startsWith('https://') && href.split('?')[0] !== supportMailto()) return;
    void Linking.openURL(href).catch(() => showToast(href.startsWith('mailto:') ? `Couldn't open your email app. Contact ${SUPPORT_EMAIL}.` : "Couldn't open this link. Please try again."));
  };
  const renderInline = (nodes: LegalInline[]) => nodes.map((node, index) => node.type === 'link'
    ? <Text key={index} variant={node.strong?'bodyStrong':'body'} accessibilityRole="link" accessibilityLabel={node.text} onPress={() => openLink(node.href)} style={{textDecorationLine:'underline', color:colors.copper}}>{node.text}</Text>
    : node.type === 'strong' ? <Text key={index} variant="bodyStrong">{node.text}</Text> : node.text);
  const paragraph = (nodes: LegalInline[]) => <Text variant="body" selectable style={{lineHeight: 25}}>{renderInline(nodes)}</Text>;
  const renderBlock = (block: LegalBlock, index: number) => {
    if (block.type === 'heading') return <View key={block.id} onLayout={event => {
      const y = event.nativeEvent.layout.y;
      positions.current[block.id] = y;
      if (pendingAnchor.current === block.id) {scroll.current?.scrollTo({y, animated: false}); pendingAnchor.current = undefined;}
    }} style={{marginTop: 14}}><Text variant="headline" accessibilityRole="header">{block.text}</Text></View>;
    if (block.type === 'paragraph') return <View key={index}>{paragraph(block.children)}</View>;
    if (block.type === 'list') return <View key={index} style={{gap: 12}}>{block.items.map((item, itemIndex) => <View key={itemIndex} style={{flexDirection:'row', gap:10}}>
      <Text variant="body">{block.ordered ? `${block.start+itemIndex}.` : '•'}</Text><View style={{flex:1}}>{paragraph(item)}</View>
    </View>)}</View>;
    // Tables become labelled rows on narrow phones; the source and cell text are shared with HTML.
    return <View key={index} style={{gap: 16}}>{block.rows.map((row, rowIndex) => <View key={rowIndex} style={{padding:16, borderRadius:12, backgroundColor:colors.surface, gap:10}}>
      {row.map((cell, cellIndex) => <View key={cellIndex} style={{gap:4}}><Text variant="bodyStrong">{renderInline(block.headers[cellIndex])}</Text>{paragraph(cell)}</View>)}
    </View>)}</View>;
  };
  return <Screen mode="fixed" bottomSpacing={0} header={<ScreenHeader backLabel="Back" onBack={back}/> }>
    <ScrollView key={document?.id ?? 'missing'} ref={scroll} testID="legal-document-scroll" contentContainerStyle={{paddingHorizontal:layout.screenGutter,paddingTop:8,paddingBottom:40,gap:18}}>
      <Text variant="pageTitle" accessibilityRole="header">{document?.title ?? 'Legal information'}</Text>
      {document && readable && <Text variant="caption" tone="muted">{document.metadata}</Text>}
      {document && !document.approved && <View style={{backgroundColor:colors.surface,padding:16,borderRadius:12,gap:6}}>
        <Text variant="bodyStrong">Draft — not approved or in force</Text>
        <Text variant="caption" tone="secondary">These documents await owner review. They are not presented for acceptance.</Text>
      </View>}
      {!document ? <Text>This document isn't available.</Text> : readable ? document.blocks.map(renderBlock) : <Text>These legal documents have not yet been published. Contact OTB for privacy, support or deletion assistance.</Text>}
      <Button label={`Email ${SUPPORT_EMAIL}`} variant="link" multiline onPress={() => openLink(supportMailto())}/>
    </ScrollView>
  </Screen>;
}

import {createContext,useContext,useImperativeHandle,useRef,type ComponentRef,type ReactNode,type Ref} from 'react';
import {AccessibilityInfo,Keyboard,Platform,ScrollView,View,type ScrollViewProps,type StyleProp,type ViewStyle} from 'react-native';
import {useTheme} from '@/styles';
import {Text} from './Text';

type Anchor=ComponentRef<typeof View>;
type Reveal=(anchor:Anchor,focus?:()=>void)=>void;
export const FormScrollContext=createContext<Reveal|null>(null);
export type FormFieldHandle={reveal:()=>void};
export type FieldValidation={error?:string;fieldRef?:Ref<FormFieldHandle>;required?:boolean};

/** Registers an input or choice section with its form's first-error navigation. */
export function FormField({children,label,error,fieldRef,required=false,focus,highlight=true,style,errorID}:{
  children:ReactNode;label?:string;focus?:()=>void;highlight?:boolean;style?:StyleProp<ViewStyle>;errorID?:string;
}&FieldValidation) {
  const {colors}=useTheme();const anchor=useRef<Anchor>(null);const reveal=useContext(FormScrollContext);
  useImperativeHandle(fieldRef,()=>({reveal:()=>{
    if(error)AccessibilityInfo.announceForAccessibility(error);
    if(anchor.current && reveal)reveal(anchor.current,focus);
    else if(focus)focus();else Keyboard.dismiss();
  }}),[error,reveal,focus]);
  return <View ref={anchor} collapsable={false} style={[style,{gap:7},highlight && error?{borderWidth:1,borderColor:colors.loss,borderRadius:12,padding:10}:null]}>
    {label && <Text variant="footnote" tone={error?'loss':'muted'}>{label}{required && <Text tone="loss"> *</Text>}</Text>}
    {children}
    {!!error && <Text nativeID={errorID} variant="caption" tone="loss" accessibilityRole="alert" accessibilityLiveRegion="polite">{error}</Text>}
  </View>;
}

/** Scrolls registered fields using measured coordinates, including headers and sheets. */
export function FormScrollView({children,onScroll,...props}:ScrollViewProps) {
  const scroll=useRef<ComponentRef<typeof ScrollView>>(null);const offset=useRef(0);
  const reveal:Reveal=(anchor,focus)=>{
    if(!focus)Keyboard.dismiss();
    anchor.measureInWindow((_x,fieldY)=>scroll.current?.measureInWindow((_sx,scrollY)=>{
      scroll.current?.scrollTo({y:Math.max(0,offset.current+fieldY-scrollY-12),animated:true});
      focus?.();
    }));
  };
  return <ScrollView ref={scroll} removeClippedSubviews={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS==='ios'}
    keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'} scrollEventThrottle={16} {...props}
    onScroll={event=>{offset.current=event.nativeEvent.contentOffset.y;onScroll?.(event);}}>
    <FormScrollContext.Provider value={reveal}>{children}</FormScrollContext.Provider>
  </ScrollView>;
}

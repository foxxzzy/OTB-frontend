import {useMemo, useRef, useState} from 'react';
import {PanResponder, View} from 'react-native';

import {Button} from '@/components/ui/Button';
import {useTheme} from '@/styles';

/** Discrete plies, with a full touch target and precise accessible alternatives. */
export function MoveSelectionSlider({minimum, maximum, value, valueLabel, label, onChange, disabled = false}: {
 minimum: number;
 maximum: number;
 value: number;
 valueLabel: string;
 label: string;
 onChange: (ply: number) => void;
 disabled?: boolean;
}) {
 const {colors} = useTheme();
 const [width, setWidth] = useState(0);
 const origin = useRef(0);
 const clamp = (ply: number) => Math.max(minimum, Math.min(maximum, ply));
 const current = clamp(value);
 const fraction = maximum > minimum ? (current - minimum) / (maximum - minimum) : 0;
 const travel = Math.max(0, width - 32);
 const responder = useMemo(() => {
  const changeAt = (x: number) => {
   if (disabled || travel <= 0 || maximum <= minimum) return;
   const progress = Math.max(0, Math.min(1, (x - 16) / travel));
   onChange(minimum + Math.round(progress * (maximum - minimum)));
  };
  return PanResponder.create({
   onStartShouldSetPanResponder: () => !disabled && maximum > minimum,
   onMoveShouldSetPanResponder: (_, gesture) => !disabled && maximum > minimum && Math.abs(gesture.dx) > Math.abs(gesture.dy),
   onPanResponderGrant: event => {origin.current = event.nativeEvent.locationX; changeAt(origin.current);},
   onPanResponderMove: (_, gesture) => changeAt(origin.current + gesture.dx),
   onPanResponderTerminationRequest: () => false,
  });
 }, [disabled, minimum, maximum, travel, onChange]);
 return <View style={{gap: 4}}>
  <View
   {...responder.panHandlers}
   accessible
   accessibilityRole="adjustable"
   accessibilityLabel={label}
   accessibilityHint="Adjust one half-move at a time."
   accessibilityValue={{min: minimum, max: maximum, now: current, text: valueLabel}}
   accessibilityState={{disabled: disabled || maximum <= minimum}}
   accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
   onAccessibilityAction={event => {
    if (disabled || maximum <= minimum) return;
    if (event.nativeEvent.actionName === 'increment') onChange(clamp(current + 1));
    if (event.nativeEvent.actionName === 'decrement') onChange(clamp(current - 1));
   }}
   onLayout={event => setWidth(event.nativeEvent.layout.width)}
   style={{height: 48, justifyContent: 'center', opacity: disabled ? .5 : 1}}
  >
   <View pointerEvents="none" style={{height: 4, marginHorizontal: 16, borderRadius: 2, backgroundColor: colors.hairline}}/>
   <View pointerEvents="none" style={{position: 'absolute', left: 16, width: travel * fraction, height: 4, borderRadius: 2, backgroundColor: colors.copper}}/>
   <View pointerEvents="none" style={{position: 'absolute', left: travel * fraction, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.copper}}/>
  </View>
  <View style={{flexDirection: 'row', gap: 8}}>
   <Button label="Previous move" variant="secondary" size="small" style={{flex: 1}} disabled={disabled || current <= minimum} onPress={() => onChange(clamp(current - 1))}/>
   <Button label="Next move" variant="secondary" size="small" style={{flex: 1}} disabled={disabled || current >= maximum} onPress={() => onChange(clamp(current + 1))}/>
  </View>
 </View>;
}

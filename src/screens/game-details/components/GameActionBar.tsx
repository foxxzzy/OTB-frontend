import {StickyFooter} from '@/components/layout/StickyFooter';
import {Button} from '@/components/ui/Button';
import {Chevron} from '@/components/ui/Chevron';
import {useTheme} from '@/styles';

export function GameActionBar({onAnalyse}: {onAnalyse: () => void}) {
 const {colors} = useTheme();
 return <StickyFooter><Button label="Analyse game" onPress={onAnalyse} style={{flex: 1}} trailing={<Chevron color={colors.onPrimary}/>}/></StickyFooter>;
}

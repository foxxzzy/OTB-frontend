import {useId,useRef,type ComponentRef,type Ref} from 'react';
import { InputAccessoryView, Keyboard, Platform, TextInput, View, type TextInputProps } from 'react-native';

import { fontFamily, makeStyles, useTheme } from '@/styles';

import { Text } from './Text';
import {Button} from './Button';
import {FormField,type FieldValidation} from './FormField';

interface TextFieldProps extends Omit<TextInputProps, 'style'>,FieldValidation {
  /** Visible label above the input. Omit for inline fields (search, move entry). */
  label?: string;
  /** Muted suffix after the label, e.g. "optional". */
  labelHint?: string;
  /** Use the monospaced face for ratings and chess notation. */
  monospace?: boolean;
  size?: 'regular' | 'compact';
  /** Lets forms move focus between fields (e.g. email → password). */
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export function TextField({ label, labelHint, monospace = false, size = 'regular', ref, error,fieldRef,required,...inputProps }: TextFieldProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const keyboardControlId=useId();
  const hasKeyboardControl=Platform.OS==='ios' && inputProps.inputAccessoryViewID==null;
  const input=useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <FormField style={styles.field} error={error} fieldRef={fieldRef} highlight={false} focus={()=>input.current?.focus()}>
      {label && (
        <Text variant="footnote" tone={error?'loss':'muted'} style={styles.label}>
          <Text variant="footnote" tone={error?'loss':'muted'} style={styles.labelStrong}>
            {label}
          </Text>
          {required && <Text tone="loss"> *</Text>}
          {labelHint ? ` ${labelHint}` : null}
        </Text>
      )}
      <TextInput
        ref={node=>{input.current=node;if(typeof ref==='function')return ref(node);if(ref)ref.current=node;}}
        returnKeyType={inputProps.multiline?'default':'done'}
        onSubmitEditing={inputProps.multiline?undefined:Keyboard.dismiss}
        placeholderTextColor={colors.textMuted}
        selectionColor={Platform.OS==='ios'?colors.focus:colors.selection}
        cursorColor={colors.focus}
        style={[
          styles.input,
          size === 'compact' ? styles.inputCompact : styles.inputRegular,
          inputProps.multiline && styles.inputMultiline,
          { fontFamily: monospace ? fontFamily.monoMedium : size === 'compact' ? fontFamily.regular : fontFamily.medium },
          error && {borderColor:colors.loss},
        ]}
        accessibilityLabel={label ?? inputProps.placeholder}
        accessibilityHint={error ?? (required?'Required field':undefined)}
        {...inputProps}
        inputAccessoryViewID={hasKeyboardControl?keyboardControlId:inputProps.inputAccessoryViewID}
      />
      {hasKeyboardControl && <InputAccessoryView nativeID={keyboardControlId}>
        <View style={{backgroundColor:colors.surface,alignItems:'flex-end',paddingHorizontal:16,borderTopWidth:1,borderTopColor:colors.hairline}}>
          <Button label="Hide keyboard" variant="link" size="small" onPress={Keyboard.dismiss}/>
        </View>
      </InputAccessoryView>}
    </FormField>
  );
}

const useStyles = makeStyles((theme) => ({
  field: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  label: {
    marginBottom: 0,
  },
  labelStrong: {
    fontFamily: fontFamily.medium,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
    color: theme.colors.ink,
    paddingHorizontal: 13,
  },
  inputRegular: {
    height: 48,
    fontSize: 15,
  },
  inputCompact: {
    height: 44,
    fontSize: 14,
  },
  inputMultiline: {
    height: 150,
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: 'top',
  },
}));

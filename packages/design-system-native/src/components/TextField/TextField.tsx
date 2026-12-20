import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily, fontSize, minTouch, radius, space } from '../../tokens/tokens';
import { Icon } from '../Icon/Icon';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  hint?: string;
}

export function TextField({ label, error, hint, multiline, onFocus, onBlur, ...props }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primaryText}
        cursorColor={colors.primary}
        multiline={multiline}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.focused,
          !!error && styles.invalid,
          props.editable === false && styles.readOnly,
        ]}
      />
      {error ? (
        <View style={styles.errorRow}>
          <Icon name="error" size={14} color={colors.errorText} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space[1] + 2, alignSelf: 'stretch' },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm, lineHeight: 18, color: colors.textSecondary },
  input: {
    minHeight: minTouch + 4,
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    color: colors.text,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top', paddingTop: space[3] },
  focused: { borderColor: colors.primary, borderWidth: 2, paddingHorizontal: space[4] - 1 },
  invalid: { borderColor: colors.error, borderWidth: 2, paddingHorizontal: space[4] - 1 },
  readOnly: { backgroundColor: colors.bgMuted, borderColor: colors.border, color: colors.textSecondary },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  error: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.xs + 1, color: colors.errorText, flexShrink: 1 },
  hint: { fontFamily: fontFamily.body, fontSize: fontSize.xs + 1, color: colors.textSecondary },
});

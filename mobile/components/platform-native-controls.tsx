/* eslint-disable @typescript-eslint/no-require-imports */
import { memo } from 'react';
import { NativeModulesProxy } from 'expo-modules-core';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getAppTheme } from '@/lib/app-theme';

type NativeButtonTone = 'primary' | 'secondary' | 'danger' | 'warning';

type NativeButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: NativeButtonTone;
};

type NativeInputProps = {
  inputKey?: string;
  defaultValue?: string;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'numeric';
  onChangeText: (value: string) => void;
};

type NativeChoiceChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function getToneColor(theme: ReturnType<typeof getAppTheme>, tone: NativeButtonTone) {
  if (tone === 'danger') return theme.error;
  if (tone === 'warning') return theme.warning;
  if (tone === 'secondary') return theme.outline;
  return theme.primary;
}

type SwiftUiBundle = {
  Button: React.ComponentType<any>;
  Host: React.ComponentType<any>;
  SecureField: React.ComponentType<any>;
  TextField: React.ComponentType<any>;
  buttonStyle: (style: string) => unknown;
  controlSize: (size: string) => unknown;
  disabledModifier: (disabled?: boolean) => unknown;
  textFieldStyle: (style: string) => unknown;
  tint: (color: string) => unknown;
};

type ComposeUiBundle = {
  Button: React.ComponentType<any>;
  Chip: React.ComponentType<any>;
  Host: React.ComponentType<any>;
  TextInput: React.ComponentType<any>;
};

function loadSwiftUi(): SwiftUiBundle | null {
  if (!NativeModulesProxy?.ExpoUI) {
    return null;
  }

  try {
    const swift = require('@expo/ui/swift-ui');
    const modifiers = require('@expo/ui/swift-ui/modifiers');

    return {
      Button: swift.Button,
      Host: swift.Host,
      SecureField: swift.SecureField,
      TextField: swift.TextField,
      buttonStyle: modifiers.buttonStyle,
      controlSize: modifiers.controlSize,
      disabledModifier: modifiers.disabled,
      textFieldStyle: modifiers.textFieldStyle,
      tint: modifiers.tint,
    };
  } catch {
    return null;
  }
}

function loadComposeUi(): ComposeUiBundle | null {
  if (!NativeModulesProxy?.ExpoUI) {
    return null;
  }

  try {
    const compose = require('@expo/ui/jetpack-compose');

    return {
      Button: compose.Button,
      Chip: compose.Chip,
      Host: compose.Host,
      TextInput: compose.TextInput,
    };
  } catch {
    return null;
  }
}

const swiftUi = loadSwiftUi();
const composeUi = loadComposeUi();

export const NativeButton = memo(function NativeButton({
  label,
  onPress,
  disabled,
  tone = 'primary',
}: NativeButtonProps) {
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);
  const toneColor = getToneColor(theme, tone);

  if (Platform.OS === 'ios' && swiftUi) {
    const Host = swiftUi.Host;
    const Button = swiftUi.Button;
    return (
      <Host matchContents>
        <Button
          label={label}
          onPress={onPress}
          modifiers={[
            swiftUi.buttonStyle(tone === 'secondary' ? 'bordered' : 'borderedProminent'),
            swiftUi.controlSize('large'),
            swiftUi.tint(toneColor),
            swiftUi.disabledModifier(Boolean(disabled)),
          ]}
        />
      </Host>
    );
  }

  if (Platform.OS === 'android' && composeUi) {
    const Host = composeUi.Host;
    const Button = composeUi.Button;
    return (
      <Host matchContents>
        <Button
          onPress={onPress}
          variant={tone === 'secondary' ? 'outlined' : 'elevated'}
          color={toneColor}
          disabled={disabled}
        >
          {label}
        </Button>
      </Host>
    );
  }

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      className="rounded-xl px-4 py-3"
      style={{
        backgroundColor: tone === 'secondary' ? theme.cardMuted : toneColor,
        borderColor: tone === 'secondary' ? theme.outline : toneColor,
        borderWidth: tone === 'secondary' ? 1 : 0,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text
        className="text-center font-semibold"
        style={{ color: tone === 'secondary' ? theme.text : theme.textOnPrimary }}
      >
        {label}
      </Text>
    </Pressable>
  );
});

export const NativeInput = memo(function NativeInput({
  inputKey,
  defaultValue,
  placeholder,
  secureTextEntry,
  keyboardType = 'default',
  onChangeText,
}: NativeInputProps) {
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);

  if (Platform.OS === 'ios' && swiftUi) {
    const Host = swiftUi.Host;
    const SecureField = swiftUi.SecureField;
    const TextField = swiftUi.TextField;
    return (
      <Host matchContents>
        {secureTextEntry ? (
          <SecureField
            key={inputKey}
            defaultValue={defaultValue}
            placeholder={placeholder}
            keyboardType={keyboardType}
            onChangeText={onChangeText}
            modifiers={[swiftUi.textFieldStyle('roundedBorder')]}
          />
        ) : (
          <TextField
            key={inputKey}
            defaultValue={defaultValue}
            placeholder={placeholder}
            keyboardType={keyboardType}
            onChangeText={onChangeText}
            modifiers={[swiftUi.textFieldStyle('roundedBorder')]}
          />
        )}
      </Host>
    );
  }

  if (Platform.OS === 'android' && composeUi) {
    const Host = composeUi.Host;
    const NativeTextInput = composeUi.TextInput;
    return (
      <Host matchContents>
        <View
          className="gap-2 px-4 py-3"
          style={{
            borderRadius: theme.androidInputRadius,
            borderColor: theme.border,
            borderWidth: 1,
            backgroundColor: theme.inputBackground,
          }}
        >
          {placeholder ? <Text className="text-xs font-medium" style={{ color: theme.textMuted }}>{placeholder}</Text> : null}
          <NativeTextInput
            key={inputKey}
            defaultValue={defaultValue}
            keyboardType={secureTextEntry ? 'default' : keyboardType}
            onChangeText={onChangeText}
          />
        </View>
      </Host>
    );
  }

  return (
    <View
      className="px-4 py-3"
      style={{
        borderRadius: theme.androidInputRadius,
        borderColor: theme.border,
        borderWidth: 1,
        backgroundColor: theme.inputBackground,
      }}
    >
      {placeholder ? <Text className="mb-1 text-xs font-medium" style={{ color: theme.textMuted }}>{placeholder}</Text> : null}
      <TextInput
        key={inputKey}
        className="rounded-lg px-3 py-2"
        style={{ borderColor: theme.border, borderWidth: 1, color: theme.text, backgroundColor: theme.background }}
        defaultValue={defaultValue}
        secureTextEntry={Boolean(secureTextEntry)}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
      />
    </View>
  );
});

export const NativeChoiceChip = memo(function NativeChoiceChip({
  label,
  selected,
  onPress,
}: NativeChoiceChipProps) {
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);

  if (Platform.OS === 'ios' && swiftUi) {
    const Host = swiftUi.Host;
    const Button = swiftUi.Button;
    return (
      <Host matchContents>
        <Button
          onPress={onPress}
          label={label}
          modifiers={[
            swiftUi.buttonStyle(selected ? 'borderedProminent' : 'bordered'),
            swiftUi.tint(selected ? theme.primary : theme.outline),
          ]}
        />
      </Host>
    );
  }

  if (Platform.OS === 'android' && composeUi) {
    const Host = composeUi.Host;
    const Chip = composeUi.Chip;
    return (
      <Host matchContents>
        <Chip variant="filter" label={label} selected={selected} onPress={onPress} />
      </Host>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      className="rounded-xl px-4 py-3"
      style={{
        borderColor: selected ? theme.primary : theme.border,
        backgroundColor: selected ? theme.primaryContainer : theme.card,
        borderWidth: 1,
      }}
    >
      <Text className={selected ? 'font-semibold' : ''} style={{ color: selected ? theme.primary : theme.textMuted }}>
        {label}
      </Text>
    </Pressable>
  );
});

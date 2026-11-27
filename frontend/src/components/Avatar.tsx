import React from 'react';
import { Image, ImageStyle, StyleProp, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/colors';

type Props = {
  name: string;
  uri?: string;
  size: number;
  style?: StyleProp<ImageStyle>;
};

export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]!.toUpperCase())
    .join('');

/** Foto do usuário, ou as iniciais do nome quando ainda não há foto. */
export function Avatar({ name, uri, size, style }: Props) {
  const shape = { width: size, height: size, borderRadius: size / 2 };

  if (uri) return <Image source={{ uri }} style={[shape, style]} accessibilityLabel={name} />;

  return (
    <View style={[styles.placeholder, shape, style as object]} accessibilityLabel={name}>
      <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initialsOf(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  initials: { color: Colors.white, fontWeight: '800' },
});

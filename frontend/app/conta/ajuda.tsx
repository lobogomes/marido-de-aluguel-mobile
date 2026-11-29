import React, { useState } from 'react';
import { Alert, Linking, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { LINKS } from '../../src/constants/links';
import { ModalHeader } from '../../src/components/ModalHeader';
import { FAQ } from '../../src/constants/faq';

/** Perguntas frequentes e contato com o suporte. */
export default function AjudaScreen() {
  const [open, setOpen] = useState<number | null>(null);

  async function openLink(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Não foi possível abrir', `Fale com a gente pelo e-mail ${LINKS.supportEmail}.`);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ModalHeader title="Central de ajuda" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>Perguntas frequentes</Text>
        <View style={styles.card}>
          {FAQ.map((item, i) => {
            const expanded = open === i;
            return (
              <View key={item.question} style={i > 0 && styles.divider}>
                <TouchableOpacity
                  style={styles.question}
                  onPress={() => setOpen(expanded ? null : i)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                >
                  <Text style={styles.questionText}>{item.question}</Text>
                  <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
                {expanded ? <Text style={styles.answer}>{item.answer}</Text> : null}
              </View>
            );
          })}
        </View>

        <Text style={styles.section}>Fale com a gente</Text>
        <View style={styles.card}>
          {LINKS.supportWhatsapp ? (
            <TouchableOpacity style={styles.contact} onPress={() => openLink(`https://wa.me/${LINKS.supportWhatsapp}`)}>
              <Ionicons name="logo-whatsapp" size={22} color={Colors.success} />
              <Text style={styles.contactText}>WhatsApp</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[styles.contact, LINKS.supportWhatsapp ? styles.divider : null]}
            onPress={() => openLink(`mailto:${LINKS.supportEmail}`)}
          >
            <Ionicons name="mail-outline" size={22} color={Colors.primary} />
            <View>
              <Text style={styles.contactText}>E-mail</Text>
              <Text style={styles.contactSub}>{LINKS.supportEmail}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 10, paddingBottom: 40 },
  section: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', marginTop: 8 },
  card: { backgroundColor: Colors.white, borderRadius: 16, paddingHorizontal: 18 },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  question: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  questionText: { flex: 1, fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  answer: { fontSize: 14, color: Colors.textSecondary, lineHeight: 21, paddingBottom: 16 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  contactText: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  contactSub: { fontSize: 13, color: Colors.textSecondary },
});

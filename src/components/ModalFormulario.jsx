import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { colores, contenidoPantalla, espacio, tipografia } from '../tema';
import Boton from './Boton';

export default function ModalFormulario({ titulo, ocupado, alCerrar, children }) {
  return (
    <Modal visible animationType="slide" onRequestClose={() => { if (!ocupado) alCerrar(); }}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: colores.fondo }}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={{ ...contenidoPantalla, flexDirection: 'row', alignItems: 'center', gap: espacio.m }}>
              <Text accessibilityRole="header" style={[tipografia.seccion, { flex: 1, color: colores.texto }]}>{titulo}</Text>
              <Boton variante="texto" texto="Cerrar" deshabilitado={ocupado} alPresionar={alCerrar} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...contenidoPantalla, gap: espacio.l, paddingBottom: espacio.xxl }}>
              {children}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

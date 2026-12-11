import { router } from 'expo-router';
import NotificacionesPush from '../screens/NotificacionesPush';
export default function Notificaciones() {
 return <NotificacionesPush alAbrirPedido={(pedido) => router.push(`/pedido/${pedido.id}`)} />;
}

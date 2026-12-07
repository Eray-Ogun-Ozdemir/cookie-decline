import type { Locale } from './types';

export const es: Locale = {
  reject: [
    'Rechazar todo', 'Rechazar todas', 'Rechazar todas las cookies', 'Rechazar cookies', 'Rechazar las cookies',
    'Rechazar cookies opcionales', 'Rechazar opcionales', 'Rechazar cookies no esenciales', 'Rechazar cookies no necesarias',
    'Continuar sin aceptar', 'Solo cookies necesarias', 'Solo las cookies necesarias', 'Solo cookies esenciales',
    'Solo cookies técnicas', 'Usar solo cookies necesarias',
    'Aceptar solo cookies necesarias', 'Aceptar solo las cookies necesarias', 'Aceptar solo las necesarias',
    'Permitir solo cookies necesarias', 'Permitir solo cookies esenciales', 'Permitir solo cookies técnicas',
  ],
  platformReject: ['Rechazar', 'Denegar', 'No acepto'],
  manage: [
    'Configurar cookies', 'Configurar cookies sin aceptar', 'Configurar', 'Configuración de cookies',
    'Ajustes de cookies', 'Ir a la configuración de las cookies',
    'Gestionar opciones', 'Gestionar preferencias', 'Gestionar cookies', 'Administrar opciones', 'Administrar preferencias',
    'Preferencias', 'Preferencias de cookies', 'Personalizar',
  ],
  platformManage: ['Ver preferencias', 'Saber más y personalizar', 'Configurar o rechazar'],
  moreOptions: ['Más opciones'],
  save: [
    'Guardar preferencias', 'Guardar mis preferencias', 'Guardar configuración', 'Guardar selección',
    'Guardar ajustes', 'Guardar y salir', 'Confirmar mis preferencias', 'Confirmar mis elecciones',
    'Confirmar selección', 'Confirmar opciones', 'Permitir la selección', 'Permitir las cookies seleccionadas',
    'Aceptar selección',
    'Guardar y continuar',
  ],
  dismiss: ['Más tarde', 'Ahora no', 'No gracias', 'No, gracias', 'Rechazar notificaciones', 'Bloquear notificaciones'],

  cookie: /\bcookie\w*\b/,
  notification: /notificacion/,
  permission: /permitir|permiso|suscri/,

  optOut: /\boponer|oposicion|\bno (vender|compartir|permitir)/,
  nonEssential: /\bno\W(son )?(estrictamente )?(necesari|esencial|obligatori|imprescindible|tecnic)/,
  necessary: /\b(necesari|esencial|obligatori|imprescindible|cookies tecnicas)/,
  optional: /publicidad|publicitari|marketing|analitic|analisis|estadistic|rendimiento|personaliza|funcional|preferencia|redes sociales|interes legitimo|geolocaliza|ubicacion|segmentacion|opcional|experiencia|medicion/,
};

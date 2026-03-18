# **Especificación de Requerimientos de Software (SRS)**

## **DespertadorApp — v1.0**

**Proyecto:** DespertadorApp  
 **Plataforma de desarrollo:** Antigravity  
 **Versión del documento:** 1.0  
 **Fecha:** Marzo 2026  
 **Estado:** Borrador inicial

---

## **Tabla de Contenidos**

1. [Introducción](https://claude.ai/chat/e03757e1-7ffb-4a3d-abe0-3499504f7163#1-introducci%C3%B3n)  
2. [Descripción General del Sistema](https://claude.ai/chat/e03757e1-7ffb-4a3d-abe0-3499504f7163#2-descripci%C3%B3n-general-del-sistema)  
3. [Requisitos Funcionales](https://claude.ai/chat/e03757e1-7ffb-4a3d-abe0-3499504f7163#3-requisitos-funcionales)  
4. [Requisitos No Funcionales](https://claude.ai/chat/e03757e1-7ffb-4a3d-abe0-3499504f7163#4-requisitos-no-funcionales)  
5. [Flujo de Usuario](https://claude.ai/chat/e03757e1-7ffb-4a3d-abe0-3499504f7163#5-flujo-de-usuario)  
6. [Requisitos Técnicos Específicos de Antigravity](https://claude.ai/chat/e03757e1-7ffb-4a3d-abe0-3499504f7163#6-requisitos-t%C3%A9cnicos-espec%C3%ADficos-de-antigravity)  
7. [Restricciones y Suposiciones](https://claude.ai/chat/e03757e1-7ffb-4a3d-abe0-3499504f7163#7-restricciones-y-suposiciones)  
8. [Glosario](https://claude.ai/chat/e03757e1-7ffb-4a3d-abe0-3499504f7163#8-glosario)

---

## **1\. Introducción**

### **1.1 Propósito**

Este documento define los requisitos funcionales y no funcionales de **DespertadorApp**, una aplicación móvil de despertador con interfaz minimalista en modo oscuro, desarrollada en la plataforma **Antigravity**. Está dirigido al equipo de desarrollo, diseño y stakeholders del proyecto.

### **1.2 Alcance**

DespertadorApp permite a los usuarios configurar alarmas con hora, días de la semana, tono de audio local y reproducción opcional de vídeo de YouTube. La app está optimizada para uso nocturno, priorizando la comodidad visual y la facilidad de uso con una sola mano.

### **1.3 Definición del Producto**

* **Tipo de aplicación:** Aplicación móvil nativa (iOS / Android) desarrollada con Antigravity.  
* **Audiencia objetivo:** Usuarios que buscan una experiencia de despertador sencilla, sin distracciones y visualmente cómoda para el entorno nocturno.  
* **Idioma por defecto de la UI:** Español (localizable).

### **1.4 Referencias**

* Guía de permisos de Android (SCHEDULE\_EXACT\_ALARM, READ\_EXTERNAL\_STORAGE, INTERNET)  
* Documentación de la YouTube IFrame Player API  
* Guía de estilos Material Design 3 — Dark Theme  
* Documentación oficial de Antigravity

---

## **2\. Descripción General del Sistema**

### **2.1 Perspectiva del Producto**

DespertadorApp es una aplicación standalone que no depende de servicios de backend propios. Toda la información de alarmas se almacena localmente en el dispositivo. La única dependencia de red es la carga de vídeos de YouTube.

### **2.2 Funcionalidades Principales**

| \# | Funcionalidad | Prioridad |
| ----- | ----- | ----- |
| F-01 | Listado de alarmas ordenadas por hora | Alta |
| F-02 | Creación, edición y eliminación de alarmas | Alta |
| F-03 | Configuración de hora en formato 24h | Alta |
| F-04 | Selección de días de la semana | Alta |
| F-05 | Selector de tono de audio/vídeo local | Alta |
| F-06 | Integración de reproducción de YouTube | Media |
| F-07 | Activación / desactivación rápida de alarmas | Alta |
| F-08 | Notificación y pantalla de alarma activa | Alta |

### **2.3 Usuarios y Roles**

| Rol | Descripción |
| ----- | ----- |
| Usuario final | Persona que configura y gestiona sus alarmas desde la app |

La app es de un único usuario por dispositivo; no se contemplan cuentas ni sincronización en la nube en v1.0.

### **2.4 Entorno de Operación**

* **Sistemas operativos:** Android 10+ / iOS 15+  
* **Conectividad:** Puede operar offline; requiere conexión a internet únicamente para reproducir vídeos de YouTube.  
* **Permisos del dispositivo:** Almacenamiento, alarmas exactas, notificaciones, internet.

---

## **3\. Requisitos Funcionales**

### **3.1 Pantalla Principal — Lista de Alarmas**

#### **RF-01: Visualización de la lista de alarmas**

* La pantalla principal mostrará todas las alarmas configuradas, **ordenadas de menor a mayor hora del día** (00:00 → 23:59).  
* Cada ítem de la lista mostrará como mínimo:  
  * Hora de la alarma (formato HH:MM, 24h).  
  * Días de la semana activos (abreviaturas: L M X J V S D).  
  * Nombre o etiqueta de la alarma (si aplica).  
  * Estado activada / desactivada (toggle).  
* Si no hay alarmas configuradas, se mostrará un estado vacío con un mensaje y un botón de acción principal para crear la primera alarma.

#### **RF-02: Añadir alarma**

* Existirá un botón flotante (FAB) o equivalente siempre visible para acceder al formulario de creación de alarma.  
* Al pulsar, se abrirá la pantalla de configuración de alarma en modo creación.

#### **RF-03: Editar alarma**

* Cada ítem de la lista contará con un botón o acción de edición (icono o deslizamiento lateral).  
* Al activarlo, se abrirá la pantalla de configuración de alarma en modo edición con los datos precargados.

#### **RF-04: Eliminar alarma**

* El usuario podrá eliminar una alarma desde el ítem de la lista.  
* La eliminación solicitará una confirmación mediante diálogo modal antes de ejecutarse.  
* Acciones de eliminación disponibles:  
  * Botón de eliminar explícito en la vista de edición.  
  * Gesto de deslizamiento lateral (swipe-to-delete) en la lista.

#### **RF-05: Activar / desactivar alarma**

* Cada ítem dispondrá de un toggle que permite activar o desactivar la alarma sin necesidad de entrar al modo edición.  
* El cambio de estado es inmediato y se refleja visualmente.

---

### **3.2 Pantalla de Configuración de Alarma**

#### **RF-06: Selección de hora (obligatorio)**

* El campo de hora usará **formato 24 horas** (00:00 – 23:59).  
* Se mostrará mediante un selector tipo time-picker nativo o un componente personalizado de ruedas (scroll picker).  
* No se admite formato AM/PM.

#### **RF-07: Selección de días de la semana (obligatorio)**

* El usuario seleccionará uno o más días mediante **selección múltiple**.  
* Los días disponibles son: Lunes (L), Martes (M), Miércoles (X), Jueves (J), Viernes (V), Sábado (S), Domingo (D).  
* Se mostrará como una fila de chips o botones de toggle individuales.  
* **Al menos un día debe estar seleccionado** para poder guardar la alarma.  
* Opción rápida "Todos los días" y "Laborables (L–V)".

#### **RF-08: Selector de tono de alarma (obligatorio)**

* El usuario podrá elegir un archivo de audio o vídeo local del dispositivo como tono de alarma.  
* Formatos de audio soportados: `.mp3`, `.wav`, `.m4a`.  
* Formatos de vídeo soportados: `.mp4` (se extraerá el audio para la reproducción como tono).  
* El selector abrirá el explorador de archivos del sistema (file picker nativo).  
* Se mostrará el nombre del archivo seleccionado en el formulario.  
* Existirá una previsualización (botón de play/stop) para escuchar el tono antes de guardar.  
* Si no se selecciona ningún archivo, se usará el tono por defecto del sistema como fallback.

#### **RF-09: Reproducción de vídeo de YouTube (opcional)**

* El formulario incluirá un campo de texto para pegar la **URL de un vídeo de YouTube**.  
* Existirá un toggle (activado / desactivado) para habilitar o deshabilitar esta funcionalidad de forma independiente.  
* Comportamiento cuando está activado:  
  * Al dispararse la alarma, se lanzará el vídeo de YouTube configurado en pantalla completa dentro de la app (usando el componente WebView o YouTube Player API).  
  * El vídeo comenzará a reproducirse automáticamente con audio.  
* Validación de URL:  
  * El campo validará que la URL sea una URL válida de YouTube (`youtube.com/watch?v=` o `youtu.be/`).  
  * Se mostrará un mensaje de error si la URL no es válida al intentar guardar.  
* Si no hay conexión a internet cuando suena la alarma y el vídeo de YouTube está activado:  
  * Se reproducirá únicamente el tono local.  
  * Se mostrará un aviso no bloqueante ("Sin conexión — reproduciendo tono local").

#### **RF-10: Guardar / cancelar alarma**

* El formulario dispondrá de un botón **Guardar** y un botón **Cancelar**.  
* El botón Guardar estará deshabilitado hasta que todos los campos obligatorios (hora \+ días \+ tono) estén completos.  
* Al cancelar, se descartarán los cambios y se regresará a la lista sin modificar nada.

---

### **3.3 Pantalla de Alarma Activa (Alarma Sonando)**

#### **RF-11: Pantalla de alarma en ejecución**

* Cuando una alarma se dispara, se mostrará una pantalla de pantalla completa (full-screen intent en Android / notificación de alarma en iOS) que incluirá:  
  * Hora actual en grande.  
  * Nombre / etiqueta de la alarma (si existe).  
  * Botón prominente **"Apagar"** para detener la alarma.  
  * Botón **"Posponer"** (snooze) configurable (valor por defecto: 5 minutos).  
* Si el vídeo de YouTube está configurado y activo:  
  * Se mostrará el reproductor de YouTube en la misma pantalla.  
  * El reproductor iniciará automáticamente.

#### **RF-12: Comportamiento de la alarma**

* La alarma se dispara aunque el dispositivo esté en silencio (modo no molestar puede requerir permiso adicional).  
* Si la app está en segundo plano o el dispositivo está bloqueado, la alarma se activará igualmente.  
* Tiempo máximo de sonido sin interacción del usuario: **10 minutos**, tras los cuales la alarma se apagará automáticamente.

---

## **4\. Requisitos No Funcionales**

### **4.1 Interfaz de Usuario (UI)**

#### **RNF-01: Dark Theme obligatorio**

* La interfaz **siempre operará en modo oscuro** (dark theme). No se ofrecerá modo claro en v1.0.  
* Paleta de colores base:

| Elemento | Color Hex sugerido |
| ----- | ----- |
| Fondo principal | `#0D0D0D` |
| Fondo de tarjetas / ítems | `#1A1A1A` |
| Texto primario | `#FFFFFF` |
| Texto secundario | `#9E9E9E` |
| Acento / color de acción | `#BB86FC` (violeta Material Dark) |
| Destructivo (eliminar) | `#CF6679` |
| Toggle activo | `#BB86FC` |
| Toggle inactivo | `#3C3C3C` |

* El brillo de la interfaz no deberá exceder el 30% de luminosidad promedio para no molestar la vista en entornos oscuros.

#### **RNF-02: Diseño minimalista**

* La UI seguirá principios de diseño minimalista:  
  * Tipografía clara y legible (mínimo 16sp para texto de contenido, 32sp para la hora).  
  * Espaciado generoso entre elementos.  
  * Íconos reconocibles y sin sobrecarga visual.  
  * Sin animaciones innecesarias o distractoras; transiciones suaves de máximo 300ms.

#### **RNF-03: Accesibilidad**

* Todos los elementos interactivos tendrán un área de toque mínima de **48x48dp**.  
* Contraste de texto sobre fondo mínimo de **4.5:1** (WCAG AA).  
* Compatibilidad con lectores de pantalla (TalkBack / VoiceOver).

---

### **4.2 Experiencia de Usuario (UX)**

#### **RNF-04: Usabilidad nocturna**

* La app debe poder operarse **con una sola mano** en dispositivos de hasta 6.7".  
* Los botones de acción principales (añadir, guardar, apagar alarma) estarán ubicados en la zona inferior de la pantalla (zona de alcance del pulgar).  
* Sin modales innecesarios ni flujos de configuración de más de 3 pasos.

#### **RNF-05: Tiempo de respuesta percibido**

* Las acciones del usuario (toggle, eliminar, guardar) deben tener feedback visual en menos de **100ms**.  
* La apertura del formulario de creación/edición de alarma no debe superar **300ms**.

#### **RNF-06: Curva de aprendizaje**

* Un usuario nuevo debe ser capaz de crear su primera alarma en **menos de 60 segundos** sin necesidad de instrucciones externas.

---

### **4.3 Rendimiento**

#### **RNF-07: Precisión de la alarma**

* Las alarmas deben dispararse con una precisión de **± 1 segundo** respecto a la hora configurada.  
* Se utilizarán alarmas exactas del sistema operativo (`AlarmManager.setExact()` en Android, `UNUserNotificationCenter` en iOS).

#### **RNF-08: Consumo de recursos**

* La app en segundo plano no debe consumir más de **2% de CPU** ni más de **30 MB de RAM** en estado de espera.  
* La carga del vídeo de YouTube no debe retrasarse más de **3 segundos** en una conexión de 4G estándar.

#### **RNF-09: Almacenamiento**

* El almacenamiento de datos de alarmas (SQLite / base de datos local) no deberá superar **5 MB** para hasta 100 alarmas configuradas.

---

### **4.4 Permisos del Sistema**

#### **RNF-10: Permisos requeridos**

| Permiso | Plataforma | Justificación |
| ----- | ----- | ----- |
| `SCHEDULE_EXACT_ALARM` | Android 12+ | Disparar alarmas en hora exacta |
| `USE_EXACT_ALARM` | Android 13+ | Alarmas de reloj sin aprobación adicional |
| `RECEIVE_BOOT_COMPLETED` | Android | Restaurar alarmas tras reinicio del dispositivo |
| `WAKE_LOCK` | Android | Despertar pantalla al disparar la alarma |
| `READ_MEDIA_AUDIO` / `READ_EXTERNAL_STORAGE` | Android | Acceder a archivos de audio locales |
| `READ_MEDIA_VIDEO` | Android 13+ | Acceder a archivos de vídeo locales (.mp4) |
| `INTERNET` | Android / iOS | Cargar vídeos de YouTube |
| `POST_NOTIFICATIONS` | Android 13+ | Mostrar notificación de alarma |
| Notificaciones locales | iOS | Disparar alarmas en iOS |
| Acceso a librería de medios | iOS | Seleccionar archivos de audio/vídeo |

#### **RNF-11: Flujo de solicitud de permisos**

* Los permisos se solicitarán **de forma contextual** (justo antes de que sean necesarios), nunca todos en el primer arranque.  
* Si el usuario deniega un permiso crítico (alarmas exactas, almacenamiento), la app mostrará un diálogo explicativo con un botón "Ir a Ajustes".

---

### **4.5 Fiabilidad y Disponibilidad**

#### **RNF-12: Persistencia de alarmas**

* Las alarmas deben sobrevivir a:  
  * Cierre forzado de la app.  
  * Reinicio del dispositivo.  
  * Actualización de la app.  
* Se utilizará un servicio en segundo plano (BroadcastReceiver en Android) para restablecer alarmas tras el reinicio.

#### **RNF-13: Tasa de error**

* La tasa de fallos al disparar alarmas configuradas correctamente no debe superar el **0.1%**.

---

## **5\. Flujo de Usuario**

### **5.1 Flujo Principal: Crear una alarma**

┌─────────────────────────────────────────────────────────────────────────────┐  
│ PANTALLA PRINCIPAL (Lista de Alarmas)                                       │  
│                                                                             │  
│  \[Ícono app\] DespertadorApp                           \[⚙ Ajustes\]          │  
│  ──────────────────────────────────────────────────────────────────         │  
│  07:30   L M X J V ─────────────────────────── \[Toggle ON \]  \[✏\]          │  
│  09:00   S D ───────────────────────────────── \[Toggle OFF\]  \[✏\]          │  
│  ──────────────────────────────────────────────────────────────────         │  
│                                                                             │  
│                              \[+ Nueva alarma\]  ← FAB                       │  
└─────────────────────────────────────────────────────────────────────────────┘  
                    │  
                    │ Usuario pulsa \[+ Nueva alarma\]  
                    ▼  
┌─────────────────────────────────────────────────────────────────────────────┐  
│ PANTALLA DE CONFIGURACIÓN (Crear Alarma)                                    │  
│                                                                             │  
│  ← Cancelar                Nueva Alarma              Guardar →              │  
│  ──────────────────────────────────────────────────────────────────         │  
│                                                                             │  
│  HORA                                                                       │  
│  ┌──────────────────────────────────────┐                                   │  
│  │         \[ 07 \]  :  \[ 30 \]           │  ← Rueda / time picker            │  
│  └──────────────────────────────────────┘                                   │  
│                                                                             │  
│  DÍAS DE LA SEMANA                                                          │  
│  \[ L \]  \[ M \]  \[ X \]  \[ J \]  \[ V \]  \[ S \]  \[ D \]                          │  
│                          ↑ chips seleccionables                             │  
│  Laborables (L–V)   |   Todos los días                                      │  
│                                                                             │  
│  TONO DE ALARMA                                                             │  
│  ┌──────────────────────────────────────────────────┐                       │  
│  │  🎵  alarma\_manana.mp3                \[▶ Preview\] │  ← Archivo local     │  
│  └──────────────────────────────────────────────────┘                       │  
│  \[ Buscar archivo de audio/vídeo \]                                          │  
│                                                                             │  
│  VÍDEO DE YOUTUBE AL DESPERTAR                        \[Toggle OFF\]         │  
│  ┌──────────────────────────────────────────────────┐                       │  
│  │  https://youtube.com/watch?v=...                 │  ← Pegar URL         │  
│  └──────────────────────────────────────────────────┘                       │  
│  (Disponible al activar el toggle)                                          │  
│                                                                             │  
│  ──────────────────────────────────────────────────────────────────         │  
│                   \[ GUARDAR ALARMA \]  ← botón primario                      │  
└─────────────────────────────────────────────────────────────────────────────┘  
                    │  
                    │ Usuario pulsa \[Guardar\]  
                    ▼  
         Alarma guardada → volver a lista (alarma añadida y ordenada)

---

### **5.2 Flujo: Alarma Sonando**

(Hora configurada alcanzada)  
         │  
         ▼  
┌─────────────────────────────────────────────────────────────────────────────┐  
│ PANTALLA ALARMA ACTIVA (Pantalla completa / sobre la pantalla de bloqueo)  │  
│                                                                             │  
│                         07:30                                               │  
│                      Lunes, 17 marzo                                        │  
│                                                                             │  
│  ┌──────────────────────────────────────────────────────────┐               │  
│  │                                                          │               │  
│  │           \[  Reproductor YouTube (si activo)  \]         │               │  
│  │                                                          │               │  
│  └──────────────────────────────────────────────────────────┘               │  
│                                                                             │  
│               \[ POSPONER 5 min \]       \[ APAGAR \]                          │  
│                                                                             │  
└─────────────────────────────────────────────────────────────────────────────┘  
         │                           │  
         │ POSPONER                  │ APAGAR  
         ▼                           ▼  
  Alarma suena de          Alarma detenida  
  nuevo en 5 min           → volver a estado normal

---

### **5.3 Flujo: Editar o Eliminar Alarma**

Lista de alarmas  
│  
├── Usuario pulsa \[✏ Editar\] en un ítem  
│         ▼  
│   Pantalla de configuración (datos precargados)  
│         │  
│         ├── Guardar cambios → lista actualizada  
│         ├── Cancelar → lista sin cambios  
│         └── \[Eliminar alarma\] → Diálogo de confirmación  
│                   │  
│                   ├── Confirmar → alarma eliminada, volver a lista  
│                   └── Cancelar → volver al formulario  
│  
└── Usuario hace swipe-left en un ítem  
          ▼  
    Botón \[Eliminar\] rojo  
          │  
          └── Tap → Diálogo de confirmación → eliminar o cancelar

---

## **6\. Requisitos Técnicos Específicos de Antigravity**

### **6.1 Plataforma y Framework**

#### **RT-01: Versión de Antigravity**

* El proyecto se desarrollará usando la versión estable más reciente de **Antigravity** disponible al inicio del desarrollo.  
* Se usará el target de compilación **multiplataforma (Android \+ iOS)** de Antigravity.

#### **RT-02: Estructura del proyecto**

* El proyecto seguirá la arquitectura recomendada por Antigravity para aplicaciones móviles:  
  * Separación clara entre lógica de negocio (servicios de alarma) y capa de presentación (pantallas).  
  * Gestión de estado centralizada mediante el gestor de estado nativo de Antigravity.

---

### **6.2 Almacenamiento Local**

#### **RT-03: Base de datos de alarmas**

* Se utilizará el módulo de persistencia local de Antigravity (SQLite embebido o equivalente) para almacenar las alarmas.  
* Esquema de la tabla `alarms`:

CREATE TABLE alarms (  
  id            TEXT PRIMARY KEY,       \-- UUID v4  
  hour          INTEGER NOT NULL,       \-- 0–23  
  minute        INTEGER NOT NULL,       \-- 0–59  
  days          TEXT NOT NULL,          \-- JSON array: \["MON","TUE",...\]  
  tone\_path     TEXT,                   \-- Ruta local del archivo de tono  
  tone\_name     TEXT,                   \-- Nombre mostrable del archivo  
  youtube\_url   TEXT,                   \-- URL del vídeo de YouTube (nullable)  
  youtube\_active INTEGER DEFAULT 0,    \-- 0 \= inactivo, 1 \= activo  
  is\_active     INTEGER DEFAULT 1,     \-- 0 \= desactivada, 1 \= activada  
  label         TEXT,                   \-- Etiqueta opcional  
  snooze\_min    INTEGER DEFAULT 5,      \-- Minutos de snooze  
  created\_at    TEXT NOT NULL,          \-- ISO 8601 timestamp  
  updated\_at    TEXT NOT NULL           \-- ISO 8601 timestamp  
);

---

### **6.3 Módulos y Plugins de Antigravity**

#### **RT-04: Módulo de alarmas del sistema**

* Se integrará el módulo nativo de Antigravity para programar alarmas exactas del sistema operativo.  
* En Android: wrapper sobre `AlarmManager.setExactAndAllowWhileIdle()`.  
* En iOS: wrapper sobre `UNUserNotificationCenter` con `UNCalendarNotificationTrigger`.

#### **RT-05: Módulo de acceso a archivos**

* Se usará el módulo de **file picker** de Antigravity para acceder al almacenamiento del dispositivo.  
* Filtro por extensiones: `.mp3`, `.wav`, `.m4a`, `.mp4`.  
* El módulo devolverá la ruta absoluta del archivo seleccionado y su nombre de visualización.

#### **RT-06: Módulo de reproducción de audio**

* Se utilizará el módulo de audio de Antigravity para reproducir los tonos locales seleccionados.  
* El módulo debe soportar reproducción en bucle (loop) mientras la alarma está activa.  
* Debe funcionar aunque el dispositivo esté en modo silencio (requiere canal de notificación de alarma en Android).

#### **RT-07: Módulo WebView / YouTube Player**

* Para la reproducción de vídeos de YouTube se utilizará el módulo WebView de Antigravity.  
* Se integrará la **YouTube IFrame Player API** dentro del WebView.  
* El reproductor debe iniciar automáticamente (`autoplay`) al cargarse.  
* Considerar limitaciones de `autoplay` en iOS (requiere interacción del usuario en algunos casos; documentar comportamiento esperado).

#### **RT-08: Módulo de notificaciones**

* Las notificaciones de alarma usarán el módulo de notificaciones locales de Antigravity.  
* Canal de notificación en Android: `ALARM_CHANNEL` con importancia `IMPORTANCE_HIGH` y `lockscreenVisibility = VISIBILITY_PUBLIC`.  
* La notificación debe incluir acciones directas: **Apagar** y **Posponer**.

#### **RT-09: Módulo de reinicio (Boot Receiver)**

* Se implementará un receptor de arranque (Boot Receiver) usando el módulo de background tasks de Antigravity para reprogramar todas las alarmas activas tras un reinicio del dispositivo.

---

### **6.4 Navegación y Pantallas**

#### **RT-10: Arquitectura de navegación**

* Se utilizará el sistema de navegación de Antigravity con las siguientes rutas:

| Ruta | Pantalla |
| ----- | ----- |
| `/` | Lista de alarmas (pantalla principal) |
| `/alarm/new` | Formulario de nueva alarma |
| `/alarm/:id/edit` | Formulario de edición de alarma |
| `/alarm/ringing/:id` | Pantalla de alarma activa |

---

### **6.5 Gestión de Estado**

#### **RT-11: Estado global de la app**

* **Estado de la lista de alarmas:** Lista reactiva de objetos `Alarm`, ordenada por hora.  
* **Estado del formulario:** Objeto local de la pantalla de creación/edición, no compartido globalmente.  
* **Estado de alarma activa:** Flag global para saber si hay una alarma sonando actualmente.

---

### **6.6 Pruebas**

#### **RT-12: Estrategia de pruebas en Antigravity**

| Tipo de prueba | Herramienta | Cobertura mínima |
| ----- | ----- | ----- |
| Pruebas unitarias | Test runner de Antigravity | Lógica de ordenamiento, validación de URL YouTube, cálculo de próxima alarma |
| Pruebas de integración | Emulador de Antigravity | Flujo completo de crear → activar → disparar → apagar alarma |
| Pruebas UI (E2E) | Driver de UI de Antigravity | Flujos principales definidos en §5 |
| Pruebas de permisos | Dispositivos físicos (Android/iOS) | Denegación y restauración de permisos |

---

## **7\. Restricciones y Suposiciones**

### **7.1 Restricciones**

* **Sin backend propio:** Toda la lógica y datos residen en el dispositivo. No se implementará sincronización en la nube en v1.0.  
* **Sin cuentas de usuario:** La app no tendrá sistema de login ni autenticación.  
* **YouTube no embebido natively:** La reproducción de YouTube se limita a WebView / IFrame API por las restricciones de la YouTube Terms of Service. No se descargará contenido de YouTube.  
* **Modo oscuro fijo:** No se contempla modo claro en el alcance de v1.0.  
* **Sin reproductor de vídeo fullscreen con descarga:** Los archivos `.mp4` locales se usarán únicamente para extraer su pista de audio como tono; no se reproducirá el vídeo del archivo local.

### **7.2 Suposiciones**

* El usuario tiene instalada una versión de Android 10+ o iOS 15+ en su dispositivo.  
* Los archivos de audio/vídeo a seleccionar como tono residen en el almacenamiento interno o tarjeta SD accesible del dispositivo.  
* Las URLs de YouTube introducidas son públicas y no están restringidas por región.  
* Antigravity dispone de módulos estables para alarm scheduling, file picker, audio playback y WebView.

---

## **8\. Glosario**

| Término | Definición |
| ----- | ----- |
| **Alarma** | Registro configurado por el usuario que define cuándo y cómo debe sonar el despertador |
| **Toggle** | Control de interfaz que alterna entre dos estados (activado / desactivado) |
| **FAB** | Floating Action Button — Botón de acción flotante para la acción principal de la pantalla |
| **Snooze / Posponer** | Acción que retrasa la alarma activa un número fijo de minutos |
| **File picker** | Componente del sistema que permite navegar y seleccionar archivos del dispositivo |
| **WebView** | Componente que renderiza contenido web (HTML/JS) dentro de la app nativa |
| **IFrame API** | API de YouTube que permite embeber y controlar vídeos mediante JavaScript |
| **Dark theme** | Esquema de colores de interfaz con fondos oscuros y texto claro |
| **Boot Receiver** | Receptor nativo de Android que se ejecuta cuando el dispositivo termina de arrancar |
| **Alarma exacta** | Alarma del sistema operativo que se dispara en el momento preciso configurado, sin batching ni diferimiento |
| **DXA / DPI** | Unidades de medida de diseño independientes de la densidad de pantalla |
| **Antigravity** | Plataforma / framework de desarrollo de aplicaciones móviles en la que se desarrollará DespertadorApp |

---

*Fin del documento — SRS DespertadorApp v1.0*  
 *Próxima revisión recomendada: tras la validación del prototipo de baja fidelidad con usuarios.*


# Seña · Reconocimiento entrenable de Lengua de Señas Mexicana (LSM)

**Seña** es una aplicación web interactiva que permite entrenar un vocabulario personal de señas aisladas y convertir los movimientos de las manos en texto en español utilizando la cámara del dispositivo, ejecutando todo el procesamiento de visión artificial localmente en el navegador.

---

## 🛠️ Tecnologías utilizadas

### Frontend y Arquitectura
- **Vue 3 (`^3.5`)**: Framework progresivo de JavaScript utilizando **Composition API** y sintaxis `<script setup>` para modularizar la interfaz y gestionar el estado reactivo (`store.js`).
- **Vite 6 (`^6.2`)**: Entorno de desarrollo y empaquetador de última generación con recarga instantánea (HMR) y optimización de recursos para producción.
- **Tailwind CSS v4 (`@tailwindcss/vite`) + CSS3**: Sistema de estilos combinado con variables CSS, diseño adaptable (Desktop, Tablet y Móvil) y animaciones `@keyframes` para la mano articulada en SVG y las órbitas interactivas.
- **Vue Router 4 (`^4.5`)**: Enrutamiento SPA entre los módulos principales (`Traductor`, `Mi vocabulario` y `Guía de uso`), incluyendo guardias de navegación (`beforeEach`) para evitar interrumpir capturas en curso y apagar la cámara automáticamente al salir del traductor.

### Visión por Computadora e Inteligencia Artificial (Local)
- **MediaPipe Tasks Vision (`0.10.21` — Hand Landmarker)**: Modelo de aprendizaje automático ejecutado en el navegador capaz de detectar hasta **2 manos simultáneamente** y extraer **21 puntos clave tridimensionales (`x, y, z`)** por cada mano, además de identificar si es mano izquierda o derecha (`handedness`).
- **WebAssembly (WASM)**: Motor de ejecución de alto rendimiento (con soporte SIMD y no-SIMD en `public/vendor/wasm`) que permite correr el detector de MediaPipe a velocidad nativa sin necesidad de servidor.
- **Algoritmo clasificador por ejemplos con Dynamic Time Warping (DTW)**: Algoritmo matemático implementado en JavaScript puro (`src/data/recognizer.js`) que compara secuencias temporales de movimiento tolerando variaciones en la velocidad de ejecución de la seña.

### Web APIs Nativas del Navegador
- **Web Workers API (`public/vision-worker.js`)**: Ejecuta la inferencia de MediaPipe en un hilo en segundo plano mediante transferencia de `ImageBitmap`, manteniendo la interfaz y las animaciones fluidas a 60 FPS sin bloqueos.
- **MediaDevices API (`getUserMedia`)**: Acceso seguro al flujo de video de la cámara en tiempo real.
- **HTML5 Canvas 2D API**: Superposición gráfica en tiempo real de las conexiones y articulaciones de las manos sobre el video.
- **Web Storage API (`localStorage`)**: Persistencia local del vocabulario entrenado en el navegador (`sena-lsm-vocabulary-v1`).
- **FileReader, Blob & Clipboard API**: Importación y exportación de respaldos del vocabulario en formato `.json`, descarga de transcripciones en `.txt` y copiado rápido al portapapeles.

---

## ⚙️ ¿Cómo funciona?

El funcionamiento de **Seña** se divide en **5 etapas técnicas**:

### 1. Captura de video y detección en segundo plano
1. Al pulsar **Activar cámara**, la aplicación solicita permiso de video (`960×600` ideal) e inicializa el Web Worker (`vision-worker.js`), el cual carga el runtime WASM y el modelo `hand_landmarker.task`.
2. Mientras la cámara está activa, un ciclo con `requestAnimationFrame` toma un fotograma cada **~80 ms** (~12.5 FPS de análisis), lo convierte en un `ImageBitmap` y lo transfiere al Worker.
3. El Worker devuelve las coordenadas de los 21 puntos de cada mano detectada y el componente `CameraCard.vue` los dibuja en el `<canvas>` superpuesto.

### 2. Codificación y normalización espacial (`encodeHands`)
Para que el reconocimiento funcione aunque el usuario esté un poco más cerca, más lejos o mueva ligeramente su posición:
- Cada fotograma se transforma en un vector fijo de **134 números** (`FRAME_SIZE = 134`): **67 valores para la mano izquierda** y **67 para la mano derecha**.
- En cada mano se toma la **muñeca (punto 0)** como origen y la distancia hacia el **nudillo medio (punto 9)** como factor de escala (`scale`).
- Los 21 puntos `(x, y, z)` se normalizan con respecto a la muñeca y al tamaño de la mano, acotando los valores en el rango `[-4, 4]`. Así se conserva tanto la **forma de los dedos** como la **trayectoria de la muñeca**.

### 3. Captura guiada y muestreo temporal (`resample`)
1.Tanto al **Entrenar** como al **Reconocer**, se inicia una cuenta regresiva de **3 segundos** de preparación seguida de **2 segundos** de grabación activa.
2. Se valida la calidad de la toma: se exige un mínimo de **12 fotogramas** y que las manos hayan sido visibles en al menos el **80 %** del tiempo de captura.
3. Como la cantidad de fotogramas capturados en 2 segundos puede variar según el dispositivo, la función `resample()` interpola la secuencia para normalizarla siempre a **24 fotogramas uniformes** por muestra.

### 4. Entrenamiento del vocabulario personal
- El usuario comienza con 3 palabras base (**Hola**, **Gracias**, **Ayuda**) y puede añadir hasta **30 palabras personalizadas**.
- Para que una palabra quede **Lista para reconocer**, debe tener al menos **3 ejemplos grabados** (y admite hasta 10 ejemplos para mejorar la robustez).
- Se requieren al menos **2 palabras listas** en el vocabulario para habilitar el botón **Reconocer seña**.

### 5. Clasificación con Dynamic Time Warping (`sequenceDistance` y `classify`)
Cuando el usuario realiza una seña para traducirla a texto:
1. **Distancia por fotograma (`frameDistance`)**: Compara dos fotogramas evaluando la diferencia en la postura de los dedos, la posición de la muñeca, la escala y penalizando fuertemente si en un ejemplo se usó una mano y en otro dos manos.
2. **Alineación temporal (`sequenceDistance` — DTW)**: Usa programación dinámica (*Dynamic Time Warping* con ventana de restricción del 35 %) para alinear los 24 fotogramas de la seña actual con cada ejemplo guardado, permitiendo reconocer la seña aunque se haga un poco más rápido o más lento.
3. **Decisión y rechazo de falsos positivos (`classify`)**:
   - Para cada palabra entrenada, promedia la distancia contra sus **2 ejemplos más cercanos** (*k-NN*).
   - Calcula un **umbral adaptativo** a partir de la variación interna de los propios ejemplos de esa palabra.
   - La seña se acepta **únicamente** si su distancia es menor al umbral (`< threshold`) y además es al menos un **20 % más cercana** que la segunda palabra candidata (`best.distance < second.distance * 0.8`). Si el gesto es ambiguo o desconocido, lo rechaza en lugar de adivinar.

---

## 📁 Estructura del proyecto

```text
sena-lsm/
├── .vscode/                  # Recomendaciones de extensiones (Volar, Tailwind)
├── dist/                     # Compilación lista para producción generada por Vite
├── public/                   # Archivos estáticos servidos desde la raíz
│   ├── vendor/               # MediaPipe Tasks Vision, binarios WASM y modelo .task
│   ├── icon.svg              # Ícono de la aplicación
│   └── vision-worker.js      # Web Worker clásico para detección de manos
├── src/
│   ├── assets/
│   │   ├── img/              # Recursos de imagen
│   │   └── svg/              # Símbolos SVG globales (SvgDefs.vue, icon.svg)
│   ├── components/           # Componentes modulares de interfaz
│   │   ├── AppIcon.vue       # Renderizador de íconos SVG
│   │   ├── CameraCard.vue    # Visor de cámara, canvas de manos y animación en órbita
│   │   ├── SidebarNav.vue    # Barra lateral de navegación
│   │   ├── TipsSection.vue   # Consejos de iluminación y encuadre
│   │   ├── ToastNotification.vue # Avisos flotantes de estado
│   │   ├── TopBar.vue        # Encabezado con ruta activa e indicador LSM
│   │   ├── TranslationCard.vue   # Pestañas de Traducción y Entrenamiento
│   │   ├── WordCard.vue      # Tarjeta individual de palabra en el diccionario
│   │   └── WordDialog.vue    # Modal para registrar nuevas palabras
│   ├── data/
│   │   ├── recognizer.js     # Codificación 3D, DTW, clasificador y validador JSON
│   │   └── store.js          # Estado reactivo global, control de cámara y Worker
│   ├── layouts/
│   │   └── HeaderLayout.vue  # Estructura principal con <router-view /> anidado
│   ├── router/
│   │   └── router.js         # Rutas SPA (/, /vocabulario, /guia)
│   ├── views/                # Módulos de vistas principales
│   │   ├── HomeViews.vue     # Vista principal del Traductor
│   │   ├── VocabularioView.vue # Vista de administración de Mi vocabulario
│   │   └── GuiaUsoView.vue   # Vista de Guía de uso e información sobre LSM
│   ├── App.vue               # Componente raíz y ciclo de vida global
│   ├── main.js               # Punto de entrada de Vue + Vue Router
│   └── style.css             # Configuración de Tailwind CSS y estilos de diseño
├── index.html                # Plantilla HTML principal
├── package.json              # Dependencias y scripts de NPM
└── vite.config.js            # Configuración de Vite, alias '@' y plugin Tailwind
```

---

## 🚀 Instalación y ejecución

### Requisitos previos
- **Node.js 20** o superior.
- Navegador moderno con soporte para WebAssembly, Web Workers y cámara web.

### 1. Instalar dependencias
```powershell
cd c:\Users\Angel\Documents\traductor\sena-lsm
npm install
```

### 2. Iniciar servidor de desarrollo
```powershell
npm run dev
```
Abre **http://127.0.0.1:4173** en tu navegador.

### 3. Compilar para producción
```powershell
npm run build
npm run preview
```

---

## 🔒 Privacidad y alcance del prototipo

- **100 % privado y local**: El video de tu cámara se procesa en memoria dentro de tu dispositivo y jamás se graba ni se envía a ningún servidor externo. En el navegador (y al exportar tu vocabulario) únicamente se guardan las coordenadas matemáticas de las articulaciones de las manos.
- **Alcance**: Este proyecto es un prototipo entrenable de señas aisladas basado en ejemplos personalizados; no sustituye a un intérprete de Lengua de Señas Mexicana ni evalúa gramática completa o expresiones faciales.

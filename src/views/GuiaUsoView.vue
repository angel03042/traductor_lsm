<script setup>
import { state, showView, RECORD_SECONDS } from '@/data/store.js';
</script>

<template>
  <section id="guide-view" class="page">
    <div class="page-heading">
      <div>
        <div class="eyebrow">HAGAMOS QUE FUNCIONE PARA TI</div>
        <h1>Un puente que construimos juntos<span>.</span></h1>
        <p>Usa el traductor de forma directa, libre y sin registros desde tu cámara.</p>
      </div>
    </div>
    <div class="guide-grid">
      <article class="guide-card">
        <span class="step-number">01</span>
        <h2>Prepara tu espacio</h2>
        <p>Activa la cámara y permite su uso en el navegador. Busca un fondo sencillo y buena iluminación. Colócate de forma que se vean tus dos manos.</p>
      </article>
      <article v-if="!state.creatorMode" class="guide-card">
        <span class="step-number">02</span>
        <h2>Elige una seña o aprende el abecedario</h2>
        <p>Consulta la lista de señas listas para probar en el panel derecho o entra al módulo interactivo de Abecedario LSM en 3D para aprender cada postura.</p>
      </article>
      <article v-else class="guide-card">
        <span class="step-number">02</span>
        <h2>Entrena el diccionario base (Creador)</h2>
        <p>Abre Entrenar, elige o crea una palabra y graba entre 3 y 10 ejemplos variados durante los {{ RECORD_SECONDS }} segundos de captura. Todo se valida y respalda en sena-vocabulario.json.</p>
      </article>
      <article class="guide-card">
        <span class="step-number">03</span>
        <h2>Convierte la seña en texto</h2>
        <p>Pulsa Reconocer seña, espera la cuenta atrás y realiza el movimiento durante {{ RECORD_SECONDS }} segundos. La palabra reconocida se añadirá al texto para editar, copiar o descargar.</p>
      </article>
    </div>
    <div class="guide-details">
      <article>
        <h2>Sobre la LSM y alcance responsable</h2>
        <p>La Lengua de Señas Mexicana es una lengua con gramática propia. Además de las manos, emplea expresiones faciales, mirada y movimientos del cuerpo.</p>
        <p>Esta aplicación es una herramienta educativa y experimental de apoyo: no sustituye a un intérprete certificado en LSM ni debe utilizarse en emergencias médicas, diagnósticos o trámites legales.</p>
        <a href="https://educacionespecial.sep.gob.mx/storage/recursos/2023/05/xzrfl019nV-4Diccionario_lengua_%20Senas.pdf" target="_blank" rel="noopener noreferrer">Consultar el diccionario de LSM de la SEP ↗</a>
        <p class="small-muted">Para validar y enriquecer el vocabulario, colabora con personas sordas usuarias de LSM.</p>
      </article>
      <article>
        <h2>Uso libre y privacidad activa</h2>
        <p>No necesitas crear una cuenta ni iniciar sesión. El detector de manos se ejecuta 100 % en tu dispositivo: el video nunca se graba ni se envía a ningún servidor externo.</p>
        <p>Por seguridad, la cámara se apaga automáticamente si cambias de sección, si dejas la pestaña en segundo plano durante 30 segundos o tras 5 minutos de inactividad.</p>
        <h3>¿No aparece la cámara?</h3>
        <p>Revisa el permiso de cámara en el navegador, cierra otras aplicaciones que la usen y abre el sitio mediante HTTPS o localhost.</p>
      </article>
    </div>
    <button class="button primary" data-view="translator" @click="showView('translator')">
      Vamos a comenzar <svg><use href="#i-arrow"/></svg>
    </button>
  </section>
</template>

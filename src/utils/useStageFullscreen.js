import { ref, onMounted, onBeforeUnmount } from 'vue';

/**
 * Gestiona pantalla completa para escenarios 3D usando Fullscreen API nativa
 * con respaldo automático en CSS fijo (100vw x 100dvh) para navegadores móviles
 * como iOS Safari donde requestFullscreen no está habilitado en contenedores div.
 */
export function useStageFullscreen(stageRef, onResizeCallback) {
  const isFullscreen = ref(false);
  const isPseudoFullscreen = ref(false);

  function getNativeFullscreenElement() {
    if (typeof document === 'undefined') return null;
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function notifyResize() {
    if (typeof onResizeCallback !== 'function') return;
    requestAnimationFrame(() => {
      onResizeCallback();
      setTimeout(onResizeCallback, 90);
    });
  }

  function applyPseudoLock(active) {
    isPseudoFullscreen.value = active;
    isFullscreen.value = active;
    if (typeof document !== 'undefined') {
      document.body.style.overflow = active ? 'hidden' : '';
    }
    notifyResize();
  }

  async function enterFullscreen() {
    const el = stageRef.value;
    if (!el) return;

    const reqFn = el.requestFullscreen || el.webkitRequestFullscreen;
    const canNative =
      typeof document !== 'undefined' &&
      Boolean(reqFn) &&
      (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);

    if (canNative) {
      try {
        const res = reqFn.call(el);
        if (res && typeof res.then === 'function') {
          await res;
        }
        isFullscreen.value = true;
        notifyResize();
        return;
      } catch {
        // Si el navegador bloquea o no soporta requestFullscreen en div, usar respaldo fijo
      }
    }

    applyPseudoLock(true);
  }

  async function exitFullscreen() {
    if (isPseudoFullscreen.value) {
      applyPseudoLock(false);
      return;
    }

    const nativeEl = getNativeFullscreenElement();
    if (nativeEl && typeof document !== 'undefined') {
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (exitFn) {
        try {
          const res = exitFn.call(document);
          if (res && typeof res.then === 'function') {
            await res;
          }
        } catch {
          // Ignorar si ya salió
        }
      }
    }
    isFullscreen.value = false;
    notifyResize();
  }

  function toggleFullscreen() {
    if (isFullscreen.value) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }

  function handleNativeFullscreenChange() {
    if (isPseudoFullscreen.value) return;
    const nativeEl = getNativeFullscreenElement();
    isFullscreen.value = Boolean(nativeEl && stageRef.value && nativeEl === stageRef.value);
    notifyResize();
  }

  function handleKeydown(e) {
    if (e.key === 'Escape' && isPseudoFullscreen.value) {
      applyPseudoLock(false);
      return;
    }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = String(e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (typeof document !== 'undefined' && document.querySelector('dialog[open]')) {
        return;
      }
      // Activar con tecla F si ya está en pantalla completa o visible en pantalla
      if (stageRef.value && (isFullscreen.value || stageRef.value.getClientRects().length > 0)) {
        e.preventDefault();
        toggleFullscreen();
      }
    }
  }

  onMounted(() => {
    document.addEventListener('fullscreenchange', handleNativeFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleNativeFullscreenChange);
    window.addEventListener('keydown', handleKeydown);
  });

  onBeforeUnmount(() => {
    document.removeEventListener('fullscreenchange', handleNativeFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', handleNativeFullscreenChange);
    window.removeEventListener('keydown', handleKeydown);
    if (isPseudoFullscreen.value && typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
    const nativeEl = getNativeFullscreenElement();
    if (nativeEl && stageRef.value && nativeEl === stageRef.value) {
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      exitFn?.call(document);
    }
  });

  return {
    isFullscreen,
    isPseudoFullscreen,
    toggleFullscreen,
    exitFullscreen
  };
}

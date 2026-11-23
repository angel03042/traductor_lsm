import { createRouter, createWebHistory } from 'vue-router'

import HeaderLayouts from "@/layouts/HeaderLayout.vue"
import HomeViews from "@/views/HomeViews.vue"
import OyenteASordaView from "@/views/OyenteASordaView.vue"
import VocabularioView from "@/views/VocabularioView.vue"
import AbecedarioView from "@/views/AbecedarioView.vue"
import GuiaUsoView from "@/views/GuiaUsoView.vue"
import { state, isDevEnv, showView, setCreatorMode, setMode, toast } from "@/data/store.js"

const routes = [
    {
        path: '/',
        component: HeaderLayouts,
        children: [
            {
                path: '',
                name: 'Home',
                component: HomeViews,
                meta: { view: 'translator' }
            },
            {
                path: 'creador',
                name: 'Creador',
                component: HomeViews,
                meta: { view: 'translator', enableCreator: true }
            },
            {
                path: 'hablar',
                name: 'Hablar',
                component: OyenteASordaView,
                meta: { view: 'speak' }
            },
            {
                path: 'vocabulario',
                name: 'Vocabulario',
                component: VocabularioView,
                meta: { view: 'vocabulary', requiresCreator: true }
            },
            {
                path: 'abecedario',
                name: 'Abecedario',
                component: AbecedarioView,
                meta: { view: 'alphabet' }
            },
            {
                path: 'guia',
                name: 'Guia',
                component: GuiaUsoView,
                meta: { view: 'guide' }
            }
        ]
    },
    {
        path: '/:pathMatch(.*)*',
        redirect: '/'
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

router.beforeEach(to => {
    if (state.capturing && to.meta.view && to.meta.view !== state.currentView) {
        toast('Termina la captura o apaga la cámara antes de cambiar de vista.')
        return false
    }

    // En producción bloqueamos por seguridad el acceso al Modo Creador
    if (to.meta.enableCreator || to.query.modo === 'creador') {
        if (!isDevEnv) {
            return '/'
        }
        if (!state.creatorMode) {
            setCreatorMode(true, false)
        }
        setMode('training')
    } else if (to.query.modo === 'publico' && state.creatorMode) {
        setCreatorMode(false, false)
    }

    if (to.meta.requiresCreator && (!isDevEnv || !state.creatorMode)) {
        showView('translator', false)
        return '/'
    }

    if (to.meta.view && to.meta.view !== state.currentView) {
        showView(to.meta.view, false)
    }
    return true
})

export default router

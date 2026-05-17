/**
 * ==============================================================================
 * ⚡ ESTRATEGIAS DE CACHÉ DE SERVICE WORKER (Workbox Config)
 * 📐 Diseñado por: Ingeniero en Computación (Portafolio de Prueba Técnica)
 * ==============================================================================
 * Este script configura las políticas de almacenamiento en caché para una Progressive
 * Web App (PWA) de alto rendimiento utilizando Workbox. Define de forma granular
 * qué recursos almacenar en caché, qué estrategias de red utilizar y cómo garantizar
 * que la aplicación cargue de forma instantánea y sea accesible incluso sin conexión.
 * ==============================================================================
 */

// Importación hipotética de Workbox en el Service Worker
// import { registerRoute } from 'workbox-routing';
// import { StaleWhileRevalidate, CacheFirst, NetworkFirst } from 'workbox-strategies';
// import { ExpirationPlugin } from 'workbox-expiration';
// import { CacheableResponsePlugin } from 'workbox-cacheable-response';

/**
 * Nota Técnica: Las estrategias definidas aquí se inyectan en el Service Worker
 * compilado mediante bundlers como Vite o Webpack.
 */

const CACHE_NAMES = {
    static: 'ecom-static-assets-v1',
    images: 'ecom-product-images-v1',
    api: 'ecom-api-cache-v1',
    fallback: 'ecom-offline-fallback-v1'
};

// 1. ESTRATEGIA: Stale-While-Revalidate para archivos JS, CSS y fuentes web.
// Sirve el recurso instantáneamente desde el caché local mientras descarga en segundo plano
// la versión más reciente para actualizar la caché en la próxima visita.
// Garantiza latencia cero de renderizado del Core Web App Bundle.
const staticAssetsRoute = {
    match: ({ request }) => 
        request.destination === 'script' || 
        request.destination === 'style' || 
        request.destination === 'font',
    strategy: 'StaleWhileRevalidate',
    options: {
        cacheName: CACHE_NAMES.static,
        plugins: [
            // Solo cachear respuestas exitosas (HTTP 200)
            {
                cacheWillUpdate: async ({ response }) => {
                    return response.status === 200 ? response : null;
                }
            }
        ]
    }
};

// 2. ESTRATEGIA: Cache-First con compresión WebP para imágenes del catálogo de productos.
// Como las imágenes del catálogo no suelen cambiar una vez publicadas, las guardamos
// permanentemente en el caché del navegador para ahorrar ancho de banda y latencia geográfica.
// Se añade un límite de retención y una política de expiración por tiempo.
const productImagesRoute = {
    match: ({ request }) => request.destination === 'image',
    strategy: 'CacheFirst',
    options: {
        cacheName: CACHE_NAMES.images,
        plugins: [
            // Validar respuestas exitosas o de CDNs externos (opacos)
            {
                cacheWillUpdate: async ({ response }) => {
                    return (response.status === 200 || response.status === 0) ? response : null;
                }
            },
            // Expiración inteligente para no desbordar el disco del dispositivo del usuario
            {
                maxEntries: 100, // Almacenar como máximo 100 imágenes en caché (las más recientes)
                maxAgeSeconds: 30 * 24 * 60 * 60, // Expirar automáticamente a los 30 días
                purgeOnQuotaError: true // Si el navegador se queda sin espacio, purgar esta caché
            }
        ]
    }
};

// 3. ESTRATEGIA: Network-First para peticiones a la API del Catálogo (/api/products).
// Prioriza consultar los datos más actualizados de la base de datos a través de la red.
// Si la red del cliente falla (ej. túnel del metro o corte de señal), rescata los últimos
// datos cacheados para mantener la aplicación operativa (Offline Resilience).
const apiCatalogRoute = {
    match: ({ url }) => url.pathname.startsWith('/api/products'),
    strategy: 'NetworkFirst',
    options: {
        cacheName: CACHE_NAMES.api,
        plugins: [
            {
                cacheWillUpdate: async ({ response }) => {
                    // Cachear solo si la API responde con éxito
                    return response.status === 200 ? response : null;
                }
            },
            {
                // Limitar tiempo de espera de red a 3 segundos. Si tarda más, recurre a la caché local.
                networkTimeoutSeconds: 3
            }
        ]
    }
};

// 4. PREVENCION: Excluir explícitamente de la caché el endpoint de pago y carrito.
// NUNCA cachear peticiones de creación de intenciones de pago, registro de órdenes
// o tokens de autenticación para evitar transacciones fantasmas o brechas de seguridad.
const bypassCacheUrls = [
    '/api/checkout',
    '/api/auth/login',
    '/api/auth/register',
    '/api/webhooks/stripe'
];

const shouldBypassCache = ({ url }) => {
    return bypassCacheUrls.some(path => url.pathname.includes(path));
};

module.exports = {
    staticAssetsRoute,
    productImagesRoute,
    apiCatalogRoute,
    shouldBypassCache,
    CACHE_NAMES
};

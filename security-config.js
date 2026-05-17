/**
 * ==============================================================================
 * 🛡️ CONFIGURACIÓN GLOBAL DE SEGURIDAD DEL SERVIDOR (Express.js)
 * 📐 Diseñado por: Ingeniero en Computación (Portafolio de Prueba Técnica)
 * ==============================================================================
 * Este script inicializa las capas primarias de defensa del servidor de backend,
 * aplicando cabeceras HTTP restrictivas, políticas de Cross-Origin Resource Sharing
 * (CORS) estrictas y limitaciones de peticiones (Rate Limiting) para resguardar
 * los endpoints críticos contra denegación de servicio y ataques de fuerza bruta.
 * ==============================================================================
 */

const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');

// Orígenes autorizados en producción. El comodín (*) está prohibido si se requiere enviar cookies.
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',') 
    : ['http://localhost:3000', 'https://mi-tienda-online.vercel.app'];

/**
 * Registra y configura middlewares de seguridad fundamentales en la aplicación Express.
 * @param {Object} app - Instancia de la aplicación Express.
 */
function setupSecurity(app) {
    // 1. Parser de Cookies requerido para leer JWT en cookies seguras HttpOnly
    app.use(cookieParser(process.env.COOKIE_SECRET || 'secret_sign_for_cookies_dev'));

    // 2. HELMET: Cabeceras HTTP seguras
    // Protege contra ataques comunes como X-Frame-Options (Clickjacking), X-Content-Type-Options (MIME Sniffing),
    // y configura una Content Security Policy (CSP) base y HSTS en entornos de producción.
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"], // Configuración base, restringir en producción
                styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
                fontSrc: ["'self'", "https://fonts.gstatic.com"],
                imgSrc: ["'self'", "data:", "https://res.cloudinary.com", "https://images.stripe.com"],
                connectSrc: ["'self'", "https://api.stripe.com"],
                frameSrc: ["'self'", "https://js.stripe.com"],
                upgradeInsecureRequests: [], // Forza a que las peticiones HTTP viajen estrictamente por HTTPS
            },
        },
        crossOriginEmbedderPolicy: true,
        crossOriginOpenerPolicy: true,
        crossOriginResourcePolicy: { policy: "same-site" },
        dnsPrefetchControl: { allow: false },
        frameguard: { action: 'deny' }, // Mitiga ataques de Clickjacking denegando frames de cualquier origen
        hsts: {
            maxAge: 31536000, // Fuerza HTTPS por 1 año en el navegador del cliente
            includeSubDomains: true,
            preload: true
        },
        ieNoOpen: true,
        noSniff: true, // Evita sniffing de tipos MIME indicando al navegador respetar cabeceras Content-Type
        xssFilter: true // Activa el filtro de XSS nativo en navegadores antiguos
    }));

    // 3. CORS: Configuración de Orígenes Cruzados Restrictiva
    app.use(cors({
        origin: function (origin, callback) {
            // Permitir peticiones sin origen (como herramientas de desarrollo locales o llamadas del mismo servidor)
            if (!origin && process.env.NODE_ENV !== 'production') {
                return callback(null, true);
            }
            if (ALLOWED_ORIGINS.indexOf(origin) !== -1) {
                callback(null, true);
            } else {
                callback(new Error('Bloqueado por políticas CORS de seguridad corporativa.'));
            }
        },
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
        credentials: true, // REQUISITO CRÍTICO: Permite al cliente enviar cookies seguras HttpOnly
        optionsSuccessStatus: 200 // Compatibilidad con navegadores antiguos (IE11)
    }));

    // 4. RATE LIMITERS: Prevención de abuso y denegación de servicio (DoS)
    
    // A. Limiter general para todo el backend
    const generalLimiter = rateLimit({
        windowMs: 15 * 60 * 1000, // Ventana de tiempo: 15 minutos
        max: 100, // Límite de 100 peticiones por IP por ventana
        standardHeaders: true, // Retorna información del límite en las cabeceras RateLimit-*
        legacyHeaders: false, // Desactiva las cabeceras obsoletas X-RateLimit-*
        message: {
            success: false,
            error: 'TooManyRequests',
            message: 'Demasiadas solicitudes desde esta dirección IP. Por favor, intente de nuevo en 15 minutos.'
        }
    });
    app.use('/api', generalLimiter);

    // B. Limiter estricto para inicio de sesión y autenticación (mitigación de Fuerza Bruta y Credential Stuffing)
    const authLimiter = rateLimit({
        windowMs: 60 * 60 * 1000, // Ventana de tiempo: 1 hora
        max: 5, // Límite estricto de 5 intentos fallidos por IP
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests: true, // Solo castiga los intentos de login fallidos
        message: {
            success: false,
            error: 'BruteForceProtection',
            message: 'Demasiados intentos fallidos de inicio de sesión. Esta IP ha sido restringida por 1 hora.'
        }
    });
    app.use('/api/auth/login', authLimiter);

    // C. Limiter estricto para Checkout de compras (evita ataques de lavado de tarjetas e inyecciones masivas)
    const checkoutLimiter = rateLimit({
        windowMs: 5 * 60 * 1000, // Ventana de tiempo: 5 minutos
        max: 3, // Máximo 3 intentos de checkout por ventana
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            error: 'CheckoutSpamProtection',
            message: 'Límite de transacciones excedido. Espere 5 minutos antes de volver a intentar procesar un pago.'
        }
    });
    app.use('/api/checkout', checkoutLimiter);

    // 5. Deshabilitar cabecera 'X-Powered-By' para evitar disclosure de tecnologías (oculta Express)
    app.disable('x-powered-by');
}

module.exports = setupSecurity;

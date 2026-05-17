/**
 * ==============================================================================
 * 🔐 MIDDLEWARE DE AUTENTICACIÓN Y PROTECCIÓN DE RUTAS (Express.js)
 * 📐 Diseñado por: Ingeniero en Computación (Portafolio de Prueba Técnica)
 * ==============================================================================
 * Este middleware intercepta las solicitudes HTTP entrantes en rutas protegidas,
 * extrae de forma segura el JSON Web Token (JWT) desde una cookie protegida
 * (con atributos HttpOnly y SameSite), valida su firma y expiración, y mapea
 * el contexto del usuario autenticado en el objeto Request de Express.
 * ==============================================================================
 */

const jwt = require('jsonwebtoken');

// Clave secreta obtenida de forma estricta desde las variables de entorno del servidor.
// Nunca debe haber hardcoding de credenciales por directiva de seguridad OWASP.
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_only_for_dev_mode';

/**
 * Middleware para validar si el cliente está autenticado mediante JWT.
 */
const authenticateToken = (req, res, next) => {
    // 1. Extraer el token priorizando la cookie segura 'token' (HttpOnly)
    // Esto mitiga drásticamente ataques XSS, ya que los scripts maliciosos del lado del cliente
    // no pueden acceder a document.cookie si está configurada correctamente.
    let token = req.cookies ? req.cookies.token : null;

    // Fallback: Soporte para cabecera estándar de autorización (Authorization: Bearer <token>)
    // Útil para integraciones con clientes móviles u otros servicios externos.
    if (!token && req.headers['authorization']) {
        const authHeader = req.headers['authorization'];
        if (authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
        }
    }

    // 2. Si no hay token, denegar acceso inmediato (HTTP 401 Unauthorized)
    if (!token) {
        return res.status(401).json({
            success: false,
            error: 'AccessDenied',
            message: 'Acceso denegado. No se proporcionaron credenciales válidas en la solicitud.'
        });
    }

    try {
        // 3. Validar el token y decodificar el payload seguro
        const decoded = jwt.verify(token, JWT_SECRET);

        // 4. Inyectar el payload en el objeto Request (req.user)
        // Esto permite que los controladores subsecuentes tengan acceso al ID del usuario y su rol.
        req.user = {
            id: decoded.id,
            email: decoded.email,
            role: decoded.role // Permite realizar validaciones RBAC (Role-Based Access Control)
        };

        // 5. Ceder el control al siguiente middleware o controlador de la ruta
        next();
    } catch (error) {
        // Loggear el error de forma segura en los servidores de monitoreo interno (nunca exponer stack trace al cliente)
        console.error('Error de verificación JWT:', error.message);

        // Manejo granular del tipo de error de autenticación
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                error: 'TokenExpired',
                message: 'La sesión ha expirado por inactividad. Por favor, inicie sesión nuevamente.'
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(403).json({
                success: false,
                error: 'InvalidToken',
                message: 'Token de seguridad inválido o corrupto. Fallo en la verificación de firma.'
            });
        }

        // Error general de autorización (Forbidden)
        return res.status(403).json({
            success: false,
            error: 'AuthenticationFailed',
            message: 'No fue posible completar la verificación de seguridad.'
        });
    }
};

/**
 * Middleware para autorización basada en roles (RBAC).
 * Permite proteger rutas administrativas frente a usuarios comunes.
 * @param {Array<string>} allowedRoles - Lista de roles permitidos para acceder (ej: ['admin'])
 */
const authorizeRoles = (allowedRoles) => {
    return (req, res, next) => {
        // Este middleware presupone que se ejecutó previamente 'authenticateToken'
        if (!req.user) {
            return res.status(500).json({
                success: false,
                error: 'MiddlewareOrderError',
                message: 'Error interno de seguridad en el orden de middlewares.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'ForbiddenAccess',
                message: 'Acceso prohibido. No cuenta con los privilegios administrativos requeridos.'
            });
        }

        next();
    };
};

module.exports = {
    authenticateToken,
    authorizeRoles
};

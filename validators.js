/**
 * ==============================================================================
 * 🛡️ CAPA DE VALIDACIÓN Y SANEAMIENTO DE ENTRADAS (Zod & Express)
 * 📐 Diseñado por: Ingeniero en Computación (Portafolio de Prueba Técnica)
 * ==============================================================================
 * Este archivo define los esquemas de validación estricta utilizando Zod,
 * asegurando que todos los datos recibidos en el backend cumplan con el formato,
 * longitud y restricciones lógicas requeridas antes de que toquen la lógica de
 * negocio o las bases de datos. Mitiga inyecciones SQL, inyecciones de código HTML
 * (XSS) y datos inconsistentes.
 * ==============================================================================
 */

const { z } = require('zod');

/**
 * 👥 ESQUEMA: Registro de Usuarios (POST /api/auth/register)
 */
const registerSchema = z.object({
    body: z.object({
        email: z.string({
            required_error: 'El correo electrónico es obligatorio.'
        })
        .email('El formato del correo electrónico es inválido.')
        .trim()
        .toLowerCase(),
        
        password: z.string({
            required_error: 'La contraseña es obligatoria.'
        })
        .min(8, 'La contraseña debe tener al menos 8 caracteres.')
        .max(100, 'La contraseña no puede exceder los 100 caracteres.')
        .regex(/[a-z]/, 'La contraseña debe contener al menos una letra minúscula.')
        .regex(/[A-Z]/, 'La contraseña debe contener al menos una letra mayúscula.')
        .regex(/[0-9]/, 'La contraseña debe contener al menos un dígito numérico.')
        .regex(/[^a-zA-Z0-9]/, 'La contraseña debe contener al menos un carácter especial (ej. !@#$%^&*).'),
        
        first_name: z.string({
            required_error: 'El nombre es obligatorio.'
        })
        .min(2, 'El nombre debe tener al menos 2 caracteres.')
        .max(50, 'El nombre no puede exceder los 50 caracteres.')
        .trim(),
        
        last_name: z.string({
            required_error: 'El apellido es obligatorio.'
        })
        .min(2, 'El apellido debe tener al menos 2 caracteres.')
        .max(50, 'El apellido no puede exceder los 50 caracteres.')
        .trim()
    })
});

/**
 * 🔑 ESQUEMA: Inicio de Sesión (POST /api/auth/login)
 */
const loginSchema = z.object({
    body: z.object({
        email: z.string({
            required_error: 'El correo electrónico es obligatorio.'
        })
        .email('Formato de correo electrónico inválido.')
        .trim()
        .toLowerCase(),
        
        password: z.string({
            required_error: 'La contraseña es obligatoria.'
        })
        .min(1, 'La contraseña no puede estar vacía.')
    })
});

/**
 * 🛒 ESQUEMA: Agregar/Modificar Ítems del Carrito (POST /api/cart)
 */
const cartItemSchema = z.object({
    body: z.object({
        product_id: z.string({
            required_error: 'El ID del producto es obligatorio.'
        })
        .uuid('El ID del producto debe ser un UUID v4 válido.'),
        
        quantity: z.number({
            required_error: 'La cantidad es obligatoria.',
            invalid_type_error: 'La cantidad debe ser un valor numérico entero.'
        })
        .int('La cantidad debe ser un número entero.')
        .positive('La cantidad a comprar debe ser al menos de 1 unidad.')
        .max(99, 'No se permite comprar más de 99 unidades de un producto por transacción.')
    })
});

/**
 * 💳 ESQUEMA: Creación de Intención de Checkout (POST /api/checkout)
 */
const checkoutSchema = z.object({
    body: z.object({
        cartId: z.string({
            required_error: 'El ID del carrito es obligatorio.'
        })
        .uuid('El ID del carrito debe ser un UUID v4 válido.'),
        
        shipping_address: z.object({
            street: z.string().min(5, 'La calle de envío debe tener al menos 5 caracteres.').trim(),
            city: z.string().min(2, 'La ciudad de envío debe tener al menos 2 caracteres.').trim(),
            state: z.string().min(2, 'El estado/provincia de envío debe tener al menos 2 caracteres.').trim(),
            postal_code: z.string().regex(/^[0-9a-zA-Z -]{3,10}$/, 'Código postal inválido.').trim(),
            country: z.string().length(2, 'El código de país debe constar de exactamente 2 caracteres ISO (ej: CL, MX, ES).').toUpperCase().trim()
        }, {
            required_error: 'La dirección de envío es obligatoria para procesar el pedido.'
        })
    })
});

/**
 * 🛡️ MIDDLEWARE: Validador de Request
 * Intercepta la petición y valida el request contra el esquema Zod suministrado.
 * Devuelve un error formateado detalladamente (HTTP 400 Bad Request) si falla la validación.
 * @param {z.ZodSchema} schema - Esquema de validación Zod.
 */
const validateRequest = (schema) => {
    return async (req, res, next) => {
        try {
            // Ejecutar la verificación e inyectar los datos saneados (coerción y formateo) en la petición
            const parsed = await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params
            });
            
            // Reemplazar campos con los datos limpios y validados por Zod (mitiga inyecciones básicas)
            req.body = parsed.body;
            req.query = parsed.query;
            req.params = parsed.params;
            
            next();
        } catch (error) {
            // Mapear los errores granulares estructurados que Zod arroja
            const formattedErrors = error.errors.map(err => ({
                field: err.path.slice(1).join('.'), // Convierte ['body', 'email'] en 'email'
                message: err.message
            }));

            return res.status(400).json({
                success: false,
                error: 'ValidationError',
                message: 'Los datos proporcionados no cumplen con los requisitos de seguridad e integridad.',
                details: formattedErrors
            });
        }
    };
};

module.exports = {
    registerSchema,
    loginSchema,
    cartItemSchema,
    checkoutSchema,
    validateRequest
};

-- ==============================================================================
-- 🛒 ESQUEMA DE BASE DE DATOS: TIENDA ONLINE MVP (PostgreSQL)
-- 📐 Diseñado por: Ingeniero en Computación (Portafolio de Prueba Técnica)
-- ==============================================================================
-- Este script define el modelo físico relacional de la base de datos de la tienda,
-- incorporando tipos de datos modernos (UUID), integridad referencial estricta,
-- restricciones lógicas, índices optimizados y un ejemplo de transacción ACID
-- con bloqueo pesimista para evitar condiciones de carrera (race conditions).
-- ==============================================================================

-- Habilitar extensión para generación de UUIDs v4 si no existe
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 👥 TABLA: USERS (Gestión de usuarios y autenticación)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- Almacenará hashes robustos generados por Bcrypt
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices de optimización para búsquedas de login
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ==============================================================================
-- 📦 TABLA: PRODUCTS (Catálogo de productos y stock de inventario)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(12, 2) NOT NULL CONSTRAINT chk_product_price CHECK (price > 0),
    stock INTEGER NOT NULL CONSTRAINT chk_product_stock CHECK (stock >= 0),
    image_url VARCHAR(512),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices de optimización para búsquedas y filtros en el catálogo
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price) WHERE is_active = TRUE;

-- ==============================================================================
-- 🛒 TABLA: CART_ITEMS (Persistencia del carrito para usuarios registrados)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS cart_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CONSTRAINT chk_cart_quantity CHECK (quantity > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_product_cart UNIQUE (user_id, product_id) -- Evita duplicados de producto por usuario
);

-- ==============================================================================
-- 🧾 TABLA: ORDERS (Registro general de pedidos facturados)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT, -- No permite borrar usuarios si tienen órdenes
    total_amount DECIMAL(12, 2) NOT NULL CONSTRAINT chk_order_total CHECK (total_amount >= 0),
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
    payment_intent_id VARCHAR(255) UNIQUE, -- ID devuelto por Stripe para conciliación
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- ==============================================================================
-- 🏷️ TABLA: ORDER_ITEMS (Detalle de productos facturados en cada orden)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT, -- Evita eliminar productos que ya fueron comprados
    price DECIMAL(12, 2) NOT NULL CONSTRAINT chk_item_price CHECK (price > 0), -- Guarda el precio histórico al momento de la compra
    quantity INTEGER NOT NULL CONSTRAINT chk_item_quantity CHECK (quantity > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 🔄 TRIGGER: Automatización del campo updated_at
-- ==============================================================================
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_modtime BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_products_modtime BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_cart_items_modtime BEFORE UPDATE ON cart_items FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_orders_modtime BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_modified_column();


-- ==============================================================================
-- 🔬 DEMOSTRACIÓN: TRANSACCIÓN ACID CON BLOQUEO PESIMISTA (Checkout & Compra)
-- ==============================================================================
-- Este bloque demuestra cómo el backend debe interactuar con PostgreSQL
-- para registrar una compra garantizando consistencia absoluta (Isolation: Read Committed)
-- y previniendo la venta de productos sin stock real frente a peticiones concurrentes.

-- Puntos clave de la demostración transaccional:
-- 1. Iniciar transacción física.
-- 2. Seleccionar productos y bloquear filas de forma exclusiva (FOR UPDATE) para evitar colisiones de stock.
-- 3. Crear cabecera de la orden.
-- 4. Registrar detalles históricos del producto.
-- 5. Descontar stock y verificar que las restricciones CHECK (chk_product_stock) no se violen.
-- 6. Confirmar cambios si todo es exitoso (COMMIT) o revertir (ROLLBACK) si hay error.

/*
BEGIN;

-- Paso 1: Bloqueo exclusivo del producto para verificar stock y precio real (evita race conditions)
-- Si otro proceso intenta comprar el mismo producto en este milisegundo, esperará a que esta transacción finalice.
SELECT id, price, stock 
FROM products 
WHERE id = 'c4d16857-78ab-41c9-a0eb-4fb89a9c20a4' 
FOR UPDATE;

-- Paso 2: Crear el registro de la orden principal (status 'pending')
INSERT INTO orders (user_id, total_amount, payment_intent_id, status)
VALUES ('e145b23d-478e-4a6c-94cf-63e8df4567c9', 899.99, 'pi_1Nt9xKLt7Zk5Y1z987abcdef', 'processing')
RETURNING id; -- Capturamos el UUID generado para la orden, ej: 'a7b3c2d1-0f4e-48a2-9bc5-e6e7d8f9a0b1'

-- Paso 3: Registrar el detalle histórico del producto comprado
INSERT INTO order_items (order_id, product_id, price, quantity)
VALUES ('a7b3c2d1-0f4e-48a2-9bc5-e6e7d8f9a0b1', 'c4d16857-78ab-41c9-a0eb-4fb89a9c20a4', 899.99, 1);

-- Paso 4: Actualizar el stock del inventario
-- Si el stock resultante fuera menor a 0, PostgreSQL arrojaría un error inmediatamente (chk_product_stock),
-- causando el aborto automático de la transacción y evitando sobreventa.
UPDATE products 
SET stock = stock - 1 
WHERE id = 'c4d16857-78ab-41c9-a0eb-4fb89a9c20a4';

-- Paso 5: Limpiar el carrito del usuario registrado tras la compra exitosa
DELETE FROM cart_items 
WHERE user_id = 'e145b23d-478e-4a6c-94cf-63e8df4567c9';

-- Paso 6: Si todas las consultas e inserciones se completaron sin errores, se confirma la transacción
COMMIT;

-- En caso de que ocurra algún error (ej. stock insuficiente arrojado por el CHECK),
-- el backend intercepta la excepción en la lógica del catch y ejecuta un:
-- ROLLBACK;
*/

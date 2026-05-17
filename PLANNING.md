# 📋 Planificación del Proyecto y Backlog del MVP (Scrum / Kanban)
## 📐 Diseñado por: Ingeniero en Computación (Portafolio de Prueba Técnica)

---

Este documento detalla la planificación del desarrollo de la **Tienda Online MVP** utilizando metodologías ágiles. Se ha estructurado el alcance en **Epics** y **Historias de Usuario (User Stories)** estimadas mediante la escala Fibonacci de Puntos de Historia (Story Points) y detalladas con Criterios de Aceptación utilizando el estándar formal de **Desarrollo Guiado por Comportamiento (BDD - Given-When-Then)**.

---

## 📅 1. Estructura de Sprints (Planificación del MVP)

Se proponen **dos iteraciones (Sprints) de 2 semanas de duración** para alcanzar el Producto Mínimo Viable (MVP).

*   **Sprint 1: Cimientos, Seguridad y Catálogo**
    *   *Objetivo:* Implementar la infraestructura Docker, el esquema físico de base de datos PostgreSQL, la autenticación segura mediante cookies HttpOnly/JWT y la navegación del catálogo de productos.
    *   *Entregable:* Capacidad para registrarse, iniciar sesión y ver la lista e imágenes de productos optimizadas.
*   **Sprint 2: Transaccionalidad, Checkout y Despliegue**
    *   *Objetivo:* Implementar la lógica del carrito persistente en Redis, la pasarela de pagos con Stripe, el pipeline CI/CD y las optimizaciones de Service Worker y Lazy Loading.
    *   *Entregable:* Compra funcional con confirmación asíncrona de inventario (ACID) y pasarela de pago PCI-DSS integrada.

---

## 🗂️ 2. Product Backlog (Historias de Usuario Priorizadas)

| ID | User Story | Epic | Prioridad (MoSCoW) | Story Points | Sprint |
|:---|:---|:---|:---|:---:|:---:|
| **US-01** | Registro seguro de cuenta de usuario | Gestión de Cuentas | **Must Have** | 5 | Sprint 1 |
| **US-02** | Inicio de sesión con cookies HttpOnly/JWT | Gestión de Cuentas | **Must Have** | 5 | Sprint 1 |
| **US-03** | Visualización responsiva de catálogo e imágenes WebP | Navegación de Catálogo | **Must Have** | 3 | Sprint 1 |
| **US-04** | Agregar, modificar y eliminar ítems del carrito en Redis | Carrito de Compras | **Must Have** | 3 | Sprint 2 |
| **US-05** | Checkout transaccional seguro delegando en Stripe | Procesamiento de Pago | **Must Have** | 8 | Sprint 2 |
| **US-06** | Contenedores locales de base de datos, caché y API | DevOps | **Must Have** | 5 | Sprint 1 |
| **US-07** | Pipeline automatizado de tests y despliegue CI/CD | DevOps | **Should Have** | 5 | Sprint 2 |
| **US-08** | Navegación instantánea offline mediante Service Workers | Rendimiento (WPO) | **Could Have** | 3 | Sprint 2 |

---

## 📖 3. Detalle de Historias de Usuario con Criterios de Aceptación (BDD)

### 👥 US-01: Registro de Usuarios
**COMO** usuario visitante  
**QUIERO** crear una cuenta en la tienda en línea  
**PARA** poder realizar compras y almacenar mi historial de transacciones de forma segura.

*   **Tareas Técnicas Asociadas:**
    1. Diseñar tabla `users` en PostgreSQL con tipo UUID.
    2. Crear endpoint en backend `POST /api/auth/register`.
    3. Cifrar la contraseña utilizando el algoritmo `Bcrypt` con factor de costo salt = 12.
    4. Implementar validación en el middleware utilizando `registerSchema` (Zod).
*   **Criterio de Aceptación 1 (Flujo Exitoso):**
    *   **GIVEN (Dado que)** el usuario no está registrado y se encuentra en el formulario de registro.
    *   **WHEN (Cuando)** ingresa un correo electrónico único y una contraseña que cumple con los requisitos de robustez (8 caracteres, mayúscula, minúscula, número, carácter especial).
    *   **THEN (Entonces)** el sistema registra al usuario, almacena el hash Bcrypt en PostgreSQL y devuelve un código HTTP 201 Created.
*   **Criterio de Aceptación 2 (Email Duplicado):**
    *   **GIVEN** que el usuario ingresa un correo electrónico que ya existe en la base de datos.
    *   **WHEN** envía el formulario de registro.
    *   **THEN** el sistema detiene la operación y devuelve un código HTTP 400 Bad Request con el mensaje "El correo electrónico ya se encuentra registrado."

---

### 🔑 US-02: Autenticación Segura (Login)
**COMO** usuario registrado  
**QUIERO** iniciar sesión con mis credenciales  
**PARA** acceder a mi carrito guardado y completar compras.

*   **Tareas Técnicas Asociadas:**
    1. Crear endpoint backend `POST /api/auth/login`.
    2. Comparar contraseñas mediante `bcrypt.compare()`.
    3. Firmar un token JWT con la información de ID y rol del usuario.
    4. Inyectar el token en una cookie con parámetros de seguridad `HttpOnly`, `Secure`, y `SameSite=Strict`.
*   **Criterio de Aceptación 1 (Flujo Exitoso):**
    *   **GIVEN** que el usuario está registrado en el sistema.
    *   **WHEN** ingresa su email y contraseña correctos.
    *   **THEN** el sistema responde exitosamente (HTTP 200) e inyecta la cookie de sesión cifrada, la cual es inaccesible para scripts frontend del navegador (previniendo robos por vulnerabilidad XSS).

---

### 📦 US-03: Visualización responsiva de catálogo e imágenes WebP
**COMO** cliente de la tienda  
**QUIERO** navegar por el catálogo de productos de forma rápida y responsiva  
**PARA** explorar las ofertas y detalles de los artículos sin demoras y desde cualquier dispositivo.

*   **Tareas Técnicas Asociadas:**
    1. Diseñar el listado y detalle de productos en React adaptativo para desktop, tablet y mobile (CSS Grid/Flexbox).
    2. Configurar la compresión y conversión automática de imágenes a formato moderno `WebP`.
    3. Habilitar la carga diferersa (*lazy loading*) nativa de imágenes (`loading="lazy"`) en el navegador.
    4. Implementar paginación del lado del servidor en el endpoint `GET /api/products` para evitar transferencias de datos masivas.
*   **Criterio de Aceptación 1 (Adaptabilidad y Formatos):**
    *   **GIVEN** que el cliente accede a la tienda desde un smartphone.
    *   **WHEN** ingresa a la página del catálogo `/catalog`.
    *   **THEN** la interfaz se adapta de forma fluida a la resolución de su pantalla y las imágenes de los productos se sirven en formato `.webp` reduciendo el peso de la página y mejorando la métrica Largest Contentful Paint (LCP).
*   **Criterio de Aceptación 2 (Paginación e Interacción):**
    *   **GIVEN** que el catálogo contiene más de 100 productos en la base de datos.
    *   **WHEN** el cliente carga el catálogo por primera vez.
    *   **THEN** el sistema recupera únicamente el primer lote de 12 productos optimizando la consulta en PostgreSQL y permitiendo al usuario avanzar de página instantáneamente.

---

### 🛒 US-04: Agregar, modificar y eliminar ítems del carrito en Redis
**COMO** cliente autenticado  
**QUIERO** agregar, editar cantidades y remover productos de mi carrito de compras  
**PARA** consolidar mi pedido final antes de proceder al pago.

*   **Tareas Técnicas Asociadas:**
    1. Diseñar endpoints en backend `POST /api/cart` y `DELETE /api/cart/:productId`.
    2. Implementar middleware de validación `cartItemSchema` (Zod) para verificar cantidades y UUIDs de producto.
    3. Conectar el backend con Redis para almacenar de forma temporal y ultrarrápida el carrito asociándolo al UUID del usuario.
    4. Configurar un tiempo de expiración (TTL) en Redis para limpiar automáticamente carritos inactivos tras 7 días.
*   **Criterio de Aceptación 1 (Agregar Producto al Carrito):**
    *   **GIVEN** que el usuario inicia sesión y agrega un producto con cantidad 2 desde el catálogo.
    *   **WHEN** el sistema procesa la solicitud.
    *   **THEN** el backend escribe en Redis de forma atómica en menos de 5ms y actualiza el contador de ítems en el header de React.
*   **Criterio de Aceptación 2 (Modificar Cantidad Excesiva):**
    *   **GIVEN** que el usuario intenta cambiar la cantidad de un ítem a 150 unidades.
    *   **WHEN** envía la actualización desde el carrito.
    *   **THEN** el validador de Zod detiene la petición y devuelve un código HTTP 400 con el detalle: "No se permite comprar más de 99 unidades de un producto".

---

### 💳 US-05: Checkout Transaccional Seguro (Stripe)
**COMO** usuario autenticado con productos en mi carrito  
**QUIERO** realizar el pago mediante tarjeta de crédito  
**PARA** finalizar mi compra y recibir una confirmación inmediata del pedido.

*   **Tareas Técnicas Asociadas:**
    1. Crear endpoint backend `POST /api/checkout` para generar el *Payment Intent* en Stripe.
    2. Implementar middleware de validación con Zod para dirección de envío.
    3. Integrar **Stripe Elements** en el frontend React para evitar almacenar datos sensibles de tarjetas.
    4. Crear endpoint de Webhook `POST /api/webhooks/stripe` para recibir notificaciones asíncronas de Stripe.
    5. Utilizar transacciones SQL (`BEGIN ... COMMIT`) con bloqueo pesimista en PostgreSQL para verificar stock y decrementar en un solo paso atómico.
*   **Criterio de Aceptación 1 (Flujo de Pago Exitoso):**
    *   **GIVEN** que el usuario tiene productos en el carrito y el inventario en PostgreSQL es suficiente.
    *   **WHEN** ingresa su tarjeta de crédito y el pago es aprobado por la pasarela externa de Stripe.
    *   **THEN** el backend recibe el webhook de éxito, ejecuta de forma atómica (ACID) el descuento de inventario, registra la orden en PostgreSQL, limpia el carrito en Redis y notifica el éxito del procesamiento al cliente React.
*   **Criterio de Aceptación 2 (Venta por sobre el Stock real):**
    *   **GIVEN** que entre el momento de agregar al carrito y el checkout otro usuario agotó el stock físico.
    *   **WHEN** el usuario intenta proceder al pago.
    *   **THEN** la transacción se cancela (Rollback), la base de datos se mantiene consistente y se le muestra una advertencia en pantalla al usuario indicando el stock disponible.

---

### 🐳 US-06: Contenedores locales de base de datos, caché y API
**COMO** desarrollador del equipo  
**QUIERO** levantar el entorno completo de desarrollo con un solo comando  
**PARA** agilizar el flujo de trabajo y garantizar la paridad del entorno con producción.

*   **Tareas Técnicas Asociadas:**
    1. Crear el `Dockerfile` de producción multi-stage para Node.js Express.
    2. Crear el `docker-compose.yml` local declarando las redes, volúmenes de persistencia y puertos.
    3. Configurar script de inicialización automática en PostgreSQL (`init.sql`) inyectando el esquema DDL y fixtures.
    4. Configurar comprobaciones de salud (`healthchecks`) para Redis y Postgres en el compose.
*   **Criterio de Aceptación 1 (Arranque del Ecosistema):**
    *   **GIVEN** que el desarrollador tiene instalado Docker en su estación de trabajo.
    *   **WHEN** ejecuta `docker-compose up -d --build` en la raíz del proyecto.
    *   **THEN** Docker descarga las imágenes, crea la red interna virtual, levanta PostgreSQL y Redis, valida sus estados de salud y arranca la API backend Express mapeándola al puerto 3000 sin intervención manual.

---

### 🧪 US-07: Pipeline automatizado de tests y despliegue CI/CD
**COMO** líder técnico  
**QUIERO** automatizar la validación, pruebas y compilación del código en cada Push o PR  
**PARA** evitar regresiones de código y asegurar entregas continuas libres de errores.

*   **Tareas Técnicas Asociadas:**
    1. Crear el workflow de GitHub Actions en `.github/workflows/deploy.yml`.
    2. Integrar tareas de análisis estático (Linters) y pruebas automatizadas (Jest).
    3. Automatizar la validación de la construcción de la imagen de producción en Docker.
    4. Configurar disparadores específicos (`concurrency`) para cancelar ejecuciones en progreso en la misma rama.
*   **Criterio de Aceptación 1 (Fallo en Integración Continua):**
    *   **GIVEN** que un desarrollador envía un Pull Request con un error de sintaxis JS o un test roto.
    *   **WHEN** el pipeline de GitHub Actions arranca.
    *   **THEN** el trabajo de linter o Jest falla, bloquea la fusión del PR a la rama `main` y notifica al autor del cambio.
*   **Criterio de Aceptación 2 (Despliegue Exitoso en Staging/Production):**
    *   **GIVEN** que todos los tests de CI pasan y se realiza un merge a la rama `main`.
    *   **WHEN** el pipeline ejecuta la etapa de Continuous Deployment (CD).
    *   **THEN** se compila la imagen Docker de producción, se publica en el registro de contenedores (GHCR) y se dispara el despliegue automático *Zero-Downtime* en la nube.

---

### ⚡ US-08: Navegación instantánea offline mediante Service Workers
**COMO** cliente de la tienda  
**QUIERO** acceder a la aplicación de forma instantánea incluso con conectividad deficiente  
**PARA** poder revisar productos ya vistos y evitar pantallas de error del navegador.

*   **Tareas Técnicas Asociadas:**
    1. Programar la lógica del Service Worker en `cache-policy.config.js` utilizando la suite de Workbox.
    2. Configurar estrategia de caché *Stale-While-Revalidate* para recursos estáticos del bundle.
    3. Implementar estrategia *Cache-First* con plugin de expiración automática para imágenes.
    4. Implementar estrategia *Network-First* con un timeout de 3 segundos para endpoints de API.
*   **Criterio de Aceptación 1 (Acceso sin conexión):**
    *   **GIVEN** que el cliente ya ha navegado por la tienda previamente y luego pierde la conexión a Internet.
    *   **WHEN** intenta recargar la página principal.
    *   **THEN** el Service Worker intercepta las peticiones de red y sirve los assets estáticos instantáneamente desde el almacenamiento en caché local, permitiendo visualizar el catálogo previamente cargado.


# 🛒 E-Commerce Secure & Scalable Architecture — Tienda Online MVP
## 📐 Repositorio de Diseño Arquitectónico y Portafolio de Código (AaC)

---

### 👤 Perfil Profesional y Presentación
**Desarrollador Full-Stack & Ingeniero en Computación**  
Este repositorio contiene la justificación técnica, estructural e infraestructural para una plataforma de comercio electrónico de alta disponibilidad, segura y escalable. En línea con los principios fundamentales de la ingeniería del software y los estándares de la industria moderna, se presenta este portafolio digital como evidencia práctica de los cimientos, la codificación, la seguridad y la orquestación para resolver el desafío técnico de una tienda online.

---

## 🚀 1. Resumen Ejecutivo de la Arquitectura

Para dar respuesta al desafío de construir una tienda online responsiva, altamente escalable y robusta, se ha diseñado una arquitectura desacoplada y orientada a servicios que prioriza la mantenibilidad, el rendimiento y la seguridad del usuario. 

La solución técnica se fundamenta en los siguientes pilares:
*   **Front-end Desacoplado (React SPA):** Una interfaz de usuario moderna y adaptativa (responsive) optimizada para el renderizado del lado del cliente, con carga perezosa (*lazy loading*) y división de código (*code-splitting*) para reducir al mínimo los tiempos de interacción del usuario (LCP y FID).
*   **Back-end Monolítico Modular (Node.js / Express):** Una API asíncrona robusta y escalable que encapsula la lógica de negocio en módulos con alta cohesión y bajo acoplamiento (Usuarios, Catálogo, Carrito y Órdenes). Este diseño permite una migración natural hacia **Microservicios** conforme la demanda transaccional lo requiera.
*   **Persistencia Híbrida Inteligente:**
    *   **PostgreSQL (Base de Datos Transaccional):** Motor relacional principal con soporte completo para transacciones ACID, ideal para garantizar la consistencia absoluta en el inventario, catálogo y gestión de órdenes.
    *   **Redis (Capa de Caché y Sesiones):** Base de datos en memoria para el almacenamiento de sesiones, la persistencia temporal del carrito y la caché de lectura rápida del catálogo, aliviando de forma radical la carga sobre la base de datos principal.
*   **Delegación de Pagos Segura (Stripe):** Cumplimiento estricto del estándar de seguridad **PCI-DSS** al canalizar la información sensible de tarjetas directamente a través de los servidores certificados de Stripe mediante tokens e interactuar asíncronamente a través de Webhooks.

---

## 🎨 2. Modelado y Arquitectura con Estándar UML

A continuación se exponen las tres vistas UML fundamentales que modelan el sistema a nivel estructural, de infraestructura y de comportamiento. Los diagramas se han codificado utilizando **Mermaid.js** bajo la filosofía de *Architecture as Code (AaC)* para facilitar su control de versiones y actualización continua en el ciclo de vida del software.

### 📐 Vista Estructural: Diagrama de Componentes UML
Este diagrama ilustra la división lógica de los módulos de software que componen la aplicación, sus interfaces y dependencias. Se muestra el flujo del tráfico desde el cliente (React) hasta los servidores persistentes de datos y la pasarela de pagos.

```mermaid
flowchart TB
    %% Styling and colors
    classDef frontend fill:#e3f2fd,stroke:#1565c0,stroke-width:2px,color:#0d47a1;
    classDef gateway fill:#f3e5f5,stroke:#4a148c,stroke-width:2px,color:#4a148c;
    classDef backend fill:#efebe9,stroke:#5d4037,stroke-width:2px,color:#3e2723;
    classDef database fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px,color:#1b5e20;
    classDef external fill:#fff3e0,stroke:#e65100,stroke-width:2px,color:#e65100;

    subgraph FE ["💻 Frontend - React Application (SPA)"]
        direction TB
        AuthMod["🔐 Módulo de Autenticación"]:::frontend
        CatalogMod["📦 Módulo de Catálogo"]:::frontend
        CartMod["🛒 Módulo de Carrito"]:::frontend
        CheckoutMod["💳 Módulo de Checkout"]:::frontend
    end

    Gateway["🔀 API Gateway / Reverse Proxy<br/>(Nginx: Rate Limiting / TLS termination)"]:::gateway

    subgraph BE ["⚙️ Backend - Modular Service Layer (Node.js / Express)"]
        direction TB
        UserService["👤 Servicio de Usuarios"]:::backend
        ProductService["🛍️ Servicio de Productos"]:::backend
        OrderService["🧾 Servicio de Órdenes"]:::backend
    end

    subgraph DB ["🗄️ Capa de Persistencia & Datos"]
        direction LR
        PostgresDB[("🐘 PostgreSQL DB<br/>(Transacciones ACID, Usuarios, Órdenes)")]:::database
        RedisCache[("⚡ Redis Cache & Session<br/>(Sesión de Carrito, Caché de Catálogo)")]:::database
    end

    Stripe["💳 Stripe API Gateway<br/>(Procesador de Pagos Externo)"]:::external

    %% Connections and Interfaces
    AuthMod & CatalogMod & CartMod & CheckoutMod -->|HTTPS / REST API JSON| Gateway
    
    Gateway -->|Enrutamiento de Request| UserService
    Gateway -->|Enrutamiento de Request| ProductService
    Gateway -->|Enrutamiento de Request| OrderService

    UserService -->|Lectura/Escritura de Credenciales| PostgresDB
    ProductService -->|Hit de Caché: Catálogo Rápido| RedisCache
    ProductService -->|Miss de Caché: Consulta Física| PostgresDB
    
    OrderService -->|Gestión de Transacciones| PostgresDB
    OrderService -->|Validación / Limpieza del Carrito| RedisCache
    OrderService -->|Petición de Intención de Pago| Stripe
```

#### 🛡️ Justificación Técnica de Componentes:
*   **API Gateway (Nginx):** Actúa como el único punto de entrada de la aplicación pública, abstrayendo la arquitectura del backend. Ejecuta el control de acceso inicial, finalización de TLS (HTTPS), compresión Brotli y **Rate Limiting** dinámico para mitigar ataques DDoS y denegación de servicio.
*   **Modularidad del Backend:** La división lógica en servicios independientes (*User, Product, Order*) permite modularizar el código, lo que significa que el desarrollo paralelo no interfiere en el código de otros servicios. Si el sistema escala masivamente, estos módulos pueden separarse físicamente en microservicios independientes sin necesidad de reescribir la lógica de negocio.

---

### 🌐 Vista de Infraestructura: Diagrama de Despliegue UML
El diagrama de despliegue detalla la topología física o lógica de la infraestructura en la nube, el direccionamiento de red, el alojamiento de servicios, la contenedorización con **Docker** y los protocolos de comunicación y puertos de red que aseguran el flujo de datos.

```mermaid
flowchart TB
    %% Styling classes
    classDef client fill:#e3f2fd,stroke:#1565c0,stroke-width:2px,color:#0d47a1;
    classDef node fill:#eceff1,stroke:#37474f,stroke-width:2px,color:#263238;
    classDef docker fill:#e0f7fa,stroke:#00acc1,stroke-width:1.5px,color:#006064;
    classDef dbNode fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px,color:#1b5e20;
    classDef extNode fill:#fff3e0,stroke:#e65100,stroke-width:2px,color:#e65100;
    
    subgraph ClientNode ["💻 Nodo de Cliente (Dispositivo de Usuario)"]
        direction TB
        Browser["🌐 Navegador Web<br/>(Chrome, Safari, Firefox)"]:::client
        ReactSPA["📦 React SPA Bundle<br/>(Compilado Estático en Ejecución)"]:::client
        Browser --- ReactSPA
    end

    subgraph CDNNode ["☁️ Servidor Web Estático & CDN"]
        direction TB
        S3Bucket["📁 Servidor Web / CDN<br/>(AWS S3 + CloudFront / Vercel)"]:::node
        Assets["📄 Recursos Estáticos<br/>(HTML, JS, CSS, Imágenes WebP)"]:::node
        S3Bucket --- Assets
    end

    subgraph AppServerNode ["🖥️ Servidor de Aplicaciones (AWS EC2 / VPS Node)"]
        direction TB
        subgraph DockerApp ["🐳 Docker Engine (Capa de Aplicación)"]
            direction TB
            APIApp["🟢 Node.js API Instance<br/>(Port 3000 en Contenedor)"]:::docker
        end
    end

    subgraph DBServerNode ["🗄️ Servidor de Base de Datos (AWS RDS / Instancia Aislada)"]
        direction TB
        subgraph DockerDB ["🐳 Docker Engine (Capa de Datos)"]
            direction LR
            PostgresInstance[("🐘 PostgreSQL Server<br/>(Port 5432)")]:::dbNode
            RedisInstance[("⚡ Redis Cluster<br/>(Port 6379)")]:::dbNode
        end
    end

    subgraph StripeNode ["🔒 Stripe Cloud Gateway (Tercero Externo)"]
        StripeAPI["🌐 API Cloud de Stripe<br/>(Cumple Normativa PCI-DSS)"]:::extNode
    end

    %% Deployment Connections and Protocols
    Browser -->|1. Petición Inicial HTTPS / Port 443 | CDNNode
    CDNNode -.->|Descarga de Archivos Bundle| Browser
    
    Browser -->|2. Peticiones RESTful HTTPS / Port 443 | APIApp
    
    APIApp -->|3. Conexión Interna TCP / Port 5432| PostgresInstance
    APIApp -->|4. Conexión Interna TCP / Port 6379| RedisInstance
    
    Browser -->|5. Pago Seguro HTTPS / Port 443| StripeAPI
    StripeAPI -->|6. Confirmación Asíncrona Webhook HTTPS / Port 443| APIApp
```

#### 🛠️ Justificación Técnica de Infraestructura:
*   **CDN (Content Delivery Network):** Alojar el frontend estático compilado en servicios perimetrales como CloudFront o Vercel asegura una latencia ultra baja a nivel global, ya que el navegador del cliente descarga los archivos HTML, CSS y scripts JS desde el servidor geográficamente más cercano.
*   **Aislamiento y Contenedores (Docker):** El uso de Docker estandariza el entorno de ejecución, eliminando el clásico problema de "en mi máquina sí funciona". En producción, permite escalar horizontalmente orquestando múltiples contenedores del backend tras un balanceador de carga.
*   **Seguridad de Red y Puertos:** Los puertos `5432` (PostgreSQL) y `6379` (Redis) están cerrados al tráfico exterior y solo aceptan peticiones internas de la VPC provenientes de la dirección IP de los contenedores de aplicación, lo cual reduce drásticamente el área de exposición frente a intentos de intrusión.

---

### ⏱️ Vista de Comportamiento: Diagrama de Secuencia de Checkout y Pago UML
Este diagrama dinámico muestra detalladamente la interacción temporal y la secuencia lógica de eventos entre todos los actores e infraestructura del sistema durante el proceso más crítico del e-commerce: **el Checkout y el Pago Seguro**.

```mermaid
sequenceDiagram
    autonumber
    actor User as 👤 Usuario
    participant React as 💻 React SPA (Frontend)
    participant Backend as ⚙️ Node.js API (Backend)
    participant Redis as ⚡ Redis (Cache)
    participant Postgres as 🐘 PostgreSQL (DB)
    participant Stripe as 💳 Stripe API (External)

    User->>React: Hace clic en "Proceder al pago"
    activate React
    React->>Backend: POST /api/checkout (cartId)
    activate Backend
    
    Backend->>Postgres: Verificar stock actual & precios vigentes
    activate Postgres
    Postgres-->>Backend: Información de productos y disponibilidad
    deactivate Postgres
    
    alt Stock Insuficiente u Obsoleto
        Backend-->>React: HTTP 400 "Stock insuficiente o cambios de precio"
        React-->>User: Muestra advertencia en el UI y refresca el carrito
    else Stock Disponible & Precios Correctos
        Backend->>Stripe: Solicitar creación de "Payment Intent" (Monto, moneda, metadata)
        activate Stripe
        Stripe-->>Backend: Retorna client_secret (Token de Intención)
        deactivate Stripe
        
        Backend-->>React: Retorna client_secret (JSON de Confirmación)
        deactivate Backend
        
        React->>Stripe: Transmite datos de tarjeta de forma directa y cifrada (Stripe Elements)
        activate Stripe
        Note over React, Stripe: Intercambio directo cliente-proveedor (Evita almacenamiento en servidores propios / Cumple PCI-DSS)
        Stripe-->>React: Confirmación de procesamiento y autorización de pago
        deactivate Stripe
        
        React-->>User: Muestra pantalla de "Procesando pago y confirmando orden..."
        deactivate React
        
        Note over Stripe, Backend: Notificación asíncrona y segura mediante Webhook
        Stripe->>Backend: POST /api/webhooks/stripe (payment_intent.succeeded)
        activate Backend
        
        Backend->>Postgres: Iniciar Transacción ACID: Registrar Orden & Descontar Stock Físico
        activate Postgres
        Postgres-->>Backend: Transacción Finalizada y Confirmada (Commit)
        deactivate Postgres
        
        Backend->>Redis: Eliminar datos temporales del carrito del usuario (cartId)
        activate Redis
        Redis-->>Backend: Confirmado (Caché Limpia)
        deactivate Redis
        
        Backend-->>React: Envía evento de confirmación en tiempo real (WebSocket / Event Source)
        deactivate Backend
        
        React-->>User: Muestra pantalla final de éxito con el ticket de compra
    end
```

#### 🛡️ Justificación Técnica del Proceso de Pago:
1.  **Seguridad PCI-DSS Estricta:** Al utilizar el flujo de **Stripe Elements** en React, la información confidencial de la tarjeta de crédito viaja directamente a los servidores de Stripe desde el cliente. Esto significa que **nuestro backend no procesa ni almacena información financiera sensible**, eliminando los altos costos de certificación PCI y garantizando la máxima seguridad ante filtraciones.
2.  **Consistencia ACID ante Webhooks:** Las confirmaciones de pago reales se reciben asíncronamente mediante **Webhooks**. Esto previene que si el usuario cierra el navegador a mitad del procesamiento, la compra se pierda. El backend ejecuta la actualización de stock e inserción de la orden dentro de una **transacción de base de datos relacional (PostgreSQL)**: si alguna parte de la operación falla, se hace un `Rollback` completo, garantizando que no existan inconsistencias de inventario.
3.  **Gestión de Estados e Invalidación de Caché (Redis):** Tras consolidar el pago con éxito, se purga de forma atómica el estado temporal del carrito del usuario almacenado en Redis. Esto asegura que el carrito aparezca vacío la próxima vez que el usuario inicie sesión, evitando cargas fantasma o repeticiones de pedido.

---

## 📁 3. Mapa del Repositorio y Artefactos Digitales

Se han desarrollado e integrado los siguientes artefactos de código fuente (listos para producción y auditables) estructurados por especialidad técnica:

```text
├── .github/
│   └── workflows/
│       └── deploy.yml              # Pipeline CI/CD automatizado en GitHub Actions
├── database-schema.sql             # Script físico DDL & Ejemplo de Transacción ACID (PostgreSQL)
├── auth.middleware.js              # Middleware de protección de rutas JWT & RBAC (HttpOnly Cookies)
├── security-config.js              # Configuración global Express: CORS, Helmet y Rate Limiting
├── validators.js                   # Middleware de validación y saneamiento de payloads con Zod
├── Dockerfile                      # Dockerfile multi-stage optimizado para producción
├── docker-compose.yml              # Orquestador local multi-contenedor (App, Postgres, Redis)
├── AppRoutes.jsx                   # Enrutamiento React con Lazy Loading, Suspense y Wrappers RBAC
├── cache-policy.config.js          # Estrategias PWA de Service Worker (Stale-While-Revalidate con Workbox)
├── PLANNING.md                     # Planificación Scrum: Backlog, Sprints e Historias con formato BDD
└── README.md                       # Documentación principal y diagramación UML (AaC)
```

### 🔗 Enlaces Directos e Información Técnica:

*   **Estructura y Consistencia de Datos:** En [database-schema.sql](./database-schema.sql) se codificaron las tablas relacionales utilizando tipos `UUID` e integridad referencial, cerrando el archivo con un bloque de transacciones físico demostrando el uso de `FOR UPDATE` para bloquear stock y prevenir venta sin inventario.
*   **Capa de Autenticación de Backend:** En [auth.middleware.js](./auth.middleware.js) se programó la intercepción y validación de tokens JSON Web Tokens (JWT) desde cookies protegidas `HttpOnly` e implementando un helper para control de accesos basado en roles (RBAC).
*   **Defensa del Servidor de Producción:** En [security-config.js](./security-config.js) se implementaron las cabeceras HTTP de `Helmet`, políticas restrictivas de `CORS` habilitando cookies y limitadores de solicitudes (`Rate Limiting`) por capas (general, logins y checkouts).
*   **Validación de Capa de Transporte:** En [validators.js](./validators.js) se construyeron esquemas declarativos con la librería **Zod** para registrar, iniciar sesión y realizar checkouts, aislando al backend de datos corruptos o inyecciones maliciosas.
*   **Contenedorización Profesional:** En el [Dockerfile](./Dockerfile) multi-stage se reduce el tamaño de la imagen runner final aislando las dependencias de desarrollo y cambiando la ejecución de la aplicación al usuario predefinido sin privilegios `node` (mitigación de Container Breakouts).
*   **Optimización de Tiempos de Carga:** En [AppRoutes.jsx](./AppRoutes.jsx) se dividió el código con `React.lazy()` y cargadores visuales esqueléticos en CSS puro, mientras que en [cache-policy.config.js](./cache-policy.config.js) se estructuraron las estrategias de caché local con Workbox para habilitar navegación offline.
*   **Gestión del Proyecto:** En [PLANNING.md](./PLANNING.md) se definió el backlog priorizado del MVP bajo el marco ágil de Scrum, redactando las historias de usuario bajo el estándar internacional de BDD (Given-When-Then).

---

## 🚀 4. Guía de Inicio Rápido y Despliegue Local

Para levantar el entorno completo de desarrollo de forma local y 100% automatizada, siga las instrucciones a continuación.

### 📋 Prerrequisitos:
*   Tener instalado **Docker Desktop** (con soporte para Docker Compose).
*   *Opcional para desarrollo local sin contenedor:* **Node.js v20** o superior.

### 🔌 Instrucciones de Arranque:

1.  **Levantar Contenedores:**
    Navegue a la raíz del proyecto y ejecute en su terminal:
    ```bash
    docker-compose up -d --build
    ```
    *Este comando descargará las imágenes oficiales de Postgres y Redis, construirá de forma aislada e inteligente nuestra imagen de API de Node y levantará los servicios comunicados por una red puente interna.*

2.  **Verificación de Salud de los Servicios:**
    Una vez levantados los servicios, verifique que los contenedores estén corriendo saludables:
    ```bash
    docker-compose ps
    ```

3.  **Inicialización de la Base de Datos:**
    El contenedor de PostgreSQL inyectará de forma automática el esquema definido en [database-schema.sql](./database-schema.sql) durante el primer arranque a través del punto de entrada virtual `/docker-entrypoint-initdb.d/init.sql`.

4.  **Probar Endpoint de Salud:**
    Puede verificar que la API esté respondiendo exitosamente ejecutando:
    ```bash
    curl http://localhost:3000/health
    ```

5.  **Apagar el entorno:**
    Para detener y limpiar todos los contenedores y redes liberando memoria local:
    ```bash
    docker-compose down
    ```

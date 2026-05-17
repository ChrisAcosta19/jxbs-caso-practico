# ==============================================================================
# 🐳 DOCKERFILE MULTI-STAGE DE ALTA SEGURIDAD PARA ENTORNO DE PRODUCCIÓN
# 📐 Diseñado por: Ingeniero en Computación (Portafolio de Prueba Técnica)
# ==============================================================================
# Este Dockerfile utiliza una estrategia de construcción en dos etapas (multi-stage)
# para reducir drásticamente el tamaño de la imagen final resultante y mitigar
# vulnerabilidades de seguridad eliminando herramientas de compilación y 
# dependencias de desarrollo del contenedor final en ejecución.
# ==============================================================================

# ==============================================================================
# ETAPA 1: BUILDER & DEPENDENCIAS (Entorno de compilación)
# ==============================================================================
FROM node:20-alpine AS builder

# Instalar dependencias de compilación si fueran necesarias (ej: herramientas de C++ para node-gyp)
# Alpine requiere curl y build-base para compilar ciertos paquetes nativos.
RUN apk add --no-cache python3 make g++

WORKDIR /usr/src/app

# Copiar manifiestos de dependencias
COPY package*.json ./

# Instalar TODAS las dependencias (incluyendo devDependencies para linters y compiladores)
RUN npm ci

# Copiar el código fuente completo
COPY . .

# Si el proyecto requiriera compilación (como Typescript), se ejecutaría aquí:
# RUN npm run build

# Eliminar dependencias de desarrollo instaladas para conservar únicamente producción
RUN npm prune --production

# ==============================================================================
# ETAPA 2: RUNTIME (Entorno de ejecución de producción ultra-liviano)
# ==============================================================================
FROM node:20-alpine AS runner

# Definir variables de entorno de producción
ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

# Instalar herramientas básicas requeridas en runtime (como curl para healthchecks)
RUN apk add --no-cache curl

# Copiar únicamente los archivos necesarios desde la etapa de compilación
# Esto previene copiar dependencias de desarrollo innecesarias.
COPY --from=builder /usr/src/app/package*.json ./
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app ./

# REQUISITO CRÍTICO DE SEGURIDAD: Cambiar el propietario de los archivos al usuario 'node'
# Por defecto, Docker corre como 'root' lo cual expone al Host ante brechas de seguridad (Container Breakout).
# Usar el usuario de privilegios mínimos 'node' predefinido en la imagen base de Node.js.
RUN chown -R node:node /app

# Switchear al usuario de privilegios reducidos
USER node

# Exponer el puerto de escucha configurado
EXPOSE 3000

# Healthcheck interno para asegurar que el contenedor se encuentra saludable y sirviendo peticiones
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Comando de ejecución por defecto del contenedor
CMD ["node", "index.js"]

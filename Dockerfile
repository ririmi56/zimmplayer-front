# Build du bundle : entierement autonome, aucun appel reseau a l'execution.
# Construit sur la plateforme de la machine de build, jamais sous emulation :
# le bundle est du JavaScript statique, identique pour toutes les
# architectures. Sous QEMU, `npm ci` pour arm64 mourait sur une instruction
# illegale et le CI restait suspendu sans jamais echouer. Seule l'image nginx
# ci-dessous est propre a chaque architecture.
FROM --platform=$BUILDPLATFORM node:22-alpine AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Sert le bundle et fait office de point d'entree unique (/, /api, /s3).
FROM nginx:1.27-alpine

# Valeurs par defaut : les noms de service attendus par docker-compose.yml du
# depot principal. A surcharger (`docker run -e API_UPSTREAM=...`) si l'API et
# MinIO vivent ailleurs. Substituees dans le modele au demarrage par le script
# d'entree standard de l'image nginx (voir nginx.conf.template).
# PROXY_SSL_* : voir nginx.conf.template. Le defaut reproduit le
# comportement d'origine de nginx (aucune verification des upstreams https) ;
# le magasin d'Alpine sert de valeur de repli pour que la directive reste
# syntaxiquement valide meme inutilisee.
ENV API_UPSTREAM=http://api:8000 \
    MINIO_UPSTREAM=http://minio:9000 \
    PROXY_SSL_VERIFY=off \
    PROXY_SSL_CA_FILE=/etc/ssl/certs/ca-certificates.crt

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 80

# Sonde de l'image. `wget` vient de busybox, deja present : l'image n'embarque
# ni curl ni aucun autre client HTTP. `--spider` ne telecharge rien.
# La cible ne touche aucun upstream, voir nginx.conf.template.
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -q --spider http://127.0.0.1/healthz || exit 1

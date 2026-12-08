# ===================== Build =====================
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY pom.xml .
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B clean package -DskipTests

# ===================== Runtime =====================
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S campuslink && adduser -S campuslink -G campuslink
COPY --from=build /build/target/campuslink-backend.jar app.jar
RUN chown campuslink:campuslink app.jar
USER campuslink

# Render injecte PORT (10000 par defaut) ; l'application s'y lie via server.port.
EXPOSE 10000

# Memoire : 512 Mo sur l'instance Render Free, partages entre le tas Java, le
# metaspace et le code natif. 50 % de tas (au lieu de 60 %) laisse la place au
# metaspace (plafonne) et evite un OOM natif silencieux en pleine initialisation.
# TieredStopAtLevel=1 : le C1 suffit pour servir l'API et raccourcit nettement
# le temps de demarrage sur les petites instances (0.1 vCPU chez Render), ou le
# scan de port peut expirer avant que Tomcat ne se lie.
# ExitOnOutOfMemoryError : un OOM devient un arret visible avec code de sortie
# au lieu d'un processus qui ne repond plus.
# egd : evite tout blocage sur l'entropie (SecureRandom) au demarrage.
# JAVA_TOOL_OPTIONS can be overridden from the hosting platform when needed.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=50.0 -XX:InitialRAMPercentage=15.0 -XX:MaxMetaspaceSize=192m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:+ExitOnOutOfMemoryError -Djava.security.egd=file:/dev/urandom"

# Le port doit suivre PORT : en production l'application ecoute sur 10000, pas 8080.
# start-period genereux : le demarrage JPA/Hibernate est lent sur petite instance.
HEALTHCHECK --interval=15s --timeout=5s --start-period=180s --retries=10 \
    CMD wget -qO- "http://127.0.0.1:${PORT:-8080}/api/actuator/health" | grep -q '"status":"UP"' || exit 1

# Trace immediate (avant la JVM) : distingue dans les logs Render un demarrage
# qui echoue d'un conteneur qui ne lance rien du tout.
ENTRYPOINT ["sh", "-c", "echo \"[CampusLink] demarrage de la JVM ($(date -u))\"; exec java -jar app.jar"]

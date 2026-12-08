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

# Keep the Java heap within the container memory limit on small instances.
# TieredStopAtLevel=1 : le C1 suffit pour servir l'API et raccourcit nettement
# le temps de demarrage sur les petites instances (0.1 vCPU chez Render), ou le
# scan de port peut expirer avant que Tomcat ne se lie.
# JAVA_TOOL_OPTIONS can be overridden from the hosting platform when needed.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60.0 -XX:InitialRAMPercentage=20.0 -XX:+UseSerialGC -XX:TieredStopAtLevel=1"

# Le port doit suivre PORT : en production l'application ecoute sur 10000, pas 8080.
# start-period genereux : le demarrage JPA/Hibernate est lent sur petite instance.
HEALTHCHECK --interval=15s --timeout=5s --start-period=180s --retries=10 \
    CMD wget -qO- "http://127.0.0.1:${PORT:-8080}/api/actuator/health" | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]

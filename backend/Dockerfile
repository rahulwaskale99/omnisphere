FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /src
COPY pom.xml .
COPY src src
RUN mvn -B package
FROM eclipse-temurin:21-jre
COPY --from=builder /src/target/omnisphere-1.0.0.jar /srv/atlas.jar
ENTRYPOINT ["java","-jar","/srv/atlas.jar"]

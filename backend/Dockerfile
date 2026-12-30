# Used by Render. Step 1 builds the app, step 2 is the small image that runs.
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src src
RUN mvn -q -B -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /src/target/chapter-website.jar app.jar
# Unpack the app and record its loaded classes, which makes it start faster after sleeping.
RUN java -Djarmode=tools -jar app.jar extract --destination run \
 && cd run \
 && java -XX:ArchiveClassesAtExit=app.jsa -Dspring.context.exit=onRefresh -Dspring.datasource.url=jdbc:h2:mem:build -jar app.jar \
 && rm /app/app.jar
WORKDIR /app/run
RUN useradd --system app
USER app
# Sized for Render's 512 MB.
CMD ["java", "-XX:SharedArchiveFile=app.jsa", "-XX:TieredStopAtLevel=1", "-XX:+UseSerialGC", "-Xmx230m", "-Xss512k", "-jar", "app.jar"]
